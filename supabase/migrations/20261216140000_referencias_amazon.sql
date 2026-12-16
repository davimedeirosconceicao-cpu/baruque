-- Referências importadas por link da Amazon: preço informado pelo autor e
-- origem 'amazon' (os dados bibliográficos vêm de catálogos públicos pelo ISBN).
alter table public.literary_references
  add column price numeric(10, 2) check (price is null or price >= 0);

alter table public.literary_references drop constraint literary_references_source_check;
alter table public.literary_references
  add constraint literary_references_source_check
  check (source in ('manual', 'google_books', 'open_library', 'amazon'));
