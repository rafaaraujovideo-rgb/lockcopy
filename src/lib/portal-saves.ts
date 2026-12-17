export function exceedsLimit(text: string, limit?: number | null) {
  return limit != null && Array.from(text).length > limit;
}

type Draft = {
  text: string; savedText: string; limit: number | null;
  state: "" | "saving" | "saved" | "error"; error: string;
  timer?: ReturnType<typeof setTimeout>;
  running?: Promise<void>;
};

/** One queue per portal visit, not per mounted page. Only persisted answers are sent. */
export class PortalSaves {
  private drafts = new Map<string, Draft>();
  private listeners = new Set<() => void>();
  private version = 0;
  constructor(private save: (id: string, text: string) => Promise<void>) {}
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  snapshot = () => this.version;
  private emit() { this.version++; this.listeners.forEach((fn) => fn()); }
  get(id: string) { return this.drafts.get(id); }
  init(id: string, text: string, limit: number | null) {
    if (this.drafts.has(id)) return false;
    this.drafts.set(id, { text, savedText: text, limit, state: "", error: "" });
    return true;
  }
  retain(ids: Set<string>) {
    let changed = false;
    this.drafts.forEach((d, id) => {
      if (!ids.has(id)) { clearTimeout(d.timer); this.drafts.delete(id); changed = true; }
    });
    if (changed) this.emit();
  }
  get blocked() { return [...this.drafts.values()].some((d) => exceedsLimit(d.text, d.limit) || d.state === "error"); }
  get pending() { return [...this.drafts.values()].some((d) => d.text !== d.savedText || !!d.running); }
  edit(id: string, text: string) {
    const d = this.drafts.get(id);
    if (!d) return;
    clearTimeout(d.timer);
    d.text = text; d.error = "";
    d.state = exceedsLimit(text, d.limit) || text === d.savedText ? "" : "saving";
    if (d.state === "saving") d.timer = setTimeout(() => { void this.persist(id).catch(() => undefined); }, 800);
    this.emit();
  }
  private async persist(id: string): Promise<void> {
    const d = this.drafts.get(id);
    if (!d) return;
    clearTimeout(d.timer);
    if (d.running) { await d.running; return this.persist(id); }
    if (exceedsLimit(d.text, d.limit)) throw new Error("Shorten answers above their character limit before sending.");
    if (d.text === d.savedText) return;
    const text = d.text;
    d.state = "saving";
    d.running = this.save(id, text);
    this.emit();
    try {
      await d.running;
      d.savedText = text;
      d.state = d.text === text ? "saved" : "saving";
    } catch (e) {
      d.state = "error";
      d.error = e instanceof Error ? e.message : "Unable to save";
      throw e;
    } finally { delete d.running; this.emit(); }
    if (d.text !== d.savedText) await this.persist(id);
  }
  async flush() {
    if (this.blocked) throw new Error("Fix answers above their limit or not saved before sending.");
    await Promise.all([...this.drafts.keys()].map((id) => this.persist(id)));
    if (this.blocked || this.pending) throw new Error("Some answers are not saved. Please try again.");
  }
  dispose() { this.drafts.forEach((d) => clearTimeout(d.timer)); }
}