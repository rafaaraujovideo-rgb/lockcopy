import { goExternal } from "@/lib/redirect";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getSupabase } from "@/lib/supabase-browser";
import { seatsInUse, soloBlocked } from "@/lib/seats";

import { openBillingPortal, startCheckout } from "@/lib/billing.functions";
import { useWorkspace } from "@/lib/workspace";
import { fmtDate, friendlyError } from "@/lib/lockcopy";
import { Btn, Card } from "@/components/ui-bits";
import { PLANS } from "@/lib/store";
import { money, useCurrency } from "@/lib/currency";
import { Check } from "lucide-react";

export const Route = createFileRoute("/app/billing")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { checkout?: "ok" | "cancel" } =>
    s["checkout"] === "ok" || s["checkout"] === "cancel" ? { checkout: s["checkout"] } : {},
  head: () => ({
    meta: [
      { title: "Billing — Lockcopy" },
      { name: "description", content: "Plan, trial, next charge and cancellation." },
      { property: "og:title", content: "Billing — Lockcopy" },
      { property: "og:description", content: "Plan, trial, next charge and cancellation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Billing,
});

const STATUS: Record<string, string> = {
  trialing: "on trial",
  active: "active",
  past_due: "payment overdue (7-day grace period)",
  canceled: "cancelled",
  incomplete: "incomplete",
};
const PLAN_NAME: Record<string, string> = { teste: "Trial", solo: "Solo", agency: "Agency" };

function Billing() {
  const ws = useWorkspace();
  const { checkout } = Route.useSearch();
  const [plan, setPlan] = useState<"solo" | "agency">("agency");
  const currency = useCurrency();
  const [cycle, setCycle] = useState<"month" | "year">("month");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const org = ws.data?.org;
  const limits = ws.data?.limits;
  const seats = useQuery({
    queryKey: ["seats", org?.id],
    enabled: !!org,
    queryFn: async () => {
      const sb = getSupabase() as unknown as { from: (t: string) => any };
      const [m, i] = await Promise.all([
        sb.from("org_members").select("user_id", { count: "exact", head: true }).eq("org_id", org!.id),
        sb.from("org_invites").select("id", { count: "exact", head: true }).eq("org_id", org!.id).is("accepted_at", null).gt("expires_at", new Date().toISOString()),
      ]);
      return { members: (m.count as number | null) ?? 1, invites: (i.count as number | null) ?? 0 };
    },
  });
  if (!org) return null;
  if (ws.data?.role !== "owner") return <Card><h1 className="font-display text-title">Billing</h1><p className="mt-2 text-sm text-muted-foreground">Only the agency owner can access billing. Ask them to manage your plan.</p></Card>;
  const soloLocked = !!seats.data && soloBlocked(seats.data.members, seats.data.invites);
  const used = seats.data ? seatsInUse(seats.data.members, seats.data.invites) : 0;
  const hasCard = !!org.current_period_ends_at || org.subscription_status === "active" || org.subscription_status === "past_due";

  const addCard = async () => {
    setBusy(true);
    setError("");
    try {
      const { url } = await startCheckout({ data: { plan, cycle } });
      goExternal(url);
      setBusy(false);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  const manage = async () => {
    setBusy(true);
    setError("");
    try {
      const { url } = await openBillingPortal();
      goExternal(url);
      setBusy(false);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  const storageLimit = limits?.storage_bytes ?? 0;
  const usage = [
    { label: "Active requests", used: ws.data?.activeRequests ?? 0, max: limits?.requests_limit ?? 0, fmt: (n: number) => String(n) },
    { label: "Storage", used: org.storage_used_bytes, max: storageLimit, fmt: (n: number) => n >= 1024 ** 3 ? `${+(n / 1024 ** 3).toFixed(1)} GB` : `${Math.round(n / 1024 ** 2)} MB` },
  ];
  const chosen = PLANS[plan];
  const price = money(cycle === "month" ? chosen.month : chosen.year, currency);

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <div><h1 className="font-display text-title">Billing</h1></div>
        <p className="mt-1 text-sm text-muted-foreground">Your plan, usage and payment details.</p>
      </div>

      {checkout === "ok" && <Card className="bg-accent text-sm text-accent-foreground">Card added. It can take a few seconds for Stripe to confirm.</Card>}
      {checkout === "cancel" && <Card className="text-sm text-muted-foreground">No card was added. Nothing was charged.</Card>}

      <Card className="space-y-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Current plan</p>
            <p className="mt-0.5 truncate font-display text-section">{PLAN_NAME[org.plan] ?? org.plan}</p>
          </div>
          <span className={"shrink-0 rounded-md px-2 py-0.5 text-xs font-medium " + (org.subscription_status === "past_due" || org.subscription_status === "canceled" ? "bg-destructive/15 text-destructive" : "bg-accent text-accent-foreground")}>
            {STATUS[org.subscription_status] ?? org.subscription_status}
          </span>
        </div>
        <div className="space-y-1 text-sm">
          {org.trial_ends_at && !hasCard && <p><span className="text-muted-foreground">Trial ends</span> <b>{fmtDate(org.trial_ends_at)}</b> · no charges until then</p>}
          {org.current_period_ends_at && <p><span className="text-muted-foreground">Next renewal</span> <b>{fmtDate(org.current_period_ends_at)}</b></p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {usage.map((u) => {
            const pct = u.max > 0 ? Math.min(100, Math.round((u.used / u.max) * 100)) : 0;
            return (
              <div key={u.label}>
                <div className="flex justify-between text-xs"><span className="text-muted-foreground">{u.label}</span><span className="tabular-nums">{u.fmt(u.used)} / {u.fmt(u.max)}</span></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={u.label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className={"h-full rounded-full " + (pct >= 90 ? "bg-destructive" : "bg-primary")} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        {limits && <p className="text-xs text-muted-foreground">Team seats: up to {limits.users_limit} {limits.users_limit > 1 ? "users" : "user"}.</p>}
      </Card>

      {!hasCard ? (
        <section className="space-y-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-section">Choose a plan</h2>
              <p className="text-sm text-muted-foreground">You're only charged after the trial ends.</p>
            </div>
            <div className="inline-grid shrink-0 grid-cols-2 rounded-md border border-border bg-muted p-1 text-sm">
              {(["month", "year"] as const).map((c) => (
                <button key={c} type="button" aria-pressed={cycle === c} onClick={() => setCycle(c)} className={"rounded px-3 py-1 font-medium transition-colors " + (cycle === c ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground")}>{c === "month" ? "Monthly" : "Yearly"}</button>
              ))}
            </div>
          </div>
          {cycle === "year" && <p className="text-xs text-seal">Yearly billing: 2 months free.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            {(["solo", "agency"] as const).map((k) => {
              const p = PLANS[k];
              const on = plan === k;
              return (
                <button key={k} type="button" aria-pressed={on} onClick={() => setPlan(k)} className={"rounded-lg border bg-card p-5 text-left shadow-card transition-colors " + (on ? "border-primary ring-4 ring-ring/15" : "border-border hover:border-ring/50")}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{p.name}</span>
                    {k === "agency" && org.plan === "agency" && <span className="rounded-md bg-accent px-2 py-0.5 text-xs text-accent-foreground">Your trial</span>}
                  </div>
                  <p className="mt-3"><span className="font-display text-3xl font-semibold">{money(cycle === "month" ? p.month : p.year, currency)}</span><span className="text-sm text-muted-foreground"> /{cycle === "month" ? "month" : "year"}</span></p>
                  <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                    {[`${p.requests} active requests`, `${p.users} ${p.users > 1 ? "users" : "user"}`, `${p.storageGb} GB of files`, k === "agency" ? "Remove Lockcopy branding" : "Lockcopy link on client portal"].map((f) => <li key={f} className="flex items-center gap-2"><Check className="size-3.5 shrink-0 text-seal" />{f}</li>)}
                  </ul>
                </button>
              );
            })}
          </div>
          {plan === "solo" && soloLocked && <div role="alert" className="rounded-md border border-border bg-muted/60 p-3 text-sm">Your team uses {used} seats (teammates and pending invites). Solo includes 1 user. <Link to="/app/team" className="font-medium underline underline-offset-2">Manage team</Link> to remove the extra seats, or choose Agency.</div>}
          <Btn disabled={busy || (plan === "solo" && soloLocked)} onClick={addCard} className="w-full sm:w-auto">{busy ? "Opening…" : `Continue with ${chosen.name} · ${price}/${cycle === "month" ? "mo" : "yr"}`}</Btn>
          {plan === "solo" && org.plan === "agency" && <p className="text-xs text-muted-foreground">Solo allows {PLANS.solo.requests} active requests and 1 user, fewer than your trial.</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </section>
      ) : (
        <Card className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <p className="min-w-0 text-sm text-muted-foreground">Change plan, update your card, download invoices or cancel in the secure Stripe portal.</p>
          <Btn variant="outline" disabled={busy} onClick={manage}>{busy ? "Opening…" : "Manage billing"}</Btn>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Failed payment: 7-day grace period without blocking ongoing requests. Cancellation: access until the end of the paid period, with export available. VAT is calculated at checkout.
      </p>
    </div>
  );
}
