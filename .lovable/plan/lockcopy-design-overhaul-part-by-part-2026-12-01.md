# Lockcopy design overhaul, part by part

Goal: make every page read as the work of a senior product designer, judged by the same standard used for Linear, Raycast and Campsite, and never bring back a rejected pattern.

## What the audit found (Dec 1)

- Home: large blank areas in full-page captures. Several sections stay invisible until scrolled into view, so screenshots, link previews and slow phones see empty bands. The first fix is to make content visible by default.
- Home: type sizes and spacing vary between sections. The top section is strong; the sections below fall back to the same "small green label + big title" pattern every time.
- Comparison pages: the dark rounded call-to-action card at the bottom is still there. It was rejected on the home page and should go everywhere.
- Comparison table: it shows "Check their current features" twice. That reads as empty and weakens trust.
- Code: 54 uses of code-style mono text, 81 grey filled boxes and 100 shadow uses across the app. The style is not yet enforced as one system.
- The default slate theme still exists alongside the brand palette.

## Phase 0 — Rules first (design system)
- One type scale (display, title, section, body, small, meta) with fixed sizes, line heights and letter spacing, used through named classes only.
- One spacing rhythm for sections (desktop and phone) and one content width per page type.
- Corners: one radius for controls, one for panels. Shadows: two levels only, plus 1px borders.
- Mono only for real data (character counts, file sizes, shortcuts), never for labels.
- Section labels: varied structure, not the same green label above every title.
- Remove the unused default slate theme.
- Save these rules in project memory so later changes follow them.

## Phase 1 — Home page, block by block
For each block: keep, rebuild or cut, with the reason.
1. Header and top section: keep the layout, tighten the type scale.
2. Live demo: keep it, refine the frame, spacing and states.
3. Export strip (Webflow CSV, Framer JSON, ZIP): rebuild as a concrete output preview.
4. Problem: rebuild with a real before/after (messy email vs. structured fields).
5. Features: asymmetric layout with real outputs instead of uniform cards.
6. Real product screenshot: keep, give it a proper caption and framing.
7. Time calculator: keep, make it denser and more tool-like.
8. Pricing: align with the type scale; no centered generic pricing card look.
9. FAQ: plain list with dividers instead of the default accordion look.
10. Closing call to action and footer: keep the open style, align spacing.

## Phase 2 — Comparison, guide and template pages
- Replace the dark rounded card with the open closing style from the home page.
- Comparison table: fill empty "check their features" cells with honest, dated facts, or remove the row.
- Guides: editorial reading layout (reading width, heading rhythm, date and reading time).
- Templates: consistent cards, with no grey filled boxes.

## Phase 3 — Client portal
- Calm document-like page: clear progress, generous fields, character counter as real data, refined upload area, clear saved state.
- Test with a real request on desktop and phone.

## Phase 4 — Agency area
- Request list as a dense work list (status, client, deadline, progress) instead of generic cards.
- Review screen: clear approved and locked states.
- Settings, billing and team: one form style.
- Test with a signed-in account.

## How each phase is checked
- Captures on desktop (1280px) and phone (390px) before and after, compared side by side with the reference products.
- An automatic check that fails if a rejected pattern comes back (pill badge with dot, grid background, fake browser dots, 01/02/03 numbering, dark rounded CTA card, mono uppercase labels).
- No phase starts until the previous one has been reviewed by you.

## Technical details
- Tokens and utilities in src/styles.css; remove the unused :root/.dark slate block once confirmed unused.
- Reveal animations: content visible by default, animation only as enhancement and respecting reduced motion.
- Guard test in src/test/ that scans src for the banned class patterns.
- Files: src/routes/index.tsx, src/components/landing-sections.tsx, hero-stage.tsx, site-chrome.tsx, src/routes/compare/*, guides/*, templates*.tsx, c/$token.tsx, app/*.
- No new libraries; the demo's behaviour does not change.
