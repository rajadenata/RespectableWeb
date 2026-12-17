# ADR-002 — Satu Admin satu website

- Status: Disetujui (D-05)
- Tanggal: 21 November 2026

## Konteks

PRD awal mendukung Admin ditugaskan ke beberapa website. Keputusan pemilik produk membatasi **maksimal satu website aktif per Admin** sebagai kebijakan implementasi.

## Keputusan

- Tabel `website_admins` menyimpan riwayat penugasan (`revoked_at`), tetapi database hanya mengizinkan **satu penugasan aktif per user** dengan partial unique index.
- Layanan assignment hanya Superuser; Admin tidak menugaskan Admin lain.
- Perubahan kebijakan perlu migrasi database dan persetujuan produk.

## Konsekuensi

- Batasan mengikat di backend, bukan hanya UI.
- Pergantian penugasan memerlukan revoke lalu assign ulang (atau parameter `replace`) dan audit log.
- Masa depan dapat memutus konstrain ini, tetapi tidak tanpa review keamanan dan metrik kebijakan.
