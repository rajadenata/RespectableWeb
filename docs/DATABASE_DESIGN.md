# DATABASE DESIGN — RESPECTABLE GENERATION

| Field | Detail |
|---|---|
| Database | PostgreSQL 15+ |
| ORM | Prisma + migrasi SQL kustom |
| Model | Shared database, shared schema, isolasi melalui `website_id` |
| Versi dokumen | 1.1 (keputusan teknis terintegrasi) |
| Tanggal | 21 November 2026 |
| Status | **DRAFT — menunggu persetujuan akhir** |

> Dokumen ini menetapkan rancangan awal. Keputusan yang sudah disetujui pemilik produk ditandai **Disetujui**. Nama kolom, tipe, dan constraint dapat berubah saat implementasi jika ditemukan kebutuhan teknis, tetapi aturan isolasi tenant dan RBAC tidak boleh dilonggarkan.

---

## 1. Prinsip desain

1. **Satu database, satu schema.** Isolasi tenant menggunakan `website_id`, bukan database/schema terpisah.
2. **Setiap tabel data website memiliki `website_id NOT NULL`.**
3. **`website_id` tidak pernah dipercaya dari body/query.** Nilai berasal dari `TenantScope` yang sudah divalidasi backend.
4. **Unique constraint berpasangan dengan `website_id`.** Slug unik per website, bukan global.
5. **Soft delete default.** `deleted_at` diisi; hard delete hanya oleh Superuser.
6. **Audit append-only.** Tidak ada update/delete melalui aplikasi.
7. **Media hanya menyimpan metadata.** Berkas berada di object storage.
8. **Section adalah kode.** Database menyimpan instance section dan isinya, bukan definisi struktur.
9. **Kontak satu sumber.** Data kontak berada di SEC-10; footer merujuk, bukan menduplikasi.
10. **Integritas lintas tenant dijaga juga oleh composite foreign key** untuk relasi parent-child yang sensitif.

---

## 2. Konvensi

| Aspek | Konvensi |
|---|---|
| Penamaan tabel | `snake_case`, plural (`news`, `activities`) |
| Penamaan kolom | `snake_case` |
| Primary key | `uuid` (Prisma `uuid()`) |
| Waktu | `timestamptz`, disimpan UTC |
| Tanggal konten | `timestamptz` untuk publish/activity; ditampilkan menurut `websites.timezone` |
| Uang | Tidak ada di v1 |
| Boolean | `boolean NOT NULL DEFAULT false` |
| Soft delete | `deleted_at timestamptz NULL` |
| Audit kolom | `created_at`, `updated_at` pada tabel yang dapat berubah |
| Enum | PostgreSQL enum untuk nilai stabil; teks untuk aksi audit yang berkembang |
| JSON | `jsonb`, divalidasi Zod sebelum simpan |
| Email/hostname | `citext` (extension) atau unique index pada `lower(...)` bila Prisma tidak mendukung |
| Nama constraint | `{table}_{column}_uq`, `{table}_{column}_fk`, `{table}_{rule}_ck` |

Ekstensi: `pgcrypto` (UUID), `citext` (email/hostname), `pg_trgm` (pencarian dasar/filter CMS) — **Disetujui D-17**; opsional `tsvector` bila dibutuhkan pencarian teks berat.

## 2.1 Keputusan yang memengaruhi skema

| Keputusan | Dampak skema |
|---|---|
| D-09 Refresh atomik | Rotasi refresh token menggunakan transaksi/UPDATE kondisional; ada index `token_hash`, `family_id` |
| D-12 Retensi | Soft delete 90 hari; audit log 24 bulan; login attempts 90 hari; refresh/reset dibersihkan setelah kedaluwarsa |
| D-15 Slug redirect | Tabel baru `slug_redirects`; slug lama tidak boleh dipakai ulang sebagai slug aktif konten |
| D-17 Pencarian/filter dasar | Index `pg_trgm`/BTREE pada kolom pencarian/filter utama |
| D-18 Audit diff | `before`/`after` tetap disimpan; API membatasi diff hanya untuk Superuser |

---

## 3. Enum

```text
user_role:        superuser | admin
user_status:      active | disabled

website_status:   draft | active | inactive | archived
content_status:   draft | published | archived

domain_type:      subdomain | custom
domain_status:    pending | verified | failed

section_key:      hero | about | vision_mission | leadership | statistics
                  | gallery | activities | news | branches | contact | footer

media_status:     active | deleted   (opsional; soft delete via deleted_at)
```

Catatan:

- `content_status` dipakai untuk news, activities, galleries, branches, dan leadership_members.
- `website_status.archived` adalah status arsip; `deleted_at` menandai penghapusan lunak.
- Section tidak memiliki status publikasi sendiri; publikasi dilakukan pada `section_contents`.
- Aksi audit memakai teks dengan konvensi `domain.action`, misalnya `news.published`, `assignment.revoked`.

---

## 4. ERD

