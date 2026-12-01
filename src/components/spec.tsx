import type React from "react";

/** Measure state shared by every limit in the brand: within, near (≥90%), over. */
export function measureState(count: number, limit: number): "within" | "near" | "over" {
  if (count > limit) return "over";
  if (count >= limit * 0.9) return "near";
  return "within";
}

const TONE = { within: "text-seal", near: "text-warn-foreground", over: "text-over" } as const;
const FILL = { within: "bg-seal", near: "bg-warn-foreground", over: "bg-over" } as const;

/** Spec-sheet label: a field name and its measure, like a callout on a print proof. */
export function SpecLabel({ field, measure, className = "" }: { field: string; measure?: string; className?: string }) {
  return (
    <p className={"spec-label " + className}>
      <span className="text-foreground">{field}</span>
      {measure && <><span aria-hidden className="h-px w-6 bg-border" /><span className="tabular-nums">{measure}</span></>}
    </p>
  );
}

/** A ruler with tick marks; the filled part shows how much of the limit is used. */
export function Ruler({ count, limit, ticks = 10, className = "" }: { count: number; limit: number; ticks?: number; className?: string }) {
  const state = measureState(count, limit);
  const pct = Math.min(100, (count / limit) * 100);
  return (
    <div aria-hidden className={"relative h-2.5 " + className}>
      <div className="absolute inset-x-0 bottom-0 h-px bg-border" />
      {Array.from({ length: ticks + 1 }, (_, i) => (
        <span key={i} className="absolute bottom-0 w-px bg-border" style={{ left: `${(i / ticks) * 100}%`, height: i % 5 === 0 ? 10 : 5 }} />
      ))}
      <div className={"demo-limit-bar absolute bottom-0 left-0 h-0.5 " + FILL[state]} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Live counter "62 / 70" coloured by measure state. */
export function LimitCounter({ count, limit, suffix, className = "" }: { count: number; limit: number; suffix?: string; className?: string }) {
  const state = measureState(count, limit);
  return (
    <span className={"text-micro font-medium tabular-nums " + TONE[state] + " " + className} data-state={state}>
      {count} / {limit}{suffix ? ` ${suffix}` : ""}
    </span>
  );
}

/** Text that passes the limit is struck through, like a cut on a proof. */
export function OverflowMark({ text, limit }: { text: string; limit: number }): React.ReactNode {
  if (text.length <= limit) return text;
  return <>{text.slice(0, limit)}<del className="overflow-cut">{text.slice(limit)}</del></>;
}
