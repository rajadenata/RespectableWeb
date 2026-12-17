# IMPLEMENTATION PLAN — RESPECTABLE GENERATION

| Field | Detail |
|---|---|
| Produk | Website publik + CMS multi-website Respectable Generation |
| Dokumen | Rencana implementasi |
| Versi | 1.1 (keputusan teknis terintegrasi) |
| Tanggal | 21 November 2026 |
| Sumber kebutuhan | `docs/PRD_Respectable_Generation_v2.md` |
| Referensi pola teknis | PRD Markaz Ummi §13 (adaptasi, bukan penyalinan fitur) |
| Status | **DRAFT — menunggu persetujuan akhir pemilik produk** |

> Dokumen ini adalah rencana, bukan kode. Keputusan yang ditandai **Disetujui** sudah dikonfirmasi pemilik produk. Keputusan yang masih **PROPOSED** belum final.

---

## 1. Tujuan dokumen

Dokumen ini menerjemahkan PRD menjadi urutan pekerjaan yang dapat dieksekusi, dengan batas ruang lingkup, kriteria keluar per tahap, strategi pengujian, dan risiko yang harus dikendalikan. Dokumen pendamping:

- `DATABASE_DESIGN.md` — skema, constraint, index, dan aturan isolasi tenant.
- `API_DESIGN.md` — kontrak endpoint, autentikasi, otorisasi, error, dan caching.
- `PROJECT_STRUCTURE.md` — struktur monorepo, batas modul, env, dan deployment.

---

## 2. Ruang lingkup

### 2.1 Termasuk

- Website publik tanpa login: beranda, profil, visi & misi, struktur organisasi, statistik, galeri, kegiatan, berita + detail, cabang + detail, kontak, footer.
- CMS Admin: login/logout, dashboard, pemilihan website tugas, 11 section tetap, berita, kegiatan, galeri, cabang, struktur organisasi, kontak, media, pratinjau, draft/publish, riwayat aktivitas.
- CMS Superuser: dashboard global, CRUD website, status website, domain, akun Admin, penugasan, akses & edit lintas website, media, audit log, konfigurasi platform, tema per website.
- Autentikasi, RBAC backend, isolasi tenant, audit log, object storage, backup/restore, deployment.

### 2.2 Tidak termasuk (sesuai PRD §3.2 dan §5.4)

- Registrasi/login anggota, Portal Santri, direktori anggota privat.
- Chat, forum, pesan pribadi, pembayaran/donasi/billing.
- Aplikasi native, multi-bahasa, page builder bebas.
- Pembuatan/penghapusan/pengurutan section oleh Admin maupun Superuser melalui CMS.
- Fitur di luar PRD tanpa persetujuan tertulis.

### 2.3 Batasan interpretasi

- “Section tetap” berarti daftar, kode, urutan, dan skema field ditentukan kode aplikasi. Tidak ada endpoint create/delete/reorder section.
- “Admin hanya website yang ditugaskan” ditegakkan di backend pada setiap request, bukan hanya di UI.
- “Superuser lintas website” adalah jalur otorisasi eksplisit berbasis role, bukan penugasan Admin.
- “Media isolation” berarti operasi kelola media dibatasi website pemilik; URL publik media tetap dapat diakses publik karena media tersebut memang konten publik.

---

## 3. Keputusan yang sudah disetujui

| ID | Topik | Keputusan | Dampak utama |
|---|---|---|---|
| D-01 | ORM | **Prisma** | `schema.prisma` + migrasi SQL kustom untuk partial index/constraint |
| D-02 | Domain | **Subdomain + domain kustom** | Tabel `domains`, resolusi host di middleware, verifikasi domain |
| D-03 | Publikasi | **Admin langsung publish** | Status `draft/published/archived`, tanpa workflow approval |
| D-04 | Penghapusan | **Soft delete default + hard delete khusus Superuser** | `deleted_at`, partial unique index, konfirmasi berlapis |
| D-05 | Admin per website | **Maksimal satu website per Admin** | Partial unique index pada `website_admins.user_id` |
| D-06 | Identitas visual | **Tema penuh per website** | `website_settings.theme` JSONB, editor tema, validasi kontras |
| D-07 | Media | **Proxy API + optimasi sharp** | Upload multipart ke API, varian gambar, simpan ke R2 |
| D-08 | Repositori | **Monorepo pnpm + Turborepo** | `apps/web`, `apps/api`, `packages/*` |
| D-09 | Refresh token | 15 menit access, 7 hari refresh, rotasi ketat atomik, single-flight BFF, satu instance v1 | DB rotation transaksional; sticky session tidak diperlukan di v1 |
| D-10 | Impersonation | Tidak ada di v1 | SU-13 SHOULD ditunda tanpa merusak audit |
| D-11 | Tema | Hanya Superuser; maroon–emas + Poppins/Amiri sebagai identitas utama; variasi terbatas dalam brand | Admin tidak punya akses pengaturan tema |
| D-12 | Backup & retensi | 7 harian / 4 mingguan / 12 bulanan; RPO 24 jam; RTO 4 jam; audit 24 bulan; soft delete 90 hari | Perlu infrastruktur backup terpisah + prosedur restore terdokumentasi |
| D-13 | Rich text | Tiptap + allowlist format + sanitasi HTML backend | Tidak ada HTML/script sembarangan |
| D-14 | TLS/domain | Subdomain diprioritaskan; Cloudflare for SaaS kandidat utama untuk domain kustom | Ada konsekuensi biaya/layanan yang harus didokumentasikan |
| D-15 | Slug berubah | Redirect 301 lama → baru; riwayat slug; cegah reuse alamat redirect; cegah loop | Tabel `slug_redirects` + validasi service |
| D-16 | Scaling BFF | Satu instance v1, tanpa Redis | Strategi multi-instance didokumentasikan |
| D-17 | Pencarian/filter | Dasar untuk berita, kegiatan, galeri, cabang, dan tabel CMS; pencarian global publik bukan prioritas | Perlu index `pg_trgm`/FTS |
| D-18 | Audit visibility | Superuser lintas website dengan diff; Admin website tugas tanpa diff | Perbedaan endpoint/query |

### 3.1 Konsekuensi keputusan

