# API DESIGN — RESPECTABLE GENERATION

| Field | Detail |
|---|---|
| Gaya | REST, JSON, versioned |
| Base path | `/api/v1` |
| Autentikasi | Bearer access token untuk API; cookie `httpOnly` melalui BFF untuk browser |
| Kontrak | Zod di `packages/shared` → OpenAPI 3.1 |
| Versi dokumen | 1.1 (keputusan teknis terintegrasi) |
| Tanggal | 21 November 2026 |
| Status | **DRAFT — menunggu persetujuan akhir** |

> Endpoint di dokumen ini adalah rancangan kontrak. Keputusan yang sudah disetujui pemilik produk ditandai **Disetujui**. Perubahan breaking harus melalui versi baru. Endpoint yang tidak tercantum tidak boleh ditambahkan tanpa persetujuan produk.

---

## 1. Prinsip API

1. **Backend adalah sumber kebenaran.** Setiap endpoint memvalidasi autentikasi, role, dan tenant scope.
2. **`websiteId` berasal dari path**, bukan body/query, lalu diverifikasi terhadap penugasan atau role Superuser.
3. **Cross-tenant = 404.** Jangan membocorkan keberadaan resource website lain melalui 403.
4. **Superuser memakai endpoint konten yang sama** dengan Admin; perbedaannya adalah policy dan scope, bukan duplikasi route.
5. **Section tidak dapat dibuat/dihapus/diurutkan.** Tidak ada endpoint untuk itu; request ke route tersebut ditolak.
6. **Publik hanya membaca data published dan website active.**
7. **Respons konsisten** dan **error code stabil** agar frontend dapat memetakan pesan.
8. **Semua mutasi penting menghasilkan audit log.**
9. **Tidak ada token di body respons BFF.** Token hanya berada di cookie `httpOnly`.
10. **Tidak ada data sensitif di log.**

---

## 2. Konvensi

### 2.1 Envelope sukses

```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

`meta` opsional; wajib untuk daftar yang dipaginasi.

### 2.2 Envelope error

```json
{
  "success": false,
  "error": {
    "code": "VALIDASI_GAGAL",
    "message": "Data yang dikirim tidak valid.",
    "details": [
      { "field": "title", "message": "Judul wajib diisi." }
    ],
    "requestId": "req_01J..."
  }
}
```

### 2.3 Status HTTP

| Kode | Penggunaan |
|---|---|
| 200 | Sukses membaca/mengubah |
| 201 | Resource dibuat |
| 204 | Sukses tanpa body (mis. logout) |
| 400 | Request malformed |
| 401 | Tidak terautentikasi / token kedaluwarsa |
| 403 | Terautentikasi tetapi role tidak mengizinkan aksi platform |
| 404 | Resource tidak ditemukan **atau cross-tenant** |
| 409 | Konflik status/slug/penugasan |
| 413 | Berkas terlalu besar |
| 415 | Tipe berkas tidak didukung |
| 422 | Validasi bisnis gagal |
| 429 | Rate limit |
| 500 | Kesalahan internal (tanpa stack trace) |

### 2.4 Pagination

Query: `page` (default 1), `limit` (default 20, maksimum 100).

```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 137, "totalPages": 7 }
}
```

Aturan:

- Tidak ada parameter `sort`/`order` generik. Urutan ditentukan endpoint.
- Filter yang tersedia didokumentasikan per endpoint.
- Pencarian memakai `q` bila diaktifkan.

### 2.5 Format data

- ID: UUID string.
- Timestamp: ISO 8601 UTC (`2026-11-21T10:15:30.000Z`).
- Tanggal konten ditampilkan menurut `website.timezone`.
- Boolean: `true`/`false`.
- `null` untuk nilai kosong; jangan menghilangkan field yang kontraknya wajib.
- HTML rich text sudah disanitasi server-side; klien tetap harus merender dengan aman.

### 2.6 Header

| Header | Fungsi |
|---|---|
| `Authorization: Bearer <access>` | Autentikasi API |
| `X-Request-Id` | Korelasi log; dibuat API bila tidak ada |
| `X-CSRF: 1` | Wajib pada mutasi melalui BFF |
| `Idempotency-Key` | Tidak dipakai di v1 |

---

## 3. Autentikasi dan sesi

### 3.1 Alur BFF

```text
Browser
  |  POST /api/bff/auth/login  (email, password)
  v
Next.js BFF
  |  POST /api/v1/auth/login
  v
Express API  ---> verifikasi Argon2id, role, status akun
  |  { accessToken, refreshToken, user }
  v
BFF  ---> set cookie httpOnly, kembalikan user (tanpa token)
  |
Browser
  |  GET /api/bff/proxy/admin/websites
  v
BFF  ---> tambahkan Bearer access token ---> Express API
  |  jika 401: single-flight refresh, lalu retry sekali
  v
