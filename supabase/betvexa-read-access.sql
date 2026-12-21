-- BetVexa read access to the football data tables in this project.
-- Run once in the Supabase dashboard: SQL Editor > New query > paste > Run.
--
-- What it does: lets the public (anon) key READ only these six tables: fixtures, teams, team_badges,
-- competitions, seasons and match_results. Nothing else is opened: predictions, picks, user profiles,
-- notifications and every internal table stay locked. The key can read, never write.
-- These tables hold public football facts (who plays whom, scores, club crests).

do $$
declare t text;
begin
  foreach t in array array['fixtures', 'teams', 'team_badges', 'competitions', 'seasons', 'match_results']
  loop
    execute format('grant select on public.%I to anon', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists betvexa_public_read on public.%I', t);
    execute format('create policy betvexa_public_read on public.%I for select to anon using (true)', t);
  end loop;
end $$;

-- Check (should return rows, not an error), run as the anon role:
--   set role anon; select count(*) from public.fixtures; reset role;

-- To undo everything later:
-- do $$ declare t text; begin
--   foreach t in array array['fixtures','teams','team_badges','competitions','seasons','match_results'] loop
--     execute format('drop policy if exists betvexa_public_read on public.%I', t);
--     execute format('revoke select on public.%I from anon', t);
--   end loop; end $$;
