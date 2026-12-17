# PANDUAN ADMIN — RESPECTABLE GENERATION

| Field | Detail |
|---|---|
| Versi | 1.0 |
| Tanggal | 22 November 2026 |
| Pembaca | Superuser dan Admin website |
| Referensi | `RUNBOOK.md` (operasional), `IMPLEMENTATION_PLAN.md` (kebijakan) |

---

## 1. Masuk ke CMS

1. Buka `http://localhost:3000/login` (atau host CMS produksi).
2. Masukkan email dan password yang diberikan Superuser.
3. Setelah masuk, CMS menampilkan daftar website yang boleh dikelola. Gunakan pemilih **Website** di header untuk berpindah.
4. Tombol **Keluar** mengakhiri sesi (refresh token dicabut).

Sesi memakai cookie `httpOnly`; penutupan browser tidak selalu mengakhiri sesi, jadi selalu gunakan tombol Keluar pada komputer bersama.

Kredensial demo lokal (hanya untuk development):

| Peran | Email | Password |
|---|---|---|
| Superuser | `superuser@respectable.local` | `DevPassword123!` |
| Admin | `admin@respectable.local` | `DevPassword123!` |

---

## 2. Peran dan batasan

| Kemampuan | Admin | Superuser |
|---|---|---|
| Konten pada website yang ditugaskan | Ya | Ya, semua website |
| Publish/archive/delete konten | Ya | Ya |
| Media library | Ya | Ya |
| Tema & identitas website | Tidak | Ya |
| Buat website / ubah status | Tidak | Ya |
| Tugaskan atau cabut Admin | Tidak | Ya |
| Audit log | Website sendiri, **tanpa** diff | Semua website, **dengan** diff sebelum/sesudah |
| Retensi & hard delete | Tidak | Ya |

Dashboard Admin menampilkan website yang ditugaskan, ringkasan konten, akses cepat, aktivitas terbaru, dan pratinjau website. Dashboard Superuser menampilkan ringkasan ekosistem, daftar website, manajemen Admin, audit, monitoring, dan retensi.

Dashboard Admin memakai workspace gelap bernuansa maroon–emas yang padat, dengan toggle mode terang/gelap. Dashboard Superuser memakai **control plane neon-dark permanen** (latar hitam kebiruan, kartu glassmorphism, aksen cyan–magenta–biru neon); tombol toggle tema **tidak tersedia** dan tidak ada nuansa cokelat. Keduanya memiliki sidebar yang bisa dirampingkan.

Sidebar dapat dirampingkan menjadi ikon saja lewat tombol **Rampingkan** di bawah menu; pilihan disimpan di browser. Tombol 🌙/☀️ hanya tersedia di dashboard **Admin** dan hanya memengaruhi CMS Admin — website publik selalu terang.

Satu Admin hanya dapat memiliki satu website aktif. Penugasan kembali ke website lain akan mencabut penugasan lama.

---

## 3. Alur kerja Admin

### 3.1 Section (konten tetap)

1. Buka **Konten Section**.
2. Pilih section di panel kiri (Hero, About, Visi & Misi, Struktur Organisasi, Statistik, Galeri, Kegiatan, Berita, Cabang, Kontak, Footer).
3. Ubah field, lalu **Simpan draft**. Draft hanya terlihat di **Pratinjau** dan tidak tampil di website publik. Field Hero mencakup judul, sapaan, kutipan, logo/lambang, dua tombol CTA, dan latar. Varian tema `curtains` menampilkan tirai marun dengan lambang di tengah.
4. Tekan **Publish** untuk mengganti konten publik. Sistem meminta konfirmasi.
5. **Buang draft** membatalkan perubahan yang belum dipublikasikan.

Tidak ada tombol tambah/hapus/urut section: keseluruhan section adalah bagian dari sistem. Item koleksi (berita, kegiatan, galeri, cabang, leadership) dikelola lewat menu tersendiri.

### 3.2 Koleksi

Menu **Berita**, **Kegiatan**, **Galeri**, **Cabang**, **Struktur Organisasi** memiliki pola yang sama:

