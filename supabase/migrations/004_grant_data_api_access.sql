-- Explicit Data API grants required from Supabase Oct 30 2026 onwards.
-- Without these, new tables and post-db-reset schemas return "permission denied"
-- from supabase-js / PostgREST / GraphQL.

-- match_summaries: anonymous read + insert (no auth required in this app)
GRANT SELECT, INSERT ON public.match_summaries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.match_summaries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.match_summaries TO service_role;

-- players / matches / legs / leg_stats (normalized schema from 001)
GRANT SELECT, INSERT ON public.players   TO anon;
GRANT SELECT, INSERT ON public.matches   TO anon;
GRANT SELECT, INSERT ON public.legs      TO anon;
GRANT SELECT, INSERT ON public.leg_stats TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.players   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.matches   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.legs      TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leg_stats TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.players   TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.matches   TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.legs      TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leg_stats TO service_role;

-- Views: read-only for all roles
GRANT SELECT ON public.career_stats         TO anon, authenticated, service_role;
GRANT SELECT ON public.player_career_stats  TO anon, authenticated, service_role;
