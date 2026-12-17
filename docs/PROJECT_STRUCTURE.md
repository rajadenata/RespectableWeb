# PROJECT STRUCTURE — RESPECTABLE GENERATION

| Field | Detail |
|---|---|
| Repositori | Monorepo pnpm + Turborepo |
| Aplikasi | `apps/web` (Next.js), `apps/api` (Express) |
| Paket bersama | `packages/shared`, `packages/ui`, `packages/config` |
| Versi dokumen | 1.1 (keputusan teknis terintegrasi) |
| Tanggal | 21 November 2026 |
| Status | **DRAFT — menunggu persetujuan akhir** |

> Struktur ini mengikuti pola pemisahan layer pada referensi Markaz (app → features → shared, server → shared), tetapi fitur dan model datanya khusus Respectable Generation.

---

## 1. Prinsip struktur

1. **Satu monorepo, dua aplikasi.** Frontend dan backend berbagi kontrak, tetapi tidak berbagi runtime.
2. **Kontrak di `packages/shared`.** Zod, tipe DTO, registry section, dan kode error menjadi sumber tunggal.
3. **Frontend tidak mengakses database.** Semua data melalui API/BFF.
4. **Backend tidak mengimpor kode frontend.** Tidak ada dependensi melingkar.
5. **Section adalah registry kode**, bukan komponen dinamis bebas.
6. **Batas modul ditegakkan ESLint**, bukan hanya konvensi.
7. **Tidak ada token di client storage.** Token hanya di cookie `httpOnly` melalui BFF.
8. **Tidak ada `website_id` di body/query** sebagai bukti akses.

---

## 2. Struktur tingkat atas

```text
respectable-generation/
├─ apps/
│  ├─ web/                       # Next.js: public site + CMS + BFF
│  └─ api/                       # Express REST API
├─ packages/
│  ├─ shared/                    # Zod, DTO, registry section, error code
│  ├─ ui/                        # Design system
│  └─ config/                    # tsconfig, eslint, prettier, tailwind
├─ infra/
│  ├─ docker/                    # Dockerfile web/api, compose lokal
│  ├─ nginx/                     # Konfigurasi reverse proxy
│  ├─ scripts/                   # Backup, restore, cleanup, seed
│  └─ cloudflare/                # Catatan R2/domain/TLS
├─ openapi/
│  └─ openapi.yaml               # Artefak generated
├─ docs/
│  ├─ PRD_Respectable_Generation_v2.md
│  ├─ IMPLEMENTATION_PLAN.md
│  ├─ DATABASE_DESIGN.md
│  ├─ API_DESIGN.md
│  ├─ PROJECT_STRUCTURE.md
│  └─ adr/                       # Architecture Decision Records
├─ .github/workflows/            # CI/CD
├─ package.json
├─ pnpm-workspace.yaml
├─ turbo.json
├─ .env.example
└─ README.md
```

---

## 3. `apps/web` — Next.js

### 3.1 Tanggung jawab

- Merender website publik.
- Menyediakan UI CMS Admin dan Superuser.
- Menyediakan BFF untuk sesi, cookie, dan proxy request.
- Menyediakan halaman pratinjau draft.
- Tidak menjadi satu-satunya tempat validasi otorisasi.

### 3.2 Struktur

