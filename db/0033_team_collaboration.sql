-- Run after 0032 has committed. Safe to re-run.
begin;
alter table public.org_invites add column if not exists role public.org_role not null default 'member';
alter table public.org_invites add column if not exists last_sent_at timestamptz;
alter table public.requests add column if not exists assigned_to uuid;
create unique index if not exists org_members_one_user_idx on public.org_members(org_id,user_id);
do $$ begin
  if not exists(select 1 from pg_constraint where conrelid='public.requests'::regclass and conname='requests_assignee_member_fk') then
    alter table public.requests add constraint requests_assignee_member_fk foreign key(org_id,assigned_to)
      references public.org_members(org_id,user_id) on delete set null (assigned_to);
  end if;
end $$;
create index if not exists requests_assignee_idx on public.requests(org_id, assigned_to);
create index if not exists org_invites_pending_idx on public.org_invites(org_id, expires_at) where accepted_at is null;

create or replace function public.can_manage_team(_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.org_members where org_id = _org and user_id = auth.uid() and role::text in ('owner','admin'));
$$;
revoke all on function public.can_manage_team(uuid) from public, anon;
grant execute on function public.can_manage_team(uuid) to authenticated, service_role;

-- All team seats, including live invitations, are serialized per agency.
create or replace function public.guard_team_invite()
returns trigger language plpgsql security definer set search_path = public as $$
declare n bigint; lim bigint;
begin
  perform 1 from public.organizations where id = new.org_id for update;
  if not public.can_manage_team(new.org_id) then raise exception 'Only an owner or admin can invite teammates.' using errcode='42501'; end if;
  if new.role::text not in ('member','admin') or (new.role::text = 'admin' and not public.org_has_role(new.org_id,'owner')) then
    raise exception 'Only the owner can invite admins.' using errcode='42501';
  end if;
  if tg_op = 'UPDATE' then
    if new.org_id <> old.org_id or new.email <> old.email or new.role <> old.role or new.token <> old.token or new.invited_by is distinct from old.invited_by then
      raise exception 'Invite identity cannot be changed.' using errcode='42501';
    end if;
    -- accept_invite updates accepted_at as the invited user, not a manager:
    -- the separate acceptance RPC is handled by the acceptance function below.
  end if;
  new.email := lower(btrim(new.email));
  if exists(select 1 from public.org_members m join auth.users u on u.id=m.user_id where m.org_id=new.org_id and lower(u.email)=new.email) then
    raise exception 'This person is already on your team.';
  end if;
  if exists(select 1 from public.org_invites where org_id=new.org_id and lower(email)=new.email and accepted_at is null and expires_at > now() and id <> new.id) then
    raise exception 'This person already has a pending invite.';
  end if;
  select count(*) into n from public.org_members where org_id=new.org_id;
  n := n + (select count(*) from public.org_invites where org_id=new.org_id and accepted_at is null and expires_at>now() and id<>new.id);
  lim := public.org_limit(new.org_id,'users');
  if n >= lim then raise exception 'limite_membros' using errcode='42501'; end if;
  if not public.org_can_work(new.org_id) then raise exception 'Your plan must be active to invite teammates.' using errcode='42501'; end if;
  if tg_op='INSERT' then new.invited_by:=auth.uid(); end if;
  return new;
end;
$$;
-- Only inserts use the guard; renewals and acceptance are restricted RPCs.
drop trigger if exists org_invites_seat_guard on public.org_invites;
create trigger org_invites_seat_guard before insert on public.org_invites for each row execute function public.guard_team_invite();

create or replace function public.enforce_members_limit()
returns trigger language plpgsql security definer set search_path=public as $$
declare n bigint; me text;
begin
  perform 1 from public.organizations where id=new.org_id for update;
  select lower(email) into me from auth.users where id=new.user_id;
  select count(*) into n from public.org_members where org_id=new.org_id;
  n:=n+(select count(*) from public.org_invites where org_id=new.org_id and accepted_at is null and expires_at>now() and lower(email) is distinct from me);
  if n >= public.org_limit(new.org_id,'users') then raise exception 'limite_membros' using errcode='42501'; end if;
  return new;
end;
$$;

create or replace function public.guard_role_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.org_id<>old.org_id or new.user_id<>old.user_id then raise exception 'Membership identity cannot be changed.' using errcode='42501'; end if;
  if new.role is distinct from old.role then
    if not public.org_has_role(old.org_id,'owner') then raise exception 'Only the owner can change roles.' using errcode='42501'; end if;
    if new.role::text='owner' or old.role::text='owner' then raise exception 'Ownership cannot be changed here.' using errcode='42501'; end if;
  end if;
  return new;
end;
$$;