- **+ Tambah** membuka formulir. Slug boleh kosong dan akan dibuat otomatis dari judul.
- Kolom **Status**: `draft`, `published`, `archived`.
- Aksi: **Publish**, **Arsip**, **Pulihkan**, **Hapus** (lunak), **Ubah**.
- **Cari** dan filter status/wilayah/kategori tersedia di setiap daftar. Daftar Berita juga menampilkan thumbnail dan filter kategori.
- Formulir Berita memiliki field **Jadwalkan publikasi**: isi untuk langsung publish pada waktu tertentu, atau kosongkan untuk menyimpan sebagai draft.
- Galeri: tombol **Item** membuka halaman foto; di sana foto dapat ditambah, diubah alt/caption-nya, diurutkan dengan panah ↑/↓, lalu dihapus.
- Struktur Organisasi: panah ↑/↓ mengubah urutan tampil.

Perubahan slug pada konten terpublikasi otomatis membuat redirect 301 dari slug lama. Slug lama tidak boleh dipakai ulang.

### 3.3 Media

1. Buka **Media**, unggah JPG/PNG/WebP/AVIF (maksimal 10 MB dan 6000 px).
2. Sistem menghasilkan WebP + AVIF dalam varian `thumb`, `card`, `hero`.
3. Isi **Alt text** untuk aksesibilitas; ini juga dipakai saat gambar dipilih di formulir.
4. **Ganti** mengganti berkas tanpa mengubah URL rujukan.
5. **Hapus** akan ditolak (409) bila media masih dipakai konten.

Cache publik diinvalidasi otomatis setelah publish/perubahan konten, jadi perubahan langsung terlihat.

---

## 4. Alur kerja Superuser

### 4.1 Website & penugasan

- Buat website lewat **CMS → Kelola Website → + Tambah Website**. Isi nama; slug akan diisi otomatis dan bisa diubah. Website baru berstatus `draft` — buka **Detail** untuk mengubah status menjadi `active` agar tampil publik.
- Tugaskan Admin pada website melalui endpoint `/api/v1/superuser/websites/:websiteId/admins`.
- Website yang diarsipkan/dihapus lunak tidak lagi melayani halaman publik (404).

### 4.2 Tema

Buka **Tema & Identitas**, lalu ubah:

- warna (primer, aksen, permukaan, teks),
- font (Poppins/Amiri/Inter/Lora),
- radius, container, varian hero,
- tagline serta meta title/description.

Server menolak tema dengan kontras di bawah 4,5:1. Panel pratinjau menampilkan perubahan sebelum disimpan.

### 4.3 Audit & retensi

- **Audit Log**: centang **Semua website** untuk melihat log lintas website; buka satu baris untuk melihat diff `before/after`.
- **Retensi**: lihat kandidat via `GET /api/v1/superuser/retention/preview?days=90`.
- Eksekusi hanya dengan konfirmasi eksplisit:

```bash
curl -X POST -H "Authorization: Bearer <token>" -H 'Content-Type: application/json' \
  -d '{"days":90,"confirm":"HAPUS PERMANEN"}' \
  http://localhost:4000/api/v1/superuser/retention/hard-delete
```

Hard delete menghapus konten dan media yang sudah dihapus lunak lebih dari 90 hari beserta berkasnya. Log audit tetap disimpan 24 bulan. **Pastikan backup terbaru berhasil sebelum menjalankan ini** (lihat `RUNBOOK.md`).

---

## 5. Website publik

- Development: `http://localhost:3000` menampilkan website default `respectable`.
- Ganti website untuk staging: `http://localhost:3000/?website=respectable-cabang`.
- Subdomain: `http://respectable.localhost:3000`.
- Produksi: subdomain atau custom domain yang sudah terverifikasi (`domains.status = verified`).
- Slug lama konten otomatis diredirect 301/307 ke slug baru.

Halaman tersedia: beranda, `/berita`, `/kegiatan`, `/galeri`, `/cabang`, `/kontak`, `/profil` (atau `/filosofi`), plus halaman detail masing-masing, `/sitemap.xml`, dan `/robots.txt`.

Navigasi publik terdiri dari 6 menu: **Beranda**, **Tentang ▾** (Pendiri & Wakif, Pimpinan Pondok, Panuji VI), **Profil ▾** (Sekilas Angkatan, Filosofi Lambang, Struktur Organisasi, Galeri), **Informasi ▾** (Berita, Kegiatan, Kontak), **Cabang HKPW**, dan **Portal Santri** (ditandai panah serong ↗).

