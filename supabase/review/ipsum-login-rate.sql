-- Revisar y ejecutar manualmente antes de habilitar el ingreso.
begin;

create table if not exists public.ipsum_login_attempts (
  window_start timestamptz not null,
  source text not null,
  attempts integer not null check (attempts >= 1),
  primary key (window_start, source)
);

alter table public.ipsum_login_attempts enable row level security;
revoke all on public.ipsum_login_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.ipsum_login_attempts to service_role;

create or replace function public.ipsum_take_login_attempt(p_source text)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_window timestamptz := date_bin(
    interval '15 minutes', clock_timestamp(), timestamptz '2000-01-01 00:00:00+00'
  );
  retry_after integer;
begin
  if p_source is null or p_source !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid attempt source' using errcode = '22023';
  end if;

  retry_after := greatest(1, ceil(extract(epoch from (
    current_window + interval '15 minutes' - clock_timestamp()
  )))::integer);

  delete from public.ipsum_login_attempts
  where window_start < current_window - interval '1 hour';

  insert into public.ipsum_login_attempts as counter (window_start, source, attempts)
  values (current_window, p_source, 1)
  on conflict (window_start, source) do update
    set attempts = counter.attempts + 1
    where counter.attempts < 8;

  if not found then return retry_after; end if;

  insert into public.ipsum_login_attempts as counter (window_start, source, attempts)
  values (current_window, 'global', 1)
  on conflict (window_start, source) do update
    set attempts = counter.attempts + 1
    where counter.attempts < 60;

  if not found then return retry_after; end if;
  return 0;
end;
$$;

revoke all on function public.ipsum_take_login_attempt(text) from public, anon, authenticated;
grant execute on function public.ipsum_take_login_attempt(text) to service_role;

notify pgrst, 'reload schema';

commit;
