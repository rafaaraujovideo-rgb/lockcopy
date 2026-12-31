import { useState } from "react";

import { Card } from "@/components/ui-bits";
import type { AdminFeedback } from "@/lib/admin.functions";
import { fmtDate } from "@/lib/lockcopy";

const FILTERS = [["all", "All"], ["tools", "Free tools"], ["imports", "Import problems"], ["app", "App"]] as const;
type Filter = (typeof FILTERS)[number][0];

const matches = (f: AdminFeedback, filter: Filter) =>
  filter === "all" || (filter === "imports" ? !!f.target : filter === "tools" ? !!f.tool : !f.tool);

const tag = "rounded border border-border px-1.5 py-0.5 text-foreground";

/** Every message sent from the app and the free tools, newest first. */
export function AdminFeedbackList({ items }: { items: AdminFeedback[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = items.filter((f) => matches(f, filter));
  return (
    <section className="space-y-2" aria-label="Feedback">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Feedback <span className="font-normal text-muted-foreground">· {shown.length}</span></h2>
        {items.length > 0 && (
          <div role="group" aria-label="Show" className="segmented flex max-w-full gap-0.5 overflow-x-auto rounded-md p-0.5 text-xs">
            {FILTERS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
                className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 transition-colors ${filter === id ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground"}`}>{label}</button>
            ))}
          </div>
        )}
      </div>
      {shown.length === 0 ? (
        <Card><p className="text-sm text-muted-foreground">{items.length === 0 ? "Nothing yet. Messages sent from the app and from the free tools land here and in your inbox." : "No messages of this kind yet."}</p></Card>
      ) : (
        <Card className="divide-y divide-border p-0">
          {shown.map((f) => (
            <div key={f.id} className="p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className={`${tag} font-medium capitalize`}>{f.target ? "Import problem" : f.kind}</span>
                {f.tool && <span className={tag}>{f.tool}</span>}
                {f.target && <span className={tag}>Imported into {f.target}</span>}
                {f.email ? <a className="underline" href={`mailto:${f.email}`}>{f.email}</a> : <span>{f.tool ? "No email left" : "—"}</span>}
                <span>· {fmtDate(f.createdAt)}</span>
                {!f.tool && f.page && <span>· {f.page}</span>}
              </div>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm">{f.message}</p>
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
