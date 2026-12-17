"use client";

import { ResourceManager, statusColumn, type ResourceConfig } from "@/components/cms/ResourceManager";

const config: ResourceConfig = {
  key: "galleries",
  title: "Galeri",
  description: "Kelola album galeri. Tambah dan urutkan foto melalui tombol Item.",
  searchPlaceholder: "Cari judul galeri…",
  fields: [
    { name: "title", label: "Judul", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text" },
    { name: "description", label: "Deskripsi", type: "textarea" },
    { name: "coverMediaId", label: "Sampul", type: "media" },
  ],
  columns: [
    { key: "title", label: "Judul" },
    statusColumn(),
    { key: "_count", label: "Foto", render: (row) => String((row._count as { items?: number } | undefined)?.items ?? 0) },
  ],
  defaults: {},
  detailHref: (row) => `/cms/galleries/${row.id}`,
};

export default function GalleriesPage() {
  return <ResourceManager config={config} />;
}