```text
apps/web/
├─ src/
│  ├─ app/
│  │  ├─ (public)/
│  │  │  ├─ layout.tsx
│  │  │  ├─ page.tsx                    # beranda
│  │  │  ├─ profil/page.tsx
│  │  │  ├─ berita/page.tsx
│  │  │  ├─ berita/[slug]/page.tsx
│  │  │  ├─ kegiatan/page.tsx
│  │  │  ├─ kegiatan/[slug]/page.tsx
│  │  │  ├─ galeri/page.tsx
│  │  │  ├─ galeri/[slug]/page.tsx
│  │  │  ├─ cabang/page.tsx
│  │  │  ├─ cabang/[slug]/page.tsx
│  │  │  ├─ kontak/page.tsx
│  │  │  ├─ sitemap.ts
│  │  │  ├─ robots.ts
│  │  │  └─ not-found.tsx
│  │  ├─ (cms)/
│  │  │  ├─ layout.tsx
│  │  │  ├─ login/page.tsx
│  │  │  ├─ reset-password/page.tsx
│  │  │  └─ cms/
│  │  │     ├─ page.tsx                 # dashboard sesuai role
│  │  │     ├─ websites/
│  │  │     │  ├─ page.tsx
│  │  │     │  └─ [websiteId]/
│  │  │     │     ├─ page.tsx
│  │  │     │     ├─ sections/[sectionKey]/page.tsx
│  │  │     │     ├─ news/...
│  │  │     │     ├─ activities/...
│  │  │     │     ├─ galleries/...
│  │  │     │     ├─ branches/...
│  │  │     │     ├─ leadership/...
│  │  │     │     ├─ media/...
│  │  │     │     ├─ activity-logs/...
│  │  │     │     └─ settings/...
│  │  │     ├─ users/...
│  │  │     ├─ audit-logs/...
│  │  │     └─ platform-settings/...
│  │  ├─ preview/[websiteId]/...         # pratinjau draft, noindex
│  │  ├─ api/bff/
│  │  │  ├─ auth/login/route.ts
│  │  │  ├─ auth/logout/route.ts
│  │  │  ├─ auth/refresh/route.ts
│  │  │  └─ proxy/[...path]/route.ts
│  │  ├─ layout.tsx
│  │  └─ globals.css
│  ├─ features/
│  │  ├─ auth/
│  │  ├─ public-site/
│  │  ├─ cms-sections/
│  │  ├─ news/
│  │  ├─ activities/
│  │  ├─ galleries/
│  │  ├─ branches/
│  │  ├─ leadership/
│  │  ├─ media/
│  │  ├─ websites/
│  │  ├─ users/
│  │  ├─ audit-logs/
│  │  ├─ platform-settings/
│  │  └─ theme/
│  ├─ server/
│  │  ├─ session.ts                    # baca/tulis cookie
│  │  ├─ backend.ts                    # fetch ke API + refresh single-flight
│  │  ├─ host.ts                       # resolusi host → website/CMS
│  │  └─ revalidate.ts                 # invalidasi cache tag
│  ├─ shared/
│  │  ├─ api-client.ts
│  │  ├─ hooks/
│  │  └─ utils/
│  └─ styles/
├─ e2e/
├─ middleware.ts
├─ next.config.ts
└─ package.json
```

### 3.3 Aturan dependensi frontend

```text
app → features → shared
server → shared
shared → packages/*
```

- `app` hanya berisi route, layout, metadata, dan komposisi tipis.
- `features` berisi komponen, hook, form, dan logika UI per domain.
- `server` hanya dipakai server-side; tidak boleh diimpor komponen client.
- `shared` tidak boleh mengimpor `app`, `features`, atau `server`.
- `packages/ui` tidak boleh melakukan fetch atau mengetahui domain.
- Tidak ada `fetch` langsung di komponen; gunakan API client/hook.
- Feature lain diimpor melalui `features/<nama>/index.ts`, bukan path internal.

### 3.4 Template feature

```text
features/news/
├─ api/
│  ├─ news.queries.ts
│  └─ news.mutations.ts
├─ components/
│  ├─ news-table.tsx
│  ├─ news-form.tsx
│  └─ news-status-badge.tsx
├─ lib/
│  └─ format.ts
├─ schemas/
│  └─ index.ts              # re-export dari packages/shared
└─ index.ts
```

### 3.5 Host routing

| Host | Perilaku |
|---|---|
| `example.com`, `*.example.com`, domain kustom | Website publik; resolusi host → `website_id` |
| `cms.example.com` | CMS; rewrite ke route `/cms`; cookie sesi host-only |
| `api.example.com` | Express API; tidak dilayani Next.js |
| `localhost:3000` | Development publik dengan fallback `/w/:slug` |
| `cms.localhost:3000` | Development CMS |

Contoh host di atas bukan domain final; domain resmi ditetapkan pemilik produk dan dikonfigurasi melalui environment.

