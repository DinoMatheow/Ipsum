-- Opcional para administración local. Aplicar al habilitar lectura con una
-- sesión de miembro de Supabase. No concede permisos de escritura.
begin;

grant select (sport, mode, formation, placements, version, updated_at)
  on public.lineups to authenticated;

create policy teamboard_member_read_lineups on public.lineups
  for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' -> 'teamboard_member') = 'true'::jsonb);

create policy teamboard_lineups_require_member on public.lineups
  as restrictive for select to anon, authenticated
  using ((select auth.jwt() -> 'app_metadata' -> 'teamboard_member') = 'true'::jsonb);

commit;