```mermaid
erDiagram
  users ||--o{ website_admins : "ditugaskan"
  users ||--o{ refresh_tokens : "memiliki"
  users ||--o{ password_reset_tokens : "memiliki"
  users ||--o{ activity_logs : "pelaku"

  websites ||--o{ website_admins : "memiliki admin"
  websites ||--|| website_settings : "memiliki konfigurasi"
  websites ||--o{ domains : "memiliki domain"
  websites ||--o{ website_sections : "memiliki section"
  website_sections ||--|| section_contents : "memiliki isi"

  websites ||--o{ slug_redirects : "riwayat slug"
  websites ||--o{ news : "memiliki"
  websites ||--o{ activities : "memiliki"
  websites ||--o{ galleries : "memiliki"
  galleries ||--o{ gallery_items : "memiliki item"
  websites ||--o{ branches : "memiliki"
  websites ||--o{ leadership_members : "memiliki"
  websites ||--o{ media : "memiliki"
  websites ||--o{ navigation_items : "memiliki"
  websites ||--o{ activity_logs : "konteks"

  media ||--o{ media_references : "direferensikan"
```

Relasi media ke konten (cover, foto, logo) menggunakan foreign key komposit `(media_id, website_id)` agar media tidak dapat dipakai lintas website.

---

## 5. Tabel

### 5.1 `users`

Akun Admin dan Superuser. Tidak ada akun publik.

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `email` | citext | NOT NULL, UNIQUE |
| `password_hash` | text | NOT NULL |
| `name` | text | NOT NULL |
| `role` | user_role | NOT NULL DEFAULT 'admin' |
| `status` | user_status | NOT NULL DEFAULT 'active' |
| `last_login_at` | timestamptz | NULL |
| `password_changed_at` | timestamptz | NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Index: `(role)`, `(status)`, partial `(email) WHERE deleted_at IS NULL`.

Aturan:

- `role` hanya dapat diubah melalui operasi Superuser; klien tidak boleh mengirim role saat login/refresh.
- Akun `disabled` tidak dapat login dan seluruh refresh token-nya dicabut.
- Akun dengan `deleted_at` terisi tidak dapat login dan tidak muncul di daftar; refresh token dicabut.
- Email dinormalisasi lowercase sebelum simpan.

### 5.2 `websites`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `slug` | text | NOT NULL, UNIQUE, `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `name` | text | NOT NULL |
| `status` | website_status | NOT NULL DEFAULT 'draft' |
| `timezone` | text | NOT NULL DEFAULT 'Asia/Jakarta' |
| `default_locale` | text | NOT NULL DEFAULT 'id-ID' |
| `created_by` | uuid | FK `users(id)` ON DELETE RESTRICT |
| `archived_at` | timestamptz | NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Index: `(status)`, partial `(deleted_at) WHERE deleted_at IS NULL`.

Aturan:

- Slug website unik global karena dipakai pada fallback path `/w/:slug`.
- Hanya `active` yang disajikan publik.
- `archived` tetap dapat diakses Superuser; Admin mengikuti kebijakan (default: tidak dapat mengelola website arsip).
- `deleted_at` diisi saat soft delete; hard delete hanya Superuser.

### 5.3 `domains`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `hostname` | citext | NOT NULL, UNIQUE |
| `type` | domain_type | NOT NULL |
| `is_primary` | boolean | NOT NULL DEFAULT false |
| `status` | domain_status | NOT NULL DEFAULT 'pending' |
| `verified_at` | timestamptz | NULL |
| `last_checked_at` | timestamptz | NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |

Index:

- `(website_id)`
- Partial unique `(website_id) WHERE is_primary AND status = 'verified'` — satu domain utama terverifikasi per website.

Aturan:

- `hostname` disimpan lowercase, tanpa scheme/path/port, mendukung IDN punycode.
- Domain `pending` tidak boleh dipakai publik sampai terverifikasi.
- Perubahan domain hanya Superuser.

### 5.4 `website_admins`

Riwayat penugasan Admin ke website. **Satu Admin maksimal satu website aktif** (D-05).

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `user_id` | uuid | NOT NULL, FK `users(id)` ON DELETE RESTRICT |
| `assigned_by` | uuid | NOT NULL, FK `users(id)` ON DELETE RESTRICT |
| `assigned_at` | timestamptz | NOT NULL DEFAULT now() |
| `revoked_by` | uuid | NULL, FK `users(id)` ON DELETE RESTRICT |
| `revoked_at` | timestamptz | NULL |

Constraint wajib:

```sql
CREATE UNIQUE INDEX website_admins_one_active_per_user_uq
  ON website_admins (user_id)
  WHERE revoked_at IS NULL;
```

Index: `(website_id)`, `(user_id)`.

Aturan:

- Menugaskan Admin yang sudah punya penugasan aktif ke website lain → `409 PENUGASAN_SUDAH_ADA`.
- Pencabutan mengisi `revoked_at`, tidak menghapus baris.
- Superuser tidak memerlukan baris di tabel ini.
- Perubahan penugasan selalu menghasilkan audit log.

### 5.5 `website_settings`

Identitas, SEO, dan tema. **Bukan** tempat data kontak.

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, UNIQUE, FK `websites(id)` ON DELETE RESTRICT |
| `tagline` | text | NULL |
| `meta_title` | text | NULL |
| `meta_description` | text | NULL |
| `og_image_media_id` | uuid | NULL |
| `theme` | jsonb | NOT NULL DEFAULT '{}' |
| `theme_version` | integer | NOT NULL DEFAULT 1 |
| `updated_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |

Constraint:

```sql
ALTER TABLE website_settings
  ADD CONSTRAINT website_settings_theme_object_ck
  CHECK (jsonb_typeof(theme) = 'object');

