-- Ao excluir um livro, o dono precisa apagar os arquivos do manuscrito no Storage.
-- Editores continuam sem poder apagar versões; só o dono, e só arquivos do próprio livro.
create or replace function private.is_project_owner(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.project_members m
    where m.project_id = p_project and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;
revoke execute on function private.is_project_owner(uuid) from public, anon;
grant execute on function private.is_project_owner(uuid) to authenticated;

create policy "arquivos: dono remove manuscritos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'manuscripts'
         and private.is_project_owner(((storage.foldername(name))[1])::uuid));
