-- Revisar las políticas existentes de realtime.messages antes de ejecutar.
-- Broadcast usa la publicación administrada de realtime.messages.
-- Este script no agrega players ni lineups a supabase_realtime.
begin;

drop policy if exists teamboard_member_receive on realtime.messages;
drop policy if exists teamboard_topic_requires_member on realtime.messages;
drop policy if exists teamboard_topic_server_only on realtime.messages;

create policy teamboard_member_receive on realtime.messages
  for select to authenticated
  using (
    (select realtime.topic()) = 'teamboard:changes'
    and extension = 'broadcast'
    and (select auth.jwt() -> 'app_metadata' -> 'teamboard_member') = 'true'::jsonb
  );

-- Una política permisiva existente no debe abrir este tema a otros usuarios.
create policy teamboard_topic_requires_member on realtime.messages
  as restrictive for select to public
  using (
    ((select realtime.topic()) is distinct from 'teamboard:changes'
      and topic is distinct from 'teamboard:changes')
    or (select auth.jwt() -> 'app_metadata' -> 'teamboard_member') = 'true'::jsonb
  );
create policy teamboard_topic_server_only on realtime.messages
  as restrictive for insert to public
  with check (
    (select realtime.topic()) is distinct from 'teamboard:changes'
    and topic is distinct from 'teamboard:changes'
  );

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

drop trigger if exists teamboard_notify_lineups on public.lineups;
drop trigger if exists teamboard_notify_players on public.players;

create trigger teamboard_notify_lineups after insert or update or delete on public.lineups
  for each row execute function public.teamboard_notify_change();
create trigger teamboard_notify_players after insert or update or delete on public.players
  for each row execute function public.teamboard_notify_change();

commit;
