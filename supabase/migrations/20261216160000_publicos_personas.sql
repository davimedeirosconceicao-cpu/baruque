-- Públicos do livro como lista de personas (nome, idade, gênero, local,
-- relação com a fé, interesses, formatos de leitura e observações).
-- target_audience e age_range continuam como resumo em texto.
alter table public.projects
  add column if not exists audiences jsonb not null default '[]'::jsonb;

alter table public.projects
  add constraint projects_audiences_is_array check (jsonb_typeof(audiences) = 'array');

-- Dimensão pretendida do livro (ex.: 14x21), usada na estimativa de páginas.
alter table public.projects
  add column if not exists trim_size text;
