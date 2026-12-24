-- Free tools: anonymous daily usage counters and feedback sent without an account.
-- Only the server (service role) reaches these objects; the browser has no access.
-- No file content, file names or IP addresses are stored. Safe to run more than once.

create table if not exists public.tool_usage (
  day date not null,
  tool text not null check (tool ~ '^[a-z0-9-]{1,40}$'),
  event text not null check (event ~ '^[a-z_]{1,40}$'),
  count bigint not null default 0 check (count >= 0),
  primary key (day, tool, event)
);
revoke all on public.tool_usage from anon, authenticated;
grant all on public.tool_usage to service_role;
alter table public.tool_usage enable row level security;

create table if not exists public.tool_feedback (
  id uuid primary key default gen_random_uuid(),
  tool text not null check (tool ~ '^[a-z0-9-]{1,40}$'),
  kind text not null check (kind in ('idea','problem','question')),
  message text not null check (char_length(message) between 3 and 2000),
  email text check (email is null or char_length(email) between 3 and 255),
  -- Keyed one-way hash of the sender's connection for the day; used only to limit spam.
  sender_hash text not null check (char_length(sender_hash) between 8 and 64),
  created_at timestamptz not null default now()
);
create index if not exists tool_feedback_created_idx on public.tool_feedback (created_at desc);
create index if not exists tool_feedback_sender_idx on public.tool_feedback (sender_hash, created_at desc);
revoke all on public.tool_feedback from anon, authenticated;
grant all on public.tool_feedback to service_role;
alter table public.tool_feedback enable row level security;

-- Adds one to today's counter (UTC) for a tool and an event.
create or replace function public.track_tool_event(_tool text, _event text)
returns void language sql set search_path = public as $$
  insert into public.tool_usage (day, tool, event, count)
  values ((now() at time zone 'utc')::date, _tool, _event, 1)
  on conflict (day, tool, event) do update set count = public.tool_usage.count + 1;
$$;

-- Saves one message unless the sender (3 per hour) or the whole site (200 per day) is over the limit.
-- Returns 'ok' or 'limited'.
create or replace function public.submit_tool_feedback(_tool text, _kind text, _message text, _email text, _sender text)
returns text language plpgsql set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('tool_feedback'));
  if (select count(*) from public.tool_feedback where sender_hash = _sender and created_at > now() - interval '1 hour') >= 3 then
    return 'limited';
  end if;
  if (select count(*) from public.tool_feedback where created_at > now() - interval '1 day') >= 200 then
    return 'limited';
  end if;
  insert into public.tool_feedback (tool, kind, message, email, sender_hash)
  values (_tool, _kind, btrim(_message), nullif(btrim(coalesce(_email, '')), ''), _sender);
  return 'ok';
end;
$$;

revoke all on function public.track_tool_event(text, text) from public, anon, authenticated;
revoke all on function public.submit_tool_feedback(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.track_tool_event(text, text) to service_role;
grant execute on function public.submit_tool_feedback(text, text, text, text, text) to service_role;
