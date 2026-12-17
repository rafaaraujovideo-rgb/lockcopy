import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Assignment, TeamInvite, TeamMember, TeamState } from "@/lib/team";

const orgId = z.string().uuid();

/** Authenticated, agency-scoped data, with explicit pre-migration state. */
export const getTeamState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orgId, requestId: z.string().uuid().optional() }).parse(d))
  .handler(async ({ data, context }): Promise<TeamState> => {
    const db = context.supabase as unknown as { rpc: (f: string, a: unknown) => any; from: (t: string) => any };
    const { data: members, error: memberError } = await db.rpc("list_org_members", { _org: data.orgId });
    if (memberError) throw new Error(memberError.message);
    if (!(members ?? []).some((m: TeamMember) => m.user_id === context.userId)) throw new Error("No access to this agency.");
    const version = await db.rpc("team_collaboration_version", { _org: data.orgId });
    if (version.error) {
      if (version.error.code === "PGRST202" || version.error.code === "42883") return { available: false, seatsUsed: (members ?? []).length, members: members ?? [], invites: [], assignments: [] };
      throw new Error(version.error.message);
    }
    const manager = (members as TeamMember[]).some((m) => m.user_id === context.userId && (m.role === "owner" || m.role === "admin"));
    const [invites, assignments, seats] = await Promise.all([
      manager ? db.from("org_invites").select("id,email,token,role,expires_at,last_sent_at").eq("org_id", data.orgId).is("accepted_at", null).order("expires_at", { ascending: false }).limit(100) : Promise.resolve({ data: [], error: null }),
      db.rpc("request_assignments", { _org: data.orgId, _request: data.requestId ?? null }),
      db.rpc("team_seats_in_use", { _org: data.orgId }),
    ]);
    if (invites.error) throw new Error(invites.error.message);
    if (assignments.error) throw new Error(assignments.error.message);
    if (seats.error) throw new Error(seats.error.message);
    return { available: true, seatsUsed: Number(seats.data), members: members as TeamMember[], invites: invites.data as TeamInvite[], assignments: assignments.data as Assignment[] };
  });

export const inviteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orgId, email: z.string().trim().toLowerCase().email().max(200), role: z.enum(["admin", "member"]).default("member") }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase as unknown as { rpc: (f: string, a: unknown) => any };
    const result = await db.rpc("prepare_team_invite", { _org: data.orgId, _email: data.email, _role: data.role });
    if (result.error) throw new Error(result.error.message);
    const { sendTeamInvite } = await import("@/lib/team-email.server");
    return sendTeamInvite(result.data);
  });

export const resendInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orgId, inviteId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase as unknown as { rpc: (f: string, a: unknown) => any };
    const result = await db.rpc("prepare_team_invite", { _org: data.orgId, _invite: data.inviteId });
    if (result.error) throw new Error(result.error.message);
    const { sendTeamInvite } = await import("@/lib/team-email.server");
    return sendTeamInvite(result.data);
  });

export const changeTeamRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orgId, userId: z.string().uuid(), role: z.enum(["member", "admin"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase as unknown as { rpc: (f: string, a: unknown) => any };
    const { error } = await db.rpc("set_team_role", { _org: data.orgId, _user: data.userId, _role: data.role });
    if (error) throw new Error(error.message);
  });

export const assignRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ requestId: z.string().uuid(), userId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase as unknown as { rpc: (f: string, a: unknown) => any };
    const { error } = await db.rpc("assign_request", { _request: data.requestId, _user: data.userId });
    if (error) throw new Error(error.message);
  });
