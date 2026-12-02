import type React from "react";

/** Measure state shared by every limit in the brand: within, near (≥90%), over. */
export function measureState(count: number, limit: number): "within" | "near" | "over" {
  if (count > limit) return "over";
  if (count >= limit * 0.9) return "near";
  return "within";
}

const TONE = { within: "text-seal", near: "text-warn-foreground", over: "text-over" } as const;

/** Spec-sheet label: a field name and its measure, like a callout on a print proof. */
export function SpecLabel({ field, measure, className = "" }: { field: string; measure?: string; className?: string }) {
  return (
    <p className={"spec-label " + className}>
      <span className="text-foreground">{field}</span>
      {measure && <><span aria-hidden className="h-px w-6 bg-border" /><span className="tabular-nums">{measure}</span></>}
    </p>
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
