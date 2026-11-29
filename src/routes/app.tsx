import { Logo, LogoMark } from "@/components/logo";
import { CreditCard, FilePlus2, Inbox, LogOut, MessageSquare, Palette, Plus, Shield, Users } from "lucide-react";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { useWorkspace, workspaceKey } from "@/lib/workspace";
import { useSession, signOut } from "@/lib/session";
import { isAdminUser } from "@/lib/admin";
import { getSupabase } from "@/lib/supabase-browser";
import { friendlyError, orgSlug } from "@/lib/lockcopy";
import { Btn, Card, inputClass } from "@/components/ui-bits";
import { alertText, planAlert, type PlanAlert } from "@/lib/trial";
import { ChevronsUpDown, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FeedbackDialog } from "@/components/feedback-dialog";
import { CommandMenu } from "@/components/command-menu";

export const Route = createFileRoute("/app")({
  staticData: { sitemap: "exclude-subtree" },
  head: () => ({
    meta: [
      { title: "Agency area — Lockcopy" },
      { name: "description", content: "Manage content requests, review answers and export to your site builder." },
      { property: "og:title", content: "Agency area — Lockcopy" },
      { property: "og:description", content: "Manage content requests, review answers and export to your site builder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppLayout,
});

function AppLayout() {
  const { ready, session } = useSession();
  const nav = useNavigate();
  const ws = useWorkspace();
  const path = useRouterState({ select: (r) => r.location.pathname.replace(/\/$/, "") || "/app" });

  useEffect(() => {
    if (ready && !session) nav({ to: "/login", search: { mode: "signin", next: "/app" } });
  }, [ready, session, nav]);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const org = ws.data?.org;
  const body = !ready || !session || ws.isLoading ? (
    <div className="space-y-3"><div className="h-8 w-48 animate-pulse rounded-md bg-muted" /><div className="h-40 animate-pulse rounded-lg border border-border bg-muted/60" /></div>
  ) : ws.error ? (
    <Card><p className="text-sm text-destructive">Could not open the account: {friendlyError(ws.error)}</p></Card>
  ) : !ws.data ? (
    <CreateAgency />
  ) : (
    <Outlet />
  );

  if (!org) {
    return (
      <div className="min-h-screen">
        <header className="border-b border-border px-5 py-3"><Link to="/"><Logo className="text-[15px]" markClassName="h-6 w-6" /></Link></header>
        <main className="mx-auto max-w-6xl px-5 py-10">{body}</main>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar onFeedback={() => setFeedbackOpen(true)} />
        <SidebarInset className="bg-background">
          <header className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-border bg-background/85 px-3 backdrop-blur-md">
            <SidebarTrigger aria-label="Toggle sidebar" title="Toggle sidebar (⌘B / Ctrl+B)" />
            <Crumb />
            <div className="ml-auto"><CommandMenu onFeedback={() => setFeedbackOpen(true)} /></div>
{path !== "/app/new" && (
            <Link to="/app/new" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground shadow-btn hover:opacity-90">
              <Plus className="h-3.5 w-3.5" /> New request
            </Link>
            )}
          </header>
          <PlanBanner alert={planAlert(org)} />
          <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">{body}</main>
        </SidebarInset>
      </div>
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} {...(org?.id ? { orgId: org.id } : {})} />
    </SidebarProvider>
  );
}

const titles: Record<string, string> = {
  "/app": "Requests",
  "/app/new": "New request",
  "/app/settings": "Brand",
  "/app/team": "Team",
  "/app/billing": "Billing",
  "/app/admin": "Admin",
};

function Crumb() {
  const path = useRouterState({ select: (r) => r.location.pathname.replace(/\/$/, "") || "/app" });
  const title = titles[path] ?? (path.startsWith("/app/requests/") ? "Review" : "");
  const org = useWorkspace().data?.org;
  return (
    <nav className="flex min-w-0 items-center gap-1.5 text-sm">
      <span className="truncate text-muted-foreground">{org?.name}</span>
      <span className="text-muted-foreground/50">/</span>
      {path.startsWith("/app/requests/") && <><Link to="/app" className="text-muted-foreground hover:text-foreground">Requests</Link><span className="text-muted-foreground/50">/</span></>}
      <span className="truncate font-medium">{title}</span>
    </nav>
  );
}

function PlanBanner({ alert }: { alert: PlanAlert }) {
  const key = `lc-plan-banner-${alert.kind}-${new Date().toISOString().slice(0, 10)}`;
  const [hidden, setHidden] = useState(true);
  useEffect(() => { setHidden(localStorage.getItem(key) === "1"); }, [key]);
  if (alert.kind === "ok" || (alert.kind === "ending" && hidden)) return null;
  const urgent = alert.kind !== "ending";
  return (
    <div role="status" className={"flex min-h-9 items-center gap-3 border-b px-4 py-1.5 text-xs " + (urgent ? "border-destructive/20 bg-destructive/5 text-foreground" : "border-warn-foreground/15 bg-warn text-warn-foreground")}>
      <span className={"h-1.5 w-1.5 shrink-0 rounded-full " + (urgent ? "bg-destructive" : "bg-warn-foreground")} />
      <span className="min-w-0 flex-1">{alertText(alert)}</span>
      <Link to="/app/billing" className="shrink-0 font-medium underline underline-offset-2">{alert.kind === "past_due" ? "Update card" : "Choose a plan"}</Link>
      {alert.kind === "ending" && (
        <button aria-label="Dismiss for today" onClick={() => { localStorage.setItem(key, "1"); setHidden(true); }} className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
      )}
    </div>
  );
}

function AppSidebar({ onFeedback }: { onFeedback: () => void }) {
  const { session } = useSession();
  const ws = useWorkspace();
  const org = ws.data?.org;
  const path = useRouterState({ select: (r) => r.location.pathname.replace(/\/$/, "") || "/app" });
  const { setOpenMobile, isMobile, openMobile } = useSidebar();
  const openFeedback = () => {
    // Let the mobile drawer finish closing first so the two overlays never fight over focus and clicks.
    if (isMobile && openMobile) { setOpenMobile(false); setTimeout(onFeedback, 320); } else onFeedback();
  };
  const planName = org ? { teste: "Trial", solo: "Solo", agency: "Agency" }[org.plan] : "";
  const daysLeft = org?.trial_ends_at ? Math.max(0, Math.ceil((new Date(org.trial_ends_at).getTime() - Date.now()) / 86400000)) : null;
  const active = ws.data?.activeRequests ?? 0;
  const limit = ws.data?.limits?.requests_limit ?? 1;
  const email = session?.user?.email ?? "";
  const alert = planAlert(org);
  const tone = alert.kind === "ending" ? "border-warn-foreground/20 bg-warn" : alert.kind === "ok" ? "border-sidebar-border bg-sidebar-accent" : "border-destructive/25 bg-destructive/5";
  const status = alert.kind === "expired" ? "Trial ended" : alert.kind === "past_due" ? "Payment failed" : alert.kind === "blocked" ? "Plan inactive" : daysLeft !== null && org?.subscription_status === "trialing" && !org.current_period_ends_at ? `Trial · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left` : `${planName} plan`;

  const work: { to: string; label: string; icon: typeof Inbox; on: boolean; badge?: number }[] = [
    { to: "/app", label: "Requests", icon: Inbox, on: path === "/app" || path.startsWith("/app/requests/"), badge: active },
    { to: "/app/new", label: "New request", icon: FilePlus2, on: path === "/app/new" },
  ];
  const workspace = [
    { to: "/app/settings", label: "Brand", icon: Palette, on: path === "/app/settings" },
    { to: "/app/team", label: "Team", icon: Users, on: path === "/app/team" },
    { to: "/app/billing", label: "Billing", icon: CreditCard, on: path === "/app/billing" },
  ] as const;

  const item = (i: { to: string; label: string; icon: typeof Inbox; on: boolean; badge?: number }) => (
    <SidebarMenuItem key={i.to}>
      <SidebarMenuButton asChild isActive={i.on} tooltip={i.label} className="data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:shadow-card">
        <Link to={i.to} onClick={() => setOpenMobile(false)}><i.icon className="h-4 w-4" /><span>{i.label}</span></Link>
      </SidebarMenuButton>
      {i.badge ? <SidebarMenuBadge className="font-mono text-[10.5px] tabular-nums text-muted-foreground">{i.badge}</SidebarMenuBadge> : null}
    </SidebarMenuItem>
  );

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="gap-3 p-3">
        <Link to="/app" className="flex items-center gap-2 overflow-hidden rounded-md px-1 py-1">
          <LogoMark className="h-7 w-7" />
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block truncate text-sm font-semibold leading-tight tracking-[-0.01em]">{org?.name}</span>
            <span className="block font-mono text-[10.5px] text-muted-foreground">{planName} plan</span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="font-mono text-[10.5px] uppercase tracking-wider">Work</SidebarGroupLabel>
          <SidebarGroupContent><SidebarMenu>{work.map(item)}</SidebarMenu></SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="font-mono text-[10.5px] uppercase tracking-wider">Agency</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {workspace.map(item)}
              {isAdminUser(session?.user) && item({ to: "/app/admin", label: "Admin", icon: Shield, on: path === "/app/admin" })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-2 p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Feedback" onClick={openFeedback} className="text-muted-foreground hover:text-foreground">
              <MessageSquare className="h-4 w-4" /><span>Feedback &amp; support</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className={"rounded-lg border p-3 shadow-card group-data-[collapsible=icon]:hidden " + tone}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">{status}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-seal" style={{ width: `${Math.min(100, (active / Math.max(1, limit)) * 100)}%` }} />
          </div>
          <p className="mt-1.5 flex justify-between text-[11px] text-muted-foreground"><span>Active requests</span><span className="tabular-nums">{active} / {limit}</span></p>
          <Link to="/app/billing" onClick={() => setOpenMobile(false)} className={alert.kind === "ok" ? "mt-2 inline-block text-xs font-medium underline-offset-2 hover:underline" : "mt-2.5 flex h-7 items-center justify-center rounded-md bg-primary text-xs font-medium text-primary-foreground shadow-btn hover:opacity-90"}>{alert.kind === "ok" ? "Manage plan" : alert.kind === "past_due" ? "Update card" : "Upgrade"}</Link>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button aria-label="Account menu" className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left outline-hidden hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-sidebar-border bg-sidebar-accent text-[11px] font-semibold uppercase">{email.slice(0, 1)}</span>
              <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <span className="block truncate text-xs font-medium text-foreground">{org?.name}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{email}</span>
              </span>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60">
            <DropdownMenuLabel className="font-normal">
              <span className="block truncate text-xs font-medium">{email}</span>
              <span className="block text-[11px] text-muted-foreground">{status}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link to="/app/billing" onClick={() => setOpenMobile(false)}><CreditCard className="h-4 w-4" /> Billing</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link to="/app/settings" onClick={() => setOpenMobile(false)}><Palette className="h-4 w-4" /> Brand</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link to="/app/team" onClick={() => setOpenMobile(false)}><Users className="h-4 w-4" /> Team</Link></DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openFeedback()}><MessageSquare className="h-4 w-4" /> Feedback &amp; support</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => signOut()}><LogOut className="h-4 w-4" /> Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function CreateAgency() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try { const n = localStorage.getItem("lc_pending_agency"); if (n) setName(n); } catch { /* ignore */ }
  }, []);

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const suffix = Math.random().toString(36).slice(2, 6);
      const { error: err } = await getSupabase().from("organizations").insert({ name: name.trim(), slug: orgSlug(name, suffix) });
      if (err) throw new Error(err.message);
      try { localStorage.removeItem("lc_pending_agency"); } catch { /* ignore */ }
      await qc.invalidateQueries({ queryKey: workspaceKey });
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="font-display text-3xl font-bold">What is your agency called?</h1>
      <p className="text-sm text-muted-foreground">It appears on the link you send to clients. You can change it later.</p>
      <Card className="space-y-3">
        <input className={inputClass} placeholder="E.g. Norte Studio" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
        {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
        <Btn className="w-full" disabled={busy || name.trim().length < 2} onClick={create}>{busy ? "Creating…" : "Create agency account"}</Btn>
      </Card>
    </div>
  );
}
