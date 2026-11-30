-- Ejecutar manualmente con el tablero detenido. Conserva todas las propuestas en un archivo privado.
begin;

lock table public.lineups in access exclusive mode;
create schema if not exists ipsum_rollback;
revoke all on schema ipsum_rollback from public, anon, authenticated;
create table ipsum_rollback.independent_lineups as table public.lineups;
revoke all on ipsum_rollback.independent_lineups from public, anon, authenticated;

-- La aplicación anterior admite una fila por deporte. Recupera la propuesta
-- modificada más recientemente y conserva todas las demás en el archivo.
-- Las propuestas nuevas sin editar tienen versión 0 y quedan al final.
with ranked as (
  select sport, mode, formation_key,
    row_number() over (
      partition by sport
      order by (version > 0 or placements <> '[]'::jsonb) desc,
        updated_at desc, mode, formation_key
    ) as rank
  from public.lineups
)
delete from public.lineups lineup
using ranked
where lineup.sport = ranked.sport and lineup.mode = ranked.mode
  and lineup.formation_key = ranked.formation_key and ranked.rank > 1;

drop function public.teamboard_save_lineup(text, text, text, integer, jsonb);
alter table public.lineups
  drop constraint lineups_formation_identity_check,
  drop constraint lineups_pkey,
  drop column formation_key,
  add primary key (sport);

-- El cliente anterior exige una formación incluso en fútbol libre.
do $$
declare
  enabled_trigger record;
  restore_triggers text[] := array[]::text[];
  restore_trigger text;
begin
  for enabled_trigger in select tgname, tgenabled from pg_trigger
    where tgrelid = 'public.lineups'::regclass and not tgisinternal and tgenabled in ('O', 'A')
  loop
    execute format('alter table public.lineups disable trigger %I', enabled_trigger.tgname);
    restore_triggers := array_append(restore_triggers, format(
      'alter table public.lineups enable %strigger %I',
      case when enabled_trigger.tgenabled = 'A' then 'always ' else '' end,
      enabled_trigger.tgname
    ));
  end loop;
  update public.lineups set formation = '2-3-1'
    where sport = 'football' and mode = 'free' and formation is null;
  foreach restore_trigger in array restore_triggers loop
    execute restore_trigger;
  end loop;
end;
$$;

grant update (mode, formation) on public.lineups to service_role;

create or replace function public.teamboard_save_lineup(p_sport text, p_version integer, p_draft jsonb)
returns setof public.lineups
language plpgsql
security invoker
set search_path = ''
as $$
declare
  draft public.lineups%rowtype;
  saved public.lineups%rowtype;
  previous_updated_at public.lineups.updated_at%type;
  eligible integer;
begin
  draft := jsonb_populate_record(null::public.lineups, p_draft || jsonb_build_object('sport', p_sport));
  -- Lock the expected row first so stale writes consistently report conflict.
  select updated_at into previous_updated_at from public.lineups
    where sport = draft.sport and version = p_version
    for update;
  if not found then return; end if;

  perform id from public.players
    where id in (select (item ->> 'playerId')::uuid from jsonb_array_elements(draft.placements) item)
      and to_jsonb(sports) ? p_sport
    order by id for share;
  get diagnostics eligible = row_count;
  if eligible <> jsonb_array_length(draft.placements) then
    raise sqlstate 'PT422' using message = 'Invalid roster';
  end if;

  update public.lineups
    set mode = draft.mode, formation = draft.formation, placements = draft.placements
    where sport = draft.sport and version = p_version
    returning sport, mode, formation, placements, version, updated_at
    into saved.sport, saved.mode, saved.formation, saved.placements, saved.version, saved.updated_at;

  if not found or saved.version is distinct from p_version + 1
    or saved.updated_at is null
    or saved.updated_at <= previous_updated_at then
    raise exception 'Expected lineup version/timestamp trigger did not run';
  end if;
  return next saved;
end;
$$;

-- PostgreSQL exige un privilegio UPDATE para SELECT ... FOR SHARE.
-- Los grants existentes de edición de perfiles ya lo conceden. Confirmarlos
-- con teamboard-inspect.sql antes de habilitar el RPC.
revoke all on function public.teamboard_save_lineup(text, integer, jsonb)
  from public, anon, authenticated;
grant execute on function public.teamboard_save_lineup(text, integer, jsonb) to service_role;

create or replace function public.teamboard_notify_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'lineups' and tg_op <> 'DELETE' then
    perform realtime.send(
      jsonb_build_object('sport', new.sport, 'version', new.version),
      'lineups', 'teamboard:changes', true
    );
  else
    perform realtime.send('{}'::jsonb, tg_table_name, 'teamboard:changes', true);
  end if;
  return null;
end;
$$;

revoke all on function public.teamboard_notify_change() from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
