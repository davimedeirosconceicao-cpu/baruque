import type { Audience } from "./audiences";
import type {
  ActivityStatus,
  BudgetCategory,
  MeasureUnit,
  MoodCategory,
  NarrativeKind,
  PersonRole,
  Priority,
  ProjectStage,
  ReferenceKind,
  ResourceKind,
  StoryEventKind,
} from "./domain";

export type VisualIdentity = {
  palette?: string[];
  atmosphere?: string;
  scenarios?: string;
  architecture?: string;
  clothing?: string;
  symbols?: string;
  art_style?: string;
  aesthetic_refs?: string;
  pinterest_urls?: string[];
};

export type Project = {
  id: string;
  owner_id: string;
  title: string;
  subtitle: string | null;
  author_name: string | null;
  series: string | null;
  genre: string | null;
  subgenre: string | null;
  bibliographic_class: string | null;
  target_audience: string | null;
  age_range: string | null;
  audiences: Audience[];
  language: string | null;
  intended_format: string | null;
  measure_unit: MeasureUnit;
  trim_size: string | null;
  est_pages: number | null;
  est_words: number | null;
  est_chars: number | null;
  goal_min: number | null;
  goal_max: number | null;
  premise: string | null;
  synopsis: string | null;
  central_theme: string | null;
  core_message: string | null;
  reader_experience: string | null;
  voice_tone: string | null;
  emotions: string | null;
  atmosphere: string | null;
  current_stage: ProjectStage;
  target_date: string | null;
  weekly_hours: number | null;
  budget_total: number | null;
  available_resources: string | null;
  visual_identity: VisualIdentity;
  story_structure: string | null;
  briefing_step: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type LiteraryReference = {
  id: string;
  project_id: string;
  kind: ReferenceKind;
  title: string;
  creator: string | null;
  year: string | null;
  url: string | null;
  cover_url: string | null;
  isbn: string | null;
  publisher: string | null;
  description: string | null;
  source: "manual" | "google_books" | "open_library" | "amazon";
  price: number | null;
  external_id: string | null;
  notes: string | null;
  created_at: string;
};

export type MoodboardItem = {
  id: string;
  project_id: string;
  kind: "image" | "link" | "note";
  storage_path: string | null;
  url: string | null;
  caption: string | null;
  category: MoodCategory;
  colors: string[];
  position: number;
  created_at: string;
};

export type Phase = { id: string; project_id: string; name: string; position: number };

export type Person = {
  id: string;
  project_id: string;
  name: string;
  role: PersonRole;
  contact: string | null;
  notes: string | null;
};

export type Resource = {
  id: string;
  project_id: string;
  name: string;
  kind: ResourceKind;
  contact: string | null;
  estimated_cost: number | null;
  notes: string | null;
};

export type Activity = {
  id: string;
  project_id: string;
  phase_id: string | null;
  name: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  duration_days: number | null;
  assignee_id: string | null;
  resources_needed: string | null;
  cost_planned: number | null;
  cost_actual: number | null;
  priority: Priority;
  status: ActivityStatus;
  percent_complete: number;
  notes: string | null;
  word_target: number | null;
  position: number;
  created_at: string;
  updated_at: string;
};

export type ActivityDependency = {
  activity_id: string;
  predecessor_id: string;
  project_id: string;
  kind: "sequencial" | "paralela";
};

export type BudgetItem = {
  id: string;
  project_id: string;
  description: string;
  category: BudgetCategory;
  planned: number;
  actual: number;
  responsible_id: string | null;
  activity_id: string | null;
  resource_id: string | null;
  notes: string | null;
};

export type ManuscriptVersion = {
  id: string;
  project_id: string;
  version_number: number;
  storage_path: string | null;
  file_name: string | null;
  file_type: string | null;
  file_size: number | null;
  word_count: number;
  char_count: number;
  char_count_no_spaces: number;
  page_count: number | null;
  page_count_is_estimate: boolean;
  chapter_count: number | null;
  chapters: { title: string; words: number }[];
  /** Ranking de palavras mais usadas; nulo em versões anteriores a esse recurso. */
  top_words?: { word: string; count: number }[] | null;
  notes: string | null;
  created_at: string;
};

export type WritingGoals = {
  project_id: string;
  total_words: number | null;
  daily_words: number | null;
  weekly_words: number | null;
  monthly_words: number | null;
  words_per_chapter: number | null;
  start_date: string | null;
  deadline: string | null;
  words_per_page: number;
};

export type NarrativeItem = {
  id: string;
  project_id: string;
  kind: NarrativeKind;
  parent_id: string | null;
  title: string;
  content: string | null;
  status: "aberto" | "em_andamento" | "resolvido";
  position: number;
  /** Capítulo ainda com algo a decidir (o "?" do autor). */
  is_open: boolean;
  open_question: string | null;
  pov: string | null;
  /** O que está diferente no fim do capítulo. */
  change_note: string | null;
};

export type StoryThread = { id: string; project_id: string; name: string; color: string; position: number };

export type StoryEvent = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  kind: StoryEventKind;
  is_open: boolean;
  open_question: string | null;
  thread_id: string | null;
  beat: string | null;
  story_time: string | null;
  /** Ordem cronológica dentro da história. */
  position: number;
  chapter_id: string | null;
  chapter_position: number;
};

/** `event_id` precisa que `requires_id` venha antes. */
export type StoryEventLink = { event_id: string; requires_id: string };

export type Suggestion = {
  id: string;
  project_id: string;
  origin: "regras" | "ia";
  kind: string;
  title: string;
  rationale: string | null;
  payload: Record<string, unknown>;
  status: "pendente" | "aceita" | "recusada";
  created_at: string;
};
