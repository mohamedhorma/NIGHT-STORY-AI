-- ════════════════════════════════════════════════════════════════════
-- NIGHT STORY AI — Supabase / PostgreSQL schema
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Idempotent where practical. Private vs public data is enforced by RLS.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── Enums ──────────────────────────────────────────────────────────
do $$ begin
  create type activity_category as enum (
    'idea','task_done','feature','bug_found','bug_fixed','difficulty',
    'tech_decision','design_change','victory','fun_moment','milestone'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type member_role as enum ('owner','admin','member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type content_status as enum ('draft','approved','published','rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type social_platform as enum ('instagram','tiktok','linkedin','x');
exception when duplicate_object then null; end $$;

do $$ begin
  create type target_type as enum ('activity','story','post','video');
exception when duplicate_object then null; end $$;

-- ─── users (public profile mirroring auth.users) ────────────────────
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Night owl',
  avatar_url text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── teams ──────────────────────────────────────────────────────────
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  description text,
  logo_url text,
  event_name text default 'Nuit de l''Info',
  started_at timestamptz not null default now(),
  is_public boolean not null default true,
  is_demo boolean not null default false,
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  owner_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  display_name text not null,
  role member_role not null default 'member',
  job_title text,
  responsibilities text,
  avatar_url text,
  created_at timestamptz not null default now(),
  unique (team_id, user_id)
);
create index if not exists team_members_user_idx on public.team_members(user_id);
create index if not exists team_members_team_idx on public.team_members(team_id);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null,
  description text,
  objectives text[] not null default '{}',
  repo_url text,
  demo_url text,
  progress int not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now()
);
create index if not exists projects_team_idx on public.projects(team_id);

-- ─── Security helpers (security definer → no RLS recursion) ─────────
create or replace function public.is_team_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = t and user_id = auth.uid());
$$;

create or replace function public.is_team_admin(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = t and user_id = auth.uid() and role in ('owner','admin'));
$$;

create or replace function public.is_team_public(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_public from teams where id = t), false);
$$;

-- ─── activities (the live log) ──────────────────────────────────────
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  author_member_id uuid references public.team_members(id) on delete set null,
  created_by uuid references public.users(id) on delete set null,
  title text not null check (char_length(title) between 2 and 140),
  description text check (char_length(description) <= 4000),
  category activity_category not null,
  importance smallint not null default 2 check (importance between 1 and 4),
  occurred_at timestamptz not null default now(),
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists activities_team_time_idx on public.activities(team_id, occurred_at desc);
create index if not exists activities_public_idx on public.activities(is_public, occurred_at desc);

create table if not exists public.activity_media (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  storage_path text not null unique,
  media_type text not null check (media_type in ('image','video')),
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);
create index if not exists activity_media_activity_idx on public.activity_media(activity_id);

-- ─── AI output ──────────────────────────────────────────────────────
create table if not exists public.ai_stories (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  kind text not null check (kind in ('progress_summary','chronicle','anecdotes','problem_solving','features','highlights','full_narrative','event_story')),
  style text not null,
  title text not null,
  content text not null,
  activity_ids uuid[] not null default '{}',
  input_hash text not null,
  model text,
  status content_status not null default 'draft',
  is_public boolean not null default false,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (team_id, input_hash)
);
create index if not exists ai_stories_team_idx on public.ai_stories(team_id, created_at desc);

create table if not exists public.generated_posts (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  story_id uuid references public.ai_stories(id) on delete set null,
  platform social_platform not null,
  format text not null,
  title text not null,
  description text,
  body text not null,
  hashtags text[] not null default '{}',
  cta text,
  visual jsonb not null default '{}',
  activity_ids uuid[] not null default '{}',
  input_hash text not null,
  status content_status not null default 'draft',
  is_public boolean not null default false,
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (team_id, input_hash)
);
create index if not exists generated_posts_team_idx on public.generated_posts(team_id, created_at desc);

create table if not exists public.generated_videos (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  title text not null,
  aspect text not null check (aspect in ('9:16','1:1','16:9')),
  scenes jsonb not null default '[]',
  activity_ids uuid[] not null default '{}',
  music_track text,
  voiceover_path text,
  storage_path text,
  duration_seconds numeric,
  status content_status not null default 'draft',
  is_public boolean not null default false,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists generated_videos_team_idx on public.generated_videos(team_id, created_at desc);

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete cascade, -- null = global template
  name text not null,
  kind text not null check (kind in ('post','video')),
  config jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Cost guard + duplicate-generation guard.
create table if not exists public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  kind text not null,
  input_hash text not null,
  status text not null default 'pending' check (status in ('pending','done','error')),
  error text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists ai_requests_inflight_uniq on public.ai_requests(team_id, input_hash) where status = 'pending';
create index if not exists ai_requests_team_time_idx on public.ai_requests(team_id, created_at desc);

-- ─── Community ──────────────────────────────────────────────────────
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  target_type target_type not null,
  target_id uuid not null,
  user_id uuid not null references public.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists comments_target_idx on public.comments(target_type, target_id, created_at);

create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  target_type target_type not null,
  target_id uuid not null,
  user_id uuid not null references public.users(id) on delete cascade,
  emoji text not null check (emoji in ('like','fire','clap','rocket','laugh')),
  created_at timestamptz not null default now(),
  unique (target_type, target_id, user_id, emoji)
);
create index if not exists reactions_target_idx on public.reactions(target_type, target_id);