Respons
```

### 3.2 Cookie

| Cookie | Isi | Atribut |
|---|---|---|
| `rg_at` | Access token JWT | `httpOnly`, `Secure` (staging/prod), `SameSite=Lax`, `Path=/api/bff`, host-only CMS |
| `rg_rt` | Refresh token opaque | `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/bff`, host-only CMS |

Aturan:

- Tidak ada `Domain` attribute; cookie hanya untuk host CMS.
- Browser tidak pernah memanggil API langsung.
- Access token 15 menit; refresh 7 hari; family absolut 30 hari (**Disetujui D-09**).
- Rotasi refresh atomik di database; reuse detection mencabut seluruh family (**Disetujui D-09**).
- BFF single-flight; deployment v1 satu instance tanpa Redis (**Disetujui D-16**).
- Logout mencabut family dan menghapus cookie.

### 3.3 Rotasi refresh dan request paralel

- API melakukan rotasi atomik: token lama ditandai digunakan hanya jika `revoked_at IS NULL` dan belum kedaluwarsa, token baru dibuat dalam family yang sama, dalam satu transaksi. Jika update token lama memengaruhi 0 baris, respons 401 `REFRESH_DIGUNAKAN_ULANG` atau `TOKEN_KEDALUWARSA`.
- Token lama yang dipakai ulang → seluruh family dicabut (`REFRESH_DIGUNAKAN_ULANG`).
- BFF menerapkan **single-flight**: hanya satu refresh berjalan per sesi; request lain menunggu hasilnya.
- V1 satu instance BFF tanpa Redis (**Disetujui D-16**). Multi-instance memerlukan shared lock/Redis atau sticky session; tanpa itu, rotasi atomik DB tetap mencegah token ganda tetapi dapat meningkatkan logout akibat reuse detection.

### 3.4 CSRF

- `SameSite=Lax` mengurangi risiko cross-site.
- BFF memeriksa `Origin`/`Referer` terhadap allowlist pada semua mutasi.
- Header `X-CSRF: 1` wajib pada mutasi BFF.
- Endpoint API tidak menerima cookie; hanya Bearer.

### 3.5 Reset password

- Superuser membuat token sekali pakai melalui endpoint Superuser.
- Token ditampilkan **sekali** kepada Superuser; tidak dikirim melalui email karena tidak ada layanan email.
- Pengguna membuka halaman reset, memasukkan token + password baru.
- Token kedaluwarsa 30 menit; penggunaan mencabut seluruh sesi user.
- Password baru mengikuti kebijakan minimal 12 karakter, tidak sama dengan password lama, dan dicek terhadap daftar password umum.

---

## 4. Otorisasi

### 4.1 Matriks route group

| Route group | Public | Admin | Superuser | Aturan tambahan |
|---|---:|---:|---:|---|
| `/auth/login`, `/auth/refresh`, `/auth/reset-password` | Ya | Ya | Ya | Rate limit ketat |
| `/auth/me`, `/auth/logout`, `/auth/change-password` | Tidak | Ya | Ya | Sesi valid |
| `/public/*` | Ya | Ya | Ya | Hanya website active + konten published |
| `/admin/websites` | Tidak | Ya | Ya | Admin hanya daftar penugasan |
| `/admin/websites/:id/*` | Tidak | Ya | Ya | Admin harus ditugaskan; Superuser bypass |
| `/superuser/websites/*` | Tidak | Tidak | Ya | Role superuser |
| `/superuser/users/*` | Tidak | Tidak | Ya | Hanya mengelola role admin |
| `/superuser/websites/:id/admins` | Tidak | Tidak | Ya | Satu Admin satu website |
| `/superuser/audit-logs` | Tidak | Tidak | Ya | Lintas website |
| `/superuser/platform-settings` | Tidak | Tidak | Ya | Allowlist kunci |

### 4.2 Aturan tenant

- `resolveTenant` mengambil `websiteId` dari path.
- Admin: cek `website_admins` aktif untuk `(userId, websiteId)`.
- Superuser: scope `platform`, tanpa baris penugasan.
- `website_id` di body/query diabaikan atau ditolak jika berbeda dari path.
- Resource yang tidak berada dalam scope → **404**.
- Section create/delete/reorder → **405/404**; tidak ada route.
- Status website: Admin dapat mengelola `draft`, `active`, dan `inactive` yang ditugaskan. Website `archived` atau `deleted_at` terisi tidak dapat dikelola Admin (default); Superuser tetap dapat mengakses dan memulihkan.

### 4.3 Aksi Superuser

- Superuser dapat memakai seluruh endpoint `/admin/websites/:id/*`.
- Audit mencatat `actor_role = superuser`, `website_id` sasaran, dan aksi.
- Impersonation tidak ada di v1 (**Disetujui D-10**).

### 4.4 Audit visibility (Disetujui D-18)

- Superuser: dapat melihat audit log lintas website, termasuk `before`/`after` diff yang sudah disanitasi.
- Admin: hanya dapat melihat audit log website yang ditugaskan; respons tidak menyertakan `before`/`after` diff pada v1.
- Endpoint Admin audit: `GET /admin/websites/:websiteId/activity-logs` mengabaikan `includeDiff`.

---

## 5. Katalog endpoint

### 5.1 Authentication

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| POST | `/auth/login` | Publik | Login Admin/Superuser |
| POST | `/auth/refresh` | Refresh token | Rotasi sesi |
| POST | `/auth/logout` | Login | Cabut family + hapus cookie |
| GET | `/auth/me` | Login | Profil, role, assignment ringkas |
| POST | `/auth/change-password` | Login | Ganti password sendiri |
| POST | `/auth/reset-password` | Publik + token | Selesaikan reset password |
| GET | `/auth/sessions` | Login | Daftar sesi aktif |
| DELETE | `/auth/sessions/:sessionId` | Login | Cabut sesi tertentu |

Catatan: `sessionId` pada `/auth/sessions/:sessionId` adalah `family_id` refresh token.

### 5.2 Public website

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| GET | `/public/resolve?host=` | Publik | Host → website aktif |
| GET | `/public/websites/:slug` | Publik | Identitas, tema, navigasi |
| GET | `/public/websites/:slug/home` | Publik | Seluruh data beranda |
| GET | `/public/websites/:slug/news` | Publik | Daftar berita published; mendukung `q`, `category`, `page`, `limit` (D-17) |
| GET | `/public/websites/:slug/news/:newsSlug` | Publik | Detail berita; slug lama mengembalikan 301 |
| GET | `/public/websites/:slug/activities` | Publik | Daftar kegiatan published; mendukung `q`, `from`, `to`, `page`, `limit` |
| GET | `/public/websites/:slug/activities/:activitySlug` | Publik | Detail kegiatan; slug lama mengembalikan 301 |
| GET | `/public/websites/:slug/galleries` | Publik | Daftar galeri published; mendukung `q`, `page`, `limit` |
| GET | `/public/websites/:slug/galleries/:gallerySlug` | Publik | Detail galeri + item; slug lama mengembalikan 301 |
| GET | `/public/websites/:slug/branches` | Publik | Daftar cabang published; mendukung `q`, `region`, `page`, `limit` |
| GET | `/public/websites/:slug/branches/:branchSlug` | Publik | Detail cabang; slug lama mengembalikan 301 |
| GET | `/public/websites/:slug/sitemap` | Publik | Data sitemap |

### 5.3 Admin CMS

Semua endpoint di bawah memerlukan `websiteId` dalam scope. Superuser dapat memakai semuanya.

| Method | Path | Fungsi |
|---|---|---|
| GET | `/admin/websites` | Daftar website yang dapat dikelola |
| GET | `/admin/websites/:websiteId` | Detail website + ringkasan |
| GET | `/admin/websites/:websiteId/content` | Seluruh section + metadata draft |
| GET | `/admin/websites/:websiteId/preview` | Data gabungan draft/published |
| GET | `/admin/websites/:websiteId/settings` | Baca identitas/tema (read-only untuk Admin) |
| GET | `/admin/websites/:websiteId/sections/:sectionKey` | Detail satu section |
| PATCH | `/admin/websites/:websiteId/sections/:sectionKey` | Simpan draft section |
| POST | `/admin/websites/:websiteId/sections/:sectionKey/publish` | Publish section |
| POST | `/admin/websites/:websiteId/sections/:sectionKey/discard-draft` | Buang draft |
| GET/POST | `/admin/websites/:websiteId/news` | Daftar/buat berita; daftar mendukung `q`, `status`, `category`, `page`, `limit` |
| GET/PATCH/DELETE | `/admin/websites/:websiteId/news/:newsId` | Detail/ubah/hapus lunak |
| POST | `/admin/websites/:websiteId/news/:newsId/publish` | Publish |
| POST | `/admin/websites/:websiteId/news/:newsId/archive` | Arsipkan |
| POST | `/admin/websites/:websiteId/news/:newsId/restore` | Pulihkan |
| GET/POST | `/admin/websites/:websiteId/activities` | Daftar/buat kegiatan; daftar mendukung `q`, `status`, `from`, `to`, `page`, `limit` |
| GET/PATCH/DELETE | `/admin/websites/:websiteId/activities/:activityId` | Detail/ubah/hapus |
| POST | `/admin/websites/:websiteId/activities/:activityId/publish` | Publish |
| POST | `/admin/websites/:websiteId/activities/:activityId/archive` | Arsipkan |
| POST | `/admin/websites/:websiteId/activities/:activityId/restore` | Pulihkan |
| GET/POST | `/admin/websites/:websiteId/galleries` | Daftar/buat galeri; daftar mendukung `q`, `status`, `page`, `limit` |
| GET/PATCH/DELETE | `/admin/websites/:websiteId/galleries/:galleryId` | Detail/ubah/hapus |
| POST | `/admin/websites/:websiteId/galleries/:galleryId/publish` | Publish galeri |
| POST | `/admin/websites/:websiteId/galleries/:galleryId/archive` | Arsipkan |
| POST | `/admin/websites/:websiteId/galleries/:galleryId/restore` | Pulihkan |
| GET/POST | `/admin/websites/:websiteId/galleries/:galleryId/items` | Daftar/tambah item |
| PATCH/DELETE | `/admin/websites/:websiteId/galleries/:galleryId/items/:itemId` | Ubah/hapus item |
| PUT | `/admin/websites/:websiteId/galleries/:galleryId/items/order` | Urutkan item |
| GET/POST | `/admin/websites/:websiteId/branches` | Daftar/buat cabang; daftar mendukung `q`, `status`, `region`, `page`, `limit` |
| GET/PATCH/DELETE | `/admin/websites/:websiteId/branches/:branchId` | Detail/ubah/hapus |
| POST | `/admin/websites/:websiteId/branches/:branchId/publish` | Publish |
| POST | `/admin/websites/:websiteId/branches/:branchId/archive` | Arsipkan |
| POST | `/admin/websites/:websiteId/branches/:branchId/restore` | Pulihkan |
| GET/POST | `/admin/websites/:websiteId/leadership` | Daftar/buat anggota |
| GET/PATCH/DELETE | `/admin/websites/:websiteId/leadership/:memberId` | Detail/ubah/hapus |
| PUT | `/admin/websites/:websiteId/leadership/order` | Urutkan anggota |
| POST | `/admin/websites/:websiteId/leadership/:memberId/publish` | Publish anggota |
| POST | `/admin/websites/:websiteId/leadership/:memberId/archive` | Arsipkan |
| POST | `/admin/websites/:websiteId/leadership/:memberId/restore` | Pulihkan |
| GET | `/admin/websites/:websiteId/media` | Daftar media |
| POST | `/admin/websites/:websiteId/media` | Unggah media |
| PATCH | `/admin/websites/:websiteId/media/:mediaId` | Ubah alt text |
| POST | `/admin/websites/:websiteId/media/:mediaId/replace` | Ganti berkas |
| DELETE | `/admin/websites/:websiteId/media/:mediaId` | Hapus lunak |
| POST | `/admin/websites/:websiteId/media/:mediaId/restore` | Pulihkan (Superuser) |
| GET | `/admin/websites/:websiteId/activity-logs` | Riwayat website (tanpa `before/after` diff untuk Admin) |

Catatan:

- `DELETE` konten = soft delete. Hard delete (`?hard=true&confirm=true`) hanya Superuser; tanpa `confirm=true` → `400 KONFIRMASI_DIPERLUKAN`.
- `publish`/`archive`/`restore` adalah endpoint eksplisit agar audit jelas.
- `PATCH` tidak menerima `websiteId` atau `status` dari body.

### 5.4 Superuser

| Method | Path | Fungsi |
|---|---|---|
| GET | `/superuser/websites` | Daftar seluruh website |
| POST | `/superuser/websites` | Buat website + 11 section |
| GET/PATCH | `/superuser/websites/:id` | Detail/ubah identitas |
| PATCH | `/superuser/websites/:id/status` | Ubah status |
| POST | `/superuser/websites/:id/restore` | Pulihkan website soft-deleted |
| DELETE | `/superuser/websites/:id` | Soft delete website |
| DELETE | `/superuser/websites/:id?hard=true&confirm=<slug>` | Hard delete (Superuser, konfirmasi slug) |
| GET/PATCH | `/superuser/websites/:id/settings` | Identitas, SEO, tema |
| GET/POST | `/superuser/websites/:id/domains` | Daftar/tambah domain |
| PATCH/DELETE | `/superuser/domains/:domainId` | Ubah/hapus domain |
| POST | `/superuser/domains/:domainId/verify` | Verifikasi domain |
| GET/POST | `/superuser/users` | Daftar/buat akun Admin |
| GET/PATCH | `/superuser/users/:id` | Detail/ubah akun |
| PATCH | `/superuser/users/:id/status` | Aktif/nonaktif |
| POST | `/superuser/users/:id/reset-password` | Buat token reset |
| POST | `/superuser/users/:id/revoke-sessions` | Cabut semua sesi |
| GET/POST | `/superuser/websites/:id/admins` | Daftar/tugaskan Admin |
| DELETE | `/superuser/websites/:id/admins/:userId` | Cabut penugasan |
| GET | `/superuser/audit-logs` | Audit lintas website |
| GET/PATCH | `/superuser/platform-settings` | Konfigurasi platform |

---

## 6. Detail kontrak

### 6.1 `POST /auth/login`

Request:

```json
{ "email": "admin@example.com", "password": "…" }
```

Respons API (hanya untuk BFF):

```json
{
  "success": true,
  "data": {
    "accessToken": "…",
    "refreshToken": "…",
    "user": {
      "id": "uuid",
      "name": "Admin A",
      "email": "admin@example.com",
      "role": "admin",
      "websiteIds": ["uuid"]
    }
  }
}
```

Respons BFF ke browser: sama tanpa `accessToken`/`refreshToken`; cookie diset.

Error:

- `401 KREDENSIAL_TIDAK_VALID` — email/password salah atau akun tidak ada (pesan sama).
- `403 AKUN_NONAKTIF` — akun disabled.
- `429 TERLALU_BANYAK_PERCOBAAN`.

### 6.2 `GET /auth/me`

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Admin A",
    "email": "admin@example.com",
    "role": "admin",
    "status": "active",
    "websites": [
      { "id": "uuid", "slug": "respectable", "name": "Respectable Generation", "status": "active" }
    ]
  }
}
```

Untuk Superuser, `websites` berisi ringkasan seluruh website atau kosong dengan `canAccessAllWebsites: true`. Pilihan final ditentukan saat implementasi; frontend tidak boleh mengandalkan field yang tidak ada di kontrak.

### 6.3 `GET /public/websites/:slug/home`

```json
{
  "success": true,
  "data": {
    "website": {
      "id": "uuid",
      "slug": "respectable",
      "name": "Respectable Generation",
      "timezone": "Asia/Jakarta",
      "theme": { "version": 1, "colors": {}, "typography": {}, "assets": {}, "layout": {} }
    },
    "navigation": [
      { "label": "Beranda", "url": "/" },
      { "label": "Berita", "url": "/berita" }
    ],
    "sections": {
      "hero": { "heading": "…", "subheading": "…", "media": {} },
      "about": { "heading": "…", "descriptionHtml": "…" },
      "vision_mission": { "vision": "…", "missions": [] },
      "leadership": { "heading": "…", "items": [] },
      "statistics": { "items": [] },
      "gallery": { "heading": "…", "items": [] },
      "activities": { "heading": "…", "items": [] },
      "news": { "heading": "…", "items": [] },
      "branches": { "heading": "…", "items": [] },
      "contact": { "email": "…", "socialLinks": [] },
      "footer": { "siteName": "…", "navLinks": [] }
    }
  }
}
```

Aturan:

- `sections` hanya memuat section yang memiliki konten; section kosong dihilangkan.
- Koleksi pada home dibatasi (mis. 3–6 item); daftar lengkap melalui endpoint masing-masing.
- Media direpresentasikan sebagai objek `{ id, url, alt, width, height, variants }`, bukan hanya ID.
- `theme` sudah tervalidasi; frontend menghasilkan CSS variables.

### 6.4 `PATCH /admin/websites/:websiteId/sections/:sectionKey`

Request:

```json
{
  "data": {
    "heading": "Judul baru",
    "subheading": "Subjudul",
    "backgroundMediaId": "uuid",
    "ctaLabel": "Selengkapnya",
    "ctaUrl": "/profil"
  }
}
```

Respons:

```json
{
  "success": true,
  "data": {
    "sectionKey": "hero",
    "sectionCode": "SEC-01",
    "hasDraft": true,
    "draftUpdatedAt": "2026-11-21T10:15:30.000Z",
    "publishedAt": "2026-11-20T08:00:00.000Z",
    "version": 4
  }
}
```

Aturan:

- Body divalidasi dengan skema section yang sama di frontend dan backend.
- Kunci tidak dikenal → `422 VALIDASI_GAGAL`.
- Media ID harus milik website yang sama.
- `sectionKey` tidak valid → `404`.
- Tidak ada field `sortOrder`, `websiteId`, atau `sectionCode` yang dapat diubah.

### 6.5 `POST /admin/websites/:websiteId/sections/:sectionKey/publish`

Request opsional:

```json
{ "publishedAt": "2026-11-21T10:00:00.000Z" }
```

Respons:

```json
{
  "success": true,
  "data": {
    "sectionKey": "hero",
    "version": 5,
    "publishedAt": "2026-11-21T10:00:00.000Z",
    "revalidatedTags": ["website:uuid:home", "website:uuid:section:hero"]
  }
}
```

Jika tidak ada draft → `409 KONFLIK_STATUS`.

### 6.6 `POST /admin/websites/:websiteId/news`

Request:

```json
{
  "title": "Kegiatan Tahunan",
  "slug": "kegiatan-tahunan",
  "excerpt": "Ringkasan…",
  "bodyHtml": "<p>…</p>",
  "category": "Kegiatan",
  "coverMediaId": "uuid"
}
```

Respons `201`:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "slug": "kegiatan-tahunan",
    "status": "draft",
    "createdAt": "2026-11-21T10:15:30.000Z"
  }
}
```

Aturan:

- `slug` opsional; bila kosong, dibuat dari judul dan dipastikan unik per website.
- `bodyHtml` disanitasi server-side dengan allowlist tag/atribut Tiptap; tag/atribut berbahaya dihapus.
- `status` tidak diterima saat create; publish melalui endpoint publish.
- Jika slug berubah pada item yang sudah published, service menulis `slug_redirects` dan mengembalikan 301 dari slug lama (D-15).
- `coverMediaId` harus media website yang sama.

### 6.7 `POST /admin/websites/:websiteId/media`

`multipart/form-data`:

| Field | Wajib | Keterangan |
|---|---|---|
| `file` | Ya | JPEG, PNG, WebP, atau AVIF |
| `altText` | Tidak | Wajib untuk gambar informatif; direkomendasikan |

Batas awal (**PROPOSED**): 10 MB, maksimal 6000×6000 px.

Respons `201`:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "url": "https://cdn.example/websites/uuid/2026/11/uuid.webp",
    "mimeType": "image/webp",
    "width": 1920,
    "height": 1080,
    "sizeBytes": 245000,
    "altText": "…",
    "variants": {
      "thumb": { "url": "…", "width": 320, "height": 320 },
      "card": { "url": "…", "width": 800, "height": 600 },
      "hero": { "url": "…", "width": 1920, "height": 1080 }
    }
  }
}
```

Error:

- `415 MEDIA_TIDAK_VALID` — MIME/magic byte tidak cocok.
- `413 MEDIA_TERLALU_BESAR`.
- `422 VALIDASI_GAGAL` — dimensi/alt text.

### 6.8 `GET /admin/websites/:websiteId/preview`

Query: `section` opsional. Tanpa `section`, mengembalikan seluruh section dengan data draft bila ada.

```json
{
  "success": true,
  "data": {
    "website": {},
    "sections": {},
    "isPreview": true
  }
}
```

Aturan:

- Hanya untuk sesi CMS dengan akses website.
- `Cache-Control: no-store`.
- Tidak boleh dipanggil oleh pengunjung publik.
- Halaman preview Next.js menambahkan `noindex`.

### 6.9 `GET /superuser/audit-logs`

Query: `websiteId`, `actorUserId`, `action`, `from`, `to`, `page`, `limit`.

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "actor": { "id": "uuid", "name": "Superuser", "role": "superuser" },
      "website": { "id": "uuid", "name": "Respectable Generation" },
      "action": "news.published",
      "entityType": "news",
      "entityId": "uuid",
      "createdAt": "2026-11-21T10:15:30.000Z",
      "ip": "203.0.113.10"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

`before`/`after` hanya dikembalikan bila `includeDiff=true` dan aktor adalah Superuser (**Disetujui D-18**). Respons Admin tidak pernah memuat diff. Diff sudah disanitasi.

### 6.10 `POST /superuser/websites/:id/admins`

Request:

```json
{ "userId": "uuid" }
```

Respons `201`:

```json
{
  "success": true,
  "data": {
    "websiteId": "uuid",
    "userId": "uuid",
    "assignedAt": "2026-11-21T10:15:30.000Z"
  }
}
```

Error:

- `409 PENUGASAN_SUDAH_ADA` — Admin sudah ditugaskan ke website lain (D-05).
- `404 TIDAK_DITEMUKAN` — user bukan Admin aktif.

### 6.11 `POST /superuser/websites`

Request:

```json
{
  "slug": "respectable",
  "name": "Respectable Generation",
  "timezone": "Asia/Jakarta",
  "defaultLocale": "id-ID"
}
```

Respons `201`:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "slug": "respectable",
    "status": "draft",
    "sectionsCreated": 11
  }
}
```

Aturan:

- Pembuatan website dan 11 section dilakukan dalam satu transaksi.
- Tema awal dari `platform_settings`.
- Website `draft` belum dapat diakses publik sampai diaktifkan.

### 6.12 `PATCH /superuser/websites/:id/settings`

Request (contoh tema):

```json
{
  "siteName": "Respectable Generation",
  "tagline": "…",
  "metaTitle": "Respectable Generation",
  "metaDescription": "…",
  "ogImageMediaId": "uuid",
  "theme": {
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
    "assets": { "logoMediaId": "uuid", "faviconMediaId": null },
    "layout": { "radius": "0.75rem", "heroVariant": "overlay", "container": "1200px" }
  }
}
```

Respons:

```json
{
  "success": true,
  "data": {
    "websiteId": "uuid",
    "themeVersion": 2,
    "updatedAt": "2026-11-21T10:15:30.000Z"
  }
}
```

Catatan: `siteName` dipetakan ke `websites.name`; `theme`, `tagline`, dan field SEO disimpan di `website_settings`. `ogImageMediaId` berada di `website_settings`, bukan di dalam `theme`.

Error:

- `422 KONTRAS_TIDAK_MEMADAI` — kombinasi warna gagal WCAG AA.
- `422 FONT_TIDAK_DIIZINKAN`.
- `422 MEDIA_TIDAK_SESUAI_WEBSITE`.

---

## 7. Validasi section

Validasi menggunakan registry Zod yang sama dengan frontend.

| Section | Field wajib | Aturan khusus |
|---|---|---|
| Hero | `heading` | CTA URL relatif/absolut tervalidasi |
| About | `descriptionHtml` | HTML disanitasi |
| Vision & Mission | `vision`, `missions` | Minimal 1 misi, maksimal 20 |
| Leadership | — | Item dikelola melalui endpoint leadership |
| Statistics | `items` opsional (array) | Maksimal 12 item; array kosong menampilkan empty state; `value` string 1–20 karakter |
| Gallery | — | Item melalui galeri |
| Activities | — | Item melalui kegiatan |
| News | — | Item melalui berita |
| Branches | — | Item melalui cabang |
| Contact | `email` atau `phone` | URL sosial tervalidasi; map allowlist |
| Footer | `copyright` | `siteName` opsional (default `websites.name`); tautan tervalidasi |

Aturan umum:

- Field teks dibatasi panjangnya.
- URL hanya `http`/`https` atau path relatif yang diizinkan.
- Media ID harus milik website yang sama.
- HTML rich text hanya boleh berisi node Tiptap yang diizinkan (mis. `p`, `h2`, `h3`, `ul`, `ol`, `li`, `blockquote`, `a`, `strong`, `em`, `br`); tidak ada `script`, `style`, `iframe` sembarang, event handler, atau atribut berbahaya.
- Sanitasi dilakukan di backend sebelum simpan dan sebelum kirim; frontend tidak merender HTML mentah yang tidak disanitasi.
- Section tidak dapat dibuat/dihapus/diurutkan; request ke endpoint tersebut → 404/405.

---

## 8. Caching dan invalidasi

| Endpoint | Cache |
|---|---|
| `/public/websites/:slug` | `s-maxage=60, stale-while-revalidate=300` |
| `/public/websites/:slug/home` | `s-maxage=60, stale-while-revalidate=300` |
| Daftar berita/kegiatan/galeri/cabang | `s-maxage=60, stale-while-revalidate=300` |
| Detail berita/kegiatan/galeri/cabang | `s-maxage=300, stale-while-revalidate=600` |
| `/public/resolve` | `s-maxage=60` |
| `/admin/*` | `no-store` |
| `/superuser/*` | `no-store` |
| Preview | `no-store` |

Invalidasi:

- Publish section: tag `website:{id}:home`, `website:{id}:section:{key}`.
- Publish/arsip/hapus berita: `website:{id}:news`, `website:{id}:news:{slug}`, `website:{id}:home`.
- Kegiatan/galeri/cabang serupa.
- Perubahan tema: `website:{id}:theme`, `website:{id}:home`.
- BFF memanggil `revalidateTag` setelah mutasi berhasil.
- Untuk klien API eksternal, sediakan webhook revalidasi bertanda tangan secret (**PROPOSED**).

ETag:

- Berdasarkan `version` section atau `updated_at` resource.
- `If-None-Match` → `304`.

---

## 9. Rate limit

| Endpoint | Batas awal |
|---|---|
| Login | 5 gagal/15 menit per IP+email; 20/15 menit per IP |
| Refresh | 60/jam per sesi |
| Reset password | 5/jam per IP+token |
| Upload media | 30/jam per user |
| Mutasi Admin | 120/menit per user |
| Public API | 300/menit per IP |
| Audit export | 5/jam per Superuser |

Implementasi v1 tanpa Redis:

- Lockout login disimpan di `login_attempts` (DB).
- Rate limit umum per instance di memori.
- Deployment BFF/API multi-instance memerlukan sticky session atau shared store; ini dicatat sebagai risiko R-07.

Respons `429`:

```json
{
  "success": false,
  "error": {
    "code": "TERLALU_BANYAK_PERCOBAAN",
    "message": "Terlalu banyak percobaan. Coba lagi nanti.",
    "details": { "retryAfterSeconds": 900 },
    "requestId": "req_…"
  }
}
```

---

## 10. Kode error

| Kode | HTTP | Arti |
|---|---:|---|
| `VALIDASI_GAGAL` | 422 | Input tidak valid |
| `TIDAK_TERAUTENTIKASI` | 401 | Tidak ada/expired access token |
| `KREDENSIAL_TIDAK_VALID` | 401 | Login gagal (pesan generik) |
| `AKUN_NONAKTIF` | 403 | Akun disabled |
| `TOKEN_KEDALUWARSA` | 401 | Refresh/token reset kedaluwarsa |
| `REFRESH_DIGUNAKAN_ULANG` | 401 | Reuse detection; family dicabut |
| `TIDAK_DIIZINKAN` | 403 | Role tidak mengizinkan aksi platform |
| `TIDAK_DITEMUKAN` | 404 | Resource tidak ada atau cross-tenant |
| `WEBSITE_NONAKTIF` | 404 | Website tidak active untuk publik |
| `SLUG_SUDAH_DIGUNAKAN` | 409 | Slug bentrok dalam website, atau slug lama masih menjadi alamat redirect |
| `SECTION_TIDAK_DAPAT_DIUBAH` | 405 | Upaya create/delete/reorder section |
| `PENUGASAN_SUDAH_ADA` | 409 | Admin sudah punya website aktif |
| `KONFLIK_STATUS` | 409 | Aksi tidak valid untuk status saat ini |
| `MEDIA_TIDAK_VALID` | 415 | MIME/magic byte tidak cocok |
| `MEDIA_TERLALU_BESAR` | 413 | Melebihi batas |
| `MEDIA_MASIH_DIGUNAKAN` | 409 | Media masih direferensikan |
| `MEDIA_TIDAK_SESUAI_WEBSITE` | 422 | Media milik website lain |
| `KONTRAS_TIDAK_MEMADAI` | 422 | Tema gagal WCAG AA |
| `FONT_TIDAK_DIIZINKAN` | 422 | Font di luar allowlist |
| `TERLALU_BANYAK_PERCOBAAN` | 429 | Rate limit |
| `KONFIRMASI_DIPERLUKAN` | 400 | Hard delete tanpa konfirmasi eksplisit |
| `ERROR_INTERNAL` | 500 | Kesalahan tak terduga |

Pemetaan UI:

- `VALIDASI_GAGAL` → pesan per field, fokus field pertama.
- `TIDAK_TERAUTENTIKASI` → refresh sekali; gagal → login.
- `TIDAK_DITEMUKAN` → halaman 404, tanpa membedakan cross-tenant.
- `KONFLIK_STATUS` → jelaskan status saat ini dan aksi yang tersedia.
- `KONFIRMASI_DIPERLUKAN` → tampilkan dialog konfirmasi; kirim ulang dengan flag `confirm=true`.
- `MEDIA_MASIH_DIGUNAKAN` → tampilkan daftar referensi dan opsi ganti.
- `ERROR_INTERNAL` → pesan umum + tombol coba lagi; form tidak hilang.

---

## 11. OpenAPI dan kontrak

- Skema request/response didefinisikan di `packages/shared` menggunakan Zod.
- OpenAPI 3.1 dihasilkan dari skema tersebut ke `openapi/openapi.yaml`.
- CI membandingkan artefak; perubahan kontrak tanpa pembaruan artefak menggagalkan pipeline.
- Tipe klien frontend dihasilkan dari OpenAPI (`openapi-typescript`) atau langsung dari Zod.
- Dokumentasi interaktif hanya tersedia di non-production dan memerlukan autentikasi.
- Setiap endpoint memiliki contoh request/response dan daftar error.
- Perubahan breaking memerlukan `/api/v2`.

---

## 12. Pertanyaan terbuka

1. Apakah `auth/me` untuk Superuser mengembalikan seluruh website atau hanya flag akses global?
2. Apakah create berita/kegiatan boleh langsung publish dalam satu request, atau selalu melalui endpoint publish?
3. Apakah endpoint `sitemap` perlu, atau Next.js cukup membangun sitemap dari daftar?
4. Apakah media `replace` mempertahankan ID (dan referensi) atau membuat media baru?
5. Apakah kategori berita divalidasi terhadap daftar tetap (P-14)?
6. Apakah preview perlu URL bertanda tangan agar dapat dibuka di tab terpisah?
7. Apakah webhook revalidasi diperlukan di v1?
8. Apakah rate limit perlu respons `Retry-After` eksplisit?
9. Apakah perlu endpoint khusus untuk mengambil opsi filter (kategori/wilayah)?
10. Bagaimana kebijakan bump versi kontrak saat menambah field pencarian/filter?

---

## 13. Persetujuan

- [ ] Konvensi envelope, error code, dan pagination disetujui.
- [ ] Alur BFF/cookie/refresh disetujui.
- [ ] Matriks otorisasi dan aturan 404 cross-tenant disetujui.
- [ ] Katalog endpoint disetujui.
- [ ] Kontrak upload media dan tema disetujui.
- [ ] Strategi caching dan invalidasi disetujui.