drop policy if exists "owner sees invites" on public.org_invites;
drop policy if exists "team managers see invites" on public.org_invites;
create policy "team managers see invites" on public.org_invites for select to authenticated using(public.can_manage_team(org_id));
drop policy if exists "owner creates invites" on public.org_invites;
drop policy if exists "team managers create invites" on public.org_invites;
create policy "team managers create invites" on public.org_invites for insert to authenticated with check(public.can_manage_team(org_id) and invited_by=auth.uid());
drop policy if exists "owner revokes invites" on public.org_invites;
drop policy if exists "team managers revoke invites" on public.org_invites;
create policy "team managers revoke invites" on public.org_invites for delete to authenticated using(public.org_has_role(org_id,'owner') or (public.can_manage_team(org_id) and role::text='member'));
drop policy if exists "membro sai, proprietario remove" on public.org_members;
drop policy if exists "team removal" on public.org_members;
create policy "team removal" on public.org_members for delete to authenticated using(user_id=auth.uid() or public.org_has_role(org_id,'owner') or (public.can_manage_team(org_id) and role::text='member'));
-- No direct member insertion: new teammates must accept their own invitation.
drop policy if exists "proprietario convida membros" on public.org_members;

create or replace function public.prepare_team_invite(_org uuid, _email text default null, _role text default 'member', _invite uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare i public.org_invites; n bigint;
begin
  perform 1 from public.organizations where id=_org for update;
  if not public.can_manage_team(_org) then raise exception 'Only an owner or admin can manage invites.' using errcode='42501'; end if;
  if not public.org_can_work(_org) then raise exception 'Your plan must be active to invite teammates.' using errcode='42501'; end if;
  if _invite is null then
    if _role not in ('member','admin') or (_role='admin' and not public.org_has_role(_org,'owner')) then raise exception 'Only the owner can invite admins.' using errcode='42501'; end if;
    if _email is null or length(_email)>200 or _email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Enter a valid email address.'; end if;
    insert into public.org_invites(org_id,email,role,invited_by,last_sent_at) values(_org,lower(btrim(_email)),_role::public.org_role,auth.uid(),now()) returning * into i;
  else
    select * into i from public.org_invites where id=_invite and org_id=_org for update;
    if not found or i.accepted_at is not null then raise exception 'This invite is no longer pending.'; end if;
    if i.role::text='admin' and not public.org_has_role(_org,'owner') then raise exception 'Only the owner can resend admin invites.' using errcode='42501'; end if;
    if i.last_sent_at > now()-interval '60 seconds' then raise exception 'Wait a minute before resending this invite.'; end if;
    if exists(select 1 from public.org_members m join auth.users u on u.id=m.user_id where m.org_id=_org and lower(u.email)=lower(i.email)) then raise exception 'This person is already on your team.'; end if;
    if exists(select 1 from public.org_invites where org_id=_org and lower(email)=lower(i.email) and accepted_at is null and expires_at>now() and id<>i.id) then raise exception 'This person already has a pending invite.'; end if;
    select count(*) into n from public.org_members where org_id=_org;
    n:=n+(select count(*) from public.org_invites where org_id=_org and accepted_at is null and expires_at>now() and id<>i.id);
    if n>=public.org_limit(_org,'users') then raise exception 'limite_membros' using errcode='42501'; end if;
    update public.org_invites set expires_at=now()+interval '14 days',last_sent_at=now() where id=i.id returning * into i;
  end if;
  return jsonb_build_object('email',i.email,'token',i.token,'org_name',(select name from public.organizations where id=_org));
end;
$$;
revoke all on function public.prepare_team_invite(uuid,text,text,uuid) from public,anon;
grant execute on function public.prepare_team_invite(uuid,text,text,uuid) to authenticated;

create or replace function public.accept_invite(_token text)
returns uuid language plpgsql security definer set search_path=public as $$
declare inv public.org_invites; me text; agency uuid;
begin
  if auth.uid() is null then raise exception 'convite_sessao' using errcode='42501'; end if;
  select org_id into agency from public.org_invites where token=_token;
  perform 1 from public.organizations where id=agency for update;
  select * into inv from public.org_invites where token=_token for update;
  if not found or inv.accepted_at is not null or inv.expires_at<now() then raise exception 'convite_invalido' using errcode='42501'; end if;
  select lower(email) into me from auth.users where id=auth.uid();
  if me is distinct from lower(inv.email) then raise exception 'convite_email' using errcode='42501'; end if;
  if not public.org_can_work(inv.org_id) then raise exception 'The agency plan is inactive. Ask the owner to update billing.'; end if;
  if not exists(select 1 from public.org_members where org_id=inv.org_id and user_id=auth.uid()) then
    insert into public.org_members(org_id,user_id,role) values(inv.org_id,auth.uid(),inv.role);
  end if;
  update public.org_invites set accepted_at=now() where id=inv.id;
  return inv.org_id;
end;
$$;

create or replace function public.set_team_role(_org uuid,_user uuid,_role text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.org_has_role(_org,'owner') then raise exception 'Only the owner can change roles.' using errcode='42501'; end if;
  if _role not in ('admin','member') then raise exception 'Choose Admin or Member.'; end if;
  update public.org_members set role=_role::public.org_role where org_id=_org and user_id=_user and role::text<>'owner';
  if not found then raise exception 'Member not found or cannot be changed.'; end if;
end;
$$;
revoke all on function public.set_team_role(uuid,uuid,text) from public,anon;
grant execute on function public.set_team_role(uuid,uuid,text) to authenticated;

create or replace function public.team_seats_in_use(_org uuid)
returns bigint language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_org_member(_org) then raise exception 'No access to this agency.' using errcode='42501'; end if;
  return (select count(*) from public.org_members where org_id=_org)
    + (select count(*) from public.org_invites where org_id=_org and accepted_at is null and expires_at>now());
end;
$$;
revoke all on function public.team_seats_in_use(uuid) from public,anon;
grant execute on function public.team_seats_in_use(uuid) to authenticated;

-- Read-only capability detection allows deployment before the manual SQL update.
create or replace function public.team_collaboration_version(_org uuid)
returns integer language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_org_member(_org) then raise exception 'No access to this agency.' using errcode='42501'; end if;
  return 1;
end;
$$;
revoke all on function public.team_collaboration_version(uuid) from public,anon;
grant execute on function public.team_collaboration_version(uuid) to authenticated;

create or replace function public.guard_request_assignment()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='UPDATE' and new.org_id<>old.org_id then raise exception 'A request cannot move between agencies.' using errcode='42501'; end if;
  if new.assigned_to is not null and not exists(select 1 from public.org_members where org_id=new.org_id and user_id=new.assigned_to) then
    raise exception 'Choose a current member of this agency.' using errcode='42501';
  end if;
  return new;
end;
$$;
drop trigger if exists requests_assignment_guard on public.requests;
create trigger requests_assignment_guard before insert or update on public.requests for each row execute function public.guard_request_assignment();
create or replace function public.log_request_assignment()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.assigned_to is distinct from old.assigned_to then
    insert into public.request_events(request_id,org_id,actor,actor_user_id,kind,detail)
    values(new.id,new.org_id,'agency',auth.uid(),'request_assigned',jsonb_build_object('assigned_to',new.assigned_to,'name',coalesce((select email from auth.users where id=new.assigned_to),'Unassigned')));
  end if;
  return new;
end;
$$;
drop trigger if exists requests_assignment_log on public.requests;
create trigger requests_assignment_log after update of assigned_to on public.requests for each row execute function public.log_request_assignment();
create or replace function public.request_assignments(_org uuid, _request uuid default null)
returns table(request_id uuid,assigned_to uuid) language sql stable security definer set search_path=public as $$
  select id,assigned_to from public.requests where org_id=_org and public.is_org_member(_org) and (_request is null or id=_request) order by created_at desc limit 100;
$$;
revoke all on function public.request_assignments(uuid,uuid) from public,anon;
grant execute on function public.request_assignments(uuid,uuid) to authenticated;
create or replace function public.assign_request(_request uuid,_user uuid default null)
returns void language plpgsql security definer set search_path=public as $$
declare agency uuid;
begin
  select org_id into agency from public.requests where id=_request;
  perform 1 from public.organizations where id=agency for update;
  if not public.is_org_member(agency) then raise exception 'No access to this request.' using errcode='42501'; end if;
  update public.requests set assigned_to=_user where id=_request;
end;
$$;
revoke all on function public.assign_request(uuid,uuid) from public,anon;
grant execute on function public.assign_request(uuid,uuid) to authenticated;

-- Only the assigned, opted-in teammate is emailed. Without one, notify all opted-in teammates.
create or replace function public.portal_send_to_agency(_token uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r public.requests; total int; ready int; recent boolean; targeted boolean;
begin
  if not public.portal_token_active(_token) then raise exception 'link_invalido' using errcode='42501'; end if;
  select * into r from public.requests where token=_token for update;
  select count(*) into total from public.fields f join public.sections s on s.id=f.section_id where s.request_id=r.id;
  select count(*) into ready from public.submissions where request_id=r.id and status in ('submitted','approved');
  select exists(select 1 from public.request_events where request_id=r.id and kind='client_sent' and created_at>now()-interval '10 minutes') into recent;
  select exists(select 1 from public.org_members m join auth.users u on u.id=m.user_id where m.org_id=r.org_id and m.user_id=r.assigned_to and m.notify_instant and u.email is not null) into targeted;
  if not recent then
    insert into public.request_events(request_id,org_id,actor,kind,detail) values(r.id,r.org_id,'client','client_sent',jsonb_build_object('ready',ready,'total',total));
    insert into public.notifications(org_id,request_id,channel,kind,recipient,subject,body)
    select r.org_id,r.id,'email','client_sent',u.email,r.client_name||' sent their content',
      E'Hi,\n\n'||r.client_name||' sent '||ready||' of '||total||' items for "'||r.title||E'".\n\nOpen Lockcopy to review their content.'
    from public.org_members m join auth.users u on u.id=m.user_id
    where m.org_id=r.org_id and m.notify_instant and u.email is not null and (not targeted or m.user_id=r.assigned_to);
  end if;
  return jsonb_build_object('ready',ready,'total',total);
end;
$$;
-- Trigger functions cannot be called as RPCs.
revoke all on function public.guard_team_invite(),public.guard_request_assignment(),public.log_request_assignment() from public,anon,authenticated;
commit;
