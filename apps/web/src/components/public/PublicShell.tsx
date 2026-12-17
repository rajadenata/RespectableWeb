import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { NavDropdown } from "./NavDropdown";
import { NavSearch } from "./NavSearch";
import { MobileNav, type NavItem } from "./MobileNav";
import type { SiteInfo, Theme } from "@/lib/public-api";

function themeStyle(theme: Theme): CSSProperties {
  return {
    "--color-primary": theme.colors.primary,
    "--color-primary-dark": theme.colors.primaryDark,
    "--color-primary-soft": theme.colors.primarySoft,
    "--color-accent": theme.colors.accent,
    "--color-accent-soft": theme.colors.accentSoft,
    "--color-surface": theme.colors.surface,
    "--color-ink": theme.colors.ink,
    "--color-muted": theme.colors.muted,
    "--font-heading": `"${theme.typography.headingFont}", sans-serif`,
    "--font-body": `"${theme.typography.bodyFont}", sans-serif`,
    "--font-quote": `"${theme.typography.quoteFont}", serif`,
    "--radius": theme.layout.radius,
    "--container": theme.layout.container,
    fontSize: `${theme.typography.baseSize}px`,
  } as CSSProperties;
}

export function PublicShell({ site, children }: { site: SiteInfo; children: ReactNode }) {
  const theme = site.website.theme;
  const siteName = site.footer.siteName || site.website.name;
  const items = site.navigation as NavItem[];
  return (
    <div className="public-site" style={themeStyle(theme)}>
      <a href="#main" className="skip-link">
        Lompat ke konten
      </a>

      <header className="public-header">
        <div className="public-container public-header-inner">
          <Link href="/" className="public-brand" style={{ textDecoration: "none" }}>
            <img className="header-emblem" src="/emblem.png" alt="" />
            <span className="text-base font-semibold" style={{ color: "var(--color-ink)" }}>
              {siteName}
            </span>
          </Link>
          <nav className="public-nav" aria-label="Navigasi utama">
            {items.map((item) =>
              item.children && item.children.length > 0 ? (
                <NavDropdown
                  key={`${item.label}-${item.url}`}
                  label={item.label}
                  url={item.url}
                  children={item.children}
                />
              ) : (
                <Link
                  key={`${item.label}-${item.url}`}
                  href={item.url}
                  className={item.url === "/login" ? "public-nav-external" : undefined}
                >
                  {item.label}
                  {item.url === "/login" ? <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" /> : null}
                </Link>
              ),
            )}
          </nav>
          <div className="public-header-right">
            <NavSearch />
            <MobileNav items={items} />
          </div>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="public-footer">
        <div className="public-container flex flex-wrap gap-4 md:justify-between">
          <div>
            <p className="font-semibold">{siteName}</p>
            {site.footer.motto ? <p className="public-meta">{site.footer.motto}</p> : null}
            {site.footer.contactSummary ? <p className="public-meta">{site.footer.contactSummary}</p> : null}
          </div>
          <div>
            {site.footer.email ? <p>Email: {site.footer.email}</p> : null}
            {site.footer.phone ? <p>Telepon: {site.footer.phone}</p> : null}
            {site.footer.address ? <p>{site.footer.address}</p> : null}
            {(site.footer.socialLinks ?? []).length > 0 ? (
              <p className="mt-2 flex flex-wrap gap-3">
                {(site.footer.socialLinks ?? []).map((link) => (
                  <a className="mr-3" key={`${link.label}-${link.url}`} href={link.url} target="_blank" rel="noopener noreferrer">
                    {link.label}
                  </a>
                ))}
              </p>
            ) : null}
          </div>
        </div>
        <div className="public-container mt-4 text-xs text-[var(--color-muted)]">{site.footer.copyright}</div>
      </footer>
    </div>
  );
}
