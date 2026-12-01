-- Revisión y ejecución manual. Crear player-gifs desde Storage antes de aplicar.
begin;

do $$
begin
  if not exists (
    select 1 from storage.buckets
    where id = 'player-gifs'
      and public = false
      and file_size_limit = 3145728
      and allowed_mime_types = array['image/gif']::text[]
  ) then
    raise exception 'Configura player-gifs como privado, con límite de 3 MiB y tipo image/gif.';
  end if;
end $$;

alter table public.players add column if not exists gif_path text;

alter table public.players drop constraint if exists players_gif_path_check;
alter table public.players add constraint players_gif_path_check check (
  gif_path is null or gif_path ~ (
    '^' || id::text ||
    '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.]gif$'
  )
);

grant select (id, gif_path), update (gif_path)
  on public.players to service_role;

-- Los permisos de tabla también se heredan en columnas nuevas.
-- Si existen, revisar su origen antes de habilitar la integración.
do $$
begin
  if exists (
    select 1
    from (values ('anon'), ('authenticated')) as roles(role_name)
    where has_column_privilege(role_name, 'public.players', 'gif_path', 'SELECT')
      or has_column_privilege(role_name, 'public.players', 'gif_path', 'INSERT')
      or has_column_privilege(role_name, 'public.players', 'gif_path', 'UPDATE')
  ) then
    raise exception 'Revisa los permisos efectivos de anon y authenticated en public.players.';
  end if;
end $$;

-- Restricción defensiva frente a políticas permisivas generales preexistentes.
-- La credencial de servidor omite RLS. Los clientes usan URLs firmadas.
drop policy if exists "IPSUM player-gifs server only" on storage.objects;
create policy "IPSUM player-gifs server only"
  on storage.objects as restrictive for all to public
  using (bucket_id <> 'player-gifs')
  with check (bucket_id <> 'player-gifs');

notify pgrst, 'reload schema';

commit;
