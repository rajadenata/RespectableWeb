# RUNBOOK OPERASIONAL — RESPECTABLE GENERATION

| Field | Detail |
|---|---|
| Versi | 1.0 |
| Tanggal | 22 November 2026 |
| Target | RPO 24 jam, RTO 4 jam (D-12) |
| Referensi | `IMPLEMENTATION_PLAN.md` §10.5–10.8, `PROJECT_STRUCTURE.md` §11 |

Dokumen ini prosedur yang dapat dijalankan tanpa developer asli. Jalankan perintah dari root repository kecuali dinyatakan lain.

---

## 1. Prasyarat

- Akses baca/tulis ke secret manager (production) atau file `.env` (staging/lokal).
- `psql`, `pg_dump`, `pg_restore` (PostgreSQL 15+) tersedia di PATH.
- `DATABASE_URL` untuk target yang dimaksud. **Jangan pernah menaruh kredensial di repo.**
- Akses ke registry image dan host deployment untuk rollback.
- Variabel penting: `JWT_ACCESS_SECRET`, `DATABASE_URL`, `CORS_ORIGINS`, `PUBLIC_SITE_URL`, `API_BASE_URL`, `PUBLIC_DEFAULT_SLUG`, `STORAGE_DRIVER`.

---

## 2. Health check dan verifikasi cepat

```bash
curl -fsS http://localhost:4000/health                       # liveness API
curl -fsS http://localhost:4000/health/ready                 # readiness (DB + storage)
curl -fsS http://localhost:3000/api/health                   # web
curl -fsS 'http://localhost:4000/api/v1/public/resolve?host=localhost'
curl -fsS http://localhost:3000/sitemap.xml | head -c 200
```

Respons resolve yang sehat untuk development: `{"success":true,"data":{"slug":"respectable","source":"fallback",...}}`.

Tanda tidak sehat: 5xx berulang, resolve mengembalikan slug yang salah, sitemap kosong, atau konten draft tampil di endpoint `/api/v1/public/...`.

---

## 3. Backup

### 3.1 Manual

```bash
export DATABASE_URL='postgresql://user:pass@host:5432/dbname'
export BACKUP_DIR='/mnt/backup/respectable'   # harus terpisah dari server utama
bash infra/scripts/backup.sh
```

Skrip menghasilkan `respectable-<UTC stamp>.dump` (format custom `pg_dump`, terkompresi), menulis penunjuk `.latest`, lalu menerapkan retensi:

| Kelas | Jumlah | Aturan |
|---|---|---|
| Harian | 7 | Semua backup berusia ≤ 7 hari |
| Mingguan | 4 | Backup terbaru per ISO minggu untuk usia 8–35 hari |
| Bulanan | 12 | Backup terbaru per bulan untuk usia > 35 hari |

Ubah dengan `KEEP_DAILY`, `KEEP_WEEKLY`, `KEEP_MONTHLY` bila kebijakan berubah.

### 3.2 Penjadwalan

Contoh cron harian pukul 02.00 UTC di host backup:

```cron
0 2 * * * cd /srv/respectable-generation && DATABASE_URL='...' BACKUP_DIR='/mnt/backup/respectable' bash infra/scripts/backup.sh >> /var/log/rg-backup.log 2>&1
```

Pastikan:
- Tujuan backup **berada di host/volume terpisah** dari server aplikasi dan database.
- Backup dienkripsi saat disimpan (volume terenkripsi atau enkripsi objek storage).
- Akun backup hanya memiliki izin `SELECT`/`pg_dump`, bukan `SUPERUSER`.

### 3.3 Verifikasi backup

```bash
LATEST="$(cat "$BACKUP_DIR/.latest")"
pg_restore --list "$LATEST" | head -20     # harus menampilkan daftar objek, bukan error
test -s "$LATEST" && echo "OK"
```

Alarm bila tidak ada backup baru dalam 26 jam (RPO 24 jam + toleransi).

---

## 4. Restore dan restore drill

### 4.1 Restore ke staging/lokal

```bash
export DATABASE_URL='postgresql://...staging...'
export BACKUP_DIR='/mnt/backup/respectable'
bash infra/scripts/restore.sh "$BACKUP_DIR/respectable-20261122T020000Z.dump"
```

Skrip akan:
1. Menolak target produksi kecuali `ALLOW_PROD_RESTORE=1`.
2. Meminta konfirmasi (lewati dengan `FORCE=1` untuk otomasi).
3. Menjalankan `pg_restore --clean --if-exists --no-owner --no-acl`.

