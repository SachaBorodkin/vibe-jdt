-- Rapport de projet : schéma Supabase (installation neuve)
-- À coller dans Supabase > SQL Editor > Run.
-- Peut cohabiter avec le schéma du journal de travail : les tables sont préfixées « rapport ».

create table if not exists public.rapports (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title          text not null default 'Nouveau rapport',
  author         text,
  classe         text,
  lieu           text,
  duree          text,
  chef_projet    text,
  mandant        text,
  image          text,                     -- URL de l'image originale de la page de garde
  start_date     date,                     -- début de la période du projet
  end_date       date,                     -- fin de la période du projet
  github_repo    text,                     -- dépôt GitHub cible du commit (propriétaire/dépôt)
  github_branch  text not null default 'main',
  content        text not null default '',  -- LE document : Markdown
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.rapport_versions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rapport_id  uuid not null references public.rapports(id) on delete cascade,
  content     text not null default '',    -- instantané du fichier Markdown
  note        text,
  created_at  timestamptz not null default now()
);

create index if not exists rapports_user_idx on public.rapports(user_id, updated_at desc);
create index if not exists rapport_versions_rapport_idx on public.rapport_versions(rapport_id, created_at desc);

-- Row Level Security : chaque utilisateur ne voit que ses rapports.
alter table public.rapports enable row level security;
alter table public.rapport_versions enable row level security;

drop policy if exists "rapports: own rows" on public.rapports;
create policy "rapports: own rows" on public.rapports
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "rapport_versions: own rows" on public.rapport_versions;
create policy "rapport_versions: own rows" on public.rapport_versions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
