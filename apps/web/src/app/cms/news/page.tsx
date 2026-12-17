"use client";

import { ResourceManager, dateColumn, statusColumn, type ResourceConfig } from "@/components/cms/ResourceManager";

const config: ResourceConfig = {
  key: "news",
  title: "Berita",
  description: "Kelola berita per website. Slug unik per website; perubahan slug pada berita terpublikasi membuat redirect 301.",
  searchPlaceholder: "Cari judul atau ringkasan…",
  extraFilters: [{ key: "category", label: "Kategori", placeholder: "Filter kategori" }],
  fields: [
    { name: "title", label: "Judul", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text", help: "Kosongkan untuk dibuat otomatis dari judul." },
    { name: "excerpt", label: "Ringkasan", type: "textarea" },
    { name: "bodyHtml", label: "Isi Berita", type: "richtext" },
    { name: "category", label: "Kategori", type: "text" },
    { name: "coverMediaId", label: "Gambar Sampul", type: "media" },
    { name: "publishAt", label: "Jadwalkan publikasi (opsional)", type: "datetime", clientOnly: true, help: "Kosongkan untuk menyimpan sebagai draft." },
  ],
  columns: [
    {
      key: "coverMedia",
      label: "Thumbnail",
      render: (row) => {
        const media = row.coverMedia as { url?: string; variants?: Record<string, { url?: string }> } | null;
        const src = media?.variants?.thumb?.url ?? media?.url;
        return src ? <img src={src} alt="" className="h-10 w-14 rounded object-cover" /> : <span className="text-xs text-[var(--color-muted)]">—</span>;
      },
    },
    { key: "title", label: "Judul" },
    { key: "category", label: "Kategori" },
    statusColumn(),
    dateColumn("publishedAt", "Publikasi"),
  ],
  defaults: {},
};

export default function NewsPage() {
  return <ResourceManager config={config} />;
}
