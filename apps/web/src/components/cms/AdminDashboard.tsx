"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, formatDate } from "@/lib/api";
import { CategoryDoughnut, type CategorySlice } from "./charts/CategoryDoughnut";
import { Sparkline } from "./charts/Sparkline";
import { TrendChart, type TrendPoint } from "./charts/TrendChart";
import { useCms } from "./CmsProvider";
import { Empty, ErrorNote, Panel, StatusBadge } from "./ui";

interface ContentCount {
  draft: number;
  published: number;
  archived: number;
  total: number;
}

interface Summary {
  content: Record<string, ContentCount>;
  media: { count: number; bytes: string };
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string | null;
  createdAt: string;
}

interface Analytics {
  days: number;
  trend: TrendPoint[];
  categories: CategorySlice[];
  total: number;
}

const LABELS: Record<string, string> = {
  "section.save_draft": "Menyimpan draft section",
  "section.publish": "Mempublikasikan section",
  "section.discard_draft": "Membuang draft section",
  "news.create": "Membuat berita",
  "news.update": "Memperbarui berita",
  "news.publish": "Mempublikasikan berita",
  "news.delete": "Menghapus berita",
  "activity.create": "Membuat kegiatan",
  "activity.update": "Memperbarui kegiatan",
  "gallery.item.create": "Mengunggah foto galeri",
  "media.upload": "Mengunggah media",
  "contact.update": "Memperbarui kontak",
};

const CONTENT_LABELS: Record<string, string> = {
  news: "Total Berita",
  activities: "Kegiatan Aktif",
  galleries: "Foto Galeri",
  branches: "Cabang",
  leadership: "Struktur Organisasi",
};

function label(action: string) {
  return LABELS[action] ?? action.replace(/\./g, " ");
}

export function AdminDashboard() {
  const { user, website } = useCms();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [activity, setActivity] = useState<AuditRow[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [days, setDays] = useState(7);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!website) return;
    let active = true;
    Promise.all([
      apiFetch<Summary>(`admin/websites/${website.id}/summary`),
      apiFetch<AuditRow[]>(`admin/websites/${website.id}/activity-logs?limit=5`),
    ])
      .then(([summaryResult, activityResult]) => {
        if (!active) return;
        setSummary(summaryResult.data);
        setActivity(activityResult.data);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "Gagal memuat ringkasan");
      });
    return () => {
      active = false;
    };
  }, [website]);

  useEffect(() => {
    if (!website) return;
    let active = true;
    apiFetch<Analytics>(`admin/websites/${website.id}/analytics?days=${days}`)
      .then((result) => {
        if (active) setAnalytics(result.data);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "Gagal memuat analitik");
      });
    return () => {
      active = false;
    };
  }, [website, days]);

  if (!website) return <Empty>Belum ada website yang ditugaskan.</Empty>;

  const quick = [
    { href: "/cms/news", label: "+ Tambah Berita", className: "bg-[#7A1822] text-white" },
    { href: "/cms/activities", label: "+ Tambah Kegiatan", className: "border border-[#7A1822] text-[#7A1822]" },
    { href: "/cms/media", label: "Unggah Foto Galeri", className: "bg-[#C49A52] text-[#4A0E14]" },
    { href: "/cms/content", label: "Edit Kontak & Footer", className: "border border-[#C49A52] text-[#7A1822]" },
  ];

  return (
    <div className="space-y-5">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Selamat datang, {user?.name ?? "Admin"}</h1>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Anda sedang mengelola <strong>{website.name}</strong> · <StatusBadge status={website.status} />
            </p>
          </div>
          <a
            className="rounded border border-[var(--color-ink)]/20 px-3 py-1.5 text-sm text-[var(--color-primary)]"
            href={`/?website=${encodeURIComponent(website.slug)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Lihat Website ↗
          </a>
        </div>
      </Panel>

      <ErrorNote message={error} />

      <section>
        <h2 className="mb-3 text-sm font-semibold">Ringkasan konten</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(summary?.content ?? {}).map(([key, value]) => (
            <Panel key={key} className="cms-card">
              <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{CONTENT_LABELS[key] ?? key}</p>
              <p className="mt-1 text-2xl font-semibold">{value.total}</p>
              <p className="text-xs text-[var(--color-muted)]">
                {value.published} published · {value.draft} draft
              </p>
              <div className="mt-2">
                <Sparkline data={(analytics?.trend ?? []).map((point) => point.visitors + point.readers)} />
              </div>
            </Panel>
          ))}
          {!summary ? <Panel className="text-sm text-[var(--color-muted)]">Memuat…</Panel> : null}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Akses cepat</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map((item) => (
            <Link key={item.href} href={item.href} className={`rounded-full px-4 py-2 text-sm font-semibold ${item.className}`}>
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Tren Pengunjung & Interaksi Berita</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel className="lg:col-span-2">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-muted)]">
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#7A1822]" /> Pengunjung</span>
                <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#C49A52]" /> Pembaca Berita</span>
              </span>
              <span className="flex gap-1 rounded-lg border border-[var(--shell-border)] p-1">
                {[7, 30, 90].map((value) => (
                  <button
                    key={value}
                    onClick={() => setDays(value)}
                    className={`rounded-md px-2 py-1 text-xs ${days === value ? "bg-[var(--shell-primary)] text-white" : "text-[var(--color-muted)]"}`}
                  >
                    {value}D
                  </button>
                ))}
              </span>
            </div>
            {analytics ? <TrendChart data={analytics.trend} /> : <p className="py-16 text-center text-sm text-[var(--color-muted)]">Memuat grafik…</p>}
          </Panel>
          <Panel>
            <h3 className="mb-2 text-sm font-semibold">Kategori Konten Terpopuler</h3>
            {analytics ? <CategoryDoughnut data={analytics.categories} /> : <p className="py-16 text-center text-sm text-[var(--color-muted)]">Memuat…</p>}
          </Panel>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">Aktivitas terbaru</h2>
          {activity.length === 0 ? (
            <Empty>Belum ada aktivitas.</Empty>
          ) : (
            <ul className="space-y-2 text-sm">
              {activity.map((row) => (
                <li key={row.id} className="flex items-start justify-between gap-3 border-b border-[var(--color-ink)]/5 pb-2">
                  <span className="flex items-center gap-2">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${row.action.includes("delete") ? "bg-[var(--shell-danger)]" : "bg-[#C49A52]"}`} />
                    {label(row.action)}
                  </span>
                  <span className="whitespace-nowrap text-xs text-[var(--color-muted)]">{formatDate(row.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs">
            <Link className="text-[var(--color-primary)] underline" href="/cms/audit">Lihat semua aktivitas</Link>
          </p>
        </Panel>

        <Panel>
          <h2 className="mb-3 text-sm font-semibold">Pratinjau website</h2>
          <div className="preview-frame">
            <iframe
              title="Pratinjau website publik"
              src={`/?website=${encodeURIComponent(website.slug)}`}
              style={{ width: "160%", height: "160%", transform: "scale(0.625)", transformOrigin: "top left" }}
            />
          </div>
          <p className="mt-3 text-xs">
            <Link className="text-[var(--color-primary)] underline" href="/cms/preview">Buka pratinjau penuh</Link>
          </p>
        </Panel>
      </div>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-[var(--color-muted)]">Butuh mengubah section lain?</span>
          <Link className="rounded bg-[var(--color-primary)] px-3 py-1.5 text-sm text-white" href="/cms/content">Buka editor konten</Link>
        </div>
      </Panel>
    </div>
  );
}
