import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

let db: PGlite;
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const org = uid(100);
const other = uid(101);
async function actor(n: number) {
  await db.exec(`set local role authenticated; select set_config('test.user','${uid(n)}',true);`);
}
async function refused(sql: string, message: RegExp) {
  await db.exec("savepoint rejection");
  await expect(db.exec(sql)).rejects.toThrow(message);
  await db.exec("rollback to savepoint rejection");
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user',true),'')::uuid $$;
    grant usage on schema public,auth to authenticated,anon,service_role;
    create table auth.users(id uuid primary key,email text);
    create type public.org_role as enum('owner','member');
    create table public.organizations(id uuid primary key,name text,users_limit int default 5,active boolean default true);
    create table public.org_members(id uuid default gen_random_uuid(),org_id uuid,user_id uuid,role public.org_role default 'member',notify_instant boolean default true,created_at timestamptz default now(),unique(org_id,user_id));
    create table public.org_invites(id uuid primary key default gen_random_uuid(),org_id uuid,email text,token text default gen_random_uuid()::text,invited_by uuid,created_at timestamptz default now(),expires_at timestamptz default now()+interval '14 days',accepted_at timestamptz);
    create table public.requests(id uuid primary key default gen_random_uuid(),org_id uuid,token uuid default gen_random_uuid(),client_name text default 'Client',title text default 'Website',created_at timestamptz default now());
    create table public.sections(id uuid primary key,request_id uuid);
    create table public.fields(id uuid primary key,section_id uuid);
    create table public.submissions(request_id uuid,status text);
    create table public.request_events(request_id uuid,org_id uuid,actor text,actor_user_id uuid,kind text,detail jsonb,created_at timestamptz default now());
    create table public.notifications(org_id uuid,request_id uuid,channel text,kind text,recipient text,subject text,body text);
    create function public.is_org_member(_org uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.org_members where org_id=_org and user_id=auth.uid()) $$;
    create function public.org_has_role(_org uuid,_role public.org_role) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.org_members where org_id=_org and user_id=auth.uid() and role=_role) $$;
    create function public.org_limit(_org uuid,_kind text) returns bigint language sql stable security definer set search_path=public as $$ select users_limit::bigint from public.organizations where id=_org $$;
    create function public.org_can_work(_org uuid) returns boolean language sql stable security definer set search_path=public as $$ select active from public.organizations where id=_org $$;
    create function public.portal_token_active(_token uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.requests where token=_token) $$;
    create function public.enforce_members_limit() returns trigger language plpgsql as $$ begin return new; end; $$;
    create function public.guard_role_change() returns trigger language plpgsql as $$ begin return new; end; $$;
    create trigger org_members_enforce_limit before insert on public.org_members for each row execute function public.enforce_members_limit();
    create trigger org_members_guard_role before update on public.org_members for each row execute function public.guard_role_change();
    grant select,insert,delete on public.org_invites to authenticated;
    grant select,update,delete on public.org_members to authenticated;
    grant select on public.request_events to authenticated;
    alter table public.org_invites enable row level security;
    alter table public.org_members enable row level security;
    create policy members_read on public.org_members for select to authenticated using(public.is_org_member(org_id));
    create policy members_update on public.org_members for update to authenticated using(public.org_has_role(org_id,'owner') or user_id=auth.uid()) with check(public.org_has_role(org_id,'owner') or user_id=auth.uid());
  `);
  await db.exec(readFileSync("db/0032_team_admin_role.sql", "utf8"));
  await db.exec(readFileSync("db/0033_team_collaboration.sql", "utf8"));
  await db.exec(readFileSync("db/0033_team_collaboration.sql", "utf8"));
  for (let i=1; i<=9; i++) await db.query("insert into auth.users values($1,$2)", [uid(i),`user${i}@example.com`]);
  await db.query("insert into public.organizations(id,name) values($1,'Agency'),($2,'Other')", [org, other]);
  await db.query("insert into public.org_members(org_id,user_id,role) values($1,$2,'owner'),($1,$3,'admin'),($1,$4,'member'),($5,$6,'owner')", [org,uid(1),uid(2),uid(3),other,uid(9)]);
}, 30_000);
beforeEach(async () => { await db.exec("begin"); });
afterEach(async () => { await db.exec("rollback; reset role;"); });
afterAll(async () => { await db.close(); });

describe("team collaboration in isolated PostgreSQL", () => {
  it("reserves 5 total seats and refuses a sixth pending invite", async () => {
    await actor(1);
    await db.query("select public.prepare_team_invite($1,'user4@example.com')", [org]);
    await db.query("select public.prepare_team_invite($1,'user5@example.com')", [org]);
    await refused(`select public.prepare_team_invite('${org}','user6@example.com')`, /limite_membros/);
  });
  it("refuses duplicate pending invites and existing teammates", async () => {
    await actor(1);
    await db.query("select public.prepare_team_invite($1,'user4@example.com')", [org]);
    await refused(`select public.prepare_team_invite('${org}','USER4@example.com')`, /pending invite/);
    await refused(`select public.prepare_team_invite('${org}','user3@example.com')`, /already on your team/);
  });
  it("allows admins to invite members, not admins, and blocks ordinary members", async () => {
    await actor(2);
    await db.query("select public.prepare_team_invite($1,'user4@example.com')", [org]);
    await refused(`select public.prepare_team_invite('${org}','user5@example.com','admin')`, /Only the owner/);
    await actor(3);
    await refused(`select public.prepare_team_invite('${org}','user5@example.com')`, /Only an owner or admin/);
  });
  it("only the invited email can accept, keeping the reserved seat and assigned role", async () => {
    await actor(1);
    const result = await db.query<{ invitation: { token: string } }>("select public.prepare_team_invite($1,'user4@example.com','admin') as invitation", [org]);
    const token = result.rows[0]!.invitation.token;
    await actor(5);
    await refused(`select public.accept_invite('${token}')`, /convite_email/);
    await actor(4);
    await db.query("select public.accept_invite($1)", [token]);
    const resultRole = await db.query<{ role: string }>("select role from public.org_members where user_id=$1", [uid(4)]);
    expect(resultRole.rows[0]!.role).toBe("admin");
    await refused(`select public.accept_invite('${token}')`, /convite_invalido/);
  });
  it("resends the same invite and refuses rapid repeats", async () => {
    await actor(1);
    await db.query("insert into public.org_invites(org_id,email,invited_by,last_sent_at,expires_at) values($1,'user4@example.com',$2,now()-interval '2 minutes',now()-interval '1 day')", [org,uid(1)]);
    const old = await db.query<{ id: string; token: string }>("select id,token from public.org_invites where email='user4@example.com'");
    const invitation = old.rows[0]!;
    const renewed = await db.query<{ invitation: { token: string } }>("select public.prepare_team_invite($1,null,'member',$2) as invitation", [org,invitation.id]);
    expect(renewed.rows[0]!.invitation.token).toBe(invitation.token);
    await refused(`select public.prepare_team_invite('${org}',null,'member','${invitation.id}')`, /Wait a minute/);
  });
  it("does not revive an expired invite when another live invite exists for that person", async () => {
    await actor(1);
    await db.query("insert into public.org_invites(org_id,email,invited_by,last_sent_at,expires_at) values($1,'user4@example.com',$2,now()-interval '2 minutes',now()-interval '1 day')", [org,uid(1)]);
    const old = await db.query<{ id: string }>("select id from public.org_invites where email='user4@example.com'");
    await db.query("select public.prepare_team_invite($1,'user4@example.com')", [org]);
    await refused(`select public.prepare_team_invite('${org}',null,'member','${old.rows[0]!.id}')`, /already has a pending invite/);
    const seats = await db.query<{ seats: number }>("select public.team_seats_in_use($1) as seats", [org]);
    expect(Number(seats.rows[0]!.seats)).toBe(4);
  });
  it("prevents self-promotion and membership identity changes", async () => {
    await actor(3);
    await refused(`update public.org_members set role='admin' where user_id='${uid(3)}'`, /Only the owner/);
    await refused(`update public.org_members set org_id='${other}' where user_id='${uid(3)}'`, /identity cannot be changed/);
  });
  it("owner can promote a member; admin cannot change roles or remove another admin", async () => {
    await actor(1);
    await db.query("select public.set_team_role($1,$2,'admin')", [org,uid(3)]);
    await actor(2);
    await refused(`select public.set_team_role('${org}','${uid(3)}','member')`, /Only the owner/);
    const removed = await db.query("delete from public.org_members where org_id=$1 and user_id=$2 returning user_id", [org,uid(3)]);
    expect(removed.rows).toEqual([]);
  });
  it("assigns only current members of the same agency and logs changes", async () => {
    await db.query("insert into public.requests(id,org_id) values($1,$2)", [uid(200),org]);
    await actor(3);
    await db.query("select public.assign_request($1,$2)", [uid(200),uid(2)]);
    await refused(`select public.assign_request('${uid(200)}','${uid(9)}')`, /current member/);
    const events = await db.query<{ kind: string }>("select kind from public.request_events where request_id=$1", [uid(200)]);
    expect(events.rows.map((e) => e.kind)).toEqual(["request_assigned"]);
    await actor(9);
    await refused(`select public.assign_request('${uid(200)}',null)`, /No access/);
  });
  it("clears assignments when a member is removed, preserving requests", async () => {
    await db.query("insert into public.requests(id,org_id,assigned_to) values($1,$2,$3)", [uid(200),org,uid(3)]);
    await actor(2);
    await db.query("delete from public.org_members where org_id=$1 and user_id=$2", [org,uid(3)]);
    await db.exec("reset role");
    const result = await db.query<{ assigned_to: string | null }>("select assigned_to from public.requests where id=$1", [uid(200)]);
    expect(result.rows).toEqual([{ assigned_to: null }]);
  });
  it("emails only the responsible teammate and deduplicates client sends", async () => {
    await db.query("insert into public.requests(id,org_id,token,assigned_to) values($1,$2,$3,$4)", [uid(200),org,uid(300),uid(2)]);
    await db.query("select public.portal_send_to_agency($1)", [uid(300)]);
    await db.query("select public.portal_send_to_agency($1)", [uid(300)]);
    const recipients = await db.query<{ recipient: string }>("select recipient from public.notifications");
    expect(recipients.rows).toEqual([{ recipient: "user2@example.com" }]);
  });
  it("falls back to opted-in teammates when the assignee has opted out", async () => {
    await db.query("update public.org_members set notify_instant=false where user_id=$1", [uid(2)]);
    await db.query("insert into public.requests(id,org_id,token,assigned_to) values($1,$2,$3,$4)", [uid(200),org,uid(300),uid(2)]);
    await db.query("select public.portal_send_to_agency($1)", [uid(300)]);
    const recipients = await db.query<{ recipient: string }>("select recipient from public.notifications order by recipient");
    expect(recipients.rows).toEqual([{ recipient: "user1@example.com" }, { recipient: "user3@example.com" }]);
  });
});