ALTER TABLE website_settings
  ADD CONSTRAINT website_settings_og_media_fk
  FOREIGN KEY (og_image_media_id, website_id)
  REFERENCES media (id, website_id) ON DELETE RESTRICT;
```

Index: `(website_id)`.

Catatan: nama tampil website berada di `websites.name`; `website_settings` tidak menduplikasi nama. Endpoint settings boleh menerima `siteName` dan memetakannya ke `websites.name`.

### 5.6 `website_sections`

Instance section tetap untuk setiap website. Dibuat otomatis saat website dibuat.

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `section_key` | section_key | NOT NULL |
| `section_code` | text | NOT NULL, CHECK `SEC-01`…`SEC-11` |
| `sort_order` | integer | NOT NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |

Constraint:

- `UNIQUE (website_id, section_key)`
- `UNIQUE (website_id, section_code)`
- `UNIQUE (website_id, sort_order)`
- `UNIQUE (id, website_id)` — untuk composite FK dari `section_contents`.

Aturan:

- `sort_order` ditetapkan seed sistem dan **tidak memiliki endpoint perubahan**.
- Tidak ada endpoint create/delete section.
- Registry kode aplikasi harus sinkron dengan enum dan `section_code`.

### 5.7 `section_contents`

Isi section dengan pemisahan draft dan published.

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `section_id` | uuid | NOT NULL |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `published_data` | jsonb | NOT NULL DEFAULT '{}' |
| `draft_data` | jsonb | NULL |
| `version` | integer | NOT NULL DEFAULT 1 |
| `published_at` | timestamptz | NULL |
| `updated_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |

Constraint:

- `UNIQUE (section_id)` — satu baris per section.
- `FOREIGN KEY (section_id, website_id) REFERENCES website_sections(id, website_id) ON DELETE RESTRICT`.
- `CHECK (jsonb_typeof(published_data) = 'object')`.
- `CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object')`.

Aturan:

- Simpan draft mengisi `draft_data`; `published_data` tidak berubah.
- Publish menyalin `draft_data` → `published_data`, menghapus `draft_data`, menaikkan `version`, mengisi `published_at`.
- Discard draft menghapus `draft_data`.
- Pratinjau membaca `draft_data` bila ada, jika tidak `published_data`.
- `version` dipakai untuk ETag/cache invalidation.

### 5.8 `news`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `slug` | text | NOT NULL |
| `title` | text | NOT NULL |
| `excerpt` | text | NULL |
| `body_html` | text | NOT NULL DEFAULT '' (disanitasi) |
| `category` | text | NULL |
| `cover_media_id` | uuid | NULL |
| `status` | content_status | NOT NULL DEFAULT 'draft' |
| `published_at` | timestamptz | NULL |
| `created_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `updated_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Constraint:

```sql
CREATE UNIQUE INDEX news_website_slug_uq
  ON news (website_id, slug)
  WHERE deleted_at IS NULL;

ALTER TABLE news
  ADD CONSTRAINT news_cover_media_fk
  FOREIGN KEY (cover_media_id, website_id)
  REFERENCES media (id, website_id) ON DELETE RESTRICT;
```

Index: `(website_id, status, published_at DESC) WHERE deleted_at IS NULL`, `(website_id, category)`.

Aturan:

- Slug unik per website; perubahan slug harus mengikuti kebijakan redirect (belum final).
- `published_at` diisi saat publish pertama; publish ulang tidak mengubah tanggal kecuali dipilih.
- `body_html` wajib disanitasi server-side.
- Soft delete tidak menghapus baris; restore memvalidasi konflik slug.

### 5.9 `activities`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `slug` | text | NOT NULL |
| `title` | text | NOT NULL |
| `summary` | text | NULL |
| `description_html` | text | NOT NULL DEFAULT '' |
| `location` | text | NULL |
| `start_at` | timestamptz | NOT NULL |
| `end_at` | timestamptz | NULL |
| `cover_media_id` | uuid | NULL |
| `status` | content_status | NOT NULL DEFAULT 'draft' |
| `published_at` | timestamptz | NULL |
| `created_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `updated_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Constraint:

- Partial unique `(website_id, slug) WHERE deleted_at IS NULL`.
- `CHECK (end_at IS NULL OR end_at >= start_at)`.
- Composite FK cover media.

Index: `(website_id, status, start_at) WHERE deleted_at IS NULL`.

### 5.10 `galleries`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `slug` | text | NOT NULL |
| `title` | text | NOT NULL |
| `description` | text | NULL |
| `cover_media_id` | uuid | NULL |
| `status` | content_status | NOT NULL DEFAULT 'draft' |
| `sort_order` | integer | NOT NULL DEFAULT 0 |
| `published_at` | timestamptz | NULL |
| `created_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `updated_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Constraint:

- Partial unique `(website_id, slug) WHERE deleted_at IS NULL`.
- `UNIQUE (id, website_id)` untuk composite FK item.
- Composite FK cover media.

Index: `(website_id, status, sort_order) WHERE deleted_at IS NULL`.

