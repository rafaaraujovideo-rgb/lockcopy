import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getAdminOverview } from "@/lib/admin.functions";
import { isAdminUser } from "@/lib/admin";
import { useSession } from "@/lib/session";
import { fmtDate } from "@/lib/lockcopy";
import { Card } from "@/components/ui-bits";
import { EVENT_LABEL, TOOL_EVENTS, type ToolEvent, type ToolId } from "@/lib/tool-insights";

export const Route = createFileRoute("/app/admin")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Owner overview — Lockcopy" },
      { name: "description", content: "Agencies, plans and Stripe subscriptions at a glance." },
      { property: "og:title", content: "Owner overview — Lockcopy" },
      { property: "og:description", content: "Agencies, plans and Stripe subscriptions at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const PLAN: Record<string, string> = { teste: "No trial", solo: "Solo", agency: "Agency" };
// The copy spec generator reads no file, so those three counts do not apply to it.
const applies = (tool: ToolId, event: ToolEvent) => tool !== "copy-spec-generator" || !["file_loaded", "sample_loaded", "file_error"].includes(event);
const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

function AdminPage() {
  const { session } = useSession();
  const allowed = isAdminUser(session?.user);
  const [range, setRange] = useState<"d7" | "d30">("d7");
  const fetchOverview = useServerFn(getAdminOverview);
  const q = useQuery({ queryKey: ["admin-overview"], queryFn: () => fetchOverview(), enabled: allowed });

  if (!allowed) return <Card><p className="text-sm text-muted-foreground">This page is not available.</p></Card>;
  if (q.isLoading) return <div className="space-y-3"><div className="h-8 w-40 animate-pulse rounded-md bg-muted" /><div className="h-40 animate-pulse rounded-lg border border-border bg-muted/60" /></div>;
  if (q.error || !q.data) return <Card><p className="text-sm text-destructive">Could not load the overview.</p></Card>;

  const { orgs, stripe, tools } = q.data;
  const stats = [
    { label: "Agencies", value: String(orgs.length) },
    { label: "Stripe customers", value: String(orgs.filter((o) => o.stripeCustomer).length) },
    { label: "On trial", value: String(stripe.trialing) },
    { label: "Paying", value: String(stripe.active) },
    { label: "Overdue", value: String(stripe.pastDue) },
    { label: "Monthly revenue (MRR)", value: money(stripe.mrrCents) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-display text-title">Owner overview</h1>
        <span className="text-xs text-muted-foreground">Stripe: {stripe.live ? "live" : "test mode"}</span>
      </div>
      {stripe.error && <Card><p className="text-sm text-destructive">Stripe: {stripe.error}</p></Card>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}><p className="text-xs text-muted-foreground">{s.label}</p><p className="mt-1 text-2xl font-semibold">{s.value}</p></Card>
        ))}
      </div>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Last 7 days</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            { label: "New agencies", value: q.data.week.newAgencies },
            { label: "Requests created", value: q.data.week.newRequests },
            { label: "Client deliveries", value: q.data.week.clientDeliveries },
            { label: "Files uploaded", value: q.data.week.filesUploaded },
            { label: "Feedback", value: q.data.week.newFeedback },
          ].map((s) => (
            <Card key={s.label}><p className="text-xs text-muted-foreground">{s.label}</p><p className="mt-1 text-2xl font-semibold">{s.value}</p></Card>
          ))}
        </div>
      </section>
      <section className="space-y-2" aria-label="Free tools">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="min-w-0 text-sm font-semibold">Free tools <span className="font-normal text-muted-foreground">· visits where each thing happened</span></h2>
          <div role="group" aria-label="Period" className="segmented flex shrink-0 gap-0.5 rounded-md p-0.5 text-xs">
            {([["d7", "7 days"], ["d30", "30 days"]] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={range === id} onClick={() => setRange(id)}
                className={`rounded px-2.5 py-1 transition-colors ${range === id ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground"}`}>{label}</button>
            ))}
          </div>
        </div>
        {!tools.ready ? (
          <Card><p className="text-sm text-muted-foreground">Not counting yet. Run db/0034_tool_insights.sql in the Supabase SQL Editor, then reload this page.</p></Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr><th className="p-3">Tool</th>{TOOL_EVENTS.map((e) => <th key={e} className="whitespace-nowrap p-3">{EVENT_LABEL[e]}</th>)}</tr>
              </thead>
              <tbody>
                {tools.usage.map((t) => (
                  <tr key={t.tool} className="border-b border-border last:border-0">
                    <td className="whitespace-nowrap p-3 font-medium">{t.label}</td>
                    {TOOL_EVENTS.map((e) => <td key={e} className="p-3 tabular-nums">{applies(t.tool, e) ? t[range][e].toLocaleString("en-US") : "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
        <p className="text-xs text-muted-foreground">Anonymous counts, crawlers left out. No file, file name or visitor text is stored.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Feedback <span className="font-normal text-muted-foreground">· {q.data.feedback.length}</span></h2>
        {q.data.feedback.length === 0 ? (
          <Card><p className="text-sm text-muted-foreground">Nothing yet. Messages sent from the app and from the free tools land here and in your inbox.</p></Card>
        ) : (
          <Card className="divide-y divide-border p-0">
            {q.data.feedback.map((f) => (
              <div key={f.id} className="p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded border border-border px-1.5 py-0.5 font-medium capitalize text-foreground">{f.kind}</span>
                  {f.tool && <span className="rounded border border-border px-1.5 py-0.5 text-foreground">Free tool</span>}
                  {f.email ? <a className="underline" href={`mailto:${f.email}`}>{f.email}</a> : <span>{f.tool ? "No email left" : "—"}</span>}
                  <span>· {fmtDate(f.createdAt)}</span>
                  {f.page && <span>· {f.page}</span>}
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm">{f.message}</p>
              </div>
            ))}
          </Card>
        )}
      </section>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr><th className="p-3">Agency</th><th className="p-3">Owner</th><th className="p-3">Plan</th><th className="p-3">Status</th><th className="p-3">Requests</th><th className="p-3">Delivered</th><th className="p-3">Storage</th><th className="p-3">Trial / renewal</th><th className="p-3">Stripe</th><th className="p-3">Joined</th></tr>
          </thead>
          <tbody>
            {orgs.map((o) => (
              <tr key={o.id} className="border-b border-border last:border-0">
                <td className="p-3 font-medium">{o.name}</td>
                <td className="p-3">{o.ownerEmail ?? "—"}</td>
                <td className="p-3">{PLAN[o.plan] ?? o.plan}</td>
                <td className="p-3">{o.status}</td>
                <td className="p-3 tabular-nums">{o.requests}</td>
                <td className="p-3 tabular-nums">{o.delivered}</td>
                <td className="p-3 tabular-nums">{o.storageMb} MB</td>
                <td className="p-3">{o.periodEndsAt ? fmtDate(o.periodEndsAt) : o.trialEndsAt ? fmtDate(o.trialEndsAt) : "—"}</td>
                <td className="p-3">
                  {o.stripeCustomer ? (
                    <a className="underline" target="_blank" rel="noreferrer" href={`https://dashboard.stripe.com/${stripe.live ? "" : "test/"}customers/${o.stripeCustomer}`}>Open</a>
                  ) : "—"}
                </td>
                <td className="p-3">{fmtDate(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
