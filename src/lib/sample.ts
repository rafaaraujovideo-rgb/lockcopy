/** Believable client answers for the onboarding sample request. Always fits the field's limit. */
const BY_LABEL: Array<[RegExp, string]> = [
  [/headline|title|heading|name/i, "Fresh bread, baked before sunrise"],
  [/tagline|slogan|subtitle/i, "Small-batch sourdough from our corner of Porto"],
  [/about|story|who/i, "We opened in 2019 with one oven and a starter older than our kids. Today we bake for three cafés and the neighbourhood."],
  [/service|product|offer/i, "Sourdough loaves, pastries and weekly bread subscriptions for local offices."],
  [/contact|email|phone|address/i, "hello@northbakery.example · Rua das Flores 12, Porto"],
];
const SHORT = "Fresh bread, baked before sunrise";
const LONG = "We bake small-batch sourdough every morning and deliver to cafés and offices nearby. Clear, warm and simple — that is how we want the site to feel.";

export function sampleAnswer(label: string, long: boolean, limit: number | null): string {
  const hit = BY_LABEL.find(([re]) => re.test(label))?.[1] ?? (long ? LONG : SHORT);
  if (!limit || hit.length <= limit) return hit;
  const cut = hit.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return (space > limit * 0.5 ? cut.slice(0, space) : cut).trim();
}