### 5.11 `gallery_items`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `gallery_id` | uuid | NOT NULL |
| `media_id` | uuid | NOT NULL |
| `caption` | text | NULL |
| `alt_text` | text | NOT NULL |
| `sort_order` | integer | NOT NULL DEFAULT 0 |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Constraint:

- `FOREIGN KEY (gallery_id, website_id) REFERENCES galleries(id, website_id) ON DELETE RESTRICT`.
- `FOREIGN KEY (media_id, website_id) REFERENCES media(id, website_id) ON DELETE RESTRICT`.

Index: `(gallery_id, sort_order) WHERE deleted_at IS NULL`, `(media_id)`.

Aturan:

- `alt_text` wajib karena gambar galeri informatif.
- Reorder dilakukan dengan mengirim daftar ID berurutan dalam satu transaksi; service menulis ulang `sort_order` (100, 200, 300, …).

### 5.12 `branches`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `slug` | text | NOT NULL |
| `name` | text | NOT NULL |
| `region` | text | NULL |
| `description_html` | text | NOT NULL DEFAULT '' |
| `image_media_id` | uuid | NULL |
| `address` | text | NULL |
| `contact` | jsonb | NOT NULL DEFAULT '{}' |
| `status` | content_status | NOT NULL DEFAULT 'draft' |
| `sort_order` | integer | NOT NULL DEFAULT 0 |
| `published_at` | timestamptz | NULL |
| `created_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `updated_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Constraint:

- Partial unique `(website_id, slug) WHERE deleted_at IS NULL`.
- `CHECK (jsonb_typeof(contact) = 'object')`.
- Composite FK image media.

Index: `(website_id, status, region) WHERE deleted_at IS NULL`.

`contact` schema (Zod, `.strict()`):

```json
{
  "email": "cabang@example.com",
  "phone": "+62...",
  "whatsapp": "+62...",
  "mapUrl": "https://maps.google.com/...",
  "socialLinks": [{ "platform": "instagram", "label": "@cabang", "url": "https://..." }]
}
```

### 5.13 `leadership_members`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `name` | text | NOT NULL |
| `position` | text | NOT NULL |
| `photo_media_id` | uuid | NULL |
| `bio` | text | NULL |
| `quote` | text | NULL |
| `status` | content_status | NOT NULL DEFAULT 'draft' |
| `published_at` | timestamptz | NULL |
| `sort_order` | integer | NOT NULL DEFAULT 0 |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Constraint: composite FK photo media.

Index: `(website_id, status, sort_order) WHERE deleted_at IS NULL`.

Aturan: `status` memungkinkan draft/publish/arsip per anggota. Publik hanya melihat `status = 'published'`.