### 4.2 Verifikasi setelah restore

```bash
psql "$DATABASE_URL" -c 'SELECT count(*) FROM websites;'
psql "$DATABASE_URL" -c 'SELECT count(*) FROM website_sections;'
curl -fsS http://localhost:4000/health/ready
curl -fsS 'http://localhost:4000/api/v1/public/websites/respectable/home' | head -c 200
```

Pastikan: section published tidak bocor menjadi draft, media masih dapat diakses, dan login Superuser berhasil.

### 4.3 Restore drill

- Lakukan minimal **sekali sebelum rilis produksi** dan berkala (disarankan bulanan).
- Catat waktu mulai/selesai di log perubahan; target **RTO ≤ 4 jam**.
- Drill wajib mencakup: dump terbaru → restore ke lingkungan bersih → health check → login → publikasi satu berita uji → verifikasi endpoint publik.
- Bila drill melebihi RTO, perbarui prosedur atau kapasitas infra sebelum rilis berikutnya.

> **Catatan pg client:** `pg_dump`/`pg_restore`/`psql` tidak menerima parameter URI `?schema=...`. Gunakan `DATABASE_URL` tanpa query parameter tersebut saat menjalankan skrip backup/restore; Prisma boleh tetap memakainya.

### 4.4 Hasil drill lokal — 22 November 2026

| Item | Hasil |
|---|---|
| Backup | `backups/respectable-20261122T070748Z.dump` (76 KB, `pg_restore --list` valid, 153 TOC entries) |
| Target | `respectable_restore_test` (database bersih, dibuat ulang dari nol) |
| Durasi restore | 0,7 detik (jauh di bawah RTO 4 jam) |
| Row count | users 2, websites 2, sections 22, contents 5, news 9, activities 1, galleries 2, gallery_items 3, branches 1, leadership 2, media 2, audit 60 — identik dengan sumber |
| Health/ready | `database: up` |
| Login Superuser | berhasil, 2 website terlihat di `/auth/me` |
| Draft leakage | berita draft tidak muncul di endpoint publik (0 hasil) |
| Publish uji | berita drill berhasil dipublikasikan dan detail publik 200 |
| Media | URL media dari database hasil restore dapat diakses (200) |

Kesimpulan: backup dan prosedure restore terverifikasi untuk development. Drill produksi tetap wajib dilakukan dengan target dan kredensial produksi sebelum rilis.

### 4.5 Retensi dan hard delete

Hard delete adalah penghapusan permanen untuk data yang sudah dihapus lunak lebih dari **90 hari**. Hanya Superuser yang dapat menjalankannya.

```bash
# 1. Selalu lihat preview dulu (tidak mengubah data)
curl -fsS -H "Authorization: Bearer <token-superuser>" \
  'http://localhost:4000/api/v1/superuser/retention/preview?days=90'

# 2. Eksekusi dengan konfirmasi eksplisit
curl -fsS -X POST -H "Authorization: Bearer <token-superuser>" \
  -H 'Content-Type: application/json' \
  -d '{"days":90,"confirm":"HAPUS PERMANEN"}' \
  http://localhost:4000/api/v1/superuser/retention/hard-delete
```

Aturan:

- `days` minimal 90; nilai lebih kecil ditolak `422`.
- Kata konfirmasi harus persis `HAPUS PERMANEN`.
- Yang dihapus: berita, kegiatan, galeri, cabang, leadership, item galeri, dan media yang tidak memiliki referensi aktif. Redirect slug yang mengarah ke konten terhapus ikut dibersihkan.
- Berkas media (file utama + seluruh varian WebP/AVIF) dihapus dari storage setelah transaksi database berhasil.
- `activity_logs` **tidak** dihapus; retensi audit 24 bulan tetap berlaku.
- Eksekusi tanpa kandidat mengembalikan `deleted` dengan nilai nol dan tetap dicatat di audit.

Sebelum menjalankan di produksi: pastikan backup terbaru berhasil dan restore drill (§4.3) sudah lulus.

---

## 5. Rollback deployment

Migrasi bersifat **forward-only**. Jangan mengedit migrasi yang sudah diterapkan.

1. Pastikan backup database terbaru tersedia (§3).
2. Tarik image web dan API versi sebelumnya dari registry.
3. Deploy **API terlebih dahulu**, lalu web.
4. Bila migrasi baru sudah diterapkan dan tidak kompatibel dengan image lama:
   - pulihkan database dari backup **sebelum migrasi**, atau
   - jalankan migrasi kompensasi (migration baru) yang membuat skema kompatibel mundur.