- **D-05** mengubah default PRD yang mendukung multi-website per Admin. Relasi `website_admins` tetap menyimpan riwayat penugasan, tetapi database hanya mengizinkan satu penugasan aktif per user. Perubahan kebijakan di masa depan memerlukan migrasi dan persetujuan produk.
- **D-06** menambah kompleksitas QA: setiap tema harus lolos validasi kontras, font allowlist, dan uji responsif. Pengeditan tema dibatasi untuk Superuser karena termasuk konfigurasi website, bukan konten. Admin hanya dapat melihat tema yang aktif.
- **D-04** memerlukan kebijakan retensi dan prosedur pemulihan; hard delete tidak boleh tersedia bagi Admin.
- **D-07** membuat API menjadi jalur wajib unggah; tidak ada presigned upload di v1.
- **D-09** mensyaratkan rotasi refresh token sebagai operasi atomik di database: update token lama hanya bila masih valid, lalu insert token baru dalam satu transaksi. Kegagalan concurrency berujung reuse detection, bukan token ganda.
- **D-11** berarti tema tetap memakai palet dan font identitas sebagai dasar; Superuser hanya boleh memilih variasi yang lolos validasi kontras, font allowlist, dan aturan brand. Admin hanya membaca tema aktif.
- **D-12** menambah kebutuhan infrastruktur: penyimpanan backup terpisah dari server utama, enkripsi, pengujian restore berkala, serta runbook pemulihan dengan RPO/RTO yang terukur. Ini berpotensi menambah biaya storage, operasi, dan monitoring.
- **D-13** menempatkan allowlist format Tiptap dan sanitasi HTML di backend sebagai syarat wajib; frontend tidak dipercaya.
- **D-14**: Cloudflare for SaaS adalah kandidat utama domain kustom; ini berpotensi menimbulkan biaya langganan, keterbatasan paket, serta ketergantungan vendor. V1 tetap memprioritaskan subdomain.
- **D-15** menambah tabel riwayat slug dan aturan: slug lama yang masih menjadi redirect tidak boleh dipakai ulang, dan service harus menolak rantai redirect yang membentuk loop.
- **D-17** menambah pencarian/filter dasar pada v1; implementasi memakai index trigram/FTS dan pagination, bukan scan penuh. Pencarian global seluruh konten publik bukan prioritas.

### 3.2 Keputusan tambahan

| ID | Keputusan |
|---|---|
| D-09 | Access token 15 menit; refresh token 7 hari; rotasi atomik; single-flight BFF; satu instance v1 |
| D-10 | Impersonation tidak dibuat di v1 |
| D-11 | Tema hanya Superuser; maroon–emas dan Poppins/Amiri sebagai identitas utama; variasi terbatas |
| D-12 | Backup harian 7 hari, mingguan 4 minggu, bulanan 12 bulan; RPO 24 jam; RTO 4 jam; audit 24 bulan; soft delete 90 hari |
| D-13 | Rich text Tiptap dengan allowlist dan sanitasi backend |
| D-14 | Subdomain diprioritaskan; Cloudflare for SaaS kandidat utama domain kustom |
| D-15 | Redirect 301 slug lama ke slug baru; riwayat slug; cegah reuse dan loop |
| D-16 | Satu instance BFF v1 tanpa Redis; strategi multi-instance didokumentasikan |
| D-17 | Pencarian/filter dasar masuk v1; pencarian global publik bukan prioritas |
| D-18 | Superuser melihat audit lintas website + diff; Admin tanpa diff |

### 3.3 Konflik antarfitur dan resolusi

| Konflik | Resolusi |
|---|---|
| Kontak SEC-10 vs `website_settings` vs footer | Kontak hanya di SEC-10; `website_settings` berisi SEO/tema; footer memakai nilai fallback, bukan salinan bebas |
| Section koleksi (SEC-06…09) vs tabel item | Section hanya menyimpan judul/intro/CTA; item di tabel `news`, `activities`, `galleries`, `branches` |
| Statistik SEC-05 vs model data PRD §10 | Array JSON tervalidasi di `section_contents`; tidak menambah tabel |
| Satu Admin satu website vs default PRD multi-website | Constraint database; riwayat penugasan tetap disimpan; perubahan kebijakan via migrasi |
| Tema penuh per website vs identitas maroon–emas PRD §13 | Tema default maroon–emas; font allowlist; validasi kontras; editan Superuser; penyimpangan masih keputusan terbuka |
| Draft/publish “jika fitur diaktifkan” vs kebutuhan CMS | Draft + publish aktif sejak M2; Admin langsung publish tanpa approval |
| Hard delete vs audit dan retensi | Soft delete default; hard delete Superuser dengan konfirmasi; audit dipertahankan |
| URL media publik vs isolasi media | Isolasi pada operasi kelola; pengiriman publik melalui CDN dengan key acak |
| Tabel navigasi vs scope | `navigation_items` reserved; navigasi diturunkan dari section/rute sistem |
| Impersonation (SHOULD) vs integritas audit | Dikecualikan di v1; dicatat sebagai keputusan terbuka |
| Reset password (SHOULD) vs tidak ada email | Token sekali pakai yang dibuat Superuser |
| Rotasi refresh vs tidak ada Redis | Single-flight BFF; sticky session/single instance v1; reuse detection tetap atomik |
| Upload proxy vs optimasi | Proxy API + `sharp` menghasilkan varian; API memvalidasi magic byte |

---

## 4. Default teknis dan status

| ID | Topik | Usulan | Status |
|---|---|---|---|
| P-01 | Masa access token | 15 menit | **Disetujui** (D-09) |
| P-02 | Masa refresh token | 7 hari, rotasi setiap refresh, batas absolut family 30 hari | **Disetujui** (D-09) |
| P-03 | Rotasi refresh | Rotasi ketat atomik + reuse detection; single-flight BFF | **Disetujui** (D-09) |
| P-04 | Refresh paralel dan scaling | Satu instance v1 tanpa Redis; multi-instance didokumentasikan | **Disetujui** (D-16) |
| P-05 | Impersonation | Tidak ada di v1 | **Disetujui** (D-10) |
| P-06 | Statistik | Array JSON tervalidasi di `section_contents` SEC-05 | PROPOSED |
| P-07 | Navigasi | Diturunkan dari section/rute sistem; tabel `navigation_items` reserved | PROPOSED |
| P-08 | Reset password | Token sekali pakai yang dibuat Superuser; tanpa email | PROPOSED |
| P-09 | Editor rich text | Tiptap + allowlist format + sanitasi backend | **Disetujui** (D-13) |
| P-10 | RLS PostgreSQL | Opsional fase 2 sebagai pertahanan berlapis | PROPOSED |
| P-11 | Retensi audit | 24 bulan | **Disetujui** (D-12) |
| P-12 | Retensi soft delete | 90 hari sebelum hard delete oleh Superuser | **Disetujui** (D-12) |
| P-13 | Backup | Harian 7 hari, mingguan 4 minggu, bulanan 12 bulan; RPO 24 jam; RTO 4 jam | **Disetujui** (D-12) |
| P-14 | Kategori berita | Teks terkontrol (bukan tabel) di v1 | PROPOSED |