`middleware.ts`:

1. Tentukan tipe host dari env dan `Host` header.
2. Host CMS: rewrite ke `/cms` dan cek keberadaan cookie sesi (validasi penuh di server layout/BFF).
3. Host publik: panggil `/public/resolve?host=` dengan cache singkat; set header internal `x-website-slug`.
4. Host tidak dikenal → 404.
5. Jangan mempercayai header `x-website-*` dari klien; hapus/overwrite.

### 3.6 BFF

| Route | Fungsi |
|---|---|
| `POST /api/bff/auth/login` | Teruskan kredensial, set cookie, kembalikan user tanpa token |
| `POST /api/bff/auth/logout` | Cabut refresh family, hapus cookie |
| `POST /api/bff/auth/refresh` | Rotasi token; single-flight |
| `GET/POST/PATCH/PUT/DELETE /api/bff/proxy/[...path]` | Proxy ke API dengan Bearer, refresh otomatis sekali |

Aturan:

- Method allowlist; path allowlist per role tidak diperlukan karena API tetap memvalidasi.
- Upload diteruskan sebagai stream/multipart, bukan di-buffer penuh.
- Respons file/HTML diteruskan apa adanya.
- Error API diteruskan dengan envelope yang sama.
- Tidak ada endpoint BFF yang mengembalikan access/refresh token ke browser.
- Cookie `rg_at`/`rg_rt`: `httpOnly`, `Secure` di staging/prod, `SameSite=Lax`, `Path=/api/bff`, host-only CMS.

---

## 4. `apps/api` — Express

### 4.1 Struktur

```text
apps/api/
├─ src/
│  ├─ modules/
│  │  ├─ auth/
│  │  ├─ users/
│  │  ├─ websites/
│  │  ├─ domains/
│  │  ├─ website-admins/
│  │  ├─ website-settings/
│  │  ├─ cms-sections/
│  │  ├─ news/
│  │  ├─ activities/
│  │  ├─ galleries/
│  │  ├─ branches/
│  │  ├─ leadership/
│  │  ├─ media/
│  │  ├─ audit-logs/
│  │  ├─ platform-settings/
│  │  └─ public/
│  ├─ middleware/
│  │  ├─ authenticate.ts
│  │  ├─ resolve-tenant.ts
│  │  ├─ authorize.ts
│  │  ├─ validate.ts
│  │  ├─ rate-limit.ts
│  │  ├─ request-id.ts
│  │  └─ error-handler.ts
│  ├─ common/
│  │  ├─ database/             # Prisma client, transaction helper
│  │  ├─ storage/              # R2/S3 adapter, sharp pipeline
│  │  ├─ errors/               # AppError, kode error
│  │  ├─ logger/
│  │  ├─ audit/                # audit writer + sanitizer
│  │  └─ config/               # env tervalidasi
│  ├─ routes/
│  │  └─ index.ts
│  ├─ app.ts
│  └─ server.ts
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
└─ tests/
   ├─ integration/
   ├─ tenant-isolation/
   ├─ authz/
   └─ fixtures/
```

### 4.2 Template modul

```text
modules/news/
├─ news.routes.ts
├─ news.controller.ts
├─ news.service.ts
├─ news.repository.ts
├─ news.schemas.ts
├─ news.mapper.ts
├─ news.types.ts
└─ __tests__/
   ├─ news.service.test.ts
   └─ news.repository.test.ts
```

Aturan layer:

```text
Route → authenticate → resolveTenant → authorize → validate
      → Controller → Service → Repository → Prisma/Storage
```

- **Controller:** parsing request, memanggil service, memetakan respons. Tidak ada logika bisnis.
- **Service:** aturan bisnis, transaksi, audit, validasi lintas entitas.
- **Repository:** query Prisma dan filter tenant. Tidak boleh dipanggil langsung dari controller.
- **Mapper:** bentuk DTO; jangan mengekspos model Prisma mentah.
- **Schemas:** Zod request/response; sumber OpenAPI.
- **Audit:** dipanggil service setelah perubahan berhasil, dalam transaksi bila memungkinkan.

