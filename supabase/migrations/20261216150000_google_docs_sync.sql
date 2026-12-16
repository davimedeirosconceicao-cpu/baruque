-- Sincronização do manuscrito com um documento do Google Docs escolhido pelo autor.
alter table public.manuscripts
  add column google_doc_id text,
  add column google_doc_name text,
  add column google_doc_modified_at timestamptz,
  add column last_synced_at timestamptz;
