# ADR-001 — Prisma sebagai ORM backend

- Status: Disetujui (D-01)
- Tanggal: 21 November 2026

## Konteks

Respectable Generation membutuhkan ORM yang nyaman, kolom/constraint khusus, dan migrasi SQL untuk partial index/check constraint. PRD mencatat Prisma sebagai rekomendasi dan meminta keputusan final saat implementasi.

## Keputusan

Gunakan **Prisma** untuk client/model dan manajemen schema. Migrasi SQL kustom diperlukan untuk:

- partial unique index pada slug/content;
- check constraint;
- foreign key komposit;
- partial index pencarian dasar;
- ekstensi `pg_trgm`/`citext`.

## Konsekuensi

- Maintainability tinggi untuk CRUD/CMS standar.
- Perlu disiplin menerapkan `WHERE deleted_at IS NULL` di query tenant.
- Jangan gunakan `prisma db push` ke produksi; gunakan migration/custom SQL.
- Partial unique bisa ditambahkan melalui migration.
