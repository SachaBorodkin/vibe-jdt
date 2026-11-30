-- Jours fériés + période du projet
-- À coller dans Supabase > SQL Editor > Run (une seule fois).
-- Idempotent : peut être relancé sans casser les données existantes.

-- Période travaillée du projet (les jours hors période ne sont pas comptés comme manquants).
alter table public.projects add column if not exists start_date date;
alter table public.projects add column if not exists end_date   date;

-- Jours fériés officiels, par projet (un jour = une ligne). Le week-end n'est jamais compté.
create table if not exists public.holidays (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id  uuid not null references public.projects(id) on delete cascade,
  date        date not null,
  label       text,                         -- « Noël », « 1er août », …
  created_at  timestamptz not null default now(),
  unique (project_id, date)
);

create index if not exists holidays_project_idx on public.holidays(project_id);

alter table public.holidays enable row level security;

drop policy if exists "holidays: own rows" on public.holidays;
create policy "holidays: own rows" on public.holidays
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