-- ─── Automation + notifications ─────────────────────────────────────
create table if not exists public.automation_settings (
  team_id uuid primary key references public.teams(id) on delete cascade,
  auto_event_story boolean not null default true,
  auto_summary boolean not null default false,
  summary_interval_minutes int not null default 120 check (summary_interval_minutes between 30 and 1440),
  watched_categories activity_category[] not null default '{bug_fixed,feature,victory,fun_moment,milestone}',
  min_importance smallint not null default 3 check (min_importance between 1 and 4),
  default_style text not null default 'cinematic',
  formats social_platform[] not null default '{instagram,linkedin,x}',
  notify_new_activity boolean not null default true,
  notify_ai_ready boolean not null default true,
  notify_comments boolean not null default true,
  last_summary_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  team_id uuid references public.teams(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

-- ════════════════════════════════════════════════════════════════════
-- RPCs
-- ════════════════════════════════════════════════════════════════════

-- Create a team atomically (team + owner membership + project + settings).
create or replace function public.create_team(
  p_name text, p_slug text, p_description text, p_project_name text,
  p_project_description text, p_objectives text[], p_job_title text
) returns uuid language plpgsql security definer set search_path = public as $$
declare t uuid; me public.users;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into me from users where id = auth.uid();
  insert into teams (name, slug, description, owner_id)
    values (p_name, p_slug, p_description, auth.uid()) returning id into t;
  insert into team_members (team_id, user_id, display_name, role, job_title)
    values (t, auth.uid(), coalesce(me.display_name, 'Owner'), 'owner', p_job_title);
  insert into projects (team_id, name, description, objectives)
    values (t, coalesce(nullif(p_project_name, ''), p_name), p_project_description, coalesce(p_objectives, '{}'));
  insert into automation_settings (team_id) values (t);
  insert into activities (team_id, project_id, author_member_id, created_by, title, description, category, importance)
    select t, p.id, m.id, auth.uid(), 'The story begins', 'Team ' || p_name || ' was created on NIGHT STORY AI.', 'milestone', 3
    from projects p, team_members m where p.team_id = t and m.team_id = t limit 1;
  return t;
end $$;

-- Join a team with its invite code.
create or replace function public.join_team(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid; me public.users;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select id into t from teams where invite_code = lower(trim(p_code));
  if t is null then raise exception 'invalid invite code'; end if;
  select * into me from users where id = auth.uid();
  insert into team_members (team_id, user_id, display_name, role)
    values (t, auth.uid(), coalesce(me.display_name, 'Member'), 'member')
    on conflict (team_id, user_id) do nothing;
  return t;
end $$;

-- Aggregated real stats for the landing page (demo data excluded).
create or replace function public.public_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'teams', (select count(*) from teams where not is_demo),
    'activities', (select count(*) from activities a join teams t on t.id = a.team_id where not t.is_demo),
    'posts', (select count(*) from generated_posts p join teams t on t.id = p.team_id where not t.is_demo),
    'videos', (select count(*) from generated_videos v join teams t on t.id = v.team_id where not t.is_demo),
    'bugs_fixed', (select count(*) from activities a join teams t on t.id = a.team_id where not t.is_demo and a.category = 'bug_fixed')
  );
$$;

-- ════════════════════════════════════════════════════════════════════
-- Notification triggers
-- ════════════════════════════════════════════════════════════════════
create or replace function public.notify_on_activity() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, team_id, type, title, body, link)
  select m.user_id, new.team_id, 'activity', 'New event: ' || new.title, new.category::text,
         '/dashboard/timeline/' || new.id
  from team_members m
  join automation_settings s on s.team_id = new.team_id and s.notify_new_activity
  where m.team_id = new.team_id and m.user_id is not null
    and m.user_id is distinct from new.created_by;
  return new;
end $$;
drop trigger if exists activity_notify on public.activities;
create trigger activity_notify after insert on public.activities
  for each row execute function public.notify_on_activity();

create or replace function public.notify_on_comment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, team_id, type, title, body, link)
  select m.user_id, new.team_id, 'comment', 'New comment on your story', left(new.body, 140), '/dashboard/community'
  from team_members m
  join automation_settings s on s.team_id = new.team_id and s.notify_comments
  where m.team_id = new.team_id and m.user_id is not null and m.user_id <> new.user_id;
  return new;
