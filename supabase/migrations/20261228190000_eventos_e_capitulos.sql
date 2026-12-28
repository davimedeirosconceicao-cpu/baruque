-- Módulo "Eventos e Capítulos": banco de eventos da história, tramas, relações
-- de causa e distribuição dos eventos pelos capítulos.
-- Os capítulos continuam em narrative_items (kind = 'capitulo'), a mesma lista
-- usada pela Organização narrativa do Manuscrito.

-- Estrutura de apoio escolhida pelo autor (nulo = livre, sem marcos)
alter table public.projects
  add column story_structure text;

-- Planejamento do capítulo; content segue sendo "o que será desenvolvido"
alter table public.narrative_items
  add column is_open boolean not null default false,
  add column open_question text,
  add column pov text,
  add column change_note text,
  add constraint narrative_items_project_id_key unique (project_id, id);

create table public.story_threads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  color text not null default '#1f6c78' check (color ~ '^#[0-9a-fA-F]{6}$'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (project_id, id)
);

create table public.story_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  kind text not null default 'evento' check (kind in ('evento', 'informacao', 'desenvolvimento')),
  -- "?" do autor: ainda falta decidir algo
  is_open boolean not null default false,
  open_question text,
  thread_id uuid,
  -- Marco da estrutura (chave definida em src/lib/story.ts)
  beat text,
  -- Quando acontece na história, em texto livre ("três dias depois")
  story_time text,
  -- Ordem em que acontece na história (cronologia)
  position double precision not null default 0,
  -- Onde e em que ordem o leitor encontra o evento
  chapter_id uuid,
  chapter_position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, id),
  -- As chaves compostas impedem ligar itens de livros diferentes
  foreign key (project_id, thread_id) references public.story_threads (project_id, id) on delete set null (thread_id),
  foreign key (project_id, chapter_id) references public.narrative_items (project_id, id) on delete set null (chapter_id)
);
create index story_events_chapter_idx on public.story_events (project_id, chapter_id);
create index story_events_thread_idx on public.story_events (project_id, thread_id);
create trigger story_events_touch before update on public.story_events
  for each row execute function public.touch_updated_at();

-- event_id só faz sentido para o leitor depois de requires_id
create table public.story_event_links (
  project_id uuid not null references public.projects (id) on delete cascade,
  event_id uuid not null,
  requires_id uuid not null,
  primary key (event_id, requires_id),
  constraint no_self_requirement check (event_id <> requires_id),
  foreign key (project_id, event_id) references public.story_events (project_id, id) on delete cascade,
  foreign key (project_id, requires_id) references public.story_events (project_id, id) on delete cascade
);
create index story_event_links_event_idx on public.story_event_links (project_id, event_id);
create index story_event_links_requires_idx on public.story_event_links (project_id, requires_id);

do $$
declare t text;
begin
  foreach t in array array['story_threads', 'story_events', 'story_event_links'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "membros leem" on public.%I for select to authenticated using (private.is_project_member(project_id))', t);
    execute format('create policy "editores inserem" on public.%I for insert to authenticated with check (private.can_edit_project(project_id))', t);
    execute format('create policy "editores alteram" on public.%I for update to authenticated using (private.can_edit_project(project_id)) with check (private.can_edit_project(project_id))', t);
    execute format('create policy "editores excluem" on public.%I for delete to authenticated using (private.can_edit_project(project_id))', t);
  end loop;
end $$;

-- Reordenações numa única operação. São security invoker: o RLS continua valendo.
create function public.reorder_story_events(p_project uuid, p_ids uuid[])
returns void language sql security invoker set search_path = '' as $$
  update public.story_events e set position = o.ord
  from unnest(p_ids) with ordinality as o(id, ord)
  where e.id = o.id and e.project_id = p_project;
$$;

create function public.place_story_events(p_project uuid, p_chapter uuid, p_ids uuid[])
returns void language sql security invoker set search_path = '' as $$
  update public.story_events e set chapter_id = p_chapter, chapter_position = o.ord
  from unnest(p_ids) with ordinality as o(id, ord)
  where e.id = o.id and e.project_id = p_project;
$$;

create function public.reorder_chapters(p_project uuid, p_ids uuid[])
returns void language sql security invoker set search_path = '' as $$
  update public.narrative_items n set position = o.ord::integer - 1
  from unnest(p_ids) with ordinality as o(id, ord)
  where n.id = o.id and n.project_id = p_project and n.kind = 'capitulo';
$$;

revoke execute on function public.reorder_story_events(uuid, uuid[]) from public, anon;
revoke execute on function public.place_story_events(uuid, uuid, uuid[]) from public, anon;
revoke execute on function public.reorder_chapters(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_story_events(uuid, uuid[]) to authenticated;
grant execute on function public.place_story_events(uuid, uuid, uuid[]) to authenticated;
grant execute on function public.reorder_chapters(uuid, uuid[]) to authenticated;
