import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { HScroll } from "@/components/h-scroll";

/** Shared look of the client portal: used by /c/$token, /demo and the in-app client preview so they never drift. */

export function PortalMark({ logo, name, color }: { logo?: string | null; name: string; color?: string | null }) {
  if (logo) return <img src={logo} alt={name} className="h-7 max-w-[132px] shrink-0 object-contain" />;
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground" style={color ? { background: color } : undefined} aria-hidden>
      {(name.trim()[0] ?? "A").toUpperCase()}
    </span>
  );
}

export function PortalHeader({ mark, agency, context, title, pct, compact, titleAs: Title = "h1" }: { mark: ReactNode; agency: string; context: string; title: string; pct: number; compact?: boolean; titleAs?: "h1" | "h2" }) {
  return (
    <div className={"window-chrome border-b border-border " + (compact ? "px-4 py-3" : "px-5 py-4 md:px-8")}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {mark}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{agency}</p>
            <p className="text-meta truncate">{context}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-meta tabular-nums text-foreground">{pct}% done</span>
          <div className="segmented h-1.5 w-16 overflow-hidden rounded-full sm:w-28"><div className="h-full rounded-full bg-seal transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
        </div>
      </div>
      <Title className={(compact ? "mt-3 text-base font-medium" : "mt-4 text-title") + " text-balance"}>{title}</Title>
    </div>
  );
}

export type PortalTab = { key: string; title: string; done: number; total: number };

export function PortalTabs({ items, current, onSelect, label = "Pages" }: { items: PortalTab[]; current: number; onSelect: (i: number) => void; label?: string }) {
  return (
    <HScroll className="border-b border-border bg-muted/40">
      <nav aria-label={label} className="flex gap-1 px-2 py-1.5 md:px-6">
        {items.map((t, i) => {
          const complete = t.total > 0 && t.done === t.total;
          const left = t.total - t.done;
          return (
            <button key={t.key} type="button" aria-current={i === current ? "page" : undefined} onClick={() => onSelect(i)}
              className={"flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors " + (i === current ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground")}>
              {t.title}
              <span className={"text-meta inline-flex items-center gap-1 tabular-nums " + (complete ? "text-seal" : "")}>
                {complete ? <><Check className="size-3" aria-hidden />Done</> : `${left} left`}
              </span>
            </button>
          );
        })}
      </nav>
    </HScroll>
  );
}

export const dropzoneClass = "flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-foreground/20 bg-muted/30 px-4 py-7 text-center text-sm font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-muted/60";

export function PoweredBy() {
  return (
    <a href="https://lockcopy.com/?utm_source=client_portal&utm_medium=referral&utm_campaign=powered_by" target="_blank" rel="noopener"
      className="text-meta block border-t border-border px-5 py-3 transition-colors hover:text-foreground md:px-8">
      Powered by <span className="font-semibold text-foreground">Lockcopy</span> · content collection for web designers
    </a>
  );
}

/** Single-choice answer shown as tappable options; the chosen option is saved as the answer text. */
export function ChoiceList({ name, options, value, disabled, onChange }: { name: string; options: string[]; value: string; disabled?: boolean; onChange?: (v: string) => void }) {
  return (
    <div role="radiogroup" className="mt-2 flex flex-wrap gap-2">
      {options.map((o) => (
        <label key={o} className={"rounded-md border px-3 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring " + (value === o ? "border-primary bg-primary/10 font-medium text-foreground" : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground") + (disabled ? " cursor-default opacity-70" : " cursor-pointer")}>
          <input type="radio" className="sr-only" name={name} value={o} checked={value === o} disabled={disabled} onChange={() => onChange?.(o)} />
          {o}
        </label>
      ))}
    </div>
  );
}
