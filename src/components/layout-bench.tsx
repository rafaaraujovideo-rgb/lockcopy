import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import photo from "@/assets/studio_interior.jpg.asset.json";
import { measureState } from "@/components/spec";

/**
 * The landing signature: a real website section that reacts to the client's copy.
 * With limits on, text can never break the design. With "sent by email", it spills
 * over the layout — the problem Lockcopy exists to remove. Motion is triggered by the
 * visitor and turned off for reduced motion.
 */
const LIMIT = 48;
const MAX_LINES = 3;
const FIT = "Quiet homes, built around daylight";
const EMAIL = "We design calm, light-filled family homes and thoughtful renovations across Lisbon and the coast, working closely with every client";

type Mode = "limits" | "email";
type Phase = "editing" | "review" | "approved" | "bounced";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function LayoutBench() {
  const [mode, setMode] = useState<Mode>("limits");
  const [text, setText] = useState(FIT);
  const [phase, setPhase] = useState<Phase>("editing");
  const [lines, setLines] = useState(2);
  const [boxW, setBoxW] = useState(0);
  const head = useRef<HTMLParagraphElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  // Restart the shake without remounting the field, so typing keeps focus.
  const shake = () => {
    const el = field.current;
    if (!el) return;
    el.classList.remove("bench-nudge");
    void el.offsetWidth;
    el.classList.add("bench-nudge");
  };

  // Measure the real rendered headline: how many lines it takes in this column.
  useEffect(() => {
    const el = head.current;
    const b = box.current;
    if (!el || !b) return;
    const measure = () => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 1;
      setLines(Math.max(1, Math.round(el.scrollHeight / lh)));
      setBoxW(Math.round(b.getBoundingClientRect().width));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    return () => ro.disconnect();
  }, [text]);

  // The studio cursor travels to the headline, then the studio decides.
  useEffect(() => {
    if (phase !== "review") return;
    const t = window.setTimeout(() => {
      const fits = lines <= MAX_LINES;
      setPhase(fits ? "approved" : "bounced");
    }, reduced() ? 0 : 900);
    return () => window.clearTimeout(t);
  }, [phase, lines]);

  const onType = (v: string) => {
    if (phase === "approved") return;
    if (phase === "bounced") setPhase("editing");
    if (mode === "limits" && v.length > LIMIT) {
      setText(v.slice(0, LIMIT));
      shake();
      return;
    }
    setText(v);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setPhase("editing");
    setText(m === "email" ? EMAIL : (text.length > LIMIT ? FIT : text));
  };

  const over = lines > MAX_LINES;
  const extra = Math.max(0, lines - MAX_LINES);
  const state = mode === "limits" ? measureState(text.length, LIMIT) : over ? "over" : "within";

  return (
    <div className="overflow-hidden rounded-lg border border-foreground/15 bg-card shadow-card">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-muted/50 px-4 py-2.5">
        <p className="min-w-0 truncate text-xs"><span className="font-medium">Halden Architects</span><span className="text-muted-foreground"> · Home · Hero section</span></p>
        <div role="group" aria-label="How the copy arrives" className="relative grid grid-cols-2 rounded-md border border-border bg-background p-0.5 text-xs">
          <span aria-hidden className="pill absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded bg-card shadow-card" style={{ transform: mode === "email" ? "translateX(100%)" : "none" }} />
          {(["limits", "email"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => switchMode(m)} className={"relative rounded px-3 py-1 font-medium transition-colors " + (mode === m ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {m === "limits" ? "With Lockcopy" : "Sent by email"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        {/* Client side */}
        <div className="flex flex-col gap-4 border-b border-border p-5 md:border-b-0 md:border-r">
          <div>
            <p className="text-meta">Your client types</p>
            <label htmlFor="bench-headline" className="mt-3 block text-sm font-medium">Hero headline</label>
          </div>
          <div ref={field}>
            <textarea
              id="bench-headline"
              rows={3}
              value={text}
              disabled={phase === "approved"}
              onChange={(e) => onType(e.target.value)}
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2.5 text-sm leading-relaxed shadow-field outline-hidden transition-colors focus:border-primary disabled:opacity-70"
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-micro">
              <span className="text-muted-foreground">{mode === "limits" ? `Max ${LIMIT} characters · ${MAX_LINES} lines` : "No limit. Whatever arrives, arrives."}</span>
              <span key={text.length} data-state={state} className={"bench-count font-mono font-medium tabular-nums " + (state === "over" ? "text-over" : state === "near" ? "text-warn-foreground" : "text-seal")}>
                {text.length}{mode === "limits" ? ` / ${LIMIT}` : " chars"}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {phase === "approved" ? (
              <button type="button" onClick={() => setPhase("editing")} className="btn-quiet rounded-md px-3 py-1.5 text-xs font-medium">Unlock and edit</button>
            ) : (
              <button type="button" disabled={!text.trim() || phase === "review"} onClick={() => setPhase("review")} className="btn-primary rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50">{phase === "review" ? "Studio is reviewing…" : "Send to the studio"}</button>
            )}
          </div>
          <div className="mt-auto border-t border-border pt-4">
            <p className="text-meta">Also on this page</p>
            <ul className="mt-2 divide-y divide-border text-xs">
              {([["Subheadline", "Max 90 characters"], ["Cover photo", "Converted to WebP"], ["Button label", "Max 20 characters"]] as const).map(([f, m]) => (
                <li key={f} className="flex justify-between gap-3 py-2"><span>{f}</span><span className="text-muted-foreground">{m}</span></li>
              ))}
            </ul>
          </div>
        </div>

        {/* The live website */}
        <div className="relative bg-background p-4 md:p-6">
          <p className="text-meta mb-3">Your design, live</p>
          <div className="relative overflow-hidden rounded-md border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5 text-micro">
              <span className="flex items-center gap-1.5 font-semibold">Halden</span>
              <span className="flex gap-3 text-muted-foreground"><span>Work</span><span>Studio</span><span>Contact</span></span>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] sm:gap-5 sm:p-5">
              <div className="bench-col min-w-0">
                <p className="text-micro text-muted-foreground">Residential architecture · Lisbon</p>
                <div ref={box} className="bench-box relative mt-7" data-state={over ? "over" : phase === "approved" ? "approved" : "fits"}>
                  <span aria-hidden className="bench-dim font-mono text-micro tabular-nums">{boxW ? `${boxW} px` : "…"} · {Math.min(lines, 99)} / {MAX_LINES} lines</span>
                  <p ref={head} aria-live="polite" className="bench-head font-bold">{text || "\u00a0"}</p>
                  {phase === "approved" && <span className="demo-lock-stamp absolute -right-1 -top-3 inline-flex items-center gap-1 rounded bg-seal px-1.5 py-0.5 text-micro font-medium text-primary-foreground"><Lock aria-hidden className="h-3 w-3" />Approved</span>}
                </div>
                <p className="relative mt-3 text-micro leading-relaxed text-muted-foreground">Twelve homes a year, designed with the people who live in them.</p>
                <span className="mt-3 inline-block rounded bg-primary px-2.5 py-1 text-micro font-medium text-primary-foreground">See our work</span>
              </div>
              <img src={photo.url} alt="Calm living room with a linen sofa, oak floor and morning light" width={1152} height={1440} fetchPriority="high" className="aspect-[16/9] h-auto w-full rounded object-cover sm:aspect-[4/5]" />
            </div>

          </div>

          <p role="status" className={"mt-3 flex items-center gap-2 text-xs font-medium " + (over ? "text-over" : "text-seal")}>
            <span aria-hidden className={"size-1.5 rounded-full " + (over ? "bg-over" : "bg-seal")} />
            {over
              ? `Breaks the layout: ${extra} ${extra === 1 ? "line" : "lines"} over. Another round of emails.`
              : phase === "approved" ? "Approved by the studio and locked. Ready to export." : phase === "bounced" ? "Sent back by the studio: too long for this hero." : "Fits the design. Nothing to fix later."}
          </p>
        </div>
      </div>
    </div>
  );
}
