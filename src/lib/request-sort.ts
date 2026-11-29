export type SortKey = "due" | "progress" | "recent";
type Sortable = { due_date: string | null; created_at: string; fieldsDone: number; fieldsTotal: number };

const pct = (r: Sortable) => (r.fieldsTotal ? r.fieldsDone / r.fieldsTotal : 0);

/** Due: soonest deadline first, no deadline last. Progress: least complete first. Recent: newest first. */
export function sortRequests<T extends Sortable>(rows: T[], key: SortKey): T[] {
  const out = [...rows];
  if (key === "due") out.sort((a, b) => (a.due_date ? Date.parse(a.due_date) : Infinity) - (b.due_date ? Date.parse(b.due_date) : Infinity));
  else if (key === "progress") out.sort((a, b) => pct(a) - pct(b));
  else out.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return out;
}
