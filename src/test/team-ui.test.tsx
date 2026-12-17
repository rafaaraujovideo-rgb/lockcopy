import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TeamState } from "@/lib/team";
const mocks = vi.hoisted(() => ({ read: vi.fn(), send: vi.fn(), resend: vi.fn(), role: vi.fn(), remove: vi.fn(), success: vi.fn(), error: vi.fn(), actor: "owner" }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: object) => ({ options }), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/lib/team.functions", () => ({ getTeamState: mocks.read, inviteMember: mocks.send, resendInvite: mocks.resend, changeTeamRole: mocks.role }));
vi.mock("@/lib/workspace", () => ({ useWorkspace: () => ({ data: { org: { id: "org" }, role: mocks.actor, limits: { users_limit: 5 } } }) }));
vi.mock("@/lib/session", () => ({ useSession: () => ({ session: { user: { id: "owner" } } }) }));
vi.mock("@/lib/supabase-browser", () => ({ getSupabase: () => ({ from: () => ({ delete: () => ({ eq: () => ({ eq: () => ({ select: mocks.remove }) }) }) }) }) }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));
import { Route } from "@/routes/app/team";
const data: TeamState = {
  available: true, seatsUsed: 4,
  members: [
    { user_id: "owner", email: "owner@example.com", role: "owner", created_at: "2026-12-01" },
    { user_id: "admin", email: "admin@example.com", role: "admin", created_at: "2026-12-02" },
    { user_id: "member", email: "member@example.com", role: "member", created_at: "2026-12-03" },
  ],
  invites: [{ id: "invite", token: "token", email: "invite@example.com", role: "member", expires_at: "2099-01-01", last_sent_at: null }],
  assignments: [],
};
function openTeam() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const Team = Route.options.component;
  if (!Team) throw new Error("Team missing");
  render(<QueryClientProvider client={client}><Team /></QueryClientProvider>);
  return client;
}
beforeEach(() => { vi.clearAllMocks(); mocks.actor = "owner"; mocks.read.mockResolvedValue(data); });
afterEach(cleanup);
describe("Team UI behaviour", () => {
  it("resends an invite and reports a provider failure honestly", async () => {
    mocks.resend.mockResolvedValue({ link: "https://lockcopy.com/join/token", emailed: false });
    const client = openTeam();
    fireEvent.click(await screen.findByRole("button", { name: "Resend invite to invite@example.com" }));
    await screen.findByText(/Invite saved, but the email could not be sent/);
    expect(mocks.resend).toHaveBeenCalledWith({ data: { orgId: "org", inviteId: "invite" } });
    expect(mocks.success).not.toHaveBeenCalledWith("Invite resent");
    client.clear();
  });
  it("failed removal keeps the confirmation open and never reports success", async () => {
    mocks.remove.mockResolvedValue({ data: null, error: { message: "Permission denied" } });
    const client = openTeam();
    fireEvent.click(await screen.findByRole("button", { name: "Remove member@example.com" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /^Remove$/ }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Permission denied"));
    expect(mocks.success).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
    client.clear();
  });
  it("admin can remove members but not other admins or change roles", async () => {
    mocks.actor = "admin";
    const client = openTeam();
    await screen.findByRole("button", { name: "Remove member@example.com" });
    expect(screen.queryByRole("button", { name: "Remove admin@example.com" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Invite role" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Role for member@example.com" })).not.toBeInTheDocument();
    client.clear();
  });
  it("blocks invite creation when members plus pending invitations fill all seats", async () => {
    mocks.read.mockResolvedValue({ ...data, seatsUsed: 5, invites: [...data.invites, { ...data.invites[0], id: "second", email: "second@example.com" }] });
    const client = openTeam();
    expect(await screen.findByRole("button", { name: "Send invite" })).toBeDisabled();
    expect(screen.getByRole("progressbar", { name: "Seats used" })).toHaveAttribute("aria-valuenow", "5");
    client.clear();
  });
  it("pre-migration state does not offer unsupported actions", async () => {
    mocks.read.mockResolvedValue({ ...data, available: false, invites: [] });
    const client = openTeam();
    await screen.findByText(/Team upgrades need/);
    expect(screen.queryByRole("button", { name: "Send invite" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove member@example.com" })).not.toBeInTheDocument();
    client.clear();
  });
});
