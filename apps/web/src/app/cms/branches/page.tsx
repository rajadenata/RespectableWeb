"use client";

import { ResourceManager, statusColumn, type ResourceConfig } from "@/components/cms/ResourceManager";

const config: ResourceConfig = {
  key: "branches",
  title: "Cabang",
  description: "Kelola cabang daerah, kontak publik, dan gambar. Kontak disimpan sebagai JSON.",
  searchPlaceholder: "Cari nama atau wilayah…",
  fields: [
    { name: "name", label: "Nama Cabang", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text" },
    { name: "region", label: "Wilayah", type: "text" },
    { name: "descriptionHtml", label: "Deskripsi", type: "richtext" },
    { name: "imageMediaId", label: "Gambar", type: "media" },
    { name: "address", label: "Alamat", type: "text" },
    {
      name: "contact",
      label: "Kontak (JSON)",
      type: "json",
      placeholder: '{ "email": "cabang@example.com", "phone": "+62..." }',
      help: "Kunci yang diizinkan: email, phone, whatsapp, mapUrl, socialLinks.",
    },
  ],
  columns: [
    { key: "name", label: "Nama" },
    { key: "region", label: "Wilayah" },
    statusColumn(),
  ],
  defaults: { contact: "" },
};

export default function BranchesPage() {
  return <ResourceManager config={config} />;
}
