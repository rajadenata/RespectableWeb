export const ADMIN_NAV = [
  { href: "/cms", label: "Ringkasan" },
  { href: "/cms/content", label: "Konten Section" },
  { href: "/cms/news", label: "Berita" },
  { href: "/cms/activities", label: "Kegiatan" },
  { href: "/cms/galleries", label: "Galeri" },
  { href: "/cms/branches", label: "Cabang" },
  { href: "/cms/leadership", label: "Struktur Organisasi" },
  { href: "/cms/media", label: "Media" },
  { href: "/cms/audit", label: "Aktivitas" },
  { href: "/cms/preview", label: "Pratinjau" },
];

export const SUPERUSER_NAV = [
  { href: "/cms", label: "Ringkasan Ekosistem" },
  { href: "/cms/superuser/websites", label: "Kelola Website" },
  { href: "/cms/superuser/admins", label: "Manajemen Admin" },
  { href: "/cms/superuser/monitoring", label: "Monitoring" },
  { href: "/cms/superuser/retention", label: "Retensi" },
  { href: "/cms/audit", label: "Audit Log" },
  { href: "/cms/settings", label: "Tema & Identitas" },
  ...ADMIN_NAV.filter((item) => item.href !== "/cms" && item.href !== "/cms/audit"),
];
