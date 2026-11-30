#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
dbdir=$(mktemp -d)
trap 'pg_ctl -D "$dbdir/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dbdir"' EXIT
initdb -D "$dbdir/data" --no-locale --auth=trust >/dev/null
pg_ctl -D "$dbdir/data" -l "$dbdir/log" -o "-k $dbdir -c listen_addresses=''" -w start >/dev/null
psql -h "$dbdir" -d postgres -q -v ON_ERROR_STOP=1 <<'SQL'
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create function auth.jwt() returns jsonb language sql as $$
  select current_setting('request.jwt.claims', true)::jsonb
$$;
create schema realtime;
create table realtime.messages (
  payload jsonb, event text, topic text, private boolean,
  extension text default 'broadcast'
);
alter table realtime.messages enable row level security;
grant usage on schema realtime, auth to authenticated, anon;
grant select, insert on realtime.messages to authenticated, anon;
create function realtime.topic() returns text language sql as $$ select 'teamboard:changes'::text $$;
create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$
  insert into realtime.messages (payload,event,topic,private) values ($1,$2,$3,$4)
$$;
create type public.sport as enum ('football', 'basketball', 'volleyball');
create type public.mode as enum ('tactical', 'free');
create table public.lineups (
  sport public.sport primary key, mode public.mode not null, formation text,
  placements jsonb not null, version integer not null, updated_at timestamptz not null
);
create table public.players (id uuid primary key, sports public.sport[], nickname text, avatar_path text);
grant update(nickname, avatar_path) on public.players to service_role;
insert into public.players values (
  '00000000-0000-4000-8000-000000000001', '{football,basketball,volleyball}', 'Inicial', null
);
insert into public.lineups values
  ('football','free','3-2-1','[{"playerId":"00000000-0000-4000-8000-000000000001","slotId":"POR","x":0,"y":100}]',53,'2026-01-01'),
  ('basketball','tactical',null,'[]',17,'2026-01-02'),
  ('volleyball','tactical',null,'[]',7,'2026-01-03');
create function public.bump() returns trigger language plpgsql as $$
begin new.version := old.version + 1; new.updated_at := clock_timestamp(); return new; end
$$;
create trigger bump before update on public.lineups for each row execute function public.bump();

\i supabase/review/teamboard-lineups.sql
\i supabase/review/teamboard-member-read.sql
\i supabase/review/teamboard-realtime.sql
\i supabase/review/teamboard-independent-lineups.sql

do $$
begin
  assert (select count(*) from public.lineups) = 9;
  assert (select formation is null and version = 53 and updated_at = '2026-01-01'
      and placements @> '[{"slotId":"POR","x":0,"y":100}]'
    from public.lineups where sport = 'football' and mode = 'free');
  assert (select version from public.lineups where sport = 'basketball' and mode = 'tactical') = 17;
  assert (select version from public.lineups where sport = 'volleyball' and mode = 'tactical') = 7;
  assert not exists (select from realtime.messages);
  begin
    insert into public.lineups (sport, mode, formation, placements, version, updated_at)
    values ('football', 'free', null, '[]', 0, now());
    raise exception 'Accepted duplicate free lineup';
  exception when unique_violation then null;
  end;
  assert not has_function_privilege('authenticated', 'public.teamboard_save_lineup(text,text,text,integer,jsonb)', 'execute');
  assert not has_column_privilege('authenticated', 'public.lineups', 'placements', 'update');
end
$$;

set role service_role;
do $$
declare
  saved public.lineups;
  starters jsonb := '[{"playerId":"00000000-0000-4000-8000-000000000001","slotId":"POR"}]';
begin
  select * into strict saved from public.teamboard_save_lineup('football','tactical','3-2-1',0,starters);
  assert saved.version = 1 and saved.placements = starters;
  assert not exists (select from public.teamboard_save_lineup('football','tactical','3-2-1',0,'[]'));
  assert exists (select from public.teamboard_save_lineup('football','tactical','2-2-2',0,starters));
  assert exists (select from public.teamboard_save_lineup('football','free',null,53,starters));
  assert exists (select from public.teamboard_save_lineup('basketball','free',null,0,'[]'));
  assert exists (select from public.teamboard_save_lineup('volleyball','free',null,0,'[]'));
  assert not exists (select from public.teamboard_save_lineup('football','free','3-2-1',54,'[]'));
  assert (select version from public.lineups where sport='football' and formation='3-1-2') = 0;
  begin
    perform public.teamboard_save_lineup('football','free',null,54,
      '[{"playerId":"00000000-0000-4000-8000-000000000099","slotId":"POR"}]');
    raise exception 'Accepted ineligible player';
  exception when sqlstate 'PT422' then null;
  end;
end
$$;
reset role;
update public.players set nickname = 'Editado', avatar_path = 'new.webp';
set role authenticated;
set request.jwt.claims = '{"app_metadata":{}}';
do $$ begin
  assert not exists (select from public.lineups);
  assert not exists (select from realtime.messages);
end $$;
set request.jwt.claims = '{"app_metadata":{"teamboard_member":true}}';
do $$ begin
  assert (select count(*) from public.lineups) = 9;
  assert (select count(*) from realtime.messages
    where event = 'lineups' and payload = '{"sport":"football","mode":"free","formation":null,"version":54}' and private) = 1;
  assert (select count(*) from realtime.messages where event = 'lineups') = 5;
  assert (select count(*) from realtime.messages where event = 'players' and payload = '{}' and private) = 1;
  begin
    insert into realtime.messages (payload,event,topic,private) values ('{}','players','teamboard:changes',true);
    raise exception 'Accepted client Broadcast';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

SQL

run_save() {
  psql -h "$dbdir" -d postgres -qAt -v ON_ERROR_STOP=1 -c "$1"
}

run_save "set role service_role; select count(*) from public.teamboard_save_lineup('volleyball','free',null,1,'[]');" > "$dbdir/same-a" &
same_a=$!
run_save "set role service_role; select count(*) from public.teamboard_save_lineup('volleyball','free',null,1,'[]');" > "$dbdir/same-b" &
same_b=$!
wait "$same_a"
wait "$same_b"
test "$(sort "$dbdir/same-a" "$dbdir/same-b" | paste -sd,)" = '0,1'

run_save "set role service_role; select count(*) from public.teamboard_save_lineup('basketball','tactical',null,17,'[]');" > "$dbdir/distinct-a" &
distinct_a=$!
run_save "set role service_role; select count(*) from public.teamboard_save_lineup('volleyball','tactical',null,7,'[]');" > "$dbdir/distinct-b" &
distinct_b=$!
wait "$distinct_a"
wait "$distinct_b"
test "$(sort "$dbdir/distinct-a" "$dbdir/distinct-b" | paste -sd,)" = '1,1'

psql -h "$dbdir" -d postgres -q -v ON_ERROR_STOP=1 <<'SQL'
\i supabase/review/teamboard-independent-lineups-rollback.sql
do $$ begin
  assert (select count(*) from public.lineups) = 3;
  assert (select count(*) from ipsum_rollback.independent_lineups) = 9;
  assert (select version from ipsum_rollback.independent_lineups where sport = 'football' and mode = 'free') = 54;
  assert (select formation from public.lineups where sport = 'football') = '2-3-1';
end $$;
set role service_role;
do $$ begin
  assert exists (select from public.teamboard_save_lineup('football',54,'{"mode":"tactical","formation":"2-3-1","placements":[]}'));
end $$;
SQL
echo 'PostgreSQL local: migración, conservación, unicidad, versiones, RLS, notificaciones y reversión verificadas.'
