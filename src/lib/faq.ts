/**
 * The landing page questions, kept in one place: the visible list, the FAQPage
 * structured data and /llms.txt all read from here, so search engines and AI
 * assistants are never told something the page does not show.
 */
export const FAQS: Array<[string, string]> = [
  ["Does my client need an account?", "No. They get a private link, fill in each page at their own pace, and everything autosaves."],
  ["Can my client share the link with their team?", "Yes. Anyone with the link can open it and answer, no accounts to create. Everyone sees the same progress, so your client's marketer can fill in the pages the client doesn't."],
  ["Can I use my own logo and colors?", "Yes. Add your logo and brand color and the client portal shows your studio's name and look."],
  ["How does the 14-day trial work?", "No credit card needed. You get 14 days free; add a card on the billing page only if you want to keep going. If you don't, the trial ends."],
  ["What if I don't use Webflow or Framer?", "Download a ZIP organized by page, with copy in text files and images converted to WebP. You can use it with any site builder."],
  ["How do I set the character limits?", "Templates come with a limit on each field. Change any of them to match your design, and set your own limit when you add a question."],
  ["What if my client goes over the limit?", "They can't. The field shows the count as they type and stops at the limit, so nothing arrives too long."],
  ["What if my client never gets around to it?", "Lockcopy emails them 3 days before the deadline you set, on the day, and again 2 days after if pages are still missing, so you don't have to chase them yourself."],
  ["What if I need something rewritten?", "Reject a single field with a note and the client sees exactly what to change and why. Everything they already wrote stays put."],
  ["Can I cancel anytime?", "Yes, from the billing page. You keep access until the end of the paid period and can still export your content."],
  ["Are my clients' files safe?", "Files are stored privately and isolated per agency. Only your team and the client with the link can see them."],
];

export function faqSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