### 4.3 Middleware

| Middleware | Tanggung jawab |
|---|---|
| `authenticate` | Verifikasi Bearer, status user, role dari token |
| `resolveTenant` | Ambil `websiteId` dari path; validasi assignment/role; buat `TenantScope` |
| `authorize` | Policy role + aksi (`content.manage`, `website.manage`, dst.) |
| `validate` | Validasi Zod body/query/params |
| `rate-limit` | Batas login/refresh/upload/public |
| `request-id` | Buat/propagasikan `X-Request-Id` |
| `error-handler` | Envelope error konsisten, tanpa stack trace |

### 4.4 Aturan repository

- Setiap fungsi tenant menerima `TenantScope` sebagai argumen pertama/kedua.
- Tidak ada `findMany()` tanpa `where.websiteId` untuk data tenant.
- Superuser menggunakan `scope.kind === "platform"` dan tetap menulis `websiteId` sasaran.
- Query lintas website hanya di modul Superuser yang eksplisit (daftar website, audit global).
- Raw SQL harus menyertakan filter tenant dan melalui review.

---

## 5. `packages/shared`

```text
packages/shared/
├─ src/
│  ├─ sections/
│  │  ├─ registry.ts
│  │  ├─ types.ts
│  │  ├─ hero.ts
│  │  ├─ about.ts
│  │  ├─ vision-mission.ts
│  │  ├─ leadership.ts
│  │  ├─ statistics.ts
│  │  ├─ gallery.ts
│  │  ├─ activities.ts
│  │  ├─ news.ts
│  │  ├─ branches.ts
│  │  ├─ contact.ts
│  │  └─ footer.ts
│  ├─ dto/
│  │  ├─ auth.ts
│  │  ├─ website.ts
│  │  ├─ content.ts
│  │  ├─ media.ts
│  │  └─ common.ts
│  ├─ errors/
│  │  └─ codes.ts
│  ├─ constants/
│  │  ├─ roles.ts
│  │  ├─ statuses.ts
│  │  └─ limits.ts
│  └─ index.ts
├─ package.json
└─ tsconfig.json
```

### 5.1 Registry section

Setiap file section mengekspor:

```ts
export const heroSection = {
  key: "hero",
  code: "SEC-01",
  label: "Hero",
  sortOrder: 1,
  itemSource: null,
  schema: heroDataSchema,
  fields: [/* metadata untuk form CMS */],
} as const;
```

Kegunaan:

- API memvalidasi `data` section dengan `schema`.
- CMS membangun form dari `fields`.
- Frontend publik memakai tipe yang sama.
- Uji memastikan registry sinkron dengan enum/seed database.
- Tidak ada endpoint create/delete/reorder section.
- `packages/shared` juga berisi skema allowlist Tiptap dan sanitizer yang dipakai API. (catatan: implementasi sanitizer harus environment-agnostic; DOMPurify dipakai di runtime yang sesuai).

### 5.2 Batas paket

- `packages/shared` tidak boleh mengimpor React, Next.js, Express, Prisma, atau DOM API.
- `packages/ui` tidak boleh mengimpor `packages/shared` kecuali tipe presentasional.
- `packages/config` hanya konfigurasi tooling.

---

## 6. `packages/ui`

```text
packages/ui/
├─ src/
│  ├─ primitives/          # button, input, dialog, tabs, table, toast
│  ├─ patterns/            # page-header, empty-state, confirm-dialog
│  ├─ theme/
│  │  ├─ tokens.css
│  │  └─ theme-provider.tsx
│  └─ index.ts
└─ package.json
```

Aturan:

- Token warna/font dari CSS variables; tema per website diinjeksi server-side.
- Tidak ada data fetching.
- Aksesibilitas menjadi bagian definition of done komponen.
- Varian warna harus lolos kontras; komponen tidak menerima warna arbitrer dari CMS tanpa validasi.

---

## 7. Peta route frontend

### 7.1 Publik