### 5.14 `media`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `storage_key` | text | NOT NULL, UNIQUE |
| `bucket` | text | NOT NULL |
| `original_filename` | text | NOT NULL |
| `mime_type` | text | NOT NULL |
| `extension` | text | NOT NULL |
| `size_bytes` | bigint | NOT NULL, CHECK > 0 |
| `width` | integer | NULL |
| `height` | integer | NULL |
| `checksum_sha256` | text | NOT NULL |
| `alt_text` | text | NULL |
| `variants` | jsonb | NOT NULL DEFAULT '{}' |
| `uploaded_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |
| `deleted_at` | timestamptz | NULL |

Constraint:

- `UNIQUE (id, website_id)` untuk composite FK dari konten.
- `CHECK (jsonb_typeof(variants) = 'object')`.

Index: `(website_id, created_at DESC) WHERE deleted_at IS NULL`, `(website_id, mime_type)`.

Aturan:

- `storage_key` berpola `websites/{website_id}/{yyyy}/{mm}/{uuid}.{ext}`.
- Metadata varian disimpan di `variants`; berkas asli dan varian berada di storage.
- Hapus media: tolak jika ada baris `media_references` atau FK konten yang masih menunjuk media tersebut.

Contoh `variants`:

```json
{
  "thumb": { "key": "websites/.../thumb.webp", "width": 320, "height": 320, "format": "webp" },
  "card":  { "key": "websites/.../card.webp",  "width": 800, "height": 600, "format": "webp" },
  "hero":  { "key": "websites/.../hero.webp",  "width": 1920, "height": 1080, "format": "webp" }
}
```

### 5.15 `media_references`

Tabel internal untuk melacak referensi media yang berada di dalam JSONB (misalnya `section_contents`, tema, atau kontak cabang). Referensi melalui kolom FK sudah dijaga oleh foreign key.

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL |
| `media_id` | uuid | NOT NULL |
| `entity_type` | text | NOT NULL (mis. `section_contents`, `website_settings`) |
| `entity_id` | uuid | NOT NULL |
| `field_path` | text | NOT NULL (mis. `hero.backgroundMediaId`) |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |

Constraint:

- `FOREIGN KEY (media_id, website_id) REFERENCES media(id, website_id) ON DELETE RESTRICT`.
- `UNIQUE (media_id, entity_type, entity_id, field_path)`.

Index: `(media_id)`, `(website_id, entity_type, entity_id)`.

Aturan:

- Service menulis ulang referensi dalam transaksi yang sama saat section/tema disimpan.
- Penghapusan media diblokir jika ada referensi.
- Pembersihan referensi dilakukan saat section/tema dihapus atau diganti.

### 5.16 `navigation_items` (reserved, belum diekspos v1)

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `label` | text | NOT NULL |
| `url` | text | NOT NULL |
| `parent_id` | uuid | NULL, FK `navigation_items(id)` ON DELETE SET NULL |
| `sort_order` | integer | NOT NULL DEFAULT 0 |
| `is_visible` | boolean | NOT NULL DEFAULT true |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |

Index: `(website_id, sort_order)`.

Catatan: v1 menurunkan navigasi dari section/rute sistem. Tabel disiapkan agar perubahan kebijakan tidak memerlukan migrasi besar, tetapi tidak ada endpoint CMS untuk mengelolanya sampai disetujui.

### 5.17 `refresh_tokens`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | NOT NULL, FK `users(id)` ON DELETE CASCADE |
| `token_hash` | char(64) | NOT NULL, UNIQUE (SHA-256 hex) |
| `family_id` | uuid | NOT NULL |
| `expires_at` | timestamptz | NOT NULL |
| `absolute_expires_at` | timestamptz | NOT NULL |
| `revoked_at` | timestamptz | NULL |
| `revoked_reason` | text | NULL |
| `replaced_by_id` | uuid | NULL, FK `refresh_tokens(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `last_used_at` | timestamptz | NULL |
| `ip` | inet | NULL |
| `user_agent` | text | NULL |

Index: `(user_id)`, `(family_id)`, `(expires_at)`.

Aturan:

- Token plaintext tidak pernah disimpan.
- Rotasi membuat baris baru dan mengisi `replaced_by_id` pada baris lama dalam satu transaksi atomik (**Disetujui D-09**).
- Implementasi rotasi: `UPDATE refresh_tokens SET revoked_at=now(), revoked_reason='rotated', replaced_by_id=$new WHERE id=$old AND revoked_at IS NULL AND expires_at>now()` harus memengaruhi tepat 1 baris; jika tidak, token dianggap reuse/invalid.
- Reuse token yang sudah dipakai → cabut seluruh family.
- Logout mencabut family aktif.
- Pencabutan sesi oleh Superuser mencabut semua family user.

### 5.18 `password_reset_tokens`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | NOT NULL, FK `users(id)` ON DELETE CASCADE |
| `token_hash` | char(64) | NOT NULL, UNIQUE |
| `expires_at` | timestamptz | NOT NULL |
| `used_at` | timestamptz | NULL |
| `created_by` | uuid | NOT NULL, FK `users(id)` ON DELETE RESTRICT |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |

Index: `(user_id)`, `(expires_at)`.

Aturan:

- Dibuat Superuser; token ditampilkan sekali.
- Sekali pakai, kedaluwarsa 30 menit.
- Penggunaan token mencabut seluruh refresh token user.

### 5.19 `login_attempts`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | bigserial | PK |
| `email` | citext | NULL |
| `ip` | inet | NULL |
| `success` | boolean | NOT NULL |
| `attempted_at` | timestamptz | NOT NULL DEFAULT now() |

Index: `(email, attempted_at DESC)`, `(ip, attempted_at DESC)`.

Retensi: 90 hari (**Disetujui D-12**). Job pembersihan berkala menghapus baris lebih lama dari retensi.

### 5.20 `activity_logs`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `actor_user_id` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `actor_role` | user_role | NULL |
| `website_id` | uuid | NULL, FK `websites(id)` ON DELETE SET NULL |
| `action` | text | NOT NULL |
| `entity_type` | text | NULL |
| `entity_id` | uuid | NULL |
| `before` | jsonb | NULL |
| `after` | jsonb | NULL |
| `metadata` | jsonb | NULL |
| `ip` | inet | NULL |
| `user_agent` | text | NULL |
| `request_id` | text | NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |

Index: `(created_at DESC)`, `(website_id, created_at DESC)`, `(actor_user_id, created_at DESC)`, `(action, created_at DESC)`.

Aturan:

- Append-only: aplikasi hanya `INSERT`; tidak ada `UPDATE`/`DELETE`.
- `before`/`after` disanitasi; password, token, cookie, secret tidak boleh masuk.
- `website_id` diisi untuk aksi tenant; `NULL` untuk aksi platform murni.
- Aksi Superuser pada website tertentu tetap mencatat `website_id` sasaran dan `actor_role = superuser`.
- `before`/`after` disimpan untuk audit, tetapi hanya Superuser dapat melihat diff melalui API (D-18).
- Retensi 24 bulan (**Disetujui D-12**); partisi bulanan direkomendasikan sebelum volume besar.
- Partisi bulanan dapat ditambahkan bila volume besar.

### 5.21 `platform_settings`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `key` | text | NOT NULL, UNIQUE |
| `value` | jsonb | NOT NULL |
| `updated_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() |

Kunci awal (**PROPOSED**):

- `platform.name`
- `platform.support_email`
- `theme.default`
- `theme.allowed_fonts`
- `media.max_upload_bytes`
- `media.allowed_mime_types`

Tidak ada feature flag untuk fitur di luar PRD.

### 5.22 `slug_redirects` (Disetujui D-15)

Riwayat perubahan slug untuk konten publik yang memiliki URL berbasis slug.

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | uuid | PK |
| `website_id` | uuid | NOT NULL, FK `websites(id)` ON DELETE RESTRICT |
| `entity_type` | text | NOT NULL (`news`, `activities`, `galleries`, `branches`) |
| `entity_id` | uuid | NOT NULL |
| `from_slug` | text | NOT NULL |
| `to_slug` | text | NOT NULL |
| `created_by` | uuid | NULL, FK `users(id)` ON DELETE SET NULL |
| `created_at` | timestamptz | NOT NULL DEFAULT now() |

Constraint:

- `UNIQUE (website_id, entity_type, from_slug)`.
- `CHECK (from_slug <> to_slug)`.
- `CHECK (entity_type IN ('news','activities','galleries','branches'))`.

Index: `(website_id, entity_type, entity_id)`, `(website_id, entity_type, to_slug)`.

Aturan:

- Saat slug aktif berubah, service menulis `from_slug` lama → `to_slug` baru.
- Jika ada redirect yang mengarah ke `from_slug` baru, service menulis ulang redirect tersebut agar mengarah langsung ke `to_slug` terbaru (menghindari loop/rantai panjang).
- Slug aktif saat ini dan semua `from_slug` yang masih ada di tabel redirect tidak boleh dipakai ulang sebagai slug aktif untuk entitas sejenis dalam website yang sama.
- Restore soft-deleted item yang slug-nya bertabrakan dengan redirect aktif → `409 SLUG_SUDAH_DIGUNAKAN`.
- Redirect menghasilkan HTTP 301 di endpoint publik.
- Hard delete konten menghapus redirect milik `entity_id` tersebut.

---

## 6. Registry section dan pemetaan data

| Urutan | `section_key` | Kode | Disimpan di `section_contents` | Item dari tabel |
|---:|---|---|---|---|
| 1 | `hero` | SEC-01 | heading, subheading, motto, background, logo, CTA | — |
| 2 | `about` | SEC-02 | deskripsi, sejarah, nilai | — |
| 3 | `vision_mission` | SEC-03 | visi, daftar misi, kutipan | — |
| 4 | `leadership` | SEC-04 | heading, intro | `leadership_members` |
| 5 | `statistics` | SEC-05 | heading, intro, array item | — (array JSON) |
| 6 | `gallery` | SEC-06 | heading, intro | `galleries` + `gallery_items` |
| 7 | `activities` | SEC-07 | heading, intro | `activities` |
| 8 | `news` | SEC-08 | heading, intro | `news` |
| 9 | `branches` | SEC-09 | heading, intro | `branches` |
| 10 | `contact` | SEC-10 | email, telepon, WhatsApp, alamat, peta, sosial | — |
| 11 | `footer` | SEC-11 | nama, motto, tautan, kontak ringkas, hak cipta | — |

Prinsip:

- Section koleksi hanya menyimpan judul/intro/CTA. Item tidak diduplikasi di JSONB.
- Statistik berupa koleksi kecil yang tidak memerlukan halaman detail, sehingga disimpan sebagai array JSON tervalidasi.
- Kontak hanya di SEC-10; footer menampilkan ringkasan yang dihasilkan dari SEC-10 atau field ringkas yang eksplisit, bukan salinan bebas.

### 6.1 Skema data section (ringkas)

Semua objek memakai validasi `.strict()`; kunci tidak dikenal ditolak.

**SEC-01 Hero**

```json
{
  "heading": "Respectable Generation",
  "subheading": "Bersama membangun generasi mulia",
  "motto": "…",
  "backgroundMediaId": "uuid|null",
  "logoMediaId": "uuid|null",
  "ctaLabel": "Kenali Kami",
  "ctaUrl": "/profil"
}
```

**SEC-02 About**

```json
{
  "heading": "Tentang Angkatan",
  "descriptionHtml": "<p>…</p>",
  "historyHtml": "<p>…</p>",
  "values": [{ "title": "Integritas", "description": "…" }]
}
```

**SEC-03 Vision & Mission**

```json
{
  "heading": "Visi & Misi",
  "vision": "…",
  "missions": ["…", "…"],
  "quote": "…"
}
```

**SEC-04 Leadership** — `{ "heading": "…", "intro": "…" }`

**SEC-05 Statistics**

```json
{
  "heading": "Statistik",
  "intro": "…",
  "items": [
    { "label": "Anggota", "value": "1.200", "suffix": "+", "sortOrder": 1 }
  ]
}
```

`value` disimpan sebagai string agar mendukung format seperti `1.200+` atau `15 Tahun`.

**SEC-06 Gallery** — `{ "heading": "…", "intro": "…" }`

**SEC-07 Activities** — `{ "heading": "…", "intro": "…" }`

**SEC-08 News** — `{ "heading": "…", "intro": "…" }`

**SEC-09 Branches** — `{ "heading": "…", "intro": "…" }`

**SEC-10 Contact**

```json
{
  "email": "…",
  "phone": "…",
  "whatsapp": "…",
  "address": "…",
  "mapEmbedUrl": "https://www.google.com/maps/embed?…",
  "coordinates": { "lat": -6.9, "lng": 110.4 },
  "socialLinks": [
    { "platform": "instagram", "label": "@respectable", "url": "https://…" }
  ]
}
```

`mapEmbedUrl` divalidasi terhadap allowlist domain peta; iframe dirender dengan sandbox dan `loading="lazy"`.

**SEC-11 Footer**

```json
{
  "siteName": null,
  "motto": null,
  "navLinks": [{ "label": "Berita", "url": "/berita" }],
  "contactSummary": null,
  "copyright": "© 2026 Respectable Generation"
}
```

Aturan anti-duplikasi:

- `siteName` `null` berarti memakai `websites.name`.
- `motto` `null` berarti memakai motto SEC-01; isi hanya jika footer memang berbeda.
- `contactSummary` `null` berarti dihasilkan dari SEC-10; bukan salinan bebas.
- `copyright` tetap dapat diedit Admin.

### 6.2 Skema tema (`website_settings.theme`)

```json
{
  "version": 1,
  "colors": {
    "primary": "#7a1f27",
    "primaryDark": "#4a1216",
    "primarySoft": "#9c2f3a",
    "accent": "#c5a059",
    "accentSoft": "#e3c483",
    "surface": "#faf7f0",
    "ink": "#16211d",
    "muted": "#5b6b66"
  },
  "typography": {
    "headingFont": "Poppins",
    "bodyFont": "Poppins",
    "quoteFont": "Amiri",
    "baseSize": 16,
    "scaleRatio": 1.25
  },
  "assets": {
    "logoMediaId": null,
    "faviconMediaId": null
  },
  "layout": {
    "radius": "0.75rem",
    "heroVariant": "overlay",
    "container": "1200px"
  }
}
```

Validasi:

- `colors` harus lolos kontras WCAG AA untuk pasangan teks/latar utama.
- `headingFont`, `bodyFont`, `quoteFont` harus ada di `theme.allowed_fonts`.
- Default tema memakai palet maroon–emas dan Poppins/Amiri; penyimpangan tetap harus sesuai identitas visual Respectable Generation (**Disetujui D-11**). Superuser boleh mengatur variasi warna/font secara terbatas selama lolos validasi kontras dan allowlist.
- `baseSize` 14–20; `scaleRatio` 1.1–1.4.
- `radius` dan `container` dibatasi allowlist.
- `assets.logoMediaId` dan `assets.faviconMediaId` harus media milik website yang sama dan tercatat di `media_references`.
- Gambar Open Graph memakai kolom `website_settings.og_image_media_id`, bukan duplikasi di `theme`.
- Perubahan tema hanya Superuser; Admin tidak memiliki akses pengaturan tema.

---

## 7. Aturan isolasi tenant

1. **Sumber `website_id`:** path parameter `:websiteId`, diverifikasi middleware terhadap penugasan (Admin) atau role (Superuser).
2. **Tidak ada `website_id` dari body/query** yang dipercaya sebagai bukti akses.
3. **Repository tenant-scoped** menerima `TenantScope`:
   ```ts
   type TenantScope =
     | { kind: "tenant"; userId: string; websiteId: string }
     | { kind: "platform"; userId: string; websiteId: string; viaSuperuser: true };
   ```
4. **Composite FK** mencegah child row merujuk parent/media dari website lain.
5. **Unique constraint** selalu menyertakan `website_id` untuk data tenant.
6. **Cross-tenant** mengembalikan 404, bukan 403, untuk menghindari enumerasi.
7. **Uji otomatis** wajib membuktikan Admin A tidak dapat membaca/mengubah Website B, termasuk manipulasi body.
8. **Superuser** memakai scope `platform` yang dibuat eksplisit; audit mencatat website sasaran.
9. **Opsional fase 2:** RLS PostgreSQL dengan `SET LOCAL app.website_id` sebagai pertahanan berlapis. RLS tidak menggantikan pengecekan aplikasi.

---

## 8. Soft delete, restore, dan hard delete

### Soft delete

- Mengisi `deleted_at`; baris tetap ada.
- Partial unique index memungkinkan slug dipakai ulang setelah soft delete.
- Restore harus memeriksa konflik slug dan mengembalikan `409 SLUG_SUDAH_DIGUNAKAN` bila bentrok.
- Media yang direferensikan konten soft-deleted tetap dihitung sebagai referensi sampai konten di-hard-delete.

### Hard delete

- Hanya Superuser, dengan konfirmasi eksplisit (mis. mengetik slug website).
- Urutan: hapus referensi anak → hapus konten → hapus media metadata → hapus website.
- Penghapusan objek storage dilakukan setelah commit, best-effort, dengan script pembersihan orphan berkala.
- Audit log tidak dihapus saat website dihapus; `website_id` menjadi `NULL` karena `ON DELETE SET NULL`.
- Backup sebelum hard delete produksi wajib.

### Kebijakan retensi (**Disetujui D-12**)

| Data | Retensi |
|---|---|
| Soft-deleted content | 90 hari, lalu dapat di-hard-delete Superuser |
| Audit log | 24 bulan |
| Login attempts | 90 hari |
| Refresh token kedaluwarsa | Dibersihkan setelah 30 hari |
| Password reset token | Dibersihkan setelah kedaluwarsa 30 hari |

Backup database:

- Harian: 7 hari.
- Mingguan: 4 minggu.
- Bulanan: 12 bulan.
- RPO: 24 jam. RTO: 4 jam.
- Backup disimpan terpisah dari server utama, dienkripsi, dan diuji restore.

---

## 9. Index dan performa

Index minimum:

```sql
-- Publik
CREATE INDEX news_public_idx ON news (website_id, published_at DESC)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX activities_public_idx ON activities (website_id, start_at)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX galleries_public_idx ON galleries (website_id, sort_order)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX branches_public_idx ON branches (website_id, region)
  WHERE status = 'published' AND deleted_at IS NULL;

-- CMS
CREATE INDEX news_admin_idx ON news (website_id, updated_at DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX media_website_idx ON media (website_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- Pencarian dasar (D-17)
CREATE INDEX news_search_trgm_idx ON news USING GIN (title gin_trgm_ops, excerpt gin_trgm_ops)
  WHERE deleted_at IS NULL;
CREATE INDEX activities_search_idx ON activities (website_id, title) WHERE deleted_at IS NULL;
CREATE INDEX branches_search_idx ON branches (website_id, name, region) WHERE deleted_at IS NULL;
CREATE INDEX galleries_search_idx ON galleries (website_id, title) WHERE deleted_at IS NULL;

-- Audit
CREATE INDEX activity_logs_website_idx ON activity_logs (website_id, created_at DESC);
CREATE INDEX activity_logs_actor_idx ON activity_logs (actor_user_id, created_at DESC);
```

Prinsip:

- Gunakan partial index untuk data publik dan soft delete.
- Hindari index berlebih pada tabel tulis tinggi (audit).
- Query publik memakai `select` eksplisit; jangan memuat `body_html` pada daftar.
- Pagination server-side; tidak ada `OFFSET` besar tanpa kebutuhan.
- Pencarian teks (PUB-14, COULD) memakai `tsvector`/GIN saat disetujui.

---

## 10. Migrasi dan seed

### Urutan migrasi

1. Extension `pgcrypto`, `citext`.
2. Enum.
3. Tabel inti: `users`, `websites`, `domains`, `website_admins`.
4. Media: `media`, lalu `media_references`.
5. `website_settings` (memerlukan FK ke `media`).
6. Section: `website_sections`, `section_contents`.
7. Konten: `news`, `activities`, `galleries`, `gallery_items`, `branches`, `leadership_members`.
8. Riwayat slug: `slug_redirects`.
9. Auth: `refresh_tokens`, `password_reset_tokens`, `login_attempts`.
10. Audit dan platform: `activity_logs`, `platform_settings`.
11. Index partial, check constraint, composite FK, trigram index (SQL kustom).
12. Seed.

### Seed

- Superuser awal dari `SEED_SUPERUSER_EMAIL` dan `SEED_SUPERUSER_PASSWORD`; wajib ganti password saat login pertama.
- Setiap pembuatan website membuat 11 baris `website_sections` dan 11 `section_contents` kosong dalam satu transaksi.
- Tema awal diambil dari `platform_settings['theme.default']`.
- Seed demo (2 website, konten contoh) hanya untuk development/staging.
- Seed tidak boleh membuat data produksi palsu.

### Aturan migrasi

- Forward-only; migrasi yang sudah diterapkan tidak diedit.
- Backup sebelum migrasi produksi.
- Migrasi besar diuji di staging dengan salinan data.
- Perubahan enum menggunakan migrasi eksplisit, bukan `db push`.

---

## 11. Query pattern utama

| Kebutuhan | Query |
|---|---|
| Resolusi host | `domains` join `websites` where hostname dan status verified/active |
| Home publik | website + settings + sections + contents + preview koleksi terbatas |
| Daftar berita | filter `website_id`, `status='published'`, `deleted_at IS NULL`, urut `published_at DESC` |
| Detail berita | `(website_id, slug)` + status published |
| Konten CMS | sections + contents + jumlah item per koleksi |
| Media library | filter website, tipe, pencarian nama, pagination |
| Audit | filter website/actor/action/rentang waktu, urut terbaru |
| Cek referensi media | `media_references` + FK kolom konten |

---

## 12. Pertanyaan terbuka

1. Apakah `body_html` cukup, atau perlu menyimpan JSON editor terstruktur?
2. Apakah kategori berita perlu tabel `news_categories` untuk filter dan konsistensi?
3. Apakah statistik perlu tabel tersendiri agar dapat diaudit per item?
4. Apakah `navigation_items` diaktifkan di v1 atau tetap reserved?
5. Apakah RLS PostgreSQL masuk fase 2?
6. Apakah audit log perlu partisi sejak awal?
7. Apakah soft delete 90 hari sesuai kebijakan retensi organisasi?
8. Apakah slug boleh berubah dan memerlukan tabel redirect?
9. Apakah media perlu versioning/riwayat penggantian?
10. Apakah `platform_settings` perlu dibatasi pada daftar kunci yang disetujui?

---

## 13. Persetujuan

- [ ] Skema dan constraint disetujui.
- [ ] Aturan satu Admin satu website disetujui sebagai constraint database.
- [ ] Kebijakan soft delete/hard delete dan retensi disetujui.
- [ ] Skema tema penuh per website disetujui.
- [ ] Rencana migrasi dan seed disetujui.
