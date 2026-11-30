-- Ejecutar manualmente después de revisar teamboard-inspect.sql.
-- Requiere el RPC, el trigger de versiones y el Broadcast del tablero anterior.
begin;

lock table public.lineups in access exclusive mode;

do $$
declare
  legacy_pkey text;
  enabled_triggers record;
  restore_triggers text[] := array[]::text[];
  restore_trigger text;
begin
  select c.conname into strict legacy_pkey
  from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attname = 'sport'
  where c.conrelid = 'public.lineups'::regclass
    and c.contype = 'p' and c.conkey = array[a.attnum];

  -- Validate mappings before changing any existing row.
  if exists (
    select from public.lineups
    where sport::text not in ('football', 'basketball', 'volleyball')
      or mode::text not in ('free', 'tactical')
      or (sport::text = 'football' and mode::text = 'tactical'
        and (formation is null or formation not in ('2-3-1', '3-2-1', '2-2-2', '3-1-2')))
      or (sport::text <> 'football' and formation is not null)
  ) then
    raise exception 'Existe una fila antigua sin asignación válida';
  end if;

  -- Normalize legacy free formation without bumping its version or timestamp.
  for enabled_triggers in
    select tgname, tgenabled from pg_trigger
    where tgrelid = 'public.lineups'::regclass and not tgisinternal and tgenabled in ('O', 'A')
  loop
    execute format('alter table public.lineups disable trigger %I', enabled_triggers.tgname);
    restore_triggers := array_append(restore_triggers, format(
      'alter table public.lineups enable %strigger %I',
      case when enabled_triggers.tgenabled = 'A' then 'always ' else '' end,
      enabled_triggers.tgname
    ));
  end loop;

  update public.lineups set formation = null where mode = 'free' and formation is not null;
  execute format('alter table public.lineups drop constraint %I', legacy_pkey);
  alter table public.lineups
    add column formation_key text generated always as (coalesce(formation, '')) stored,
    add constraint lineups_formation_identity_check check (
      mode in ('free', 'tactical')
      and (mode <> 'free' or formation is null)
      and (formation is null or formation <> '')
    ),
    add primary key (sport, mode, formation_key);

  insert into public.lineups (sport, mode, formation, placements, version, updated_at)
  values
    ('football', 'free', null, '[]', 0, transaction_timestamp()),
    ('football', 'tactical', '2-3-1', '[]', 0, transaction_timestamp()),
    ('football', 'tactical', '3-2-1', '[]', 0, transaction_timestamp()),
    ('football', 'tactical', '2-2-2', '[]', 0, transaction_timestamp()),
    ('football', 'tactical', '3-1-2', '[]', 0, transaction_timestamp()),
    ('basketball', 'free', null, '[]', 0, transaction_timestamp()),
    ('basketball', 'tactical', null, '[]', 0, transaction_timestamp()),
    ('volleyball', 'free', null, '[]', 0, transaction_timestamp()),
    ('volleyball', 'tactical', null, '[]', 0, transaction_timestamp())
  on conflict (sport, mode, formation_key) do nothing;

  foreach restore_trigger in array restore_triggers loop
    execute restore_trigger;
  end loop;
end;
$$;

drop function public.teamboard_save_lineup(text, integer, jsonb);
revoke update (mode, formation) on public.lineups from service_role;
grant select (formation_key) on public.lineups to service_role;

create function public.teamboard_save_lineup(
  p_sport text, p_mode text, p_formation text, p_version integer, p_placements jsonb
)
returns setof public.lineups
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target public.lineups%rowtype;
  saved public.lineups%rowtype;
  previous_updated_at public.lineups.updated_at%type;
  eligible integer;
begin
  if p_placements is null or jsonb_typeof(p_placements) <> 'array' then
    raise sqlstate 'PT422' using message = 'Invalid placements';
  end if;

  target := jsonb_populate_record(null::public.lineups, jsonb_build_object(
    'sport', p_sport, 'mode', p_mode, 'formation', p_formation
  ));

  select updated_at into previous_updated_at
  from public.lineups
  where sport = target.sport and mode = target.mode
    and formation_key = coalesce(target.formation, '')
    and formation is not distinct from target.formation
    and version = p_version
  for update;
  if not found then return; end if;

  perform id from public.players
    where id in (select (item ->> 'playerId')::uuid from jsonb_array_elements(p_placements) item)
      and to_jsonb(sports) ? p_sport
    order by id for share;
  get diagnostics eligible = row_count;
  if eligible <> jsonb_array_length(p_placements) then
    raise sqlstate 'PT422' using message = 'Invalid roster';
  end if;

  update public.lineups
    set placements = p_placements
    where sport = target.sport and mode = target.mode
      and formation_key = coalesce(target.formation, '') and version = p_version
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

revoke all on function public.teamboard_save_lineup(text, text, text, integer, jsonb)
  from public, anon, authenticated;
grant execute on function public.teamboard_save_lineup(text, text, text, integer, jsonb)
  to service_role;

create or replace function public.teamboard_notify_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'lineups' then
    if tg_op <> 'DELETE' then
      perform realtime.send(
        jsonb_build_object(
          'sport', new.sport, 'mode', new.mode,
          'formation', new.formation, 'version', new.version
        ),
        'lineups', 'teamboard:changes', true
      );
    end if;
  else
    perform realtime.send('{}'::jsonb, tg_table_name, 'teamboard:changes', true);
  end if;
  return null;
end;
$$;

notify pgrst, 'reload schema';

commit;
