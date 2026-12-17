"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ADMIN_NAV, SUPERUSER_NAV } from "./nav";
import { useCms } from "./CmsProvider";

export function CmsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, websites, website, setWebsiteId, loading, error, reload, logout } = useCms();
  const nav = user?.role === "superuser" ? SUPERUSER_NAV : ADMIN_NAV;
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("rg-sidebar") === "collapsed");
  }, []);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("rg-sidebar", next ? "collapsed" : "expanded");
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-[var(--color-muted)]">Memuat sesiâ€¦</div>;
  }

  if (error || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-[var(--color-primary)]">{error ?? "Sesi tidak ditemukan"}</p>
        <div className="flex gap-3">
          <button className="rounded bg-[var(--color-primary)] px-4 py-2 text-sm text-white" onClick={() => void reload()}>
            Coba lagi
          </button>
          <Link className="rounded border border-[var(--color-ink)]/20 px-4 py-2 text-sm" href="/login">
            Masuk
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cms-shell shell-admin flex min-h-screen bg-[var(--shell-bg)] text-[var(--shell-text)]">
      <aside className={`hidden shrink-0 bg-[var(--shell-sidebar)] text-white lg:block ${collapsed ? "w-16" : "w-52"}`}>
        <div className={`flex items-center gap-3 py-5 ${collapsed ? "justify-center px-2" : "px-4"}`}>
          <img className="h-9 w-9 shrink-0 rounded-full object-cover" src="/emblem.png" alt="" />
          {!collapsed ? (
            <div>
              <p className="text-sm font-semibold leading-tight">Respectable<br />Generation</p>
              <span className="mt-1 inline-block rounded-full bg-[var(--shell-accent)] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#4A0E14]">
                {user.role === "superuser" ? "SUPERUSER" : "ADMIN"}
              </span>
            </div>
          ) : null}
        </div>
        <nav className={`space-y-1 pb-4 ${collapsed ? "px-2" : "px-3"}`} aria-label="Navigasi CMS">
          {nav.map((item) => {
            const active = pathname === item.href || (item.href !== "/cms" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`block rounded text-sm ${collapsed ? "px-2 py-2 text-center" : "px-3 py-2"} ${active ? "bg-[var(--shell-sidebar-active)] font-semibold text-[#4A0E14]" : "text-white/80 hover:bg-white/10"}`}
              >
                {collapsed ? item.label.charAt(0) : item.label}
              </Link>
            );
          })}
        </nav>
        <div className={`border-t border-white/10 py-3 ${collapsed ? "px-2" : "px-3"}`}>
          <button
            type="button"
            onClick={toggleSidebar}
            className={`w-full rounded text-xs text-white/70 hover:bg-white/10 ${collapsed ? "px-2 py-2 text-center" : "px-3 py-2 text-left"}`}
            title={collapsed ? "Perluas sidebar" : "Rampingkan sidebar"}
          >
            {collapsed ? "â†’" : "â† Rampingkan"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--shell-border)] bg-[var(--shell-header)] px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <Link className="text-sm font-semibold lg:hidden" href="/cms">
              CMS
            </Link>
            <label className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
              Website
              <select
                className="rounded border border-[var(--color-ink)]/20 bg-white px-2 py-1 text-sm text-[var(--color-ink)]"
                value={website?.id ?? ""}
                onChange={(event) => setWebsiteId(event.target.value)}
              >
                {websites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name} ({site.status})
                  </option>
                ))}
              </select>
            </label>
            {website ? (
              <a
                className="rounded border border-[var(--color-ink)]/20 px-2 py-1 text-xs text-[var(--color-primary)]"
                href={`/?website=${encodeURIComponent(website.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Lihat Website â†—
              </a>
            ) : null}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <ThemeToggle />
            <Link className="rounded border border-[var(--shell-border)] px-2 py-1" href="/cms/audit" aria-label="Notifikasi aktivitas">
              ðŸ””
            </Link>
            <span className="text-[var(--color-muted)]">
              {user.name} Â· {user.email}
            </span>
            <button className="rounded border border-[var(--color-ink)]/20 px-3 py-1" onClick={() => void logout()}>
              Keluar
            </button>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-[var(--shell-border)] bg-[var(--shell-header)] px-2 py-2 lg:hidden" aria-label="Navigasi CMS mobile">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap rounded px-2 py-1 text-xs hover:bg-[var(--color-primary)]/5">
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="min-w-0 flex-1 px-4 py-5 lg:px-6">{website ? children : <p className="text-sm text-[var(--color-muted)]">Belum ada website yang dapat dikelola.</p>}</main>
      </div>
    </div>
  );
}

