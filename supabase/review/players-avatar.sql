-- Revisión manual. Configurar el bucket mediante Storage > Settings antes de ejecutar.
-- La aplicación autentica a los miembros antes de usar la clave de servidor.
begin;

do $$
begin
  if not exists (
    select 1
    from storage.buckets
    where id = 'players'
      and public = false
      and file_size_limit = 2097152
      and allowed_mime_types = array['image/webp']::text[]
  ) then
    raise exception 'Configura players como privado, con límite de 2 MiB y tipo image/webp.';
  end if;
end $$;

drop policy if exists "TeamBoard players bucket server only" on storage.objects;

create policy "TeamBoard players bucket server only"
on storage.objects
as restrictive
for all
to anon, authenticated
using (bucket_id <> 'players')
with check (bucket_id <> 'players');

commit;

-- Revisar permisos efectivos en public.players antes de habilitar las sesiones de equipo.
select policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'players';

select
  role_name,
  has_table_privilege(role_name, 'public.players', 'UPDATE') as table_update_grant,
  has_column_privilege(role_name, 'public.players', 'avatar_path', 'UPDATE') as avatar_update_grant
from (values ('anon'), ('authenticated')) as roles(role_name);