| Route | Halaman |
|---|---|
| `/` | Beranda |
| `/profil` | Profil/About + visi & misi + struktur + statistik |
| `/berita` | Daftar berita |
| `/berita/[slug]` | Detail berita |
| `/kegiatan` | Daftar kegiatan |
| `/kegiatan/[slug]` | Detail kegiatan |
| `/galeri` | Daftar galeri |
| `/galeri/[slug]` | Detail galeri + lightbox |
| `/cabang` | Daftar cabang |
| `/cabang/[slug]` | Detail cabang |
| `/kontak` | Kontak + sosial + peta |
| `/sitemap.xml` | Sitemap |
| `/robots.txt` | Robots |

### 7.2 CMS

| Route | Halaman |
|---|---|
| `/login` | Login |
| `/reset-password` | Reset password dengan token |
| `/cms` | Dashboard sesuai role |
| `/cms/websites` | Daftar website |
| `/cms/websites/[id]` | Ringkasan website |
| `/cms/websites/[id]/sections/[key]` | Editor section |
| `/cms/websites/[id]/news` | Berita |
| `/cms/websites/[id]/activities` | Kegiatan |
| `/cms/websites/[id]/galleries` | Galeri |
| `/cms/websites/[id]/branches` | Cabang |
| `/cms/websites/[id]/leadership` | Struktur organisasi |
| `/cms/websites/[id]/media` | Media library |
| `/cms/websites/[id]/activity-logs` | Riwayat |
| `/cms/websites/[id]/settings` | Identitas/tema (read-only Admin) |
| `/cms/users` | Akun Admin (Superuser) |
| `/cms/audit-logs` | Audit global (Superuser) |
| `/cms/platform-settings` | Konfigurasi platform (Superuser) |
| `/preview/[websiteId]/...` | Pratinjau draft, `noindex` |

---

## 8. Environment variables

### 8.1 Web

| Variabel | Server/Client | Fungsi |
|---|---|---|
| `APP_PUBLIC_HOST` | Server | Host publik utama |
| `APP_CMS_HOST` | Server | Host CMS |
| `API_BASE_URL` | Server | Base URL API internal |
| `HOST_ROUTING` | Server | Aktifkan pemisahan host |
| `NEXT_PUBLIC_CDN_URL` | Client | Base URL media/CDN |
| `NEXT_PUBLIC_SITE_NAME` | Client | Fallback metadata |
| `REVALIDATE_SECRET` | Server | Webhook revalidasi (opsional) |
| `COOKIE_SECURE` | Server | Paksa `Secure` di staging/prod |
| `BFF_SINGLE_INSTANCE` | Server | Guard v1; bila false, butuh shared lock/Redis |

### 8.2 API

| Variabel | Fungsi |
|---|---|
| `NODE_ENV` | Environment |
| `PORT` | Port API |
| `DATABASE_URL` | Koneksi PostgreSQL |
| `JWT_ACCESS_SECRET` | Signing access token |
| `JWT_ACCESS_TTL` | Masa access token |
| `REFRESH_TTL` | Masa refresh token |
| `REFRESH_FAMILY_TTL` | Batas absolut family |
| `CORS_ORIGINS` | Allowlist origin |
| `S3_ENDPOINT` | Endpoint R2/S3 |
| `S3_REGION` | Region |
| `S3_BUCKET` | Bucket |
| `S3_ACCESS_KEY_ID` | Kredensial |
| `S3_SECRET_ACCESS_KEY` | Kredensial |
| `S3_PUBLIC_BASE_URL` | URL publik media |
| `MAX_UPLOAD_BYTES` | Batas upload |
| `LOG_LEVEL` | Level log |
| `TRUST_PROXY` | Konfigurasi reverse proxy |
| `SEED_SUPERUSER_EMAIL` | Seed awal |
| `SEED_SUPERUSER_PASSWORD` | Seed awal (wajib ganti) |
| `BACKUP_STORAGE_URL` | Tujuan backup terpisah |
| `BACKUP_RETENTION_POLICY` | 7d/4w/12m |
| `RPO_HOURS` | 24 |
| `RTO_HOURS` | 4 |

### 8.3 Infra

| Variabel | Fungsi |
|---|---|
| `POSTGRES_*` | Kredensial database |
| `BACKUP_*` | Tujuan/retensi backup |
| `R2_*` | Kredensial provisioning |

