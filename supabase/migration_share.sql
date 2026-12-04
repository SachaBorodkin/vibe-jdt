-- Journal de travail : partage en lecture seule (lien public pour un professeur)
-- À coller dans Supabase > SQL Editor > Run (une seule fois, après schema.sql)

create table if not exists public.journal_shares (
  token       text primary key,                                  -- jeton aléatoire présent dans l'URL
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id  uuid not null references public.projects(id) on delete cascade,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz                                        -- lien révoqué : plus aucun accès
);

create index if not exists journal_shares_project_idx on public.journal_shares(project_id);

alter table public.journal_shares enable row level security;

create policy "journal_shares: own rows" on public.journal_shares
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Le professeur n'a pas de compte : cette fonction lit le journal d'un projet
-- à partir du seul jeton, en contournant les policies (SECURITY DEFINER), et ne
-- renvoie que les colonnes nécessaires à la consultation.
create or replace function public.public_journal(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with target as (
    select p.id, p.name, p.start_date, p.end_date
    from public.journal_shares s
    join public.projects p on p.id = s.project_id
    where s.token = p_token
      and s.revoked_at is null
  )
  select jsonb_build_object(
    'project', (
      select jsonb_build_object('name', name, 'start_date', start_date, 'end_date', end_date)
      from target
    ),
    'weeks', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', w.id, 'start_date', w.start_date, 'label', w.label)
        order by w.start_date
      )
      from public.weeks w
      where w.project_id = (select id from target)
    ), '[]'::jsonb),
    'entries', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', e.id,
          'week_id', e.week_id,
          'date', e.date,
          'task', e.task,
          'kind', e.kind,
          'status', e.status,
          'minutes', e.minutes,
          'commit_url', e.commit_url,
          'comment', e.comment,
          'outcome', e.outcome,
          'overtime', e.overtime
        )
        order by e.date, e.created_at
      )
      from public.entries e
      join public.weeks w on w.id = e.week_id
      where w.project_id = (select id from target)
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', v.id,
          'week_id', v.week_id,
          'date', v.date,
          'kind', v.kind,
          'description', v.description,
          'minutes_lost', v.minutes_lost
        )
        order by v.date, v.created_at
      )
      from public.events v
      join public.weeks w on w.id = v.week_id
      where w.project_id = (select id from target)
    ), '[]'::jsonb),
    'holidays', coalesce((
      select jsonb_agg(jsonb_build_object('id', h.id, 'date', h.date, 'label', h.label) order by h.date)
      from public.holidays h
      where h.project_id = (select id from target)
    ), '[]'::jsonb)
  );
$$;

-- Seul ce jeton ouvre l'accès : la fonction n'est pas appelable avec un project_id.
revoke all on function public.public_journal(text) from public;
grant execute on function public.public_journal(text) to anon, authenticated;
