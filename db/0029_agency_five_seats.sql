-- Lockcopy — 0029 Agency plan includes up to 5 users (was 3).
-- Run once in the Supabase SQL editor. Safe to re-run.
update public.plan_limits set users_limit = 5 where plan = 'agency';