Halaman **Tentang** (Pendiri & Wakif / Pimpinan Pondok / Panuji VI) menampilkan tokoh dari tabel `leadership_members` berdasarkan **Grup Halaman**. Atur dari menu **Struktur Organisasi**: field **Grup Halaman** (Umum / Pendiri & Wakif / Pimpinan Pondok / Panuji VI). Foto opsional — jika kosong, ditampilkan inisial nama. Panuji VI saat ini berisi demo yang sama dengan Pimpinan. Semua memo pakai font Playfair Display bold. Dropdown terbuka saat **hover** (atau fokus keyboard/klik di layar sentuh). Ikon pencarian Lucide: klik untuk membuka kolom input, ketik + Enter untuk mencari berita. Di layar kecil (<900px) navbar digantikan tombol hamburger ☰ yang membuka panel menu + submenu accordion. Dropdown dapat diatur dari **Konten Section → Footer → Tautan navigasi**: kolom **Anak dropdown (JSON)** berisi array `{ "label", "url" }`; kosongkan untuk tautan biasa.

Dark mode **tidak tersedia di website publik** (selalu terang); tombol dark mode hanya ada di CMS.

Halaman **Profil / Filosofi Lambang** menampilkan identitas resmi angkatan ke-58, kaligrafi **الجيل العزّة** (*Al-Jīl al-‘Izzah* — Generasi Kejayaan), lambang angkatan, dan makna kesembilan elemen lambang. Seluruh teks di halaman ini dapat diubah dari **Konten Section → About / Profil Angkatan**.

Beranda kini mengikuti alur: hero (logo, Arab emas, judul "RESPECTABLE GENERATION"), **Sekilas Respectable Generation**, strip **Elemen Lambang**, **Respectable Generation dalam Angka** + **pintasan YouTube**, **3 kutipan pimpinan**, **Cabang HKPW**, dan **Berita Respectable**.

- **Sekilas**: ringkasan singkat di **Konten Section → About → Ringkasan Singkat**; teks lengkap di **Deskripsi Lengkap** / **Sejarah Singkat**. Pengunjung melihat ringkasan + tombol **Baca selengkapnya** untuk membuka teks penuh.
- **Video**: isi **Konten Section → Statistik → URL Video YouTube** (mis. `https://www.youtube.com/watch?v=…`). Beranda menampilkan thumbnail + tombol play yang membuka YouTube.
- **Kutipan pimpinan**: **Konten Section → Statistik → Kutipan Pimpinan (3)** — nama, jabatan, teks.
- **Cabang HKPW**: dikelola lewat menu **Cabang**, termasuk field **Gambar** (ganti foto cabang lewat Media picker).
- **Berita**: dikelola lewat menu **Berita**; beranda menampilkan 8 berita terbaru dalam 4 kolom dengan "Baca Selengkapnya".

---

## 6. Troubleshooting cepat

| Gejala | Penyebab | Tindakan |
|---|---|---|
| 403 saat membuka halaman CMS | Admin mengakses website lain atau endpoint Superuser | Pilih website yang ditugaskan; hubungi Superuser |
| Tidak ada website di pemilih | Penugasan belum dibuat atau sudah dicabut | Superuser menugaskan kembali Admin |
| Konten tidak tampil di publik | Masih draft/arsip, atau website bukan `active` | Publish konten; cek status website |
| Publish berhasil tapi tampilan lama | Cache browser/edge | Refresh; sistem sudah menginvalidasi cache server |
| Hapus media ditolak 409 | Media masih dipakai konten | Ubah/rubah konten rujukan terlebih dahulu |
| Simpan tema ditolak | Kontras < 4,5:1 | Naikkan kontras warna teks/latar |
| Slug lama tidak membuka konten | Redirect dipakai untuk slug lain atau loop | Cek tabel `slug_redirects`; hubungi developer |
| Halaman publik 404 | Website nonaktif/arsip/dihapus | Aktifkan kembali website (Superuser) atau pulihkan dari backup |
