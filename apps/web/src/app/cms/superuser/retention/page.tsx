"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatDate, jsonBody } from "@/lib/api";
import { Button, ErrorNote, PageHeader, Panel } from "@/components/cms/ui";

interface Preview {
  days: number;
  cutoff: string;
  candidates: Record<string, number>;
  media: { candidates: number; files: number };
}

interface Result {
  days: number;
  cutoff: string;
  deleted: Record<string, number | string[]>;
}

export default function RetentionPage() {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setPreview((await apiFetch<Preview>("superuser/retention/preview?days=90")).data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat preview retensi");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function execute() {
    if (confirm !== "HAPUS PERMANEN") {
      setError("Ketik HAPUS PERMANEN untuk mengonfirmasi");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setResult((await apiFetch<Result>("superuser/retention/hard-delete", { method: "POST", ...jsonBody({ days: 90, confirm }) })).data);
      setConfirm("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menjalankan hard delete");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Retensi & Hard Delete" description="Hapus permanen konten yang sudah dihapus lunak lebih dari 90 hari." />
      <ErrorNote message={error} />

      <Panel>
        <h2 className="mb-3 text-sm font-semibold">Preview kandidat</h2>
        {!preview ? <p className="text-sm text-[var(--color-muted)]">Memuat…</p> : (
          <>
            <p className="mb-3 text-xs text-[var(--color-muted)]">Ambang: {preview.days} hari · cutoff {formatDate(preview.cutoff)}</p>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Object.entries(preview.candidates).map(([key, value]) => (
                <div key={key} className="rounded border border-[var(--color-ink)]/10 p-3">
                  <p className="text-xs uppercase text-[var(--color-muted)]">{key}</p>
                  <p className="text-xl font-semibold">{value}</p>
                </div>
              ))}
              <div className="rounded border border-[var(--color-ink)]/10 p-3">
                <p className="text-xs uppercase text-[var(--color-muted)]">media</p>
                <p className="text-xl font-semibold">{preview.media.candidates}</p>
                <p className="text-xs text-[var(--color-muted)]">{preview.media.files} berkas</p>
              </div>
            </div>
          </>
        )}
      </Panel>

      <Panel>
        <h2 className="mb-3 text-sm font-semibold">Eksekusi</h2>
        <p className="mb-3 text-sm text-[var(--color-muted)]">Tindakan ini permanen. Pastikan backup terakhir berhasil.</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">Konfirmasi</span>
            <input className="rounded border border-[var(--color-ink)]/20 px-3 py-1.5" placeholder="HAPUS PERMANEN" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          </label>
          <Button variant="danger" onClick={() => void execute()} disabled={busy}>{busy ? "Memproses…" : "Hapus permanen"}</Button>
        </div>
      </Panel>

      {result ? (
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">Hasil eksekusi</h2>
          <pre className="overflow-auto rounded bg-zinc-50 p-3 text-xs">{JSON.stringify(result.deleted, null, 2)}</pre>
        </Panel>
      ) : null}
    </div>
  );
}
