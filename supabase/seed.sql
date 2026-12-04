-- ════════════════════════════════════════════════════════════════════
-- DEMO DATA — clearly identified.
-- Creates one team flagged is_demo = true, named "[DEMO] Team Nocturne".
-- Demo rows are shown with a DEMO badge in the UI and are EXCLUDED from
-- the landing-page statistics (see public_stats()).
-- Remove with:  delete from public.teams where is_demo;
-- ════════════════════════════════════════════════════════════════════

do $$
declare
  t uuid := '00000000-0000-4000-8000-00000000d3a0';
  p uuid := '00000000-0000-4000-8000-00000000d3a1';
  m1 uuid := '00000000-0000-4000-8000-00000000d3b1';
  m2 uuid := '00000000-0000-4000-8000-00000000d3b2';
  m3 uuid := '00000000-0000-4000-8000-00000000d3b3';
  start timestamptz := date_trunc('day', now()) - interval '4 hours'; -- 20:00 "yesterday"
begin
  if exists (select 1 from public.teams where id = t) then return; end if;

  insert into public.teams (id, name, slug, description, event_name, started_at, is_public, is_demo)
  values (t, '[DEMO] Team Nocturne', 'demo-nocturne',
          'Demonstration team. All content below is sample data to show how NIGHT STORY AI works.',
          'Nuit de l''Info (demo)', start, true, true);

  insert into public.projects (id, team_id, name, description, objectives, progress)
  values (p, t, 'EcoTrack', 'A tiny app that measures the carbon footprint of a website.',
          array['Measure page weight','Explain results simply','Ship a working demo by 8am'], 85);

  insert into public.team_members (id, team_id, display_name, role, job_title, responsibilities) values
    (m1, t, 'Alex (demo)', 'owner', 'Full-stack dev', 'Architecture, backend'),
    (m2, t, 'Sam (demo)', 'admin', 'Designer', 'UI, branding, video'),
    (m3, t, 'Jo (demo)', 'member', 'Frontend dev', 'Components, accessibility');

  insert into public.automation_settings (team_id) values (t);

  insert into public.activities (team_id, project_id, author_member_id, title, description, category, importance, occurred_at) values
    (t, p, m1, 'Kick-off', 'The team meets, reads the CAPCOD challenge and picks a subject.', 'milestone', 3, start),
    (t, p, m2, 'First idea: a carbon meter for websites', 'Sam sketches a gauge that fills up as the page gets heavier.', 'idea', 3, start + interval '30 minutes'),
    (t, p, m1, 'Architecture chosen', 'Next.js + Supabase. A server route will fetch pages and sum their bytes.', 'tech_decision', 3, start + interval '75 minutes'),
    (t, p, m3, 'First prototype online', 'The gauge renders and reads a hard-coded value.', 'feature', 3, start + interval '2 hours'),
    (t, p, m1, 'CORS blocks every fetch', 'Fetching from the browser fails on most sites.', 'bug_found', 4, start + interval '3 hours'),
    (t, p, m2, 'Pizza arrives, keyboard survives', 'A slice lands one centimetre from the laptop. Nobody panics.', 'fun_moment', 1, start + interval '3 hours 30 minutes'),
    (t, p, m1, 'CORS fixed with a server proxy', 'Moved the fetch to a server route; it works on all test sites.', 'bug_fixed', 4, start + interval '4 hours 15 minutes'),
    (t, p, m3, 'Redesign: from gauge to tree', 'Users understood a growing tree better than a gauge.', 'design_change', 3, start + interval '5 hours'),
    (t, p, m3, 'Accessibility pass done', 'Contrast and keyboard navigation checked.', 'task_done', 2, start + interval '6 hours'),
    (t, p, m1, 'Final version deployed', 'EcoTrack is live and the demo runs end to end.', 'victory', 4, start + interval '8 hours');
end $$;
