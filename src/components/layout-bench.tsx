import { useEffect, useRef, useState } from "react";
import { Lock, Volume2, VolumeX } from "lucide-react";
import photo from "@/assets/bakery_hero.webp.asset.json";
import { measureState } from "@/components/spec";

/**
 * The landing signature: a real website section that reacts to the client's copy.
 * With limits on, text can never break the design. With "sent by email", it spills
 * over the layout — the problem Lockcopy exists to remove. All motion is triggered by
 * the visitor and turned off for reduced motion.
 */
const LIMIT = 48;
const MAX_LINES = 3;
const FIT = "Sourdough baked by hand, every morning";
const EMAIL = "Fresh sourdough and pastries, baked by hand every single morning on Elm Street since 1987 by our family";

type Mode = "limits" | "email";
type Phase = "editing" | "review" | "approved" | "bounced";

let audio: AudioContext | null = null;
function tick(freq: number, gain = 0.035) {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    o.type = "triangle";
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.05);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.06);
  } catch {
    /* Sound is optional. */
  }
}

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function LayoutBench() {
  const [mode, setMode] = useState<Mode>("limits");
  const [text, setText] = useState(FIT);
  const [phase, setPhase] = useState<Phase>("editing");
  const [sound, setSound] = useState(false);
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
      if (sound) tick(fits ? 1320 : 220, 0.05);
    }, reduced() ? 0 : 900);
    return () => window.clearTimeout(t);
  }, [phase, lines, sound]);

  const onType = (v: string) => {
    if (phase === "approved") return;
    if (phase === "bounced") setPhase("editing");
    if (mode === "limits" && v.length > LIMIT) {
      setText(v.slice(0, LIMIT));
      shake();
      if (sound) tick(180, 0.06);
      return;
    }
    setText(v);
    if (sound) tick(v.length > text.length ? 1800 : 1200);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setPhase("editing");
    setText(m === "email" ? EMAIL : (text.length > LIMIT ? FIT : text));
  };

  const over = lines > MAX_LINES;
  const extra = Math.max(0, lines - MAX_LINES);
  const state = mode === "limits" ? measureState(text.length, LIMIT) : over ? "over" : "within";
  const cursorAt = phase === "editing" ? { left: "78%", top: "86%" } : { left: "56%", top: "16%" };

  return (
    <div className="overflow-hidden rounded-lg border border-foreground/15 bg-card shadow-card">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-muted/50 px-4 py-2.5">
        <p className="min-w-0 truncate text-xs"><span className="font-medium">Bloom Bakery</span><span className="text-muted-foreground"> · Home · Hero section</span></p>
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
            <button type="button" aria-pressed={sound} onClick={() => { setSound(!sound); if (!sound) tick(1500); }} className="inline-flex items-center gap-1.5 text-micro text-muted-foreground hover:text-foreground">
              {sound ? <Volume2 aria-hidden className="h-3.5 w-3.5" /> : <VolumeX aria-hidden className="h-3.5 w-3.5" />}Sound {sound ? "on" : "off"}
            </button>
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
              <span className="flex items-center gap-1.5 font-semibold"><span aria-hidden className="size-2 rounded-full bg-seal" />Bloom</span>
              <span className="flex gap-3 text-muted-foreground"><span>Menu</span><span>Visit</span><span>Order</span></span>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] sm:gap-5 sm:p-5">
              <div className="bench-col min-w-0">
                <p className="text-micro text-muted-foreground">Elm Street · since 1987</p>
                <div ref={box} className="bench-box relative mt-7" data-state={over ? "over" : phase === "approved" ? "approved" : "fits"}>
                  <span aria-hidden className="bench-dim font-mono text-micro tabular-nums">{boxW ? `${boxW} px` : "…"} · {Math.min(lines, 99)} / {MAX_LINES} lines</span>
                  <p ref={head} aria-live="polite" className="bench-head font-bold">{text || "\u00a0"}</p>
                  {phase === "approved" && <span className="demo-lock-stamp absolute -right-1 -top-3 inline-flex items-center gap-1 rounded bg-seal px-1.5 py-0.5 text-micro font-medium text-primary-foreground"><Lock aria-hidden className="h-3 w-3" />Approved</span>}
                </div>
                <p className="relative mt-3 text-micro leading-relaxed text-muted-foreground">Order before 9pm, pick up warm at 7am.</p>
                <span className="mt-3 inline-block rounded bg-primary px-2.5 py-1 text-micro font-medium text-primary-foreground">Order for pickup</span>
              </div>
              <img src={photo.url} alt="Sourdough loaves and croissants on a linen cloth" width={720} height={900} fetchPriority="high" className="aspect-[16/9] h-auto w-full rounded object-cover sm:aspect-[4/5]" />
            </div>

            {/* Studio cursor */}
            <div aria-hidden className="bench-cursor pointer-events-none absolute" style={cursorAt}>
              <svg width="14" height="18" viewBox="0 0 14 18" className="text-primary"><path d="M1 1l12 9.5-5.6.7 3.3 5.8-2.2 1-3.2-5.9L1 15z" fill="currentColor" stroke="var(--card)" strokeWidth="1" /></svg>
              <span className="ml-3 inline-block whitespace-nowrap rounded bg-primary px-1.5 py-0.5 text-micro font-medium text-primary-foreground">Ana · Norte Studio</span>
              {phase === "bounced" && <p className="animate-lc-in -ml-20 mt-1 w-44 rounded-md border border-border bg-card p-2 text-micro text-foreground shadow-card">"This breaks the hero. Can you cut it down and resend?"</p>}
            </div>
          </div>

          <p role="status" className={"mt-3 flex items-center gap-2 text-xs font-medium " + (over ? "text-over" : "text-seal")}>
            <span aria-hidden className={"size-1.5 rounded-full " + (over ? "bg-over" : "bg-seal")} />
            {over
              ? `Breaks the layout: ${extra} ${extra === 1 ? "line" : "lines"} over. Another round of emails.`
              : phase === "approved" ? "Approved and locked. Ready to export." : "Fits the design. Nothing to fix later."}
          </p>
        </div>
      </div>
    </div>
  );
}