5. Jalankan health check dan smoke test (§2).
6. Invalidasi cache publik bila konten ikut berubah:
   ```bash
   curl -X POST http://localhost:3000/api/bff/revalidate \
     -H 'content-type: application/json' -H 'x-csrf: 1' \
     -d '{"slug":"respectable"}'
   ```

---

## 6. Respons insiden

| Level | Contoh | Tindakan |
|---|---|---|
| P1 | Situs publik 500, tidak bisa login semua user, data korup | Eskalasi segera, deploy dihentikan, rollback ke image lama, backup diamankan |
| P2 | Satu website tenant error, upload gagal, latensi p95 tinggi | Perbaiki dalam jam kerja, evaluasi eskalasi ke P1 |
| P3 | Kosmetik, tidak menghalangi fungsi | Catat dan jadwalkan |

Alur:
1. Deteksi (alert/log/laporan) → buat catatan insiden dengan waktu, dampak, dan host terdampak.
2. Triase: cek health check, log terpusat (`requestId`, `userId`, `websiteId`, `route`, `status`, `duration`), dan metrik error/login/storage.
3. Mitigasi: rollback (§5) bila rilis baru penyebabnya; jangan menghapus data tanpa backup.
4. Verifikasi: smoke test + konfirmasi endpoint publik tidak menampilkan draft.
5. Post-mortem: akar masalah, timeline, tindakan pencegahan, dan pembaruan runbook ini.

**Jangan** mencatat password, token, cookie, atau body sensitif dalam catatan insiden.

---

## 7. Operasional harian

- Pantau: error rate 5xx (> 1% selama 5 menit), lonjakan login gagal, storage > 80%, latency p95.
- Retensi log aplikasi mengikuti kebijakan observability; audit log 24 bulan.
- Soft delete dipertahankan 90 hari sebelum hard delete oleh Superuser.
- BFF berjalan **satu instance** di v1 (D-16). Untuk multi-instance, siapkan shared refresh lock/Redis atau sticky session terlebih dahulu; jangan menambah instance tanpa itu.
- Domain kustom harus terverifikasi; host tidak dikenal menghasilkan 404. Prioritaskan subdomain bila Cloudflare for SaaS belum tersedia.

### 7.1 Monitoring metrik API

API mengekspos metrik Prometheus di `GET /health/metrics` (tanpa autentikasi, hanya metrik agregat):

| Metrik | Arti | Alarm disarankan |
|---|---|---|
| `rg_http_requests_total{method,route,status}` | Jumlah request per rute/status | Lonjakan 5xx > 1% selama 5 menit |
| `rg_http_errors_total{...}` | Request dengan status ≥ 500 | > 0 secara terus-menerus |
| `rg_http_request_duration_seconds{...}` | Count + total detik per rute | — |
| `rg_http_request_duration_seconds_p95{...}` | Latency p95 per rute | > 1 s pada endpoint publik |
| `rg_auth_login_failures_total` | Login gagal (kredensial salah/akun nonaktif) | Lonjakan > 10/menit |
| `rg_auth_login_success_total` | Login berhasil | — |
| `rg_auth_refresh_reuse_total` | Deteksi reuse refresh token | > 0 → periksa insiden keamanan |
| `rg_process_uptime_seconds`, `rg_process_memory_bytes` | Uptime & memori proses | Memory growth terus-menerus |

Contoh scraping:

```bash
curl -fsS http://localhost:4000/health/metrics | head -40
```

Monitoring bersifat **in-memory per proses** dan kehilangan data saat restart. Untuk produksi, scraping harus mengarah ke tiap instance; BFF v1 tetap satu instance. storage/disk dan database tetap dipantau lewat tooling infra terpisah.

---

## 8. Referensi

- `docs/ADMIN_GUIDE.md` — panduan harian Superuser dan Admin.
- `docs/DEPLOYMENT.md` — template environment, reverse proxy, smoke, dan rollback produksi.
- `docs/IMPLEMENTATION_PLAN.md` — keputusan D-08, D-12, D-16 dan workstream keamanan/backup.
- `docs/PROJECT_STRUCTURE.md` — topologi produksi, environment, CI/CD.
- `docs/API_DESIGN.md` — kontrak endpoint publik dan auth.
- `infra/scripts/backup.sh`, `infra/scripts/restore.sh` — implementasi backup/restore.
