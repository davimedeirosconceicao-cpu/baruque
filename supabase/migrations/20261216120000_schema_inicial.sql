-- Baruque: esquema inicial do MVP
-- Cada livro é um projeto. Todo dado pertence a um projeto e é protegido por
-- RLS a partir da tabela project_members, que já prepara a colaboração futura.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  pen_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Projetos (livros)
-- ---------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),

  -- Identificação
  title text not null,
  subtitle text,
  author_name text,
  series text,

  -- Características literárias
  genre text,
  subgenre text,
  bibliographic_class text,
  target_audience text,
  age_range text,
  language text default 'Português (Brasil)',
  intended_format text,

  -- Dimensão da obra
  measure_unit text not null default 'words' check (measure_unit in ('words', 'pages', 'chars')),
  est_pages integer check (est_pages >= 0),
  est_words integer check (est_words >= 0),
  est_chars integer check (est_chars >= 0),
  goal_min integer check (goal_min >= 0),
  goal_max integer check (goal_max >= 0),

  -- Premissa e proposta narrativa
  premise text,
  synopsis text,
  central_theme text,
  core_message text,
  reader_experience text,
  voice_tone text,
  emotions text,
  atmosphere text,

  -- Contexto de planejamento
  current_stage text not null default 'concepcao'
    check (current_stage in ('concepcao', 'design', 'planejamento_narrativo', 'escrita', 'revisao', 'concluido')),
  target_date date,
  weekly_hours numeric(5, 1) check (weekly_hours >= 0),
  budget_total numeric(12, 2) check (budget_total >= 0),
  available_resources text,

  -- Moodboard consolidado (paleta, atmosfera e descrições organizadas pelo autor)
  visual_identity jsonb not null default '{}'::jsonb,

  briefing_step smallint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint goal_range check (goal_min is null or goal_max is null or goal_min <= goal_max)
);

create index projects_owner_idx on public.projects (owner_id);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index project_members_user_idx on public.project_members (user_id);

-- Funções de permissão (security definer para não recursar nas políticas)
create or replace function public.is_project_member(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.project_members m
    where m.project_id = pid and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_edit_project(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.project_members m
    where m.project_id = pid and m.user_id = (select auth.uid())
      and m.role in ('owner', 'editor')
  );
$$;

create or replace function public.handle_new_project()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

create trigger on_project_created
  after insert on public.projects
  for each row execute function public.handle_new_project();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger projects_touch before update on public.projects
  for each row execute function public.touch_updated_at();
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Design de Produto: referências e moodboard
-- ---------------------------------------------------------------------------
create table public.literary_references (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('book', 'author', 'film', 'other', 'link')),
  title text not null,
  creator text,
  year text,
  url text,
  cover_url text,
  isbn text,
  publisher text,
  description text,
  source text not null default 'manual' check (source in ('manual', 'google_books', 'open_library')),
  external_id text,
  notes text,
  created_at timestamptz not null default now()
);
create index literary_references_project_idx on public.literary_references (project_id);

create table public.moodboard_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('image', 'link', 'note')),
  storage_path text,
  url text,
  caption text,
  category text not null default 'referencias'
    check (category in ('paleta', 'atmosfera', 'cenarios', 'arquitetura', 'vestuario', 'simbolos', 'estilo', 'referencias')),
  colors text[] not null default '{}',
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index moodboard_items_project_idx on public.moodboard_items (project_id);