end $$;
drop trigger if exists comment_notify on public.comments;
create trigger comment_notify after insert on public.comments
  for each row execute function public.notify_on_comment();

-- ════════════════════════════════════════════════════════════════════
-- Row Level Security
-- ════════════════════════════════════════════════════════════════════
alter table public.users enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.projects enable row level security;
alter table public.activities enable row level security;
alter table public.activity_media enable row level security;
alter table public.ai_stories enable row level security;
alter table public.generated_posts enable row level security;
alter table public.generated_videos enable row level security;
alter table public.templates enable row level security;
alter table public.ai_requests enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.automation_settings enable row level security;
alter table public.notifications enable row level security;

-- users
drop policy if exists users_read on public.users;
create policy users_read on public.users for select using (true);
drop policy if exists users_update_self on public.users;
create policy users_update_self on public.users for update using (id = auth.uid()) with check (id = auth.uid());

-- teams (insert happens through create_team RPC)
drop policy if exists teams_read on public.teams;
create policy teams_read on public.teams for select using (is_public or public.is_team_member(id));
drop policy if exists teams_update on public.teams;
create policy teams_update on public.teams for update using (public.is_team_admin(id)) with check (public.is_team_admin(id));
drop policy if exists teams_delete on public.teams;
create policy teams_delete on public.teams for delete using (owner_id = auth.uid());

-- invite_code must not leak to non-members: hide the column from anon/authenticated
-- and expose it through a member-only function instead.
revoke select on public.teams from anon, authenticated;
grant select (id, name, slug, description, logo_url, event_name, started_at, is_public, is_demo, owner_id, created_at)
  on public.teams to anon, authenticated;
revoke insert, update on public.teams from anon, authenticated;
grant update (name, description, logo_url, event_name, started_at, is_public) on public.teams to authenticated;
create or replace function public.team_invite_code(t uuid) returns text
language sql stable security definer set search_path = public as $$
  select invite_code from teams where id = t and public.is_team_admin(t);
$$;

-- team_members
drop policy if exists members_read on public.team_members;
create policy members_read on public.team_members for select using (public.is_team_public(team_id) or public.is_team_member(team_id));
drop policy if exists members_write on public.team_members;
create policy members_write on public.team_members for insert with check (public.is_team_admin(team_id));
drop policy if exists members_update on public.team_members;
create policy members_update on public.team_members for update
  using (public.is_team_admin(team_id) or user_id = auth.uid())
  with check (public.is_team_admin(team_id) or (user_id = auth.uid() and role <> 'owner'));
drop policy if exists members_delete on public.team_members;
create policy members_delete on public.team_members for delete using (public.is_team_admin(team_id) and role <> 'owner');

-- projects
drop policy if exists projects_read on public.projects;
create policy projects_read on public.projects for select using (public.is_team_public(team_id) or public.is_team_member(team_id));
drop policy if exists projects_write on public.projects;
create policy projects_write on public.projects for all using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));

-- activities
drop policy if exists activities_read on public.activities;
create policy activities_read on public.activities for select
  using (public.is_team_member(team_id) or (is_public and public.is_team_public(team_id)));
drop policy if exists activities_insert on public.activities;
create policy activities_insert on public.activities for insert
  with check (public.is_team_member(team_id) and created_by = auth.uid());
drop policy if exists activities_update on public.activities;
create policy activities_update on public.activities for update
  using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));
drop policy if exists activities_delete on public.activities;
create policy activities_delete on public.activities for delete
  using (created_by = auth.uid() or public.is_team_admin(team_id));

-- activity_media
drop policy if exists media_read on public.activity_media;
create policy media_read on public.activity_media for select using (
  public.is_team_member(team_id) or exists (
    select 1 from activities a where a.id = activity_id and a.is_public and public.is_team_public(a.team_id)));
drop policy if exists media_write on public.activity_media;
create policy media_write on public.activity_media for all using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));

-- AI output: private drafts, public only once approved + flagged public
drop policy if exists stories_read on public.ai_stories;
create policy stories_read on public.ai_stories for select using (
  public.is_team_member(team_id) or (is_public and status in ('approved','published') and public.is_team_public(team_id)));
drop policy if exists stories_write on public.ai_stories;
create policy stories_write on public.ai_stories for all using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));

drop policy if exists posts_read on public.generated_posts;
create policy posts_read on public.generated_posts for select using (
  public.is_team_member(team_id) or (is_public and status in ('approved','published') and public.is_team_public(team_id)));
