# PANDUAN DEPLOYMENT — RESPECTABLE GENERATION

| Field | Detail |
|---|---|
| Versi | 1.0 |
| Tanggal | 22 November 2026 |
| Status | Template produksi; domain final dan kredensial ditetapkan pemilik produk |
| Referensi | `PROJECT_STRUCTURE.md` §11, `RUNBOOK.md`, `.env.example` |

---

## 1. Prasyarat

- Node.js 20+ (development saat ini memakai Node 26), npm workspaces.
- PostgreSQL 15+ dengan backup otomatis.
- Reverse proxy (Nginx/edge) dengan TLS wildcard untuk subdomain.
- Secret manager untuk `JWT_ACCESS_SECRET`, kredensial DB, dan kredensial seed.
- Backup terpisah dari server DB dan **restore drill sudah lulus** (`RUNBOOK.md` §4.3).

- Migrasi SQL initial sudah tersedia di `apps/api/prisma/migrations/`. Untuk perubahan skema berikutnya, hasilkan migrasi baru dengan `prisma migrate dev` dan uji di staging.

---

## 2. Environment

Salin `.env.example`, lalu isi nilai produksi:

```bash
cp .env.example .env.production
```

Nilai wajib diubah:

| Variable | Catatan |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_ACCESS_SECRET` | Random 32+ byte, berbeda per lingkungan |
| `DATABASE_URL` | URL produksi; **tanpa** `?schema=public` untuk `pg_dump`/`psql` |
| `PUBLIC_API_URL` | URL API yang dapat diakses publik/window (dipakai URL media) |
| `API_BASE_URL` | URL internal API untuk BFF (boleh alamat private) |
| `PUBLIC_SITE_URL` | Origin kanonik, mis. `https://example.com` |
| `COOKIE_SECURE` | `true` |
| `CORS_ORIGINS` | Daftar origin CMS/public yang diizinkan |
| `PUBLIC_DEFAULT_SLUG` | Website fallback untuk host tidak dikenal |
| `SEED_*` | **Hanya** saat instalasi pertama; jangan diisi di lingkungan dengan data |

---

## 3. Build dan migrasi

```bash
npm ci
npx tsc -p packages/shared/tsconfig.json --noEmit false --outDir packages/shared/dist --declaration
npx prisma generate --schema apps/api/prisma/schema.prisma
npm run build
```

Migrasi sudah disediakan di `apps/api/prisma/migrations/20261122000000_init/migration.sql` (valid: 20 tabel, 5 enum, 79 index). Jalankan:

```bash
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

Seed hanya saat database kosong:

```bash
npm run db:seed
```

Verifikasi:

```bash
curl -fsS http://localhost:4000/health
curl -fsS http://localhost:4000/health/ready
curl -fsS http://localhost:4000/health/metrics | head -20
curl -fsS http://localhost:3000/api/health
```

---

## 4. Menjalankan aplikasi

Development/local — satu perintah menyalakan API dan web sekaligus:

```bash
npm run dev:local
# API :4000, web :3000; Ctrl+C menghentikan keduanya
```

Atau manual:

```bash
npm run dev
```

Produksi dengan Docker Compose (template `infra/docker/compose.prod.example.yml`):

```bash
cp .env.example .env.production   # lalu isi secret, host DB = postgres
export POSTGRES_PASSWORD='...'    # untuk interpolasi Compose
docker compose -f infra/docker/compose.prod.example.yml up -d --build
```

Compose menjalankan service `postgres`, `migrate` (one-shot `prisma migrate deploy`), `api`, dan `web`. Media disimpan di volume `media`; port hanya di-bind ke `127.0.0.1` dan harus diatur balik oleh reverse proxy (lihat §5).

Validasi yang sudah dilakukan tanpa Docker daemon: `docker compose -f infra/docker/compose.prod.example.yml config` lulus dan context build mengarah ke root repository. Build image harus dijalankan di host yang memiliki Docker daemon.

Produksi tanpa Docker (dua proses terpisah):

```bash
# API
PORT=4000 npx tsx apps/api/src/server.ts     # atau image API yang sudah di-build

# Web
npm run start -w respectable-web             # next start di :3000
```

BFF berjalan **satu instance** di v1. Jangan menambah instance web sebelum ada shared lock/Redis atau sticky session untuk rotasi refresh token.

---

## 5. Reverse proxy & host

Contoh potongan Nginx (sesuaikan sertifikat dan upstream):

```nginx
server {
  listen 443 ssl http2;
  server_name cms.example.com;

  ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

  add_header X-Content-Type-Options nosniff always;
  add_header Referrer-Policy strict-origin-when-cross-origin always;
  add_header X-Frame-Options DENY always;
  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}

server {
  listen 443 ssl http2;
  server_name api.example.com;
  location / {
    proxy_pass http://127.0.0.1:4000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}

server {
  listen 443 ssl http2;
  server_name example.com *.example.com;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Resolusi website (API `/public/resolve?host=`):

1. `domains.hostname` dengan status `verified` dan website aktif.
2. Label pertama subdomain, mis. `angkatan.example.com` → slug `angkatan`.
3. Fallback `PUBLIC_DEFAULT_SLUG`.

Host tidak dikenal menghasilkan 404. Domain kustom harus diverifikasi lebih dulu (Cloudflare for SaaS masih kandidat; v1 memprioritaskan subdomain).

---

## 6. Smoke setelah deploy

```bash
curl -fsS https://api.example.com/health/ready
curl -fsS 'https://api.example.com/api/v1/public/resolve?host=example.com'
curl -fsS https://cms.example.com/login
curl -fsS https://example.com/
curl -fsS https://example.com/sitemap.xml | head -c 200
```

Lakukan juga login Superuser, publish satu section uji, lalu cek beranda publik menampilkan perubahan (cache diinvalidasi otomatis).

---

## 7. Backup, monitoring, rollback

- Backup harian via cron; retensi 7 harian / 4 mingguan / 12 bulanan (`RUNBOOK.md` §3).
- Scrape `https://api.example.com/health/metrics` (lihat alarm di `RUNBOOK.md` §7.1).
- Rollback: deploy image/web+API versi sebelumnya, lalu restore DB dari backup terakhir bila perubahan skema tidak kompatibel. Migrasi bersifat **forward-only**.
- Hard delete hanya Superuser setelah backup dan restore drill lulus (`RUNBOOK.md` §4.5).

---

## 8. Batasan v1 yang terdokumentasi

- Penyimpanan media memakai driver lokal (`STORAGE_DRIVER=local`); adapter S3/R2 belum diaktifkan.
- Refresh token single-flight hanya efektif untuk satu instance BFF.
- `navigation_items` reserved; navigasi diturunkan dari section/rute sistem.
- Impersonation tidak tersedia.
- Migrasi SQL initial sudah disediakan; migrasi berikutnya harus forward-only dan diuji di staging sebelum produksi.
