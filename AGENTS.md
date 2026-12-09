<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Root head metadata is sitewide only; each content leaf owns its title, description, social preview and canonical URL so unrelated pages never inherit homepage metadata.
- Public comparison pages use SiteShell and opt into the route-derived sitemap; reuse HeroStage for product demonstrations to avoid divergent mockups.
- Template-specific editorial guidance belongs in SEO_TEMPLATES and is rendered by the shared template route, so related pages keep consistent structure without inheriting unrelated advice.
- HeroStage motion is interaction-triggered and respects reduced motion; sample conversions stay explicitly labelled and text limits mirror the business checklist so the demo does not invent capabilities.
- Database is the user's external Supabase; schema lives in `db/*.sql` (run manually by the user), never Lovable Cloud — the user chose to own the backend.
- Agency pages under `/app` gate on the browser session and call server functions in `src/lib/*.functions.ts` with the bearer middleware — RLS then applies as the signed-in user.
- The client portal (`/c/$token`) uses only token-checked RPCs and a separate session-less anon client for uploads — so an agency session in the same browser never widens client access.
- The 14-day trial starts in the database when an agency is created (db/0009), with no Stripe; after that, subscription state changes only in the Stripe webhook — browser code can never write billing columns.

- Stripe: STRIPE_MODE=test makes billing read STRIPE_TEST_* secrets — lets checkout be tested without real cards; remove it to go live.
- Owner-only admin pages check the verified Auth user's email on the server (src/lib/admin.ts) before any privileged read — UI hiding is cosmetic.
- Everything users can see (pages, URLs, search params, sample data, errors, emails) is English; database error codes are translated in friendlyError — src/test/english-only.test.ts guards it.
- Browser code uses `getSupabase()` from `src/lib/supabase-browser.ts`, never the generated `src/integrations/supabase/client.ts` — the integration regenerates that file and would wipe custom exports.
- Checkout always enables Stripe Tax (automatic_tax, tax_id_collection, required billing address) — VAT and EU reverse charge are computed by Stripe, never in app code.
- Prices show € for Europe/* browser time zones and $ elsewhere (src/lib/currency.ts, USD on first render) — Stripe Adaptive Pricing converts at checkout, so no extra Price IDs.
- New agencies start their trial on the Agency plan (db/0024) — the landing page promises the full Agency plan during the trial.

- The client portal shows a small "Powered by Lockcopy" link with UTM tags — every shared link is a passive acquisition channel without interrupting the client.
- Only paid Agency (portal_load, db/0027) can hide that link — white-label is the upgrade.
- The onboarding sample request is pre-filled with client-style answers (src/lib/sample.ts, capped to each field limit) — new agencies review and approve within seconds instead of facing an empty request.
- Landing testimonials come only from src/lib/testimonials.ts and the section hides while it is empty — the brand never shows invented social proof.
- Duplicating a request copies only structure (pages, fields, limits, repeatable flag) under a fresh token, skipping client-made repeat copies — the new client never sees the old client's answers.
- Deleting an account is refused while the user's agency has teammates or a paid plan is running; agencies they run alone are deleted with their files — no orphaned agencies or billed subscriptions.
- Account deletion removes the agency row before its storage files — a failed delete never leaves a live agency with missing client files.
- Choosing Solo is refused (Billing UI and startCheckout) while teammates or pending invites exceed 1 seat — teams never keep working on the cheaper plan, and nobody is removed automatically.
- Headings and meta text use the type-scale utilities in src/styles.css and src/test/design-guard.test.ts bans rejected AI-default patterns — keeps one designed system instead of ad-hoc sizes drifting back.
- Scroll reveal never hides content (transform only) — screenshots, link previews and slow devices always see the full page.
- Focus-visible outline is set once in src/styles.css for all interactive elements — every control gets the same visible keyboard state.
- Page containers use the page/page-read/page-article + page-y utilities in src/styles.css (72rem grid, 1.5rem gutter) — every page's content starts on the same left edge as the header logo.
- Primary and secondary actions use the btn-primary / btn-quiet utilities in src/styles.css (also behind Button default/outline) — one tactile control style instead of flat ad-hoc fills.
- Pricing lists only what differs per plan and states shared features once; FAQ answers stay visible (no accordion) — design-guard bans the old checkmark list and accordion.
- Landing order: left-aligned hero over a coded portal window (stays inside the page grid so nothing is cut, inline over-limit/locked states, no floating cards), the layout-pain comparison, one 3-step value funnel on ink (setup, client writes, approve+ship; no separate features block repeating it), pricing, FAQ, CTA — user rejected simulators and alternating rows.
- No interactive simulators or gadget widgets on the landing (no LayoutBench, HeroStage, ROI calculator, fake emails) — the user found them AI-generic; HeroStage stays only on comparison pages.
- Segmented controls use the `segmented` recessed track and raised sheets use `surface-sheet`/shadow-window (src/styles.css); btn-primary hover derives from --primary so agency brand colours survive in the portal.
- The public /demo portal is fully client-side (local state, nothing saved, no database calls) — visitors can try the client experience without touching any real request.
- Landing: sheet-grid panels, flat snippets, sage only for approved — avoids AI-default look.
- Portal, /demo and in-app Client preview share src/components/portal-ui.tsx — preview matches what clients get.
- Choice (select) options live in allowed_mime — already copied by every SQL copy function.
- Template pages send visitors to /demo?template=<slug>, which builds the demo from SEO_TEMPLATES (examples only as labelled sample answers) — visitors try the exact template before any sign-up.