---

## 5. Prinsip arsitektur yang mengikat implementasi

1. **Backend adalah sumber kebenaran otorisasi.** Frontend boleh menyembunyikan menu, tetapi setiap request tetap divalidasi backend.
2. **Tenant scope tidak boleh berasal dari body/query.** `websiteId` diambil dari path, lalu diverifikasi terhadap penugasan atau role Superuser.
3. **Repository wajib menerima `TenantScope`.** Tidak ada fungsi repository tenant yang dapat dipanggil tanpa scope; ini dicek melalui tipe TypeScript dan code review.
4. **Superuser memakai jalur eksplisit.** Scope `platform` hanya dibuat oleh middleware setelah role diverifikasi, dan setiap aksi tetap mencatat `website_id` sasaran.
5. **Section adalah kode, bukan data.** Registry section berada di `packages/shared`; database hanya menyimpan instance dan isi.
6. **Draft tidak boleh bocor.** Endpoint publik hanya membaca `published_data`/status `published`; pratinjau memerlukan sesi CMS.
7. **Semua aksi penting menghasilkan audit log.** Audit tidak menyimpan password, token, atau secret.
8. **Media adalah data tenant.** Setiap media memiliki `website_id`; penghapusan diblokir jika masih direferensikan.
9. **Kegagalan aman.** Cross-tenant mengembalikan 404, pesan login generik, error internal tanpa stack trace.
10. **Kontrak API tunggal.** Zod di `packages/shared` menjadi sumber DTO dan OpenAPI.

---

## 6. Traceability kebutuhan → modul

| Modul | Kebutuhan PRD | Catatan |
|---|---|---|
| Public web | PUB-01…PUB-13; pencarian/filter dasar (D-17) | Pencarian global seluruh konten publik di luar scope |
| Auth & session | AUTH-01…AUTH-10 | AUTH-08/09/10 SHOULD tetap masuk rencana |
| Admin CMS | ADM-01…ADM-15; pencarian/filter tabel (D-17) | ADM-13/14 SHOULD masuk M2 |
| Superuser CMS | SU-01…SU-12 | SU-13 (impersonation) dikecualikan v1 (D-10) |
| Media | MEDIA-01…MEDIA-07 | MEDIA-06/07 SHOULD masuk M2 |
| Audit | AUD-01…AUD-06 | AUD-06 filter masuk M1/M2 |
| Tenancy & RBAC | BR-01…BR-18, §15.2 | Gate wajib di M1 |
| Section tetap | §6, §15.3 | Registry + uji penolakan create/delete/reorder |
| Non-fungsional | §14 | Keamanan, performa, a11y, responsif, backup |
| Deployment | §16 | Staging + production + runbook |

---

## 7. Arsitektur target (ringkas)

```text
Pengunjung publik
      |
      v
Next.js Public Site  --->  Express REST API  --->  PostgreSQL
(cms host terpisah)         (RBAC + tenant)         (shared schema)
      |                           |
      |                           +--------------->  Cloudflare R2 / S3
      |
Admin / Superuser
      |
      v
Next.js CMS + BFF  --->  Express REST API
(cookie httpOnly)        (access token Bearer)
```

- **Satu aplikasi Next.js** melayani public site dan CMS, dengan pemisahan host dan route group.
- **BFF** berada di aplikasi Next.js; browser tidak pernah memegang token.
- **Express API** adalah satu-satunya jalur data dan otorisasi.
- **PostgreSQL** menyimpan metadata; **R2** menyimpan berkas.
- **Nginx/edge** menangani TLS, host routing, dan header keamanan.

Detail struktur ada di `PROJECT_STRUCTURE.md`.

---

## 8. Environment dan topologi

| Lingkungan | Tujuan | Host contoh | Data |
|---|---|---|---|
| Development | Lokal developer | `localhost:3000` (web), `localhost:4000` (API) | Seed demo, storage MinIO |
| Staging | UAT dan E2E | `staging.example`, `cms.staging.example`, `api.staging.example` | Salinan anonim, bukan data produksi |
| Production | Publik | `example`, `cms.example`, `api.example`, subdomain/domain kustom | Data nyata, backup aktif |

Aturan:

- HTTPS wajib di staging dan production.
- Secret hanya melalui environment/secret manager, tidak pernah masuk repo.
- Migrasi produksi dijalankan sebagai langkah rilis dengan backup sebelum eksekusi.
- Domain kustom diverifikasi sebelum diaktifkan; host tidak dikenal menghasilkan 404.
- Website nonaktif/arsip tidak disajikan sebagai situs publik aktif.

Infrastruktur pendukung yang harus tersedia sebelum produksi:

| Komponen | Kebutuhan |
|---|---|
| PostgreSQL | Backup terjadwal, penyimpanan terpisah dari server utama, enkripsi, restore drill |
| Object storage (R2/S3) | Versioning/lifecycle, bucket terpisah untuk publik, CDN |
| Backup | Harian 7 hari, mingguan 4 minggu, bulanan 12 bulan; target RPO 24 jam, RTO 4 jam |
| Domain/TLS | Wildcard TLS untuk subdomain; Cloudflare for SaaS sebagai kandidat domain kustom |
| Observability | Log terpusat, metrik error/login/storage, alert awal |
| BFF | Satu instance v1; kapasitas diukur sebelum multi-instance |

---

## 9. Work breakdown

### M0 — Fondasi dan Infrastruktur

**Tujuan:** kerangka teknis, autentikasi dasar, dan pipeline siap sebelum fitur bisnis.

**Pekerjaan**

