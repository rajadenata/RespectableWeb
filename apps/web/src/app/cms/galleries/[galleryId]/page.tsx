"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, jsonBody } from "@/lib/api";
import { revalidateWebsite } from "@/lib/revalidate";
import { useCms } from "@/components/cms/CmsProvider";
import { MediaPicker } from "@/components/cms/MediaPicker";
import { Button, Empty, ErrorNote, PageHeader, Panel, StatusBadge } from "@/components/cms/ui";

interface GalleryMedia {
  id: string;
  url: string;
  altText: string | null;
  variants?: Record<string, { url?: string }>;
}

interface GalleryItem {
  id: string;
  mediaId: string;
  caption: string | null;
  altText: string;
  sortOrder: number;
  media?: GalleryMedia | null;
}

interface GalleryDetail {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  status: string;
  items: GalleryItem[];
}

export default function GalleryDetailPage() {
  const params = useParams<{ galleryId: string }>();
  const galleryId = params?.galleryId ?? "";
  const { websiteId, website } = useCms();
  const [gallery, setGallery] = useState<GalleryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");

  const load = useCallback(async () => {
    if (!websiteId || !galleryId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<GalleryDetail>(`admin/websites/${websiteId}/galleries/${galleryId}`);
      setGallery(result.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat galeri");
    } finally {
      setLoading(false);
    }
  }, [websiteId, galleryId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addItem(event: React.FormEvent) {
    event.preventDefault();
    if (!mediaId) {
      setError("Pilih media terlebih dahulu");
      return;
    }
    if (!altText.trim()) {
      setError("Alt text wajib diisi untuk aksesibilitas");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`admin/websites/${websiteId}/galleries/${galleryId}/items`, {
        method: "POST",
        ...jsonBody({ mediaId, altText, ...(caption ? { caption } : {}) }),
      });
      setMediaId(null);
      setAltText("");
      setCaption("");
      await revalidateWebsite(website?.slug);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menambah item");
    } finally {
      setBusy(false);
    }
  }

  async function updateItem(item: GalleryItem) {
    const nextAlt = window.prompt("Alt text", item.altText);
    if (nextAlt === null) return;
    const nextCaption = window.prompt("Caption (opsional)", item.caption ?? "");
    if (nextCaption === null) return;
    try {
      await apiFetch(`admin/websites/${websiteId}/galleries/${galleryId}/items/${item.id}`, {
        method: "PATCH",
        ...jsonBody({ altText: nextAlt, caption: nextCaption || null }),
      });
      await revalidateWebsite(website?.slug);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memperbarui item");
    }
  }

  async function removeItem(item: GalleryItem) {
    if (!window.confirm("Hapus foto ini dari galeri?")) return;
    try {
      await apiFetch(`admin/websites/${websiteId}/galleries/${galleryId}/items/${item.id}`, { method: "DELETE" });
      await revalidateWebsite(website?.slug);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menghapus item");
    }
  }

  async function move(index: number, direction: -1 | 1) {
    if (!gallery) return;
    const next = [...gallery.items];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setGallery({ ...gallery, items: next });
    try {
      await apiFetch(`admin/websites/${websiteId}/galleries/${galleryId}/items/order`, {
        method: "PUT",
        ...jsonBody({ ids: next.map((item) => item.id) }),
      });
      await revalidateWebsite(website?.slug);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan urutan");
      await load();
    }
  }

  return (
    <div>
      <PageHeader
        title={gallery ? `Galeri · ${gallery.title}` : "Galeri"}
        description="Tambah foto, atur alt text, caption, dan urutan tampil."
        actions={
          <Link className="rounded border border-[var(--color-ink)]/20 bg-white px-3 py-1.5 text-sm" href="/cms/galleries">
            Kembali
          </Link>
        }
      />
      <ErrorNote message={error} />

      {loading ? (
        <p className="py-8 text-center text-sm text-[var(--color-muted)]">Memuat galeri…</p>
      ) : !gallery ? null : (
        <div className="space-y-4">
          <Panel>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono text-xs text-[var(--color-muted)]">/{gallery.slug}</span>
              <StatusBadge status={gallery.status} />
              <span className="text-[var(--color-muted)]">{gallery.items.length} foto</span>
            </div>
            {gallery.description ? <p className="mt-2 text-sm text-[var(--color-muted)]">{gallery.description}</p> : null}
          </Panel>

          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Tambah Foto</h2>
            <form className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end" onSubmit={addItem}>
              <MediaPicker label="Media" value={mediaId} onChange={setMediaId} />
              <label className="space-y-1 text-sm">
                <span className="block font-medium">Alt text *</span>
                <input
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-1.5"
                  value={altText}
                  onChange={(event) => setAltText(event.target.value)}
                  maxLength={300}
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="block font-medium">Caption</span>
                <input
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-1.5"
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  maxLength={300}
                />
              </label>
              <Button type="submit" variant="primary" disabled={busy}>
                {busy ? "Menyimpan…" : "+ Tambah"}
              </Button>
            </form>
          </Panel>

          {gallery.items.length === 0 ? (
            <Empty>Belum ada foto pada galeri ini.</Empty>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.items.map((item, index) => (
                <div key={item.id} className="rounded-lg border border-[var(--color-ink)]/10 bg-white p-2">
                  <img
                    src={item.media?.variants?.card?.url ?? item.media?.url ?? ""}
                    alt={item.altText}
                    className="h-40 w-full rounded object-cover"
                  />
                  <p className="mt-2 text-xs font-medium">{item.caption || "(tanpa caption)"}</p>
                  <p className="text-xs text-[var(--color-muted)]">Alt: {item.altText}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button className="px-2 py-1 text-xs" onClick={() => void move(index, -1)} disabled={index === 0}>
                      ↑
                    </Button>
                    <Button
                      className="px-2 py-1 text-xs"
                      onClick={() => void move(index, 1)}
                      disabled={index === gallery.items.length - 1}
                    >
                      ↓
                    </Button>
                    <Button className="px-2 py-1 text-xs" onClick={() => void updateItem(item)}>
                      Ubah
                    </Button>
                    <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => void removeItem(item)}>
                      Hapus
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
