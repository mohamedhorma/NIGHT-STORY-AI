-- ════════════════════════════════════════════════════════════════════
-- API privileges for the Supabase Data API.
-- Recent Supabase projects no longer auto-grant new tables to the
-- anon / authenticated roles. Row Level Security (0001) still decides
-- WHICH rows each user sees; these grants only allow the API to reach
-- the tables at all. Safe to run several times.
-- ════════════════════════════════════════════════════════════════════

grant usage on schema public to anon, authenticated;

-- Visitors (anon) can read; RLS limits them to public teams / approved content.
grant select on all tables in schema public to anon;
-- Signed-in users can read and write; RLS limits them to their own team.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- Re-apply the column restrictions on teams (the grants above reopened them):
-- invite_code stays hidden, and only safe columns are editable.
revoke select, insert, update on public.teams from anon, authenticated;
grant select (id, name, slug, description, logo_url, event_name, started_at, is_public, is_demo, owner_id, created_at)
  on public.teams to anon, authenticated;
grant update (name, description, logo_url, event_name, started_at, is_public) on public.teams to authenticated;

-- Internal tables: no direct access for visitors.
revoke all on public.ai_requests from anon;
revoke all on public.notifications from anon;
revoke all on public.automation_settings from anon;

-- Make PostgREST pick up the change immediately.
notify pgrst, 'reload schema';
