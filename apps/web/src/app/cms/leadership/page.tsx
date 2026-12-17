"use client";

import { ResourceManager, statusColumn, type ResourceConfig } from "@/components/cms/ResourceManager";

const config: ResourceConfig = {
  key: "leadership",
  title: "Struktur Organisasi",
  description: "Kelola anggota struktur organisasi beserta urutan tampil.",
  searchPlaceholder: "Cari nama atau jabatan…",
  fields: [
    { name: "name", label: "Nama", type: "text", required: true },
    { name: "position", label: "Jabatan", type: "text", required: true },
    {
      name: "group",
      label: "Grup Halaman",
      type: "select",
      options: [
        { value: "", label: "Umum (Struktur Organisasi)" },
        { value: "pendiri", label: "Pendiri & Wakif" },
        { value: "pimpinan", label: "Pimpinan Pondok" },
        { value: "panuji", label: "Panuji VI" },
      ],
      help: "Pilih halaman tempat tokoh ini ditampilkan.",
    },
    { name: "photoMediaId", label: "Foto", type: "media" },
    { name: "bio", label: "Bio", type: "textarea" },
    { name: "quote", label: "Kutipan", type: "textarea" },
  ],
  columns: [
    { key: "name", label: "Nama" },
    { key: "position", label: "Jabatan" },
    statusColumn(),
  ],
  defaults: {},
  reorderPath: "leadership/order",
};

export default function LeadershipPage() {
  return <ResourceManager config={config} />;
}