- [ ] Inisialisasi monorepo pnpm + Turborepo; `apps/web`, `apps/api`, `packages/shared`, `packages/ui`, `packages/config`.
- [ ] TypeScript strict, ESLint, Prettier, lint-staged, commit convention.
- [ ] `docker-compose` lokal: PostgreSQL 15+, MinIO (S3-compatible), Mailpit tidak dipakai (tidak ada email).
- [ ] Prisma init, konvensi migrasi, baseline schema, seed Superuser dari env.
- [ ] Modul `auth`: login, refresh, logout, me, change-password, reset-password.
- [ ] BFF: login/logout/refresh/proxy, cookie `httpOnly`, single-flight refresh, pembersihan sesi.
- [ ] Middleware `authenticate`, `resolveTenant`, `authorize`, `validate`, `error-handler`, `rate-limit`.
- [ ] Storage adapter R2/S3 + pipeline upload `sharp` (validasi, resize, varian).
- [ ] Registry section `SEC-01…SEC-11` beserta skema Zod.
- [ ] Kontrak OpenAPI dari Zod; artefak `openapi/openapi.yaml`.
- [ ] Design token maroon–emas, layout shell publik dan CMS, komponen dasar.
- [ ] CI: install, lint, typecheck, unit, build, integrasi PostgreSQL, OpenAPI diff.
- [ ] Health check API, structured logging, request ID, konfigurasi CORS.
- [ ] Ekstensi `pg_trgm` dan index pencarian dasar.
- [ ] Tabel `slug_redirects` serta validasi anti-reuse/anti-loop.
- [ ] Pipeline backup/restore dan skrip pemulihan awal.
- [ ] Konfigurasi Nginx/TLS; evaluasi Cloudflare for SaaS untuk domain kustom.
- [ ] BFF single-flight refresh dan penerapan satu instance v1.

**Deliverable**

- Login/logout/refresh berfungsi end-to-end di staging.
- CI hijau untuk seluruh paket.
- OpenAPI terbentuk dan tervalidasi.
- Upload gambar uji berhasil masuk R2 dan menghasilkan varian.

**Exit criteria**

- Tidak ada token di `localStorage`/`sessionStorage`.
- Cookie `httpOnly`, `Secure` di staging/production, `SameSite=Lax`.
- Rate limit login aktif dan teruji.
- `pnpm build` dan `pnpm test` lulus dari keadaan bersih.
- Staging dapat diakses melalui HTTPS.

**Dependensi:** tidak ada.

---

### M1 — Multi-Website, RBAC, dan Isolasi Tenant

**Tujuan:** membuktikan kontrol akses dan isolasi data sebelum konten dibangun. ✅ Mulai: tenant guard backend, RBAC, rute Admin/Superuser, pembuatan website, smoke Superuser (admin/websites 403, superuser/websites/admins).

**Pekerjaan**

- [ ] CRUD website oleh Superuser: create, read, update, status, archive, restore.
- [ ] Pembuatan 11 section tetap secara transaksional saat website dibuat.
- [ ] CRUD domain: subdomain/custom, primary, verifikasi, status.
- [ ] CRUD akun Admin: create, update, disable, reset password, revoke sessions.
- [ ] Penugasan Admin: assign, revoke, daftar; enforce **satu website aktif per Admin**.
- [ ] `resolveTenant`: validasi `websiteId` terhadap penugasan atau role Superuser.
- [ ] Repository tenant-scoped dan helper `TenantScope` bertipe.
- [ ] Audit log: auth, website, domain, akun, penugasan; viewer dengan filter dasar.
- [ ] Halaman CMS: daftar website, detail website, akun Admin, penugasan, audit.
- [ ] Seed data staging: 2 website, 2 Admin, 1 Superuser, konten contoh.
- [ ] Uji otomatis isolasi tenant dan matriks otorisasi.

**Deliverable**

- Superuser dapat membuat Website A dan B, membuat Admin A, dan menugaskan Admin A hanya ke A.
- Admin A dapat membuka A; seluruh akses ke B ditolak 404.
- Percobaan penugasan Admin A ke B ditolak 409.
- Audit log mencatat seluruh aksi di atas.

**Exit criteria**

- Seluruh skenario PRD §15.2 lulus otomatis di CI.
- Tidak ada endpoint tenant yang dapat diakses tanpa `TenantScope`.
- Admin tidak dapat membuat website, menugaskan Admin, atau mengubah role.
- Superuser dapat mengakses A dan B tanpa penugasan Admin.
- Audit log tidak memuat password/token/secret.

**Dependensi:** M0.

---

### M2 — CMS Konten

**Tujuan:** seluruh konten dan media dapat dikelola melalui CMS dengan section tetap.

**Pekerjaan**

- [x] Editor section generik berbasis registry: Hero, About, Vision & Mission, Leadership, Statistics, Gallery, Activities, News, Branches, Contact, Footer.
- [x] Simpan draft, pratinjau, publish, discard draft untuk section.
- [x] Struktur organisasi: CRUD + urutan.
- [x] Statistik: item label/nilai/urutan di dalam SEC-05.
- [x] Berita: CRUD, slug unik per website, kategori, cover, publish, archive, restore, soft delete.
- [x] Kegiatan: CRUD, tanggal, lokasi, cover, publish, archive, restore.
- [x] Galeri: CRUD galeri, item foto, alt text, urutan, publish.
- [x] Cabang: CRUD, wilayah, gambar, kontak publik, publish.
- [x] Kontak dan tautan sosial di SEC-10; footer merujuk data yang sama.
- [x] Media library: daftar, filter, unggah, ganti, hapus dengan pemeriksaan referensi.
- [x] Editor tema per website (Superuser): warna, tipografi, aset, layout; validasi kontras dan font allowlist.
- [x] Pratinjau terautentikasi yang merender komponen publik dengan data draft.
- [x] Peringatan perubahan belum tersimpan; konfirmasi hapus/publish.
- [x] Tiptap editor dengan allowlist format dan sanitasi HTML backend.
- [x] Pencarian/filter dasar berita, kegiatan, galeri, cabang, dan tabel CMS (D-17).
- [x] Audit log menampilkan diff `before/after` hanya untuk Superuser (D-18).
- [x] Audit log untuk seluruh create/update/publish/archive/delete.
- [x] Uji validasi section, slug, media, dan draft leakage.

**Catatan implementasi M2**

- Unit test `packages/shared` mencakup skema section, skema konten/tema, dan helper slug (19 test).
- Smoke API membuktikan: draft section tidak bocor ke publik, draft berita tidak muncul di daftar publik, media yang masih dipakai ditolak 409, slug lama menghasilkan 301, dan route create/delete/reorder section tidak tersedia (404).
- Penyimpanan media memakai driver filesystem lokal (`storage/media`, disajikan di `/media`) untuk development. Adapter S3/R2 disiapkan sebagai pekerjaan M4; antarmuka `storage` sudah dipisahkan.
- Cookie sesi tetap `Path=/api/bff` sesuai dokumen keamanan. Guard CMS dilakukan di client melalui `/auth/me` + redirect ke login, bukan middleware cookie.
- Tema default memakai identitas maroon–gold dengan Poppins/Amiri; kontras minimum 4.5:1 divalidasi di server.

