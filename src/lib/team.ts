export type TeamRole = "owner" | "admin" | "member";
export type TeamMember = { user_id: string; email: string; role: TeamRole; created_at: string };
export type TeamInvite = { id: string; email: string; token: string; role: Exclude<TeamRole, "owner">; expires_at: string; last_sent_at: string | null };
export type Assignment = { request_id: string; assigned_to: string | null };
export type TeamState = { available: boolean; seatsUsed: number; members: TeamMember[]; invites: TeamInvite[]; assignments: Assignment[] };
export const canManageTeam = (role: string | undefined) => role === "owner" || role === "admin";
export const canManagePerson = (actor: string | undefined, target: string) => actor === "owner" && target !== "owner" || actor === "admin" && target === "member";
export const pendingSeats = (invites: TeamInvite[], now = Date.now()) => invites.filter((i) => Date.parse(i.expires_at) > now).length;
export const inviteCanResend = (invite: TeamInvite, now = Date.now()) => !invite.last_sent_at || now - Date.parse(invite.last_sent_at) >= 60_000;
export function matchesAssignee(assignedTo: string | null, filter: string, me: string | undefined) {
  return filter === "all" || filter === "me" && !!me && assignedTo === me || filter === "unassigned" && !assignedTo;
}
export function deliveryRecipients(members: Array<{ user_id: string; notify_instant: boolean }>, assignedTo: string | null) {
  const enabled = members.filter((m) => m.notify_instant);
  const assigned = enabled.find((m) => m.user_id === assignedTo);
  return assigned ? [assigned.user_id] : enabled.map((m) => m.user_id);
}
