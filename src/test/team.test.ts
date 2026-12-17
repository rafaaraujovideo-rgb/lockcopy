import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { canManageTeam, canManagePerson, pendingSeats, inviteCanResend, matchesAssignee, deliveryRecipients, type TeamInvite } from "@/lib/team";
const now = Date.parse("2026-12-17T12:00:00Z");
const invite: TeamInvite = { id: "i", email: "person@example.com", role: "member", token: "token", expires_at: new Date(now + 1000).toISOString(), last_sent_at: null };
describe("Agency team rules", () => {
  it("request list and workspace both select the oldest membership and scope requests to it", () => {
    const api = readFileSync("src/lib/api.functions.ts", "utf8");
    const list = api.slice(api.indexOf("export const listRequests"), api.indexOf("type RequestDetail"));
    expect(list).toContain('.eq("user_id", context.userId)');
    expect(list).toContain('.order("created_at", { ascending: true }).limit(1).maybeSingle()');
    expect(list).toContain('.eq("org_id", membership.org_id)');
  });
  it("allows owners and admins, but not members, to manage the team", () => {
    expect(["owner", "admin", "member"].map(canManageTeam)).toEqual([true, true, false]);
  });
  it("admins cannot remove owners or other admins", () => {
    expect(["owner", "admin", "member"].map((r) => canManagePerson("admin", r))).toEqual([false, false, true]);
  });
  it("counts live invites and releases expired seats", () => {
    expect(3 + pendingSeats([invite, { ...invite, id: "two" }, { ...invite, expires_at: new Date(now - 1).toISOString() }], now)).toBe(5);
  });
  it("resends are available after one minute", () => {
    expect(inviteCanResend({ ...invite, last_sent_at: new Date(now - 59000).toISOString() }, now)).toBe(false);
    expect(inviteCanResend({ ...invite, last_sent_at: new Date(now - 60000).toISOString() }, now)).toBe(true);
  });
  it("filters personal and unassigned requests without treating anonymous users as assignees", () => {
    expect(matchesAssignee("a", "me", "a")).toBe(true);
    expect(matchesAssignee("a", "me", "b")).toBe(false);
    expect(matchesAssignee(null, "me", undefined)).toBe(false);
    expect(matchesAssignee(null, "unassigned", "a")).toBe(true);
  });
  it("notifies only the opted-in responsible teammate", () => {
    expect(deliveryRecipients([{ user_id: "a", notify_instant: true }, { user_id: "b", notify_instant: true }], "b")).toEqual(["b"]);
  });
  it("falls back to opted-in teammates if no responsible teammate can receive email", () => {
    expect(deliveryRecipients([{ user_id: "a", notify_instant: true }, { user_id: "b", notify_instant: false }], "b")).toEqual(["a"]);
  });
});
