/** Free tools that report anonymous usage and accept feedback without an account. */
export const TOOL_IDS = ["site-migrator", "webflow-to-framer", "copy-spec-generator"] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export const TOOL_LABEL: Record<ToolId, string> = {
  "site-migrator": "WordPress migrator",
  "webflow-to-framer": "Webflow to Framer",
  "copy-spec-generator": "Copy spec generator",
};

/** What is counted. Only the event name leaves the browser, never a file, a file name or any text. */
export const TOOL_EVENTS = ["opened", "file_loaded", "sample_loaded", "file_error", "exported", "demo_clicked", "trial_clicked"] as const;
export type ToolEvent = (typeof TOOL_EVENTS)[number];

export const EVENT_LABEL: Record<ToolEvent, string> = {
  opened: "Opened",
  file_loaded: "Own file",
  sample_loaded: "Sample",
  file_error: "File errors",
  exported: "Exports",
  demo_clicked: "Demo clicks",
  trial_clicked: "Trial clicks",
};

export const FEEDBACK_KINDS = ["problem", "idea", "question"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
/** The database holds 2000 characters; the rest is room for the import label below. */
export const TOOL_FEEDBACK_MAX = 1950;

/** Where a visitor imported the file when a report is about an import. */
export const IMPORT_TARGETS = ["Webflow", "Framer"] as const;
export type ImportTarget = (typeof IMPORT_TARGETS)[number];

/** Import reports carry the platform as a first line label, so they need no column of their own. */
export const labelImport = (message: string, target?: ImportTarget) => (target ? `Import into ${target}: ${message.trim()}` : message);

export function readImport(stored: string): { target?: ImportTarget; message: string } {
  const target = IMPORT_TARGETS.find((t) => stored.startsWith(`Import into ${t}: `));
  return target ? { target, message: stored.slice(`Import into ${target}: `.length) } : { message: stored };
}

export type UsageRow = { day: string; tool: string; event: string; count: number };
export type Counts = Record<ToolEvent, number>;
export type ToolUsage = { tool: ToolId; label: string; d7: Counts; d30: Counts };

const empty = (): Counts => ({ opened: 0, file_loaded: 0, sample_loaded: 0, file_error: 0, exported: 0, demo_clicked: 0, trial_clicked: 0 });
const isTool = (v: string): v is ToolId => (TOOL_IDS as readonly string[]).includes(v);
const isEvent = (v: string): v is ToolEvent => (TOOL_EVENTS as readonly string[]).includes(v);

/** The UTC day `back` days before `today` (YYYY-MM-DD). */
export function dayBefore(today: string, back: number) {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/** Totals per tool for the last 7 and 30 days, today included. Unknown tools and events are ignored. */
export function summarizeUsage(rows: UsageRow[], today: string): ToolUsage[] {
  const from7 = dayBefore(today, 6);
  const from30 = dayBefore(today, 29);
  const out = TOOL_IDS.map((tool) => ({ tool, label: TOOL_LABEL[tool], d7: empty(), d30: empty() }));
  for (const r of rows) {
    if (!isTool(r.tool) || !isEvent(r.event) || r.day > today || r.day < from30) continue;
    const row = out.find((x) => x.tool === r.tool);
    if (!row) continue;
    const n = Number(r.count) || 0;
    row.d30[r.event] += n;
    if (r.day >= from7) row.d7[r.event] += n;
  }
  return out;
}
