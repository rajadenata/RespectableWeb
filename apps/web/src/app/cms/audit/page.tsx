"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatDate, pageQuery } from "@/lib/api";
import { useCms } from "@/components/cms/CmsProvider";
import { Button, Empty, ErrorNote, PageHeader, Panel } from "@/components/cms/ui";

interface AuditRow {
  id: string;
  actorUserId: string | null;
  actorRole: string | null;
  websiteId: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  before?: unknown;
  after?: unknown;
  ip: string | null;
  createdAt: string;
}

function Diff({ before, after }: { before?: unknown; after?: unknown }) {
  if (before === undefined && after === undefined) return <span className="text-xs text-[var(--color-muted)]">—</span>;
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <div>
        <p className="text-xs font-semibold text-[var(--color-muted)]">Sebelum</p>
        <pre className="max-h-48 overflow-auto rounded bg-zinc-50 p-2 text-xs">{JSON.stringify(before ?? null, null, 2)}</pre>
      </div>
      <div>
        <p className="text-xs font-semibold text-[var(--color-muted)]">Sesudah</p>
        <pre className="max-h-48 overflow-auto rounded bg-zinc-50 p-2 text-xs">{JSON.stringify(after ?? null, null, 2)}</pre>
      </div>
    </div>
  );
}

export default function AuditPage() {
  const { user, websiteId } = useCms();
  const isSuperuser = user?.role === "superuser";
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [scopeAll, setScopeAll] = useState(false);

  const load = useCallback(async () => {
    if (!websiteId) return;
    setLoading(true);
    setError(null);
    try {
      const path = isSuperuser
        ? `superuser/audit-logs${pageQuery({ websiteId: scopeAll ? undefined : websiteId, action, limit: 50 })}`
        : `admin/websites/${websiteId}/activity-logs${pageQuery({ action, limit: 50 })}`;
      const result = await apiFetch<AuditRow[]>(path);
      setRows(result.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat audit log");
    } finally {
      setLoading(false);
    }
  }, [websiteId, isSuperuser, scopeAll, action]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Audit Log"
        description={
          isSuperuser
            ? "Superuser melihat log lintas website beserta perbandingan sebelum/sesudah."
            : "Admin melihat log aktivitas pada website yang ditugaskan tanpa detail perubahan."
        }
      />
      <ErrorNote message={error} />

      <Panel className="mt-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input
            className="min-w-[200px] flex-1 rounded border border-[var(--color-ink)]/20 px-3 py-1.5 text-sm"
            placeholder="Filter aksi, mis. news.update"
            value={action}
            onChange={(event) => setAction(event.target.value)}
          />
          {isSuperuser ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={scopeAll} onChange={(event) => setScopeAll(event.target.checked)} />
              Semua website
            </label>
          ) : null}
          <Button onClick={() => void load()}>Muat ulang</Button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--color-muted)]">Memuat…</p>
        ) : rows.length === 0 ? (
          <Empty>Belum ada aktivitas.</Empty>
        ) : (
          <div className="space-y-2">
            {rows.map((row) => (
              <details key={row.id} className="rounded border border-[var(--color-ink)]/10 px-3 py-2">
                <summary className="cursor-pointer text-sm">
                  <span className="font-medium">{row.action}</span>
                  <span className="ml-2 text-xs text-[var(--color-muted)]">
                    {row.entityType ?? "—"} · {row.actorRole ?? "sistem"} · {formatDate(row.createdAt)}
                  </span>
                </summary>
                <div className="mt-2 space-y-2 text-xs text-[var(--color-muted)]">
                  <p>
                    Entity: {row.entityId ?? "—"} · IP: {row.ip ?? "—"}
                  </p>
                  {isSuperuser ? <Diff before={row.before} after={row.after} /> : null}
                </div>
              </details>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
