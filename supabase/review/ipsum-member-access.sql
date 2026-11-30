-- Revisar primero el resultado de teamboard-inspect.sql.
-- Esta transacción protege las dos tablas y conserva la definición del RPC.
begin;

alter table public.players enable row level security;
alter table public.lineups enable row level security;

do $$
declare
  relation_name text;
  column_list text;
  old_policy record;
begin
  foreach relation_name in array array['players', 'lineups'] loop
    for old_policy in
      select policyname from pg_policies
      where schemaname = 'public' and tablename = relation_name
        and cmd in ('SELECT', 'ALL')
        and roles && array['public', 'anon']::name[]
    loop
      execute format('drop policy %I on public.%I', old_policy.policyname, relation_name);
    end loop;

    execute format(
      'revoke all privileges on table public.%I from public, anon, authenticated',
      relation_name
    );
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into column_list
    from information_schema.columns
    where table_schema = 'public' and table_name = relation_name;

    execute format(
      'revoke all privileges (%s) on table public.%I from public, anon, authenticated',
      column_list, relation_name
    );

    execute format('drop policy if exists ipsum_member_select on public.%I', relation_name);
    execute format('drop policy if exists ipsum_member_select_only on public.%I', relation_name);
    execute format(
      'create policy ipsum_member_select on public.%I for select to authenticated
       using ((select auth.jwt() -> ''app_metadata'' -> ''teamboard_member'') = ''true''::jsonb)',
      relation_name
    );
    execute format(
      'create policy ipsum_member_select_only on public.%I as restrictive for select to anon, authenticated
       using ((select auth.jwt() -> ''app_metadata'' -> ''teamboard_member'') = ''true''::jsonb)',
      relation_name
    );
  end loop;
end;
$$;

grant select (id, name, nickname, number, avatar_path, description, sports,
              preferred_positions, show_nickname)
  on public.players to authenticated, service_role;
grant update (avatar_path, nickname, description, preferred_positions, show_nickname)
  on public.players to service_role;

grant select (sport, mode, formation, placements, version, updated_at)
  on public.lineups to authenticated, service_role;
grant update (mode, formation, placements) on public.lineups to service_role;

-- Mantiene el RPC instalado y su trigger. Solo confirma su acceso de servidor.
revoke all on function public.teamboard_save_lineup(text, integer, jsonb)
  from public, anon, authenticated;
grant execute on function public.teamboard_save_lineup(text, integer, jsonb)
  to service_role;

notify pgrst, 'reload schema';

commit;
