import { visibleTestimonials } from "@/lib/testimonials";

export function Testimonials() {
  const items = visibleTestimonials();
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <p className="eyebrow">From designers using it</p>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {items.map((t) => (
          <figure key={t.name} className="rounded-lg border border-border bg-card p-6 shadow-card">
            <blockquote className="text-sm leading-relaxed">“{t.quote}”</blockquote>
            <figcaption className="mt-4 text-xs text-muted-foreground">
              {t.url ? <a href={t.url} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground hover:underline">{t.name}</a> : <span className="font-medium text-foreground">{t.name}</span>} · {t.role}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
