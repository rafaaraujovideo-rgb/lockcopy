import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { sortRequests, type SortKey } from "@/lib/request-sort";
import { SearchX } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { getTeamState } from "@/lib/team.functions";
import { matchesAssignee } from "@/lib/team";

import { listRequests, setArchived } from "@/lib/api.functions";
import { useWorkspace } from "@/lib/workspace";
import { fmtDate, friendlyError, requestLinkState } from "@/lib/lockcopy";
import { Badge, Card, inputClass } from "@/components/ui-bits";
import { Onboarding } from "@/components/onboarding";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/app/")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { checkout?: "ok" | "cancel"; assignee?: string } => ({
    ...(s["checkout"] === "ok" || s["checkout"] === "cancel" ? { checkout: s["checkout"] } : {}),
    ...(typeof s["assignee"] === "string" ? { assignee: s["assignee"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Requests — Lockcopy" },
      { name: "description", content: "Track the progress of your clients' content requests." },
      { property: "og:title", content: "Requests — Lockcopy" },
      { property: "og:description", content: "Track the progress of content requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { checkout, assignee } = Route.useSearch();
  const navigate = Route.useNavigate();
  const responsibleFilter = assignee === "me" || assignee === "unassigned" ? assignee : "all";
  const ws = useWorkspace();
  const { session } = useSession();
  const q = useQuery({ queryKey: ["requests"], queryFn: () => listRequests() });
  const readTeam = useServerFn(getTeamState);
  const team = useQuery({ queryKey: ["team", ws.data?.org?.id, session?.user.id], enabled: !!ws.data?.org && !!session, queryFn: () => readTeam({ data: { orgId: ws.data!.org!.id } }) });
  const assignments = new Map((team.data?.assignments ?? []).map((a) => [a.request_id, a.assigned_to]));
  const limit = ws.data?.limits?.requests_limit ?? 1;
  const active = ws.data?.activeRequests ?? 0;
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [compact, setCompact] = useState(false);
  useEffect(() => { try { setCompact(localStorage.getItem("lc-density") === "compact"); } catch { /* ignore */ } }, []);
  const toggleDensity = () => setCompact((c) => { try { localStorage.setItem("lc-density", c ? "comfortable" : "compact"); } catch { /* ignore */ } return !c; });
  const all = q.data ?? [];
  const term = search.trim().toLowerCase();
  const rows = sortRequests(all.filter((r) => tabMatch(tab, r) && (!team.data?.available || matchesAssignee(assignments.get(r.id) ?? null, responsibleFilter, session?.user.id)) && (!term || `${r.client_name} ${r.title} ${r.client_email ?? ""}`.toLowerCase().includes(term))), sort);
  const toggleArchive = async (e: React.MouseEvent, id: string, archived: boolean) => {
    e.preventDefault(); e.stopPropagation();
    await setArchived({ data: { requestId: id, archived } });
    await Promise.all([qc.invalidateQueries({ queryKey: ["requests"] }), qc.invalidateQueries({ queryKey: ["workspace"] })]);
  };

  return (
    <div className="space-y-6">
      {checkout === "ok" && (
        <Card className="bg-accent text-sm text-accent-foreground">Card added. It can take a few seconds for Stripe to confirm.</Card>
      )}
      {checkout === "cancel" && <Card className="text-sm text-muted-foreground">No card was added. Nothing was charged.</Card>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div><h1 className="font-display text-title">Requests</h1></div>
          <p className="mt-1 text-xs tabular-nums text-muted-foreground">{active} / {limit} active requests on your plan</p>
        </div>
      </div>
      {q.isLoading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading requests">
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted" />
          <div className="overflow-hidden rounded-xl bg-card shadow-window">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-border px-4 py-3 last:border-b-0 sm:grid-cols-[1fr_9rem_10rem_7rem]">
                <div className="space-y-1.5"><div className="h-3.5 w-36 animate-pulse rounded bg-muted" /><div className="h-2.5 w-24 animate-pulse rounded bg-muted/70" /></div>
                <div className="hidden h-2.5 w-16 animate-pulse rounded bg-muted sm:block" />
                <div className="hidden h-1.5 animate-pulse rounded-full bg-muted sm:block" />
                <div className="h-4 w-16 animate-pulse justify-self-end rounded-md bg-muted" />
              </div>
            ))}
          </div>
        </div>
      ) : q.error ? (
        <Card><p className="text-sm text-destructive">{friendlyError(q.error)}</p></Card>
      ) : !q.data?.length && ws.data?.org ? (
        <Onboarding org={ws.data.org} email={session?.user.email ?? ""} />
      ) : (
        <div className="space-y-4">
          {team.error && <p role="alert" className="text-xs text-destructive">Responsible teammates could not be loaded. {friendlyError(team.error)}</p>}
          <dl className="flex flex-wrap gap-x-6 gap-y-2 border-b border-border pb-4 text-sm">
            {[
              ["Active", active],
              ["Waiting on client", (q.data ?? []).filter((r) => (r.status === "sent" || r.status === "in_progress") && r.fieldsDone < r.fieldsTotal).length],
              ["To review", (q.data ?? []).filter((r) => r.fieldsTotal > 0 && r.fieldsDone === r.fieldsTotal && r.status !== "completed").length],
              ["Approved", (q.data ?? []).filter((r) => r.status === "completed").length],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex items-baseline gap-1.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="order-first font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input className={inputClass + " sm:max-w-xs"} type="search" placeholder="Search client or request" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search requests" />
            <div className="segmented flex flex-wrap gap-0.5 rounded-md p-0.5" role="tablist">
              {TABS.map(([k, label]) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-md px-2.5 py-1 text-xs transition-colors ${tab === k ? "bg-card font-medium text-foreground shadow-card" : "text-muted-foreground hover:text-foreground"}`}>
                  {label} <span className="tabular-nums opacity-60">{all.filter((r) => tabMatch(k, r)).length}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              {team.data?.available && <select aria-label="Filter by responsible teammate" className="btn-quiet h-8 rounded-md px-2 text-xs" value={responsibleFilter} onChange={(e) => navigate({ to: ".", search: (prev) => ({ ...prev, assignee: e.target.value }) })}><option value="all">All teammates</option><option value="me">Assigned to me</option><option value="unassigned">Unassigned</option></select>}
              <select aria-label="Sort requests" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="btn-quiet h-8 rounded-md px-2 text-xs">
                <option value="recent">Newest first</option>
                <option value="due">Due soonest</option>
                <option value="progress">Least complete</option>
              </select>
              <button type="button" onClick={toggleDensity} aria-pressed={compact} className="btn-quiet h-8 rounded-md px-2.5 text-xs">{compact ? "Comfortable view" : "Compact view"}</button>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl bg-card shadow-window">
            {rows.length === 0 && (
              <div className="flex flex-col items-start gap-2 px-4 py-8">
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground"><SearchX className="h-4 w-4" /></span>
                <p className="text-sm font-medium">No requests match{term ? ` "${search.trim()}"` : " this view"}</p>
                <p className="text-xs text-muted-foreground">Try another client name, or switch tabs.</p>
                {(term || tab !== "all" || responsibleFilter !== "all") && <button type="button" onClick={() => { setSearch(""); setTab("all"); void navigate({ to: ".", search: (prev) => ({ ...prev, assignee: "all" }) }); }} className="mt-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs shadow-card hover:bg-muted">Clear filters</button>}
              </div>
            )}
            <div className="hidden grid-cols-[1fr_9rem_10rem_7rem] gap-4 border-b border-border bg-muted/50 px-4 py-2 sm:grid">
              <span className="eyebrow">Client</span><span className="eyebrow">Due</span><span className="eyebrow">Progress</span><span className="eyebrow text-right">Status</span>
            </div>
            {rows.map((r) => {
              const pct = r.fieldsTotal ? Math.round((r.fieldsDone / r.fieldsTotal) * 100) : 0;
              return (
                <Link key={r.id} to="/app/requests/$id" params={{ id: r.id }} className={`group relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-border px-4 ${compact ? "py-1.5" : "py-3"} outline-hidden transition-colors duration-150 last:border-b-0 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:origin-center before:scale-y-0 before:bg-primary before:transition-transform before:duration-200 hover:bg-muted/50 hover:before:scale-y-100 focus-visible:bg-muted/50 focus-visible:before:scale-y-100 sm:grid-cols-[1fr_9rem_10rem_7rem] motion-reduce:before:transition-none`}>
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold tracking-tight">{r.client_name}</p>
                    {!compact && <p className="truncate text-xs text-muted-foreground">{r.title}</p>}
                    {team.data?.available && <p className="mt-1 truncate text-xs text-muted-foreground" title={team.data.members.find((m) => m.user_id === assignments.get(r.id))?.email ?? "Unassigned"}>{assignments.get(r.id) === session?.user.id ? "Assigned to you" : team.data.members.find((m) => m.user_id === assignments.get(r.id))?.email ?? "Unassigned"}</p>}
                  </div>
                  <span className="hidden text-xs tabular-nums text-muted-foreground sm:block">{fmtDate(r.due_date)}</span>
                  <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
                    <span className="text-xs tabular-nums tabular-nums text-muted-foreground">{pct}%</span>
                  </div>
                  <span className="row-start-1 col-start-2 flex items-center gap-2 justify-self-end sm:row-auto sm:col-auto">
                    <button onClick={(e) => toggleArchive(e, r.id, r.status !== "archived")} className="rounded px-1.5 py-0.5 text-xs text-muted-foreground opacity-100 hover:bg-muted hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100">{r.status === "archived" ? "Restore" : "Archive"}</button>
                    <Badge s={requestLinkState(r)} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

type Tab = "all" | "waiting" | "review" | "approved" | "archived";
type Row = { status: string; fieldsDone: number; fieldsTotal: number };
const TABS: Array<[Tab, string]> = [["all", "Open"], ["waiting", "Waiting on client"], ["review", "To review"], ["approved", "Approved"], ["archived", "Archived"]];
function tabMatch(t: Tab, r: Row) {
  if (t === "archived") return r.status === "archived";
  if (r.status === "archived") return false;
  if (t === "waiting") return (r.status === "sent" || r.status === "in_progress") && r.fieldsDone < r.fieldsTotal;
  if (t === "review") return r.fieldsTotal > 0 && r.fieldsDone === r.fieldsTotal && r.status !== "completed";
  if (t === "approved") return r.status === "completed";
  return true;
}
