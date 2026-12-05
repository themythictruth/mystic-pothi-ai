create table if not exists public.google_tokens (
  id text primary key default 'owner',
  refresh_token text not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.videos (
  video_id text primary key,
  title text not null default '',
  description text not null default '',
  tags jsonb not null default '[]'::jsonb,
  category_id text not null default '22',
  published_at timestamptz,
  thumbnail_url text,
  duration text,
  updated_at timestamptz not null default now()
);
create table if not exists public.daily_metrics (
  id bigint generated always as identity primary key,
  video_id text not null references public.videos(video_id) on delete cascade,
  day date not null,
  views bigint not null default 0,
  watch_minutes numeric not null default 0,
  likes bigint not null default 0,
  comments bigint not null default 0,
  unique(video_id, day)
);
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  video_id text not null references public.videos(video_id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected','published','failed')),
  proposed_title text,
  proposed_description text,
  proposed_tags jsonb,
  rationale text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  published_at timestamptz
);
-- Keep RLS enabled. This starter uses the service-role key only in server routes.
alter table public.google_tokens enable row level security;
alter table public.videos enable row level security;
alter table public.daily_metrics enable row level security;
alter table public.proposals enable row level security;
