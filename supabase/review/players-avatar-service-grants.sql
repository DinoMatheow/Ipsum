-- Revisión y ejecución manual por un administrador de Supabase.
-- La clave secreta usa service_role. Estos permisos se limitan a las
-- columnas que leen y actualizan las rutas de TeamBoard.
begin;

grant select (
  id, name, nickname, number, avatar_path, description, sports,
  preferred_positions, show_nickname
) on table public.players to service_role;

grant update (
  avatar_path, nickname, description, preferred_positions, show_nickname
) on table public.players to service_role;

commit;
