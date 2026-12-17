"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useCms } from "./CmsProvider";
import { SUPERUSER_NAV } from "./nav";

export function SuperuserShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, websites, website, setWebsiteId, loading, error, reload, logout } = useCms();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("rg-sidebar-super") === "collapsed");
  }, []);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("rg-sidebar-super", next ? "collapsed" : "expanded");
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-[var(--color-muted)]">Memuat sesi…</div>;
  }

  if (error || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-[var(--shell-danger)]">{error ?? "Sesi tidak ditemukan"}</p>
        <div className="flex gap-3">
          <button className="rounded bg-[var(--shell-primary)] px-4 py-2 text-sm font-semibold text-[var(--shell-on-primary)]" onClick={() => void reload()}>Coba lagi</button>
          <Link className="rounded border border-[var(--shell-border)] px-4 py-2 text-sm" href="/login">Masuk</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cms-shell superuser-shell shell-superuser flex min-h-screen bg-[var(--shell-bg)] text-[var(--shell-text)]">
      <aside className={`hidden shrink-0 border-r border-[var(--shell-border)] bg-[var(--shell-sidebar)] lg:flex lg:flex-col ${collapsed ? "w-16" : "w-56"}`}>
        <div className={`flex items-center gap-2 border-b border-[var(--shell-border)] py-4 ${collapsed ? "justify-center px-2" : "px-4"}`}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--shell-primary)] text-sm font-bold text-[var(--shell-on-primary)]">RG</span>
          {!collapsed ? (
            <div>
              <p className="text-sm font-semibold leading-tight">Respectable</p>
              <p className="text-xs text-[var(--color-muted)]">Control Plane</p>
            </div>
          ) : null}
        </div>
        <nav className={`flex-1 space-y-1 py-4 ${collapsed ? "px-2" : "px-3"}`} aria-label="Navigasi Superuser">
          {SUPERUSER_NAV.map((item) => {
            const active = pathname === item.href || (item.href !== "/cms" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-2 rounded-lg text-sm ${collapsed ? "justify-center px-2 py-2" : "px-3 py-2"} ${
                  active
                    ? "bg-[var(--shell-sidebar-active)] font-semibold text-[var(--shell-sidebar-active-text)]"
                    : "text-[var(--shell-sidebar-text)] hover:bg-[var(--shell-sidebar-active)]/60"
                }`}
              >
                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-current opacity-60" />
                {collapsed ? item.label.charAt(0) : item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[var(--shell-border)] p-3">
          <button
            type="button"
            onClick={toggleSidebar}
            className={`mb-2 w-full rounded-lg text-xs text-[var(--color-muted)] hover:bg-[var(--shell-sidebar-active)] ${collapsed ? "px-2 py-2 text-center" : "px-3 py-2 text-left"}`}
          >
            {collapsed ? "→" : "← Rampingkan"}
          </button>
          {!collapsed ? (
            <div className="rounded-lg border border-[var(--shell-border)] p-2">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-[var(--color-muted)]">{user.email}</p>
              <button className="mt-2 text-xs text-[var(--shell-primary)] underline" onClick={() => void logout()}>Keluar</button>
            </div>
          ) : null}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--shell-border)] bg-[var(--shell-header)] px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <Link className="text-sm font-semibold lg:hidden" href="/cms">Control Plane</Link>
            <label className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
              Konteks website
              <select
                className="rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] px-2 py-1 text-sm text-[var(--shell-text)]"
                value={website?.id ?? ""}
                onChange={(event) => setWebsiteId(event.target.value)}
              >
                {websites.map((site) => (
                  <option key={site.id} value={site.id}>{site.name}</option>
                ))}
              </select>
            </label>
            {website ? (
              <a className="rounded-lg border border-[var(--shell-border)] px-2 py-1 text-xs text-[var(--shell-primary)]" href={`/?website=${encodeURIComponent(website.slug)}`} target="_blank" rel="noopener noreferrer">
                Lihat Website ↗
              </a>
            ) : null}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link className="rounded-lg border border-[var(--shell-border)] px-2 py-1" href="/cms/audit" aria-label="Notifikasi">🔔</Link>
            <span className="text-[var(--color-muted)]">{user.name}</span>
            <button className="rounded-lg bg-[var(--shell-danger)] px-3 py-1 text-white" onClick={() => void logout()}>Keluar</button>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-5 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
