-- Auditoría de solo lectura. Ejecutar desde SQL Editor.
select table_name, column_name, data_type, udt_name, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name in ('lineups', 'players')
order by table_name, ordinal_position;

select sport, mode, formation, jsonb_typeof(placements) as placements_type,
       version, updated_at
from public.lineups
order by sport;

select conrelid::regclass as relation, conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid in ('public.lineups'::regclass, 'public.players'::regclass);

select tgrelid::regclass as relation, tgname, tgenabled, pg_get_triggerdef(t.oid),
       pg_get_functiondef(tgfoid) as function_definition
from pg_trigger t
where tgrelid in ('public.lineups'::regclass, 'public.players'::regclass)
  and not tgisinternal
order by relation, tgname;

select schemaname, tablename from pg_publication_tables
where pubname = 'supabase_realtime' and schemaname = 'public'
  and tablename in ('players', 'lineups');

select polname, polcmd, polroles, pg_get_expr(polqual, polrelid) as using_expression,
       pg_get_expr(polwithcheck, polrelid) as check_expression
from pg_policy
where polrelid in ('public.lineups'::regclass, 'public.players'::regclass, 'realtime.messages'::regclass);

select relname, relrowsecurity, relacl
from pg_class
where oid in ('public.lineups'::regclass, 'public.players'::regclass, 'realtime.messages'::regclass);

select p.oid::regprocedure as rpc,
       pg_get_function_arguments(p.oid) as arguments,
       has_function_privilege('service_role', p.oid, 'execute') as service_execute,
       has_function_privilege('anon', p.oid, 'execute') as anon_execute,
       has_function_privilege('authenticated', p.oid, 'execute') as member_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('teamboard_save_lineup', 'ipsum_take_login_attempt');

select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'players';
