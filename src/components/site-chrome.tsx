import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type React from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";

const nav = [
  { label: "Features", hash: "features" },
  { label: "Pricing", hash: "pricing" },
] as const;

const navLink = "px-3 py-1.5 transition-colors hover:text-foreground";
const active = { className: "text-foreground font-medium" };

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link to="/" aria-label="Lockcopy home"><Logo className="text-lg" /></Link>
        <nav className="hidden items-center gap-1 text-sm text-muted-foreground md:flex">
          {nav.map((n) => <Link key={n.hash} to="/" hash={n.hash} className={navLink}>{n.label}</Link>)}
          <Link to="/templates" className={navLink} activeProps={active}>Templates</Link>
          <Link to="/compare/content-snare" className={navLink} activeProps={active}>Compare</Link>
        </nav>
        <div className="hidden items-center gap-2 text-sm md:flex">
          <Link to="/login" className="px-3 py-1.5 text-muted-foreground hover:text-foreground">Sign in</Link>
          <Link to="/login" search={{ mode: "signup" }} className="btn-primary rounded-md px-3.5 py-1.5 font-medium">Try for free</Link>
        </div>
        <button aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-2 md:hidden">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-border bg-background px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1 text-sm" onClick={() => setOpen(false)}>
            {nav.map((n) => <Link key={n.hash} to="/" hash={n.hash} className="py-2">{n.label}</Link>)}
            <Link to="/templates" className="py-2">Templates</Link>
            <Link to="/compare/content-snare" className="py-2">Compare</Link>
            <div className="mt-3 flex gap-2">
              <Link to="/login" className="flex-1 rounded-md border border-border py-2 text-center">Sign in</Link>
              <Link to="/login" search={{ mode: "signup" }} className="btn-primary flex-1 rounded-md py-2 text-center font-medium">Try for free</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

const fl = "transition-colors hover:text-foreground";
const flDark = "transition-colors hover:text-primary-foreground";

export function SiteFooter() {
  return (
    <footer className="ink-band border-t border-primary-foreground/10 text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          <Logo className="text-lg" inverse />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-primary-foreground/65">Collect, approve and lock client content. Built for web freelancers and agencies.</p>
          <a href="mailto:support@lockcopy.com" className="mt-5 inline-block text-sm font-medium underline decoration-primary-foreground/30 underline-offset-[6px] transition-colors hover:decoration-primary-foreground">support@lockcopy.com</a>
        </div>
        <div className="grid gap-10 sm:grid-cols-3">
          <FooterCol title="Product">
            {nav.map((n) => <li key={n.hash}><Link to="/" hash={n.hash} className={flDark}>{n.label}</Link></li>)}
            <li><Link to="/content-approval-software" className={flDark}>Content approval software</Link></li>
            <li><Link to="/login" className={flDark}>Sign in</Link></li>
            <li><Link to="/login" search={{ mode: "signup" }} className={flDark}>Start 14-day trial</Link></li>
          </FooterCol>
          <FooterCol title="Resources">
            <li><Link to="/templates" className={flDark}>Free templates</Link></li>
            <li><Link to="/tools/copy-spec-generator" className={flDark}>Copy spec generator</Link></li>
            <li><Link to="/tools/site-migrator" className={flDark}>WordPress to Webflow migrator</Link></li>
            <li><Link to="/tools/webflow-to-framer" className={flDark}>Webflow to Framer migrator</Link></li>
            <li><Link to="/guides/collect-website-content" className={flDark}>How to collect client content</Link></li>
            <li><Link to="/guides/client-onboarding-checklist" className={flDark}>Client onboarding checklist</Link></li>
            <li><Link to="/guides/website-content-approval-workflow" className={flDark}>Content approval workflow</Link></li>
            <li><Link to="/compare/content-snare" className={flDark}>Lockcopy vs Content Snare</Link></li>
            <li><Link to="/compare/brieflasso" className={flDark}>Lockcopy vs BriefLasso</Link></li>
            <li><Link to="/compare/file-request-pro" className={flDark}>Lockcopy vs File Request Pro</Link></li>
            <li><Link to="/compare/google-docs" className={flDark}>Google Docs alternative</Link></li>
          </FooterCol>
          <FooterCol title="Legal">
            <li><Link to="/privacy" className={flDark}>Privacy</Link></li>
            <li><Link to="/terms" className={flDark}>Terms</Link></li>
            <li><Link to="/dpa" className={flDark}>Data processing</Link></li>
          </FooterCol>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-6"><div className="border-t border-primary-foreground/10 py-6 text-xs text-primary-foreground/60">© {new Date().getFullYear()} Lockcopy</div></div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-primary-foreground">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-sm text-primary-foreground/60">{children}</ul>
    </div>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

/**
 * Chrome for authentication pages (sign in / create account). Someone who
 * arrived here already decided to enter, so the marketing menu and the full
 * footer only offer exits. Logo at the top, one quiet legal line at the bottom.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border/60">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-6">
          <Link to="/" aria-label="Lockcopy home"><Logo className="text-lg" /></Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} Lockcopy</span>
          <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link to="/privacy" className={fl}>Privacy</Link>
            <Link to="/terms" className={fl}>Terms</Link>
            <Link to="/dpa" className={fl}>Data processing</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
