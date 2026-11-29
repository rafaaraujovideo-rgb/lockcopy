-- 0023: opening the app only sends the signed-in agency's own queued emails.
-- The global claim_notifications stays for the secret-protected cron worker.
create or replace function public.claim_org_notifications(_orgs uuid[], _batch integer default 5)
returns setof public.notifications
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  r public.notifications;
begin
  for r in
    select * from public.notifications
    where status = 'queued' and scheduled_for <= now() and org_id = any(_orgs)
    order by scheduled_for
    limit _batch
    for update skip locked
  loop
    update public.notifications
    set status = 'processing', attempts = attempts + 1, last_error = null
    where id = r.id;
    r.status := 'processing';
    r.attempts := r.attempts + 1;
    return next r;
  end loop;
  return;
end;
$$;

revoke execute on function public.claim_org_notifications(uuid[], integer) from public, anon, authenticated;
grant execute on function public.claim_org_notifications(uuid[], integer) to service_role;

revoke execute on function public.claim_notifications(integer) from public, anon, authenticated;
grant execute on function public.claim_notifications(integer) to service_role;
