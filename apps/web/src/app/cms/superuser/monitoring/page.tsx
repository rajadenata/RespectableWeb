"use client";

import { useEffect, useState } from "react";
import { apiFetch, formatDate } from "@/lib/api";
import { ErrorNote, PageHeader, Panel } from "@/components/cms/ui";

interface Monitoring {
  generatedAt: string;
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

function bytes(value: string | number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export default function MonitoringPage() {
  const [data, setData] = useState<Monitoring | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<Monitoring>("superuser/monitoring")
      .then((result) => {
        if (active) setData(result.data);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "Gagal memuat monitoring");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader title="Monitoring Sistem" description="Data sistem yang sebenarnya tersedia — bukan angka simulasi." />
      <ErrorNote message={error} />
      {!data ? <Panel>Memuat…</Panel> : (
        <>
          <Panel>
            <p className="text-xs text-[var(--color-muted)]">Diperbarui {formatDate(data.generatedAt)}</p>
          </Panel>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Request", value: data.system.requests },
              { label: "Error 5xx", value: data.system.errors },
              { label: "Login gagal", value: data.system.loginFailures },
              { label: "Login sukses", value: data.system.loginSuccess },
              { label: "Refresh reuse", value: data.system.refreshReuse },
              { label: "Uptime", value: `${Math.round(data.system.uptimeSeconds / 60)} menit` },
              { label: "Memori proses", value: bytes(data.system.memoryBytes) },
              { label: "Konten", value: data.content.total },
            ].map((card) => (
              <Panel key={card.label}>
                <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{card.label}</p>
                <p className="mt-1 text-2xl font-semibold">{card.value}</p>
              </Panel>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <h2 className="mb-3 text-sm font-semibold">Website & domain</h2>
              <ul className="space-y-2 text-sm">
                <li className="flex justify-between"><span>Total website</span><strong>{data.websites.total}</strong></li>
                {Object.entries(data.websites).filter(([key]) => key !== "total").map(([key, value]) => (
                  <li key={key} className="flex justify-between"><span className="capitalize">{key}</span><strong>{value}</strong></li>
                ))}
                {Object.entries(data.domains).map(([key, value]) => (
                  <li key={key} className="flex justify-between"><span>Domain {key}</span><strong>{value}</strong></li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-[var(--color-muted)]">Status HTTPS dikelola di edge/proxy dan tidak dapat dibaca dari database.</p>
            </Panel>

            <Panel>
              <h2 className="mb-3 text-sm font-semibold">Storage & backup</h2>
              <ul className="space-y-2 text-sm">
                <li className="flex justify-between"><span>Berkas media</span><strong>{data.media.count}</strong></li>
                <li className="flex justify-between"><span>Ukuran media</span><strong>{bytes(data.media.bytes)}</strong></li>
                <li className="flex justify-between"><span>Total audit</span><strong>{data.audit.total}</strong></li>
                <li className="flex justify-between"><span>Backup terakhir</span><strong>{data.backup ? formatDate(data.backup.createdAt) : "—"}</strong></li>
                {data.backup ? <li className="flex justify-between"><span>Ukuran backup</span><strong>{bytes(data.backup.bytes)}</strong></li> : null}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
