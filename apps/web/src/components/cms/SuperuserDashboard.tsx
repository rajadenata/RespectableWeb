"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatDate } from "@/lib/api";
import { SuperBarChart, type SuperTrendPoint } from "@/components/cms/charts/SuperBarChart";

interface Overview {
  websites: Record<string, number> & { total: number };
  admins: { active: number };
  content: { total: number };
  media: { count: number; bytes: string };
  domains: Record<string, number>;
  audit: { total: number };
  backup: { file: string; bytes: number; createdAt: string } | null;
  system: {
    requests: number;
    errors: number;
    loginFailures: number;
    loginSuccess: number;
    refreshReuse: number;
    uptimeSeconds: number;
    memoryBytes: number;
  };
}

interface WebsiteRow {
  id: string;
  slug: string;
  name: string;
  status: string;
}

interface AdminRow {
  id: string;
  name: string;
  email: string;
  status: string;
  websiteAdmins: Array<{ website: { name: string } }>;
}

interface AuditRow {
  id: string;
  action: string;
  actorRole: string | null;
  websiteId: string | null;
  createdAt: string;
}

function bytes(value: string | number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-sm ${className}`}>{children}</div>
  );
}

export function SuperuserDashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [websites, setWebsites] = useState<WebsiteRow[]>([]);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [activity, setActivity] = useState<AuditRow[]>([]);
  const [trend, setTrend] = useState<SuperTrendPoint[]>([]);
  const [days, setDays] = useState(7);
  const [error, setError] = useState<string | null>(null);

  const loadTrend = useCallback(async () => {
    try {
      setTrend((await apiFetch<{ trend: SuperTrendPoint[] }>(`superuser/analytics?days=${days}`)).data.trend);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat tren");
    }
  }, [days]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Overview>("superuser/overview"),
      apiFetch<WebsiteRow[]>("superuser/websites"),
      apiFetch<AdminRow[]>("superuser/admins"),
      apiFetch<AuditRow[]>("superuser/audit-logs?limit=5"),
    ])
      .then(([overviewResult, websitesResult, adminsResult, auditResult]) => {
        if (!active) return;
        setOverview(overviewResult.data);
        setWebsites(websitesResult.data);
        setAdmins(adminsResult.data);
        setActivity(auditResult.data);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "Gagal memuat ringkasan ekosistem");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void loadTrend();
  }, [loadTrend]);

  const cards = [
    { label: "Total website", value: overview?.websites.total ?? "—", hint: `${overview?.websites.active ?? 0} aktif` },
    { label: "Admin aktif", value: overview?.admins.active ?? "—", hint: "akun aktif" },
    { label: "Total konten", value: overview?.content.total ?? "—", hint: "seluruh website" },
    { label: "Media", value: overview ? bytes(overview.media.bytes) : "—", hint: `${overview?.media.count ?? 0} berkas` },
    { label: "Audit", value: overview?.audit.total ?? "—", hint: "aktivitas tercatat" },
    { label: "Backup terakhir", value: overview?.backup ? formatDate(overview.backup.createdAt) : "—", hint: overview?.backup?.file ?? "belum ada" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ringkasan ekosistem</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">Pantau seluruh website, Admin, dan kesehatan sistem dari satu tempat.</p>
        </div>
        <div className="flex gap-2">
          <Link className="rounded-lg border border-[var(--shell-border)] px-3 py-2 text-sm font-medium" href="/cms/superuser/admins">Kelola Admin</Link>
          <Link className="rounded-lg bg-[var(--shell-primary)] px-3 py-2 text-sm font-semibold text-[var(--shell-on-primary)] shadow-[0_0_18px_rgba(34,211,238,0.25)]" href="/cms/superuser/websites">Kelola Website</Link>
        </div>
      </div>

      {error ? <p className="rounded-lg bg-[var(--shell-danger)]/10 px-3 py-2 text-sm text-[var(--shell-danger)]">{error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <Card key={card.label} className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-muted)]">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold">{card.value}</p>
            <p className="mt-1 truncate text-xs text-[var(--color-muted)]">{card.hint}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Aktivitas ekosistem</h2>
            <p className="text-xs text-[var(--color-muted)]">Kunjungan publik dan pembaca berita lintas website</p>
          </div>
          <div className="flex gap-1 rounded-lg border border-[var(--shell-border)] p-1">
            {[7, 30, 90].map((value) => (
              <button
                key={value}
                onClick={() => setDays(value)}
                className={`rounded-md px-2 py-1 text-xs ${days === value ? "bg-[var(--shell-primary)] font-semibold text-[var(--shell-on-primary)]" : "text-[var(--color-muted)]"}`}
              >
                {value}D
              </button>
            ))}
          </div>
        </div>
        {trend.length > 0 ? <SuperBarChart data={trend} /> : <p className="py-16 text-center text-sm text-[var(--color-muted)]">Memuat grafik…</p>}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Website</h2>
            <Link className="text-xs font-medium text-[var(--shell-primary)]" href="/cms/superuser/websites">Lihat semua</Link>
          </div>
          {websites.length === 0 ? <p className="text-sm text-[var(--color-muted)]">Belum ada website.</p> : (
            <div className="divide-y divide-[var(--shell-border)]">
              {websites.slice(0, 6).map((site) => (
                <div key={site.id} className="flex items-center justify-between py-2 text-sm">
                  <Link className="font-medium hover:text-[var(--shell-primary)]" href={`/cms/superuser/websites/${site.id}`}>{site.name}</Link>
                  <span className="rounded-full bg-[var(--shell-sidebar-active)] px-2 py-0.5 text-xs text-[var(--shell-sidebar-active-text)]">{site.status}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Admin</h2>
            <Link className="text-xs font-medium text-[var(--shell-primary)]" href="/cms/superuser/admins">Lihat semua</Link>
          </div>
          {admins.length === 0 ? <p className="text-sm text-[var(--color-muted)]">Belum ada Admin.</p> : (
            <div className="divide-y divide-[var(--shell-border)]">
              {admins.slice(0, 6).map((admin) => (
                <div key={admin.id} className="flex items-center justify-between py-2 text-sm">
                  <span>{admin.name}<span className="ml-2 text-xs text-[var(--color-muted)]">{admin.websiteAdmins.map((row) => row.website.name).join(", ") || "belum ditugaskan"}</span></span>
                  <span className="text-xs text-[var(--color-muted)]">{admin.status}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Aktivitas terbaru</h2>
            <Link className="text-xs font-medium text-[var(--shell-primary)]" href="/cms/audit">Audit log</Link>
          </div>
          <div className="space-y-3">
            {activity.map((row) => (
              <div key={row.id} className="flex items-start gap-3 text-sm">
                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${row.action.includes("delete") ? "bg-[var(--shell-danger)]" : "bg-[var(--shell-primary)]"}`} />
                <span className="flex-1">{row.action.replace(/\./g, " ")}</span>
                <span className="whitespace-nowrap text-xs text-[var(--color-muted)]">{formatDate(row.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Sistem</h2>
            <Link className="text-xs font-medium text-[var(--shell-primary)]" href="/cms/superuser/monitoring">Detail</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: "Request", value: overview?.system.requests ?? "—" },
              { label: "Error 5xx", value: overview?.system.errors ?? "—" },
              { label: "Login gagal", value: overview?.system.loginFailures ?? "—" },
              { label: "Refresh reuse", value: overview?.system.refreshReuse ?? "—" },
              { label: "Uptime", value: overview ? `${Math.round(overview.system.uptimeSeconds / 60)} menit` : "—" },
              { label: "Memori", value: overview ? bytes(overview.system.memoryBytes) : "—" },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs text-[var(--color-muted)]">{item.label}</p>
                <p className="font-semibold">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
