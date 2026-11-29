/**
 * Real customer quotes only, each with a name and a verifiable source.
 * The landing section stays hidden while this list is empty — never add invented quotes.
 */
export type Testimonial = { quote: string; name: string; role: string; url?: string };

export const TESTIMONIALS: Testimonial[] = [];

/** Shown only with at least one real quote; capped at three. */
export function visibleTestimonials(list: Testimonial[] = TESTIMONIALS) {
  return list.filter((t) => t.quote.trim() && t.name.trim()).slice(0, 3);
}
