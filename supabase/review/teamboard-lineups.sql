-- Revisar primero teamboard-inspect.sql.
-- Requiere el trigger existente que incrementa version y actualiza updated_at.
-- Si el trigger existente está deshabilitado, revisar antes de reactivarlo.
-- Si falta, revisar e instalar una sola vez:
-- create function public.teamboard_bump_lineup() returns trigger
-- language plpgsql set search_path = '' as $$
-- begin
--   new.version := old.version + 1;
--   new.updated_at := clock_timestamp();
--   return new;
-- end;
-- $$;
-- create trigger teamboard_bump_lineup before update on public.lineups
-- for each row execute function public.teamboard_bump_lineup();

begin;

alter table public.lineups enable row level security;

grant select (sport, mode, formation, placements, version, updated_at)
  on public.lineups to service_role;
grant update (mode, formation, placements)
  on public.lineups to service_role;
grant select (id, sports) on public.players to service_role;

revoke select on public.lineups from public, anon;
revoke select (sport, mode, formation, placements, version, updated_at)
  on public.lineups from public, anon;

revoke insert, update, delete, truncate on public.lineups from public, anon, authenticated;
revoke insert (sport, mode, formation, placements, version, updated_at),
       update (sport, mode, formation, placements, version, updated_at)
  on public.lineups from public, anon, authenticated;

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

notify pgrst, 'reload schema';

commit;