Aturan:

- `.env.example` hanya berisi nama variabel, bukan nilai rahasia.
- Tidak ada secret di `NEXT_PUBLIC_*`.
- Validasi env saat startup; aplikasi gagal cepat jika variabel wajib tidak ada.

---

## 9. Scripts

| Script | Fungsi |
|---|---|
| `pnpm dev` | Jalankan web + api via Turbo |
| `pnpm dev:web` | Next.js |
| `pnpm dev:api` | Express |
| `pnpm build` | Build semua paket |
| `pnpm lint` | ESLint seluruh workspace |
| `pnpm format` | Prettier |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Unit test |
| `pnpm test:integration` | Integrasi API + PostgreSQL |
| `pnpm test:e2e` | Playwright |
| `pnpm test:a11y` | axe pada halaman utama |
| `pnpm db:migrate` | Prisma migrate |
| `pnpm db:seed` | Seed |
| `pnpm db:studio` | Prisma Studio (dev) |
| `pnpm openapi:generate` | Generate OpenAPI dari Zod |
| `pnpm openapi:check` | Bandingkan artefak |

---

## 10. Pengujian

```text
apps/api/tests/
├─ integration/          # route + DB nyata
├─ tenant-isolation/     # matriks Admin A/B, body manipulation
├─ authz/                # role vs route group
└─ fixtures/             # factory data
```

```text
apps/web/
├─ src/**/__tests__/     # unit komponen
└─ e2e/                  # Playwright
```

Aturan:

- Uji isolasi tenant wajib di CI dan tidak boleh di-skip.
- Setiap route group memiliki uji otorisasi minimal satu per role.
- Uji section memastikan create/delete/reorder ditolak.
- Uji publik memastikan draft/arsip tidak muncul.
- E2E memakai data seed deterministik.
- Uji upload memakai berkas kecil dan memeriksa varian.
- Uji tema memeriksa kontras dan font allowlist.

---

## 11. CI/CD dan deployment

### 11.0 Keputusan infrastruktur yang disetujui

| Keputusan | Dampak | Biaya/risiko |
|---|---|---|
| Backup terpisah (D-12) | Storage backup, enkripsi, restore drill, monitoring | Biaya storage/operasi; wajib diuji sebelum produksi |
| Cloudflare for SaaS kandidat domain kustom (D-14) | Verifikasi hostname, cert/TLS, routing, fallback | Biaya langganan, batas paket, ketergantungan vendor; v1 prioritaskan subdomain |
| Satu instance BFF v1 (D-16) | Deploy sederhana, single-flight efektif | Batas throughput; multi-instance perlu shared lock/Redis |
| Tiptap + sanitasi backend (D-13) | Dependency editor, allowlist, sanitizer, uji XSS | Risiko keamanan jika allowlist longgar |
| Redirect slug 301 (D-15) | Tabel `slug_redirects`, index, validasi | Pertumbuhan data redirect; perlu kebijakan pembersihan saat hard delete |

### 11.1 Pipeline

```text
PR:
  install → lint → typecheck → unit → build
  → integration (Postgres service)
  → tenant-isolation + authz
  → openapi diff
  → e2e smoke (opsional)

Main:
  build image → migrate staging → deploy staging
  → smoke/E2E → approve → backup prod
  → migrate prod → deploy api → deploy web
  → health check → smoke
```

### 11.2 Topologi produksi

```text
Internet
  |
  v
Nginx / edge (TLS, host routing, security headers)
  |-----------------------------|
  v                             v
Next.js web                  Express API
(public + cms host)          (api host)
  |                             |
  |                             +--> PostgreSQL
  |                             +--> Cloudflare R2
  |
  +--> cache/CDN media
```

- Web dan API sebagai container terpisah.
- PostgreSQL managed dengan backup otomatis.
- R2 bucket: write privat, read publik melalui CDN; key tidak dapat ditebak.
- Nginx menangani wildcard TLS untuk subdomain dan cert per domain kustom.
- Health check: `/health` dan `/health/ready`.
- Log terpusat; alert error rate, login failure, storage.
- Rollback: image sebelumnya + migrasi yang kompatibel (forward-only).

