export const SECTION_KEYS = [
  "hero",
  "about",
  "vision_mission",
  "leadership",
  "statistics",
  "gallery",
  "activities",
  "news",
  "branches",
  "contact",
  "footer",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_CODES = {
  hero: "SEC-01",
  about: "SEC-02",
  vision_mission: "SEC-03",
  leadership: "SEC-04",
  statistics: "SEC-05",
  gallery: "SEC-06",
  activities: "SEC-07",
  news: "SEC-08",
  branches: "SEC-09",
  contact: "SEC-10",
  footer: "SEC-11",
} as const satisfies Record<SectionKey, string>;

export const SECTION_SORT_ORDER = {
  hero: 1,
  about: 2,
  vision_mission: 3,
  leadership: 4,
  statistics: 5,
  gallery: 6,
  activities: 7,
  news: 8,
  branches: 9,
  contact: 10,
  footer: 11,
} as const satisfies Record<SectionKey, number>;

export interface SectionFieldMeta {
  field: string;
  label: string;
  type: "text" | "rich-text" | "media" | "number" | "boolean" | "select" | "list";
  required?: boolean;
  placeholder?: string;
}

export interface SectionMeta {
  key: SectionKey;
  code: string;
  label: string;
  sortOrder: number;
  itemSource: { type: "table"; table: string } | null;
  description?: string;
  fields: SectionFieldMeta[];
}

export const SECTION_METAS: readonly SectionMeta[] = [
  {
    key: "hero",
    code: "SEC-01",
    label: "Hero",
    sortOrder: 1,
    itemSource: null,
    fields: [
      { field: "heading", label: "Judul Utama", type: "text", required: true },
      { field: "arabicHeadline", label: "Tulisan Arab", type: "text", placeholder: "الجيل العزّة" },
      { field: "kicker", label: "Keterangan Identitas", type: "text", placeholder: "الجيل العزّة · Angkatan ke-58 PPWS Ngabar" },
      { field: "greeting", label: "Sapaan", type: "text", placeholder: "Assalamu'alaikum, selamat datang" },
      { field: "subheading", label: "Subjudul", type: "text" },
      { field: "motto", label: "Motto", type: "text" },
      { field: "quote", label: "Kutipan", type: "text" },
      { field: "backgroundMediaId", label: "Latar", type: "media" },
      { field: "logoMediaId", label: "Logo / Lambang", type: "media" },
      { field: "ctaLabel", label: "Teks Tombol Utama", type: "text" },
      { field: "ctaUrl", label: "Tautan Tombol Utama", type: "text" },
      { field: "secondaryCtaLabel", label: "Teks Tombol Kedua", type: "text" },
      { field: "secondaryCtaUrl", label: "Tautan Tombol Kedua", type: "text" },
    ],
  },
  {
    key: "about",
    code: "SEC-02",
    label: "About / Profil Angkatan",
    sortOrder: 2,
    itemSource: null,
    fields: [
      { field: "heading", label: "Judul", type: "text", required: true },
      { field: "arabicHeadline", label: "Tulisan Arab", type: "text", placeholder: "الجيل العزّة" },
      { field: "summaryHtml", label: "Ringkasan Singkat", type: "rich-text" },
      { field: "descriptionHtml", label: "Deskripsi Lengkap", type: "rich-text", required: true },
      { field: "historyHtml", label: "Sejarah Singkat", type: "rich-text" },
      { field: "values", label: "Nilai/Identitas", type: "list" },
    ],
  },
  {
    key: "vision_mission",
    code: "SEC-03",
    label: "Vision & Mission",
    sortOrder: 3,
    itemSource: null,
    fields: [
      { field: "heading", label: "Judul", type: "text", required: true },
      { field: "vision", label: "Visi", type: "rich-text", required: true },
      { field: "missions", label: "Daftar Misi", type: "list", required: true },
      { field: "quote", label: "Kutipan", type: "rich-text" },
    ],
  },
  {
    key: "leadership",
    code: "SEC-04",
    label: "Struktur Organisasi",
    sortOrder: 4,
    itemSource: { type: "table", table: "leadership_members" },
    fields: [{ field: "heading", label: "Judul", type: "text", required: true }],
  },
  {
    key: "statistics",
    code: "SEC-05",
    label: "Statistik",
    sortOrder: 5,
    itemSource: null,
    fields: [
      { field: "heading", label: "Judul", type: "text", required: true },
      { field: "intro", label: "Pendahuluan", type: "text" },
      { field: "items", label: "Item Statistik", type: "list" },
      { field: "quotes", label: "Kutipan Pimpinan (3)", type: "list" },
      { field: "videoUrl", label: "URL Video YouTube", type: "text", placeholder: "https://www.youtube.com/watch?v=..." },
    ],
  },
  {
    key: "gallery",
    code: "SEC-06",
    label: "Galeri",
    sortOrder: 6,
    itemSource: { type: "table", table: "galleries" },
    fields: [{ field: "heading", label: "Judul", type: "text", required: true }],
  },
  {
    key: "activities",
    code: "SEC-07",
    label: "Kegiatan",
    sortOrder: 7,
    itemSource: { type: "table", table: "activities" },
    fields: [{ field: "heading", label: "Judul", type: "text", required: true }],
  },
  {
    key: "news",
    code: "SEC-08",
    label: "Berita",
    sortOrder: 8,
    itemSource: { type: "table", table: "news" },
    fields: [{ field: "heading", label: "Judul", type: "text", required: true }],
  },
  {
    key: "branches",
    code: "SEC-09",
    label: "Cabang Daerah",
    sortOrder: 9,
    itemSource: { type: "table", table: "branches" },
    fields: [{ field: "heading", label: "Judul", type: "text", required: true }],
  },
  {
    key: "contact",
    code: "SEC-10",
    label: "Kontak",
    sortOrder: 10,
    itemSource: null,
    fields: [
      { field: "email", label: "Email", type: "text" },
      { field: "phone", label: "Telepon", type: "text" },
      { field: "whatsapp", label: "WhatsApp", type: "text" },
      { field: "address", label: "Alamat", type: "text" },
      { field: "mapEmbedUrl", label: "Peta", type: "text" },
      { field: "socialLinks", label: "Tautan Sosial", type: "list" },
    ],
  },
  {
    key: "footer",
    code: "SEC-11",
    label: "Footer",
    sortOrder: 11,
    itemSource: null,
    fields: [
      { field: "siteName", label: "Nama Website", type: "text" },
      { field: "motto", label: "Motto", type: "text" },
      { field: "navLinks", label: "Tautan Navigasi", type: "list" },
      { field: "contactSummary", label: "Ringkasan Kontak", type: "text" },
      { field: "copyright", label: "Hak Cipta", type: "text", required: true },
    ],
  },
];

export function isSectionKey(value: string): value is SectionKey {
  return (SECTION_KEYS as readonly string[]).includes(value);
}

export function sectionMetaByKey(key: SectionKey): SectionMeta {
  const meta = SECTION_METAS.find((item) => item.key === key);
  if (!meta) {
    throw new Error(`Missing section meta: ${key}`);
  }
  return meta;
}

export function sectionCodeByKey(key: SectionKey): string {
  return sectionMetaByKey(key).code;
}
