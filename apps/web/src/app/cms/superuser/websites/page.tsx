"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatDate } from "@/lib/api";
import { Empty, ErrorNote, Modal, PageHeader, Panel, StatusBadge } from "@/components/cms/ui";

interface WebsiteRow {
  id: string;
  slug: string;
  name: string;
  status: string;
  createdAt: string;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

export default function WebsitesPage() {
  const [rows, setRows] = useState<WebsiteRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(() => {
    return apiFetch<WebsiteRow[]>("superuser/websites")
      .then((result) => setRows(result.data))
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat website"));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setName("");
    setSlug("");
    setSlugTouched(false);
    setCreateError(null);
    setShowCreate(true);
  }

  function onNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const finalSlug = slugify(slug);
    if (!name.trim()) {
      setCreateError("Nama website wajib diisi.");
      return;
    }
    if (!finalSlug) {
      setCreateError("Slug wajib diisi (huruf kecil, angka, dan dash).");
      return;
    }
    setSaving(true);
    setCreateError(null);
    try {
      await apiFetch("superuser/websites", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), slug: finalSlug }),
      });
      setShowCreate(false);
      await load();
    } catch (caught) {
      setCreateError(caught instanceof Error ? caught.message : "Gagal membuat website");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Kelola Website"
        description="Seluruh website dalam ekosistem Respectable Generation."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="rounded-lg bg-[var(--shell-primary)] px-3 py-2 text-sm font-semibold text-[var(--shell-on-primary)] shadow-[0_0_18px_rgba(34,211,238,0.25)]"
          >
            + Tambah Website
          </button>
        }
      />
      <ErrorNote message={error} />

      <Modal open={showCreate} title="Tambah Website Baru" onClose={() => setShowCreate(false)}>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-[var(--color-muted)]">
            Website baru akan dibuat beserta section bawaan. Anda dapat mengubah tema dan kontennya setelah dibuat.
          </p>
          <label className="block">
            <span className="mb-1 block text-xs font-medium">Nama website</span>
            <input
              autoFocus
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="Contoh: Pondok Ngabar"
              className="w-full rounded-lg border border-[var(--shell-border)] bg-[var(--shell-bg)] px-3 py-2 text-sm text-[var(--shell-text)] outline-none focus:border-[var(--shell-primary)]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium">Slug</span>
            <input
              value={slug}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(event.target.value);
              }}
              placeholder="pondok-ngabar"
              className="w-full rounded-lg border border-[var(--shell-border)] bg-[var(--shell-bg)] px-3 py-2 text-sm text-[var(--shell-text)] outline-none focus:border-[var(--shell-primary)]"
            />
            <span className="mt-1 block text-xs text-[var(--color-muted)]">Slug diisi otomatis dari nama, bisa diubah. Format: huruf kecil, angka, dash.</span>
          </label>
          <ErrorNote message={createError} />
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-[var(--shell-border)] px-3 py-2 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--shell-primary)] px-3 py-2 text-sm font-semibold text-[var(--shell-on-primary)] disabled:opacity-60"
            >
              {saving ? "Menyimpan…" : "Buat Website"}
            </button>
          </div>
        </form>
      </Modal>

      <Panel>
        {rows.length === 0 ? <Empty>Belum ada website.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[var(--color-ink)]/10 text-xs uppercase text-[var(--color-muted)]">
                <tr><th className="px-2 py-2">Website</th><th className="px-2 py-2">Slug</th><th className="px-2 py-2">Status</th><th className="px-2 py-2">Dibuat</th><th className="px-2 py-2">Aksi</th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--color-ink)]/5">
                    <td className="px-2 py-2 font-medium">{row.name}</td>
                    <td className="px-2 py-2 text-[var(--color-muted)]">/{row.slug}</td>
                    <td className="px-2 py-2"><StatusBadge status={row.status} /></td>
                    <td className="px-2 py-2 text-xs text-[var(--color-muted)]">{formatDate(row.createdAt)}</td>
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-2 text-xs">
                        <Link className="text-[var(--color-primary)] underline" href={`/cms/superuser/websites/${row.id}`}>Detail</Link>
                        <Link className="text-[var(--color-primary)] underline" href={`/cms/content`}>Konten</Link>
                        <a className="text-[var(--color-primary)] underline" href={`/?website=${encodeURIComponent(row.slug)}`} target="_blank" rel="noopener noreferrer">Lihat ↗</a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