### 11.3 Domain

| Host | Arah |
|---|---|
| `example.com` | Website publik utama |
| `*.example.com` | Subdomain website |
| Domain kustom | Website publik setelah verifikasi |
| `cms.example.com` | CMS |
| `api.example.com` | API |

Domain kustom tidak aktif sampai status `verified`; backend memvalidasi pemetaan host → `website_id`.

Contoh host di atas bukan domain final; domain resmi ditetapkan pemilik produk dan dikonfigurasi melalui environment.

---

## 12. Konvensi penamaan

| Aspek | Konvensi |
|---|---|
| Folder/file | `kebab-case` |
| Komponen React | `PascalCase` |
| Hook | `use-*` |
| Tipe/interface | `PascalCase` |
| Variabel/fungsi | `camelCase` |
| Konstanta | `SCREAMING_SNAKE_CASE` |
| Tabel/kolom DB | `snake_case` |
| Field API | `camelCase` |
| Section key | `snake_case` (`vision_mission`) |
| Section code | `SEC-01` |
| Error code | `SCREAMING_SNAKE_CASE` |

---

## 13. Guardrail yang harus ditegakkan

- [ ] Tidak ada token di `localStorage`/`sessionStorage`.
- [ ] Tidak ada `website_id` dari body/query sebagai bukti akses.
- [ ] Tidak ada query tenant tanpa `TenantScope`.
- [ ] Tidak ada endpoint create/delete/reorder section.
- [ ] Tidak ada akses database dari `apps/web`.
- [ ] Tidak ada import `apps/web` dari `apps/api` atau sebaliknya.
- [ ] Tidak ada secret di bundle client.
- [ ] Tidak ada browser → API langsung; selalu melalui BFF.
- [ ] Tidak ada fitur di luar PRD tanpa persetujuan.
- [ ] Tidak ada hard delete oleh Admin.
- [ ] Tidak ada konten draft di endpoint publik.
- [ ] Tidak ada media lintas website.
- [ ] Tidak ada `any` yang tidak beralasan di TypeScript strict.
- [ ] Tidak ada `console.log` di production; gunakan logger.

---

## 14. Dokumentasi dan ADR

- `docs/` menyimpan PRD dan empat dokumen perencanaan.
- `docs/adr/` menyimpan keputusan yang mengubah arsitektur, misalnya:
  - ADR-001: Pemilihan Prisma.
  - ADR-002: Satu Admin satu website.
  - ADR-003: Tema penuh per website.
  - ADR-004: Strategi refresh token tanpa Redis.
  - ADR-005: Hard delete dan retensi.
- Setiap ADR memuat konteks, keputusan, konsekuensi, dan status.
- `openapi/openapi.yaml` adalah artefak yang dihasilkan; jangan diedit manual.

---

## 15. Pertanyaan terbuka

1. Apakah `apps/web` tetap satu aplikasi untuk public + CMS, atau dipecah menjadi dua deployment?
2. Apakah host CMS memakai subdomain terpisah sejak v1?
3. Apakah `packages/ui` perlu dipublikasikan sebagai paket internal berversi?
4. Apakah editor rich text menjadi komponen di `packages/ui` atau `features/cms-sections`?
5. Apakah perlu worker terpisah untuk pemrosesan gambar/cleanup, atau cukup proses sinkron di API v1?
6. Apakah `docs/adr` diperlukan sejak M0?
7. Apakah deployment menggunakan Docker Compose, Kubernetes, atau platform PaaS?
8. Apakah CDN media memakai domain terpisah per website atau satu domain bersama?

---

## 16. Persetujuan

- [ ] Struktur monorepo dan batas paket disetujui.
- [ ] Pemisahan host dan BFF disetujui.
- [ ] Registry section sebagai sumber tunggal disetujui.
- [ ] Struktur modul backend dan aturan layer disetujui.
- [ ] Environment variables dan scripts disetujui.
- [ ] Topologi deployment disetujui.