**Deliverable**

- Admin dapat mengelola seluruh konten website tugasnya tanpa developer.
- Superuser dapat mengelola konten dan tema website mana pun.
- Pratinjau menampilkan draft; publik tidak.
- Media yang masih dipakai tidak dapat dihapus tanpa penanganan referensi.

**Exit criteria**

- ADM-01…ADM-15 terpenuhi (ADM-13/14 termasuk).
- MEDIA-01…MEDIA-07 terpenuhi.
- AUD-02…AUD-06 terpenuhi.
- Uji menolak create/delete/reorder section melalui API.
- Tidak ada jalur UI Admin untuk mengubah tema/domain/konfigurasi platform.
- Validasi kontras tema mencegah kombinasi teks yang tidak terbaca.

**Dependensi:** M1.

---

### M3 — Website Publik

**Tujuan:** pengunjung dapat mengakses seluruh halaman publik dari data CMS.

**Pekerjaan**

- [x] API publik: website, home, berita, kegiatan, galeri, cabang, sitemap.
- [x] Resolusi host: subdomain, domain kustom, fallback slug untuk staging.
- [x] Halaman beranda dengan section sesuai urutan sistem.
- [x] Halaman berita + detail, kegiatan + detail, galeri + lightbox, cabang + detail, kontak.
- [x] Navigasi publik dan footer dari data CMS.
- [x] Tema per website diterapkan melalui CSS variables.
- [x] SEO: title, description, canonical, Open Graph, sitemap, robots.
- [x] Aksesibilitas: keyboard, fokus, alt text, heading, kontras, reduced motion.
- [x] Responsif 360 px hingga desktop.
- [x] Optimasi gambar: varian WebP/AVIF, lazy loading, dimensi eksplisit.
- [x] Caching: ISR/cache tag, invalidasi setelah publish.
- [x] Empty state untuk section tanpa konten.
- [x] Halaman/endpoint daftar publik mendukung filter dasar dan `q` pada berita/kegiatan/cabang/galeri (D-17). Pencarian global seluruh konten publik bukan prioritas.
- [x] Uji kebocoran draft dan website nonaktif.

**Catatan implementasi M3**

