import { FAQS } from "@/lib/faq";
import { SEO_TEMPLATES } from "@/lib/seo-templates";
import { PLANS } from "@/lib/store";

/**
 * /llms.txt: a plain Markdown summary of the public site for AI assistants.
 * Facts come from the same sources the pages use (plans, questions, templates),
 * and src/test/llms.test.ts fails when a public page is missing from the lists.
 */
type Entry = [path: string, name: string, note: string];

const PRODUCT: Entry[] = [
  ["/", "Lockcopy", "Overview of the client content portal, plans and common questions."],
  ["/demo", "Live client portal demo", "Fill in a sample website request the way a client would. Nothing typed is saved and no account is needed."],
  ["/content-approval-software", "Content approval software for website copy", "How clients submit copy inside character limits and studios approve, send back and lock each field. Not for social posts or design proofs."],
];

const TOOLS: Entry[] = [
  ["/tools/site-migrator", "WordPress to Webflow and Framer CMS migrator", "Turns a WordPress export file into clean HTML in a CSV ready for the Webflow or Framer CMS. Runs in the browser, no sign-up."],
  ["/tools/webflow-to-framer", "Webflow to Framer CMS migrator", "Turns Webflow collection CSV exports into a clean CSV for the Framer CMS: system columns removed, rich text cleaned, dates fixed. Runs in the browser, no sign-up."],
  ["/tools/copy-spec-generator", "Website copy spec generator", "Builds a website copy brief with a character limit for every text, to copy or download. No sign-up."],
];

const GUIDES: Entry[] = [
  ["/guides/collect-website-content", "How to collect website content from clients", "Per-page checklist, deadlines, reminders and field-by-field approval for Webflow and Framer designers."],
  ["/guides/website-content-template", "Website content template", "The fields to request for home, about, services and contact pages, with starting character limits and examples."],
  ["/guides/website-copy-deck-template", "Website copy deck template", "Page order, field labels, character limits, SEO fields and client approval, with a worked example."],
  ["/guides/website-design-intake-form", "Website design intake form", "Which content fields to ask clients for, with a character limit per field."],
  ["/guides/seo-website-questionnaire", "SEO and website content questionnaire", "Questions to ask clients before design, with limits for titles, meta descriptions and headlines."],
  ["/guides/client-content-email-templates", "Email templates to ask clients for website content", "Kickoff request, friendly reminder, deadline reminder and project-on-hold notice."],
  ["/guides/client-onboarding-checklist", "Client onboarding checklist for web design projects", "Agreement, access, onboarding questionnaire, website content and kickoff, in order, with a version to copy."],
  ["/guides/website-content-approval-workflow", "Website content approval workflow", "One approver, four field statuses, five steps and a checklist for signing off website copy before the build."],
  ["/guides/website-launch-checklist", "Website launch checklist", "Content sign-off, layout checks, SEO basics, forms, performance and handover, in the order to run them."],
  ["/guides/website-handover-checklist", "Website handover checklist", "Handing a Webflow or Framer site to a client: account access, billing ownership, safe CMS edits and support agreement."],
];

const COMPARE: Entry[] = [
  ["/compare/content-snare", "Lockcopy and Content Snare", "Comparison for Webflow and Framer agencies."],
  ["/compare/brieflasso", "Lockcopy and BriefLasso", "Comparison for Webflow and Framer agencies."],
  ["/compare/file-request-pro", "Lockcopy and File Request Pro", "Comparison for collecting structured website copy and images."],
  ["/compare/google-docs", "Lockcopy and Google Docs", "Comparison for collecting website copy and photos without scattered documents and folders."],
];

const OPTIONAL: Entry[] = [
  ["/privacy", "Privacy policy", "How personal data is handled."],
  ["/terms", "Terms of service", "Terms for using Lockcopy."],
  ["/dpa", "Data processing agreement", "Agreement for agencies that process client data with Lockcopy."],
];

const usd = (n: number) => `$${n}`;

function planLine(key: "solo" | "agency") {
  const p = PLANS[key];
  return `- ${p.name} plan: ${usd(p.month)} per month or ${usd(p.year)} per year, ${p.requests} active requests, ${p.users} ${p.users > 1 ? "users" : "user"}, ${p.storageGb} GB of files.`;
}

export function llmsText(baseUrl: string): string {
  const base = baseUrl.replace(/\/$/, "");
  const list = (entries: Entry[]) => entries.map(([path, name, note]) => `- [${name}](${base}${path}): ${note}`).join("\n");
  const templates: Entry[] = [
    ["/templates", "Free website content checklist templates", "Index of the free templates, with CSV downloads."],
    ...SEO_TEMPLATES.map((t): Entry => [`/templates/${t.slug}`, t.title.replace(/\s+[—|]\s+Lockcopy$/, ""), t.description]),
  ];

  return [
    "# Lockcopy",
    "",
    "> Lockcopy is a client content collection portal for Webflow and Framer agencies and freelance web designers. The designer sets a character limit on every text field, the client fills in a private link with no account, the designer approves or rejects each field, and the approved content is exported for Webflow, Framer or as a ZIP.",
    "",
    "Key facts:",
    "",
    "- Who it is for: web design studios and freelancers who build client sites in Webflow or Framer and need the copy and images from the client on time and at the right length.",
    "- Character limits are enforced: the client's field counts as they type and stops at the limit.",
    "- Clients need no account. They open a private link, answer page by page, and everything autosaves.",
    "- Review is field by field: approve and lock an answer, or reject one field with a note.",
    "- Automatic email reminders go to the client around the deadline the designer sets.",
    "- Exports: Webflow CMS CSV, Framer JSON, and a ZIP organized by page with images converted to WebP.",
    "- Agencies can add their own logo and brand color to the client portal.",
    planLine("solo"),
    planLine("agency"),
    "- Free trial: 14 days on the full Agency plan, no credit card needed.",
    "",
    "Common questions:",
    "",
    ...FAQS.map(([q, a]) => `- **${q}** ${a}`),
    "",
    "## Product",
    "",
    list(PRODUCT),
    "",
    "## Free tools",
    "",
    list(TOOLS),
    "",
    "## Guides",
    "",
    list(GUIDES),
    "",
    "## Free templates",
    "",
    list(templates),
    "",
    "## Comparisons",
    "",
    list(COMPARE),
    "",
    "## Optional",
    "",
    list(OPTIONAL),
    "",
  ].join("\n");
}
