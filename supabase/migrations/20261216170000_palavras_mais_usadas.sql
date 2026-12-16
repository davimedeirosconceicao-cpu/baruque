-- Palavras mais usadas em cada versão do manuscrito (calculadas ao ler o arquivo).
alter table public.manuscript_versions
  add column top_words jsonb;