- Resolusi host di `GET /public/resolve?host=`: domain terverifikasi → subdomain → fallback `PUBLIC_DEFAULT_SLUG`. Query `?website=slug` mengizinkan preview staging dan menghasilkan 404 bila slug tidak aktif.
- Halaman `/profil` (Filosofi Lambang) **didesain ulang menyerupai poster asli** `Filosofi Lambang Angkatan.png`: pita marun atas/bawah, logo `logo-transparan.png` besar, latar kertas robek + grid pink, 9 elemen dalam grid 3×3 dengan ikon aslinya, dan tipografi serif marun. 39 PNG ekstraksi dikonversi ke WebP (`public/brand/philosophy/`); aset utama (`logo-transparan.png`, `Lambang Marhalah.jpg`, poster, banner) juga disimpan sebagai WebP di `public/brand/`.
- Ikon elemen dipetakan otomatis ke judul CMS (`iconForTitle`) agar pasangan ikon–teks tidak tertukar meski urutan `about.values` berubah. Teks tetap HTML (SEO, aksesibilitas, diedit via CMS).
- Strip "Elemen Lambang" di beranda memakai gaya poster yang sama (tanpa kartu generik), menaut ke `/profil`.
- Dark mode halaman filosofi memakai latar kertas gelap `#1c1614` dengan teks salmon/emas agar tetap terbaca.
- Beranda diselaraskan dengan pola ppwalisongo.id tetapi berisi Respectable Generation: hero (logo besar, Arab Amiri emas, judul serif "RESPECTABLE GENERATION"), "Sekilas Respectable Generation", "Respectable Generation dalam Angka", 3 kutipan pimpinan (KH. Heru Saiful Anwar, KH. Moh. Ihsan, KH. Moh. Tholhah), "Cabang HKPW" (Sumatera Selatan, Malang, Mesir, Jakarta, Ponorogo, Yogyakarta), dan "Berita Respectable". Field baru: `hero.arabicHeadline` dan `statistics.quotes` (array 3 kutipan), keduanya dapat diedit Admin lewat Section editor. Strip "Elemen Lambang" ditampilkan pada beranda; kartu 9 nilai dihapus dari About karena duplikat strip tersebut.
- Berita demo memakai 5 foto kegiatan asli dari `bahan/` (PON, ziarah Gontor, manasik haji, pelantikan HKPW, mukim Al-Qur'an). Seed mengunggahnya lewat `mediaService.upload()` menjadi Media record dengan variant WebP/AVIF `thumb/card/hero`, lalu menautkannya sebagai `coverMediaId`. Admin dapat mengganti cover lewat Media library / form Berita.
- Judul hero memakai font **Playfair Display** (serif elegan, senada dengan poster asli) yang dimuat via `@fontsource/playfair-display`; eliminasi konflik spesifisitas CSS dengan aturan `.public-hero h1.hero-title`. Test e2e `critical-flow` memulihkan hero lewat UI CMS (bukan API langsung) agar revalidasi ISR ikut berjalan dan judul sementara "E2E Hero …" tidak tertinggal di cache publik.
- Beranda lanjutan: gambar cabang HKPW demo dari `bahan/` (field `imageMediaId` sudah ada di CMS Cabang); YouTube shortcut di field `statistics.videoUrl` dirender sebagai **facade thumbnail** (bukan iframe langsung, agar bebas pelanggaran a11y dari player eksternal) dengan tombol play + badge "Tonton di YouTube"; kartu berita 4 kolom dengan excerpt 4 baris + "Baca Selengkapnya" + tanggal, API home mengambil 8 berita; "Sekilas" memakai field `about.summaryHtml` dengan komponen klien `ExpandableAbout` (tombol "Baca selengkapnya" / "Tutup", `aria-expanded`). Field baru: `about.summaryHtml`, `statistics.videoUrl`.
- Navigasi publik: 5 menu (Beranda, Profil ▾, Informasi ▾, Cabang HKPW, Portal Santri ↗) dengan font "Playfair Display" bold. `NavDropdown` terbuka via **hover** + fokus keyboard + klik (sentuh), delay 150ms, tutup Escape. `NavSearch` (Lucide) membuka input inline dan mencari berita via `/berita?q=`. `MobileNav` hamburger ☰ untuk layar <900px dengan submenu accordion. Portal Santri tidak lagi pill emas, cukup panah `ArrowUpRight`. Dark mode dihapus dari publik: `ThemeToggle` hanya di CMS, script `layout.tsx` hanya menerapkan `dark` pada rute `/cms`, dan CSS `html.dark .public-site` dinetralisasi ke warna terang. Field `footer.navLinks` tetap mendukung `children` opsional yang diedit Admin lewat Section editor.
- Pemisahan konten: 7 kegiatan (ziarah Gontor, manasik haji, pelantikan HKPW, mukim, PON, kajian Ahad Legi, apresiasi santri) dipindah ke tabel `activities` dan ditampilkan di beranda sebagai "Kegiatan Angkatan" (kartu gaya berita 4 kolom). Berita kini 6 item bertema kabar santri/alumni (studi & kerja luar negeri, pernikahan, kelahiran, studi lanjut).
- Halaman koleksi `/berita`, `/kegiatan`, `/cabang`, `/galeri` memakai komponen kartu ringkas `news-grid` (4 kolom, gambar 4:3, excerpt 4 baris + "Baca Selengkapnya" + tanggal) — samakan dengan beranda agar lebih padat. Deskripsi panjang (dari `summary`/`descriptionHtml`, di-strip HTML) ditampilkan di kartu.
- Menu "Tentang ▾" ditambahkan ke navbar (6 menu total) dengan 3 halaman: `/tentang/pendiri-wakif`, `/tentang/pimpinan`, `/tentang/panuji`. Data memakai tabel `leadership_members` dengan kolom baru `group` (`pendiri`/`pimpinan`/`panuji`/null), difilter lewat `GET /public/websites/:slug/home?group=...`. Admin mengatur grup lewat field select "Grup Halaman" di CMS Struktur Organisasi. Komponen `LeadershipGroupPage` dipakai ulang; avatar inisial sebagai placeholder bila foto kosong. Sitemap menyertakan 3 rute baru. Panuji VI = demo salinan Pimpinan.
- Navbar publik ditengahkan (brand kiri, nav tengah, spacer kanan). Hover tidak lagi mengubah latar kemerahan; semua item (termasuk dropdown & item dropdown) memakai **underline emas** dengan `::after`/`text-decoration-color` tanpa background.
- Slug lama pada detail publik menghasilkan 301 dari API; Next meneruskannya sebagai redirect 307 ke rute slug baru.
- `revalidateTag` dipanggil dari `/api/bff/revalidate` setelah aksi CMS yang mengubah data publik (publish, ubah konten terbit, tema, item galeri, urutan). Tag memakai slug website agar sesuai dengan `fetch` tag pada halaman publik.
- Gambar dihasilkan dalam WebP + AVIF (varian `thumb`, `card`, `hero`) dan dirender memakai `<picture>` dengan fallback WebP.
- Uji draft leakage dan website nonaktif dilakukan pada M2/M3 melalui smoke API: draft tidak muncul di endpoint publik dan website nonaktif/arsip ditolak oleh `getActiveWebsiteBySlug`.
- Filter daftar kegiatan publik menerima `from`/`to` (tanggal `YYYY-MM-DD`) selain `q`; batas hari dinormalisasi ke UTC agar tidak tergantung timezone server.

**Deliverable**

- Website publik lengkap, responsif, dan SEO dasar.
- Perubahan konten terbit muncul setelah invalidasi cache.
- Website nonaktif/arsip menghasilkan 404.
- Domain kustom menampilkan website yang benar.

**Exit criteria**

- PUB-01…PUB-13 terpenuhi.
- LCP di bawah 2,5 detik pada kondisi uji yang disepakati.
- Tidak ada overflow horizontal pada 360 px.
- Lighthouse accessibility ≥ 90 pada halaman utama (target awal).
- Tidak ada konten draft/arsip di respons publik.

**Dependensi:** M2 (dapat dimulai paralel setelah M1 untuk shell dan komponen).

---

### M4 — Hardening dan Rilis

**Tujuan:** kesiapan produksi, keamanan, dan operasional.

**Pekerjaan**

**Progres hardening awal**

- [x] Header keamanan API: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, CSP `frame-ancestors 'none'`, HSTS di produksi.
- [x] CORS allowlist berbasis `CORS_ORIGINS`.
- [x] CSRF pada BFF: SameSite cookie, pemeriksaan `Origin`, dan header `X-CSRF: 1` untuk mutasi.
- [x] Rate limit in-memory untuk login/refresh (100/200 permintaan per menit per IP).
- [x] Unit test validasi section/konten/tema dan helper slug; smoke authz/tenant/XSS/slug/media sepanjang M1–M3.
- [x] Uji otomatis matriks otorisasi dan isolasi tenant (19 test): cross-tenant ditolak 403, Admin tanpa websiteId ditolak, Superuser lintas website diizinkan, dan scope platform tanpa websiteId ditolak oleh `requireWebsiteAccess`.
- [x] Playwright E2E (7 test): alur kritis CMS→publik, redirect slug, authz/tenant, sanitasi XSS + upload, axe a11y, performa, dan guard retensi.
- [x] Restore drill terverifikasi: backup → restore ke DB bersih → count identik → health/login/publik/media OK, 0,7 detik. Catatan lengkap di `docs/RUNBOOK.md` §4.4.
- [x] Skrip backup/restore PostgreSQL dengan retensi 7 harian / 4 mingguan / 12 bulanan (`infra/scripts/backup.sh`, `restore.sh`) serta runbook operasional `docs/RUNBOOK.md` (health check, backup, restore drill, rollback, respons insiden).

**Tersisa**

- [x] E2E alur kritis: login, kelola website, tugaskan Admin, kelola konten, publish, lihat publik (Playwright).
- [x] E2E redirect slug: ubah slug, buka slug lama, pastikan 301 ke slug baru dan tidak ada loop (D-15).
- [x] Uji keamanan: authz matrix, tenant matrix, XSS rich text, upload berbahaya, rate limit, CSRF.
- [x] Uji performa dasar: LCP, CLS, navigation timing, p95 latency, dan payload endpoint publik. Baseline lokal: LCP 48 ms, CLS 0, API p95 26 ms, payload 6,9 KB, interaksi navigasi 95 ms.
- [x] Uji otomatis aksesibilitas dengan axe-core pada halaman publik dan login (manual keyboard masih tersisa).
- [x] Invalidasi cache langsung via `revalidateTag(tag, { expire: 0 })` agar hasil publish tampil segera di publik.
- [ ] Penjadwalan backup otomatis, enkripsi storage backup, dan eksekusi restore drill terukur (RTO 4 jam) di staging/production.
- [x] Hard delete terkontrol + pembersihan media orphan: endpoint Superuser `preview` dan `hard-delete`, ambang minimal 90 hari, konfirmasi `HAPUS PERMANEN`, cleanup file utama + varian WebP/AVIF, dan audit `retention.hard_delete`. Audit 24 bulan tidak dihapus.
- [x] Monitoring: endpoint `/health/metrics` (Prometheus) untuk request count, error 5xx, latency p95, login gagal/sukses, refresh reuse, uptime, dan memori. Panduan alarm di `RUNBOOK.md` §7.1.
- [x] Admin guide singkat untuk Superuser dan Admin (`docs/ADMIN_GUIDE.md`).
- [~] Deployment production dengan domain resmi: migrasi SQL initial + `Dockerfile.api`/`Dockerfile.web` + `infra/docker/compose.prod.example.yml` + `docs/DEPLOYMENT.md` sudah disiapkan dan divalidasi (migration 20 tabel/5 enum/79 index, compose config valid). Eksekusi final menunggu domain, sertifikat, secret manager, dan Docker daemon/host produksi.

**Exit criteria**

- Definisi Selesai PRD §15.4 terpenuhi.
- Restore backup berhasil dalam RTO yang disepakati.
- Tidak ada temuan kritis pada uji keamanan.
- Smoke test production lulus.
- Backup dan konfigurasi deployment tersedia.

**Dependensi:** M3.

---

## 10. Workstream lintas tahap

### 10.1 Keamanan

- Argon2id (atau bcrypt bila Argon2id tidak tersedia di runtime) dengan parameter terdokumentasi.
- Access token JWT pendek; refresh opaque di-hash; rotasi + reuse detection.
- Cookie `httpOnly`, `Secure`, `SameSite=Lax`; `Path=/api/bff`; host-only pada host CMS.
- CSRF: SameSite + pemeriksaan `Origin` + header `X-CSRF: 1` pada request mutasi BFF.
- Rate limit login, refresh, upload, dan endpoint publik.
- Validasi input Zod di backend; sanitasi HTML rich text Tiptap dengan allowlist tag/atribut; CSP.
- Validasi upload: MIME, magic byte, ekstensi, ukuran, dimensi, nama file.
- CORS allowlist; API tidak terbuka untuk origin sembarang.
- Header keamanan: HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`.
- Audit log append-only; redaksi field sensitif.
- Dependency audit dan pembaruan berkala.

### 10.2 Pengujian

| Lapis | Alat | Cakupan |
|---|---|---|
| Unit | Vitest | Service, validator, registry section, util |
| Integrasi API | Vitest + Supertest + PostgreSQL test container | Repository, transaksi, constraint |
| Isolasi tenant | Vitest | Matriks Admin A/B, body manipulation, Superuser |
| Otorisasi | Vitest | Setiap route group dan role |
| Frontend | Testing Library + MSW | Form, state, error mapping |
| E2E | Playwright | Alur kritis dan regresi |
| Aksesibilitas | axe-core | Halaman publik dan form CMS |
| Kontrak | Zod/OpenAPI | DTO dan dokumentasi |

Gate wajib: uji isolasi tenant dan authz tidak boleh di-skip.

### 10.3 Performa

- Pagination server-side untuk seluruh daftar.
- `select` Prisma eksplisit; hindari N+1.
- Cache publik dengan tag per website; invalidasi setelah publish.
- Varian gambar dihasilkan saat upload; bukan saat request.
- Budget awal: LCP < 2,5 s, CLS < 0,1, INP < 200 ms pada perangkat uji.
- Dashboard memuat ringkasan, bukan seluruh data.

### 10.4 Aksesibilitas

- Fokus terlihat, urutan tab logis, skip link.
- Dialog/lightbox mengelola fokus dan Escape.
- Alt text wajib untuk gambar informatif; dekoratif memakai alt kosong.
- Kontras teks minimal WCAG AA; tema divalidasi sebelum disimpan.
- `prefers-reduced-motion` dihormati.
- Heading hierarkis; label form eksplisit.

### 10.5 Observabilitas

- Structured log JSON dengan `requestId`, `userId`, `websiteId`, `route`, `status`, `duration`.
- Jangan log token, password, cookie, atau body sensitif.
- Health endpoint `/health` (liveness) dan `/health/ready` (DB + storage).
- Metrik: error rate, latency p95, login failure, upload failure, storage usage.
- Alert awal: error 5xx > 1% selama 5 menit; login failure spike; storage > 80%.

### 10.6 Backup dan pemulihan

- Backup harian otomatis, disimpan terpisah dari server utama.
- Retensi awal: 7 harian, 4 mingguan, 12 bulanan (**PROPOSED**).
- Restore drill minimal sekali sebelum rilis dan berkala setelahnya.
- Backup mencakup database; object storage mengikuti kebijakan versioning/lifecycle R2.
- Dokumentasi restore harus dapat dijalankan tanpa developer asli.

### 10.7 Dokumentasi

- `docs/` berisi PRD dan empat dokumen ini.
- `openapi/openapi.yaml` diperbarui setiap perubahan kontrak.
- Runbook deployment, rollback, backup, restore, insiden, TLS, dan multi-instance BFF didokumentasikan.
- Admin guide singkat untuk Superuser dan Admin.
- ADR untuk keputusan arsitektur yang berubah.

### 10.8 Domain, TLS, dan CDN (Disetujui D-14, D-16)

| Item | Keputusan awal | Variasi yang boleh diputuskan |
|---|---|---|
| Host website | Subdomain milik Respectable Generation | Domain kustom sesuai kebutuhan |
| TLS/HTTPS | Wildcard TLS untuk subdomain wajib | Opsisional verifikasi domain kustom |
| Kustom domain | Tidak didukung awal; **opsional** | Jika diminta, gunakan Cloudflare for SaaS |
| CDN media | Domain utama Respectable Generation (mengambil konten publik) | Domain terpisah per website tidak disetujui awal |
| BFF | Satu instance di v1 | Multi-instance perlu shared lock/Redis atau sticky session |

Konsekuensi yang harus diketahui:

- Cloudflare for SaaS membutuhkan langganan; biaya, batas paket, ketergantungan vendor, proses verifikasi hostname, dan fallback subdomain harus dilakukan sebelum aktif.
- v1 tidak memerlukan perubahan berisiko besar pada situs utama, sehingga satu instance BFF dan wildcard TLS satu jalur deployment.

---

## 11. CI/CD

### Pull request

1. Install dependency (cache).
2. Lint + format check.
3. Typecheck seluruh paket.
4. Unit test.
5. Build web + api.
6. Integrasi API dengan PostgreSQL service.
7. Uji isolasi tenant + authz.
8. OpenAPI diff (gagal jika kontrak berubah tanpa artefak).
9. E2E smoke pada preview/staging bila tersedia.

### Main branch

1. Build image API dan web.
2. Migrasi staging (dry run + backup).
3. Deploy staging.
4. Smoke test + E2E.
5. Persetujuan manual untuk production.
6. Backup production.
7. Migrasi production.
8. Deploy API lalu web.
9. Health check dan smoke test.
10. Rollback otomatis bila health check gagal.

### Aturan rilis

- Migrasi forward-only; tidak ada edit migrasi yang sudah diterapkan.
- Perubahan breaking API memerlukan versi baru.
- Feature flag hanya untuk kebutuhan rilis, bukan untuk fitur di luar scope.
- Tidak ada deploy production pada hari Jumat tanpa persetujuan.

---

## 12. Definition of Done (ringkasan PRD §15.4)

Sebuah fitur selesai jika:

- [ ] Kebutuhan fungsional dan kriteria penerimaan terpenuhi.
- [ ] Validasi frontend dan backend tersedia.
- [ ] Matriks hak akses diuji, termasuk cross-tenant.
- [ ] Audit log berjalan untuk aksi penting.
- [ ] Tampilan responsif 360 px+ dan aksesibel.
- [ ] Tidak ada error kritis.
- [ ] Dokumentasi API diperbarui.
- [ ] Code review selesai.
- [ ] Backup dan konfigurasi deployment tersedia untuk rilis produksi.
- [ ] Tidak menambah fitur di luar PRD tanpa persetujuan.

---

## 13. Risk register

| ID | Risiko | Dampak | Kemungkinan | Mitigasi |
|---|---|---|---|---|
| R-01 | Filter `website_id` terlewat | Kebocoran lintas tenant | Sedang | `TenantScope` wajib, uji matriks, code review, opsi RLS |
| R-02 | Refresh race antar-tab | Sesi ter-logout acak | Tinggi | Single-flight BFF, rotasi atomik DB, reuse detection, satu instance v1 |
| R-03 | Draft bocor ke publik | Konten belum siap terlihat | Sedang | Pemisahan data, preview terautentikasi, uji endpoint publik |
| R-04 | XSS rich text | Kompromi sesi CMS | Sedang | Sanitasi server-side, allowlist Tiptap, CSP, larangan HTML/script sembarang |
| R-05 | Media orphan/terhapus saat dipakai | Gambar rusak | Sedang | `media_references`, blokir hapus, soft delete |
| R-06 | Domain kustom + TLS gagal | Website tidak dapat diakses | Sedang | Subdomain prioritas; Cloudflare for SaaS kandidat utama; verifikasi domain; fallback subdomain |
| R-07 | Tanpa Redis | Rate limit/cache tidak konsisten multi-instance | Sedang | Satu instance BFF v1; DB-backed login lockout; strategi multi-instance didokumentasikan |
| R-08 | Backup tidak pernah diuji restore | Kehilangan data | Rendah–sedang | Restore drill wajib di M4; RPO 24 jam; RTO 4 jam |
| R-09 | Tema penuh merusak keterbacaan/brand | A11y dan identitas maroon–emas melemah | Tinggi | Validasi kontras, font allowlist, default maroon–emas, persetujuan Superuser |
| R-10 | Slug berubah | Tautan mati, konflik slug, loop redirect | Sedang | Redirect 301, tabel riwayat slug, larangan reuse alamat redirect, validasi anti-loop, 409 saat restore |
| R-11 | Satu Admin satu website | Fleksibilitas organisasi terbatas | Rendah | Constraint jelas; perubahan kebijakan via migrasi |
| R-12 | Audit log membengkak | Biaya storage/query | Rendah–sedang | Index, retensi 24 bulan, partisi bila perlu |
| R-13 | Tidak ada email | Reset password manual | Rendah | Token sekali pakai yang ditampilkan Superuser |
| R-14 | Section registry dan DB tidak sinkron | Data tidak tervalidasi | Rendah | Migrasi + seed + uji registry |

---

## 14. Keputusan terbuka dan konsekuensi

| Topik | Status | Konsekuensi / tindakan |
|---|---|---|
| P-06 Statistik JSON | PROPOSED | Validasi Zod; pindah ke tabel bila kebutuhan audit item bertambah |
| P-07 Navigasi | PROPOSED | `navigation_items` reserved; jangan ekspos ke CMS v1 |
| P-08 Reset password | PROPOSED | Token sekali pakai oleh Superuser; wajib dikonfirmasi |
| P-10 RLS PostgreSQL | PROPOSED | Pertahanan berlapis fase 2; tidak menggantikan `TenantScope` |
| P-14 Kategori berita | PROPOSED | Teks terkontrol v1; tabel kategori bila konsistensi dibutuhkan |
| Cloudflare for SaaS | Kandidat utama (D-14) | Biaya, batas paket, ketergantungan vendor, proses verifikasi domain, fallback subdomain wajib |
| Backup terpisah | Disetujui (D-12) | Biaya storage/operasi; enkripsi; restore drill; runbook RPO 24 jam / RTO 4 jam |
| Satu instance BFF | Disetujui (D-16) | Batas throughput; migrasi ke multi-instance perlu shared refresh lock/Redis atau sticky session |

Keputusan teknis mayor sudah disetujui (D-01…D-18). Item PROPOSED di atas tidak boleh dianggap final tanpa konfirmasi.

---

## 15. Persetujuan

Rencana ini siap dieksekusi setelah:

- [ ] Pemilik produk menyetujui keputusan D-01…D-18 dan item PROPOSED P-06, P-07, P-08, P-10, P-14.
- [ ] Konsekuensi biaya/layanan Cloudflare for SaaS dan backup terpisah dikonfirmasi.
- [ ] Dokumen `DATABASE_DESIGN.md`, `API_DESIGN.md`, dan `PROJECT_STRUCTURE.md` disetujui.
- [ ] Implementasi dimulai (M0) dengan dokumen ini sebagai acuan.

**Catatan:** dokumen ini adalah draf untuk persetujuan. Belum ada kode implementasi yang dibuat. Setelah disetujui, dokumen ini menjadi acuan pelaksanaan M0–M4.