drop policy if exists posts_write on public.generated_posts;
create policy posts_write on public.generated_posts for all using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));

drop policy if exists videos_read on public.generated_videos;
create policy videos_read on public.generated_videos for select using (
  public.is_team_member(team_id) or (is_public and status in ('approved','published') and public.is_team_public(team_id)));
drop policy if exists videos_write on public.generated_videos;
create policy videos_write on public.generated_videos for all using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));

drop policy if exists templates_read on public.templates;
create policy templates_read on public.templates for select using (team_id is null or public.is_team_member(team_id));
drop policy if exists templates_write on public.templates;
create policy templates_write on public.templates for all using (team_id is not null and public.is_team_member(team_id))
  with check (team_id is not null and public.is_team_member(team_id));

drop policy if exists ai_requests_rw on public.ai_requests;
create policy ai_requests_rw on public.ai_requests for all using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));

-- comments / reactions: anyone can read on public teams; signed-in users can write on public teams
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select using (public.is_team_public(team_id) or public.is_team_member(team_id));
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert with check (
  user_id = auth.uid() and (public.is_team_public(team_id) or public.is_team_member(team_id)));
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete using (user_id = auth.uid() or public.is_team_admin(team_id));

drop policy if exists reactions_read on public.reactions;
create policy reactions_read on public.reactions for select using (public.is_team_public(team_id) or public.is_team_member(team_id));
drop policy if exists reactions_insert on public.reactions;
create policy reactions_insert on public.reactions for insert with check (
  user_id = auth.uid() and (public.is_team_public(team_id) or public.is_team_member(team_id)));
drop policy if exists reactions_delete on public.reactions;
create policy reactions_delete on public.reactions for delete using (user_id = auth.uid());

drop policy if exists automation_read on public.automation_settings;
create policy automation_read on public.automation_settings for select using (public.is_team_member(team_id));
drop policy if exists automation_write on public.automation_settings;
create policy automation_write on public.automation_settings for update using (public.is_team_member(team_id)) with check (public.is_team_member(team_id));

drop policy if exists notifications_own on public.notifications;
create policy notifications_own on public.notifications for select using (user_id = auth.uid());
drop policy if exists notifications_insert_team on public.notifications;
create policy notifications_insert_team on public.notifications for insert with check (
  team_id is not null and public.is_team_member(team_id)
  and exists (select 1 from public.team_members m where m.team_id = notifications.team_id and m.user_id = notifications.user_id));
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ════════════════════════════════════════════════════════════════════
-- Storage: private bucket "media", objects stored as <team_id>/<...>
-- ════════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', false, 104857600)
on conflict (id) do nothing;

drop policy if exists media_obj_read on storage.objects;
create policy media_obj_read on storage.objects for select using (
  bucket_id = 'media' and (
    public.is_team_member(((storage.foldername(name))[1])::uuid)
    or exists (select 1 from public.activity_media am join public.activities a on a.id = am.activity_id
               where am.storage_path = name and a.is_public and public.is_team_public(a.team_id))
    or exists (select 1 from public.teams t where t.logo_url = name and t.is_public)
    or exists (select 1 from public.generated_videos v
               where v.storage_path = name and v.is_public and v.status in ('approved','published') and public.is_team_public(v.team_id))
  ));
drop policy if exists media_obj_insert on storage.objects;
create policy media_obj_insert on storage.objects for insert with check (
  bucket_id = 'media' and public.is_team_member(((storage.foldername(name))[1])::uuid));
drop policy if exists media_obj_delete on storage.objects;
create policy media_obj_delete on storage.objects for delete using (
  bucket_id = 'media' and public.is_team_member(((storage.foldername(name))[1])::uuid));

-- ─── Realtime: live timeline + notifications ────────────────────────
do $$ begin
  alter publication supabase_realtime add table public.activities;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when others then null; end $$;

-- ─── Global templates ───────────────────────────────────────────────
insert into public.templates (team_id, name, kind, config)
select null, v.name, v.kind, v.config::jsonb from (values
  ('Aurora', 'post', '{"from":"#7c3aed","to":"#06b6d4","text":"#ffffff","font":"display"}'),
  ('Midnight', 'post', '{"from":"#020617","to":"#1e3a8a","text":"#e0f2fe","font":"mono"}'),
  ('Neon Bug', 'post', '{"from":"#be185d","to":"#7c3aed","text":"#fdf4ff","font":"display"}'),
  ('Cinematic', 'video', '{"from":"#000000","to":"#312e81","accent":"#22d3ee"}')
) as v(name, kind, config)
where not exists (select 1 from public.templates where team_id is null);
