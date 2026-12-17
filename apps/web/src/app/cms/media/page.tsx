"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useCms } from "@/components/cms/CmsProvider";
import { MediaRow, useMediaLibrary } from "@/components/cms/MediaPicker";
import { Button, Empty, ErrorNote, PageHeader, Panel } from "@/components/cms/ui";

export default function MediaPage() {
  const { websiteId } = useCms();
  const { items, loading, reload } = useMediaLibrary();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [altText, setAltText] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fileInput = form.elements.namedItem("file") as HTMLInputElement | null;
    if (!fileInput?.files?.[0]) {
      setError("Pilih berkas gambar terlebih dahulu");
      return;
    }
    const body = new FormData();
    body.append("file", fileInput.files[0]);
    if (altText) body.append("altText", altText);
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`admin/websites/${websiteId}/media`, { method: "POST", body });
      form.reset();
      setAltText("");
      setNotice("Media berhasil diunggah dan dikonversi ke WebP.");
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unggah gagal");
    } finally {
      setBusy(false);
    }
  }

  async function updateAlt(item: MediaRow) {
    const next = window.prompt("Alt text", item.altText ?? "");
    if (next === null) return;
    try {
      await apiFetch(`admin/websites/${websiteId}/media/${item.id}`, { method: "PATCH", body: JSON.stringify({ altText: next }) });
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memperbarui alt text");
    }
  }

  async function remove(item: MediaRow) {
    if (!window.confirm("Hapus media ini? Media yang masih dipakai konten akan ditolak.")) return;
    try {
      await apiFetch(`admin/websites/${websiteId}/media/${item.id}`, { method: "DELETE" });
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menghapus media");
    }
  }

  async function replace(item: MediaRow) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/avif";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const body = new FormData();
      body.append("file", file);
      try {
        await apiFetch(`admin/websites/${websiteId}/media/${item.id}/replace`, { method: "POST", body });
        await reload();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Gagal mengganti berkas");
      }
    };
    input.click();
  }

  return (
    <div>
      <PageHeader title="Media" description="Unggah gambar (JPEG/PNG/WebP/AVIF), sistem membuat varian thumb, card, dan hero dalam WebP." />
      <ErrorNote message={error} />
      {notice ? <p className="mb-3 rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p> : null}

      <Panel className="mb-4">
        <form className="flex flex-wrap items-end gap-3" onSubmit={upload}>
          <label className="space-y-1 text-sm">
            <span className="block font-medium">Berkas</span>
            <input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required />
          </label>
          <label className="min-w-[220px] flex-1 space-y-1 text-sm">
            <span className="block font-medium">Alt text</span>
            <input className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-1.5" value={altText} onChange={(event) => setAltText(event.target.value)} />
          </label>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? "Mengunggah…" : "Unggah"}
          </Button>
        </form>
      </Panel>

      {loading ? (
        <p className="py-8 text-center text-sm text-[var(--color-muted)]">Memuat media…</p>
      ) : items.length === 0 ? (
        <Empty>Belum ada media.</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="rounded-lg border border-[var(--color-ink)]/10 bg-white p-2">
              <img src={item.variants?.card?.url ?? item.url} alt={item.altText ?? ""} className="h-36 w-full rounded object-cover" />
              <p className="mt-2 truncate text-xs font-medium" title={item.originalFilename}>
                {item.originalFilename}
              </p>
              <p className="text-xs text-[var(--color-muted)]">
                {item.width}×{item.height} · {item.altText || "tanpa alt"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                <Button className="px-2 py-1 text-xs" onClick={() => void updateAlt(item)}>
                  Alt
                </Button>
                <Button className="px-2 py-1 text-xs" onClick={() => void replace(item)}>
                  Ganti
                </Button>
                <Button
                  className="px-2 py-1 text-xs"
                  onClick={() => {
                    void navigator.clipboard.writeText(item.url);
                    setNotice("URL disalin.");
                  }}
                >
                  URL
                </Button>
                <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => void remove(item)}>
                  Hapus
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