-- ---------------------------------------------------------------------------
-- Planejador de Projetos
-- ---------------------------------------------------------------------------
create table public.phases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index phases_project_idx on public.phases (project_id);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  role text not null default 'outro'
    check (role in ('autor', 'coautor', 'revisor', 'leitor_critico', 'ilustrador', 'designer', 'outro')),
  contact text,
  notes text,
  created_at timestamptz not null default now()
);
create index people_project_idx on public.people (project_id);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  kind text not null default 'ferramenta' check (kind in ('ferramenta', 'servico', 'material', 'fornecedor')),
  contact text,
  estimated_cost numeric(12, 2),
  notes text,
  created_at timestamptz not null default now()
);
create index resources_project_idx on public.resources (project_id);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  phase_id uuid references public.phases (id) on delete set null,
  name text not null,
  description text,
  start_date date,
  end_date date,
  duration_days integer check (duration_days >= 0),
  assignee_id uuid references public.people (id) on delete set null,
  resources_needed text,
  cost_planned numeric(12, 2) default 0,
  cost_actual numeric(12, 2) default 0,
  priority text not null default 'media' check (priority in ('baixa', 'media', 'alta', 'urgente')),
  status text not null default 'nao_iniciada'
    check (status in ('nao_iniciada', 'em_andamento', 'em_revisao', 'concluida', 'atrasada', 'cancelada')),
  percent_complete smallint not null default 0 check (percent_complete between 0 and 100),
  notes text,
  -- Quando preenchido, a atividade é alimentada pelo manuscrito (meta de palavras)
  word_target integer check (word_target >= 0),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_dates check (start_date is null or end_date is null or start_date <= end_date)
);
create index activities_project_idx on public.activities (project_id);
create trigger activities_touch before update on public.activities
  for each row execute function public.touch_updated_at();

