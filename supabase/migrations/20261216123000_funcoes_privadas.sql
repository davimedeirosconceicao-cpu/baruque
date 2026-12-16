-- Funções auxiliares de permissão e gatilhos ficam fora do schema exposto pela API.
create schema if not exists private;
grant usage on schema private to authenticated;

alter function public.is_project_member(uuid) set schema private;
alter function public.can_edit_project(uuid) set schema private;
alter function public.handle_new_user() set schema private;
alter function public.handle_new_project() set schema private;

revoke execute on function private.is_project_member(uuid) from public, anon;
revoke execute on function private.can_edit_project(uuid) from public, anon;
grant execute on function private.is_project_member(uuid) to authenticated;
grant execute on function private.can_edit_project(uuid) to authenticated;

revoke execute on function private.handle_new_user() from public, anon, authenticated;
revoke execute on function private.handle_new_project() from public, anon, authenticated;
