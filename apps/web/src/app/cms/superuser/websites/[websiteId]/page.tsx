"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatDate, jsonBody } from "@/lib/api";
import { revalidateWebsite } from "@/lib/revalidate";
import { Button, Empty, ErrorNote, PageHeader, Panel, StatusBadge } from "@/components/cms/ui";

interface Website {
  id: string;
  slug: string;
  name: string;
  status: string;
  settings?: { themeVersion: number; tagline: string | null } | null;
}

interface Assignment {
  id: string;
  user: { id: string; name: string; email: string; status: string };
  assignedAt: string;
}

interface Summary {
  content: Record<string, { draft: number; published: number; archived: number; total: number }>;
  media: { count: number; bytes: string };
}

export default function WebsiteDetailPage() {
  const params = useParams<{ websiteId: string }>();
  const websiteId = params?.websiteId ?? "";
  const [website, setWebsite] = useState<Website | null>(null);
  const [admins, setAdmins] = useState<Assignment[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!websiteId) return;
    try {
      const [websiteResult, adminResult, summaryResult] = await Promise.all([
        apiFetch<Website>(`superuser/websites/${websiteId}`),
        apiFetch<Assignment[]>(`superuser/websites/${websiteId}/admins`),
        apiFetch<Summary>(`admin/websites/${websiteId}/summary`),
      ]);
      setWebsite(websiteResult.data);
      setAdmins(adminResult.data);
      setSummary(summaryResult.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat detail website");
    }
  }, [websiteId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(status: string) {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`superuser/websites/${websiteId}/status`, { method: "PATCH", ...jsonBody({ status }) });
      await revalidateWebsite(website?.slug);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mengubah status");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={website ? `Website · ${website.name}` : "Detail website"}
        description="Informasi, penugasan Admin, tema, dan ringkasan konten website."
        actions={<Link className="rounded border border-[var(--color-ink)]/20 bg-white px-3 py-1.5 text-sm" href="/cms/superuser/websites">Kembali</Link>}
      />
      <ErrorNote message={error} />
      {!website ? <Panel>Memuat…</Panel> : (
        <div className="space-y-4">
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">{website.name}</p>
                <p className="text-sm text-[var(--color-muted)]">/{website.slug} · tema versi {website.settings?.themeVersion ?? 1}</p>
              </div>
              <StatusBadge status={website.status} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" disabled={busy || website.status === "active"} onClick={() => void setStatus("active")}>Aktifkan</Button>
              <Button disabled={busy || website.status === "inactive"} onClick={() => void setStatus("inactive")}>Nonaktifkan</Button>
              <Button disabled={busy || website.status === "archived"} onClick={() => void setStatus("archived")}>Arsipkan</Button>
              <Link className="rounded border border-[var(--color-ink)]/20 px-3 py-1.5 text-sm" href="/cms/content">Kelola Konten</Link>
              <Link className="rounded border border-[var(--color-ink)]/20 px-3 py-1.5 text-sm" href="/cms/settings">Pengaturan Tema</Link>
              <a className="rounded border border-[var(--color-ink)]/20 px-3 py-1.5 text-sm" href={`/?website=${encodeURIComponent(website.slug)}`} target="_blank" rel="noopener noreferrer">Lihat Website ↗</a>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <h2 className="mb-3 text-sm font-semibold">Admin ditugaskan</h2>
              {admins.length === 0 ? <Empty>Belum ada Admin.</Empty> : (
                <ul className="space-y-2 text-sm">
                  {admins.map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-2 border-b border-[var(--color-ink)]/5 pb-2">
                      <span>{row.user.name} <span className="text-xs text-[var(--color-muted)]">{row.user.email}</span></span>
                      <span className="text-xs text-[var(--color-muted)]">{formatDate(row.assignedAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-xs"><Link className="text-[var(--color-primary)] underline" href="/cms/superuser/admins">Kelola penugasan</Link></p>
            </Panel>

            <Panel>
              <h2 className="mb-3 text-sm font-semibold">Ringkasan konten</h2>
              {!summary ? <p className="text-sm text-[var(--color-muted)]">Memuat…</p> : (
                <ul className="space-y-2 text-sm">
                  {Object.entries(summary.content).map(([key, value]) => (
                    <li key={key} className="flex items-center justify-between border-b border-[var(--color-ink)]/5 pb-2">
                      <span className="capitalize">{key}</span>
                      <span className="text-[var(--color-muted)]">{value.published} published · {value.draft} draft</span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between pt-1">
                    <span>Media</span>
                    <span className="text-[var(--color-muted)]">{summary.media.count} berkas</span>
                  </li>
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