-- Sequencial: a atividade só começa após a predecessora terminar.
-- Paralela: as duas podem acontecer ao mesmo tempo (começam juntas).
-- Independente: ausência de linhas nesta tabela.
create table public.activity_dependencies (
  activity_id uuid not null references public.activities (id) on delete cascade,
  predecessor_id uuid not null references public.activities (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null default 'sequencial' check (kind in ('sequencial', 'paralela')),
  primary key (activity_id, predecessor_id),
  constraint no_self_dependency check (activity_id <> predecessor_id)
);
create index activity_dependencies_project_idx on public.activity_dependencies (project_id);

create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  description text not null,
  category text not null default 'outros'
    check (category in ('revisao', 'leitura_critica', 'ilustracao', 'capa', 'diagramacao', 'ferramentas', 'cursos', 'isbn', 'impressao', 'outros')),
  planned numeric(12, 2) not null default 0,
  actual numeric(12, 2) not null default 0,
  responsible_id uuid references public.people (id) on delete set null,
  activity_id uuid references public.activities (id) on delete set null,
  resource_id uuid references public.resources (id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
create index budget_items_project_idx on public.budget_items (project_id);

-- Modelos de planejamento pertencem ao usuário e podem ser aplicados em qualquer livro
create table public.plan_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name text not null,
  description text,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index plan_templates_owner_idx on public.plan_templates (owner_id);

-- ---------------------------------------------------------------------------
-- Manuscrito
-- ---------------------------------------------------------------------------
create table public.manuscripts (
  project_id uuid primary key references public.projects (id) on delete cascade,
  source text not null default 'upload' check (source in ('upload', 'google_docs')),
  google_doc_url text,
  current_version_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.manuscript_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  version_number integer not null,
  storage_path text,
  file_name text,
  file_type text,
  file_size bigint,
  word_count integer not null default 0,
  char_count integer not null default 0,
  char_count_no_spaces integer not null default 0,
  page_count integer,
  page_count_is_estimate boolean not null default true,
  chapter_count integer,
  chapters jsonb not null default '[]'::jsonb,
  notes text,
  uploaded_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (project_id, version_number)
);
create index manuscript_versions_project_idx on public.manuscript_versions (project_id, created_at);

alter table public.manuscripts
  add constraint manuscripts_current_version_fk
  foreign key (current_version_id) references public.manuscript_versions (id) on delete set null;

create table public.writing_goals (
  project_id uuid primary key references public.projects (id) on delete cascade,
  total_words integer check (total_words >= 0),
  daily_words integer check (daily_words >= 0),
  weekly_words integer check (weekly_words >= 0),
  monthly_words integer check (monthly_words >= 0),
  words_per_chapter integer check (words_per_chapter >= 0),
  start_date date,
  deadline date,
  words_per_page integer not null default 250 check (words_per_page > 0),
  updated_at timestamptz not null default now()
);

create table public.narrative_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('capitulo', 'cena', 'personagem', 'local', 'universo', 'observacao', 'pendencia')),
  parent_id uuid references public.narrative_items (id) on delete set null,
  title text not null,
  content text,
  status text not null default 'aberto' check (status in ('aberto', 'em_andamento', 'resolvido')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index narrative_items_project_idx on public.narrative_items (project_id, kind);
create trigger narrative_items_touch before update on public.narrative_items
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Assistente de IA e histórico
-- ---------------------------------------------------------------------------
create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index ai_messages_project_idx on public.ai_messages (project_id, created_at);

-- Propostas de mudança (do planejamento assistido ou da IA) aguardando aprovação
create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  origin text not null check (origin in ('regras', 'ia')),
  kind text not null,
  title text not null,
  rationale text,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pendente' check (status in ('pendente', 'aceita', 'recusada')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index suggestions_project_idx on public.suggestions (project_id, status);

create table public.project_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null default auth.uid(),
  kind text not null,
  summary text not null,
  created_at timestamptz not null default now()
);
create index project_events_project_idx on public.project_events (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.literary_references enable row level security;
alter table public.moodboard_items enable row level security;
alter table public.phases enable row level security;
alter table public.people enable row level security;
alter table public.resources enable row level security;
alter table public.activities enable row level security;
alter table public.activity_dependencies enable row level security;
alter table public.budget_items enable row level security;
alter table public.plan_templates enable row level security;
alter table public.manuscripts enable row level security;
alter table public.manuscript_versions enable row level security;
alter table public.writing_goals enable row level security;
alter table public.narrative_items enable row level security;
alter table public.ai_messages enable row level security;
alter table public.suggestions enable row level security;
alter table public.project_events enable row level security;

create policy "perfil próprio: ler" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "perfil próprio: editar" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "projetos: membros leem" on public.projects
  for select to authenticated using (public.is_project_member(id) or owner_id = (select auth.uid()));
create policy "projetos: usuário cria os seus" on public.projects
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "projetos: editores alteram" on public.projects
  for update to authenticated using (public.can_edit_project(id)) with check (public.can_edit_project(id));
create policy "projetos: dono exclui" on public.projects
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "membros: membros leem" on public.project_members
  for select to authenticated using (public.is_project_member(project_id));

create policy "modelos: dono" on public.plan_templates
  for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Tabelas filhas: leitura para membros, escrita para editores
do $$
declare t text;
begin
  foreach t in array array[
    'literary_references', 'moodboard_items', 'phases', 'people', 'resources',
    'activities', 'activity_dependencies', 'budget_items', 'manuscripts',
    'manuscript_versions', 'writing_goals', 'narrative_items', 'ai_messages',
    'suggestions', 'project_events'
  ] loop
    execute format(
      'create policy "membros leem" on public.%I for select to authenticated using (public.is_project_member(project_id))', t);
    execute format(
      'create policy "editores inserem" on public.%I for insert to authenticated with check (public.can_edit_project(project_id))', t);
    execute format(
      'create policy "editores alteram" on public.%I for update to authenticated using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id))', t);
    execute format(
      'create policy "editores excluem" on public.%I for delete to authenticated using (public.can_edit_project(project_id))', t);
  end loop;
end $$;

-- Histórico de versões do manuscrito não é apagado nem reescrito pela interface
drop policy "editores alteram" on public.manuscript_versions;
create policy "editores anotam versões" on public.manuscript_versions
  for update to authenticated using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

-- ---------------------------------------------------------------------------
-- Storage: arquivos privados, organizados por <project_id>/...
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('moodboard', 'moodboard', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('manuscripts', 'manuscripts', false, 26214400, array[
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain', 'text/markdown', 'application/octet-stream'])
on conflict (id) do nothing;

create policy "arquivos: membros leem" on storage.objects
  for select to authenticated
  using (bucket_id in ('moodboard', 'manuscripts')
         and public.is_project_member(((storage.foldername(name))[1])::uuid));
create policy "arquivos: editores enviam" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('moodboard', 'manuscripts')
              and public.can_edit_project(((storage.foldername(name))[1])::uuid));
create policy "arquivos: editores removem moodboard" on storage.objects
  for delete to authenticated
  using (bucket_id = 'moodboard'
         and public.can_edit_project(((storage.foldername(name))[1])::uuid));
