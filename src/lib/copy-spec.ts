// Copy spec generator: section presets, the text brief it produces and the compact
// shape handed to /demo. Pure and client-safe; nothing here is saved anywhere.

export type SpecField = { label: string; max: number };
export type SpecSection = { title: string; fields: SpecField[] };

export const MAX_LIMIT = 5000;
export const MAX_SECTIONS = 12;
export const MAX_FIELDS = 20;
const MAX_TITLE = 60;
const MAX_LABEL = 80;

/** Starting limits for a typical marketing site. Where the website content template guide covers a text, both use the same limit. */
export const SECTION_PRESETS: SpecSection[] = [
  { title: "Hero", fields: [
    { label: "Headline", max: 60 },
    { label: "Subheadline", max: 140 },
    { label: "Main button label", max: 24 },
  ] },
  { title: "Features", fields: [
    { label: "Section title", max: 50 },
    { label: "Feature title", max: 40 },
    { label: "Feature description", max: 120 },
  ] },
  { title: "About", fields: [
    { label: "Short story", max: 600 },
    { label: "Team member bio", max: 160 },
    { label: "Value or principle", max: 100 },
  ] },
  { title: "Services", fields: [
    { label: "Service name", max: 40 },
    { label: "Card summary", max: 120 },
    { label: "Detail page text", max: 1200 },
  ] },
  { title: "Testimonials", fields: [
    { label: "Quote", max: 220 },
    { label: "Name and role", max: 60 },
  ] },
  { title: "Pricing", fields: [
    { label: "Plan name", max: 24 },
    { label: "Plan summary", max: 90 },
    { label: "Included item", max: 60 },
  ] },
  { title: "FAQ", fields: [
    { label: "Question", max: 90 },
    { label: "Answer", max: 400 },
  ] },
  { title: "Contact", fields: [
    { label: "Form intro sentence", max: 120 },
    { label: "Opening hours line", max: 40 },
  ] },
  { title: "Case study", fields: [
    { label: "Project title", max: 60 },
    { label: "Project summary", max: 160 },
    { label: "The problem", max: 500 },
    { label: "What we did", max: 800 },
    { label: "The result", max: 300 },
  ] },
  { title: "Blog post", fields: [
    { label: "Post title", max: 70 },
    { label: "Post summary", max: 160 },
    { label: "Author bio", max: 160 },
  ] },
  { title: "SEO", fields: [
    { label: "Search title", max: 60 },
    { label: "Search description", max: 155 },
  ] },
  { title: "Footer", fields: [
    { label: "Closing sentence", max: 120 },
    { label: "Legal line", max: 100 },
  ] },
];

export const DEFAULT_SECTIONS = ["Hero", "Services", "About", "Contact"];

/** Keeps a typed limit inside 1..MAX_LIMIT; anything unreadable falls back to 1. */
export function clampLimit(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_LIMIT);
}

/** Drops unnamed fields and empty sections, so the brief never lists a blank line. */
export function cleanSpec(sections: SpecSection[]): SpecSection[] {
  return sections
    .map((s) => ({
      title: s.title.trim() || "Untitled section",
      fields: s.fields.filter((f) => f.label.trim() !== "").map((f) => ({ label: f.label.trim(), max: clampLimit(f.max) })),
    }))
    .filter((s) => s.fields.length > 0);
}

export const sectionTotal = (s: SpecSection) => s.fields.reduce((sum, f) => sum + clampLimit(f.max), 0);

/** The brief a designer pastes into an email, doc or Notion page. */
export function specToMarkdown(project: string, sections: SpecSection[]): string {
  const clean = cleanSpec(sections);
  const name = project.trim();
  const head = `# ${name ? `${name}: website copy spec` : "Website copy spec"}\n\nPlease keep every text inside its character limit (spaces included). The limits come from the design, so longer text will not fit.`;
  if (clean.length === 0) return `${head}\n`;
  const body = clean
    .map((s) => `## ${s.title}\n` + s.fields.map((f) => `- [ ] ${f.label} (max ${clampLimit(f.max)} characters)`).join("\n"))
    .join("\n\n");
  return `${head}\n\n${body}\n`;
}

/** Validates a spec that arrived in a URL. Anything malformed is dropped rather than trusted. */
export function parseSpec(raw: unknown): SpecSection[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: SpecSection[] = [];
  for (const item of raw.slice(0, MAX_SECTIONS)) {
    if (typeof item !== "object" || item === null) continue;
    const rec = item as Record<string, unknown>;
    const title = rec["title"];
    const fields = rec["fields"];
    if (typeof title !== "string" || !Array.isArray(fields)) continue;
    const clean: SpecField[] = [];
    for (const f of fields.slice(0, MAX_FIELDS)) {
      if (typeof f !== "object" || f === null) continue;
      const fr = f as Record<string, unknown>;
      const label = fr["label"];
      const max = fr["max"];
      if (typeof label !== "string" || label.trim() === "" || typeof max !== "number") continue;
      clean.push({ label: label.trim().slice(0, MAX_LABEL), max: clampLimit(max) });
    }
    if (clean.length > 0) out.push({ title: title.trim().slice(0, MAX_TITLE) || "Untitled section", fields: clean });
  }
  return out.length > 0 ? out : undefined;
}

export type SpecDraft = { project: string; sections: SpecSection[] };

/** Validates a draft from browser storage or a shared link with the same rules as a spec in a URL. */
export function parseDraft(raw: unknown): SpecDraft | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const rec = raw as Record<string, unknown>;
  const sections = parseSpec(rec["sections"]);
  const project = rec["project"];
  return sections ? { project: typeof project === "string" ? project.slice(0, MAX_TITLE) : "", sections } : undefined;
}

const SHARE_PREFIX = "#spec=";

/** Packs a spec into the part of an address after "#", which browsers never send to a server. */
export function shareHash(project: string, sections: SpecSection[]): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ project: project.trim(), sections: cleanSpec(sections) }));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return SHARE_PREFIX + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Reads a shared spec back. A cut or edited link gives undefined. */
export function readShareHash(hash: string): SpecDraft | undefined {
  if (!hash.startsWith(SHARE_PREFIX)) return undefined;
  try {
    const binary = atob(hash.slice(SHARE_PREFIX.length).replace(/-/g, "+").replace(/_/g, "/"));
    return parseDraft(JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)))));
  } catch {
    return undefined;
  }
}

/** Moves the same section objects; field values and export order stay intact. */
export function moveSpecSection<T extends { id: number }>(sections: T[], id: number, direction: -1 | 1): T[] {
  const from = sections.findIndex((s) => s.id === id);
  const to = from + direction;
  const section = sections[from];
  if (!section || to < 0 || to >= sections.length) return sections;
  const next = [...sections];
  next.splice(from, 1);
  next.splice(to, 0, section);
  return next;
}
