-- =====================================================================
-- Lockcopy — 0024 Trial uses the Agency plan
-- New agencies get 14 days on Agency (50 active requests, 3 users),
-- matching the landing page. Safe to run more than once.
-- =====================================================================

begin;

create or replace function public.start_trial_on_create()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  new.plan := 'agency';
  new.subscription_status := 'trialing';
  new.trial_ends_at := now() + make_interval(days => coalesce((select trial_days from public.plan_limits where plan = 'agency'), 14));
  new.stripe_customer_id := null;
  new.stripe_subscription_id := null;
  new.current_period_ends_at := null;
  new.grace_period_ends_at := null;
  return new;
end;
$$;

-- Agencies still in a card-less trial move to Agency for the rest of it.
update public.organizations
set plan = 'agency'
where subscription_status = 'trialing'
  and stripe_subscription_id is null
  and plan = 'solo';

commit;
