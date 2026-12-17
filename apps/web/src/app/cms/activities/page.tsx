"use client";

import { ResourceManager, dateColumn, statusColumn, type ResourceConfig } from "@/components/cms/ResourceManager";

const config: ResourceConfig = {
  key: "activities",
  title: "Kegiatan",
  description: "Kelola agenda dan kegiatan. Waktu selesai tidak boleh sebelum waktu mulai.",
  searchPlaceholder: "Cari judul atau lokasi…",
  fields: [
    { name: "title", label: "Judul", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text" },
    { name: "summary", label: "Ringkasan", type: "textarea" },
    { name: "descriptionHtml", label: "Deskripsi", type: "richtext" },
    { name: "location", label: "Lokasi", type: "text" },
    { name: "startAt", label: "Mulai", type: "datetime", required: true },
    { name: "endAt", label: "Selesai", type: "datetime" },
    { name: "coverMediaId", label: "Gambar Sampul", type: "media" },
  ],
  columns: [
    { key: "title", label: "Judul" },
    { key: "location", label: "Lokasi" },
    dateColumn("startAt", "Mulai"),
    statusColumn(),
  ],
  defaults: {},
};

export default function ActivitiesPage() {
  return <ResourceManager config={config} />;
}
