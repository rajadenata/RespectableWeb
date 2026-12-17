# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# WEBSITE RESPECTABLE GENERATION
## Multi-Website CMS

| Field | Detail |
|---|---|
| Nama produk | Respectable Generation |
| Jenis produk | Website publik dan Content Management System (CMS) multi-website |
| Versi dokumen | 2.0 |
| Tanggal | 21 November 2026 |
| Status | Draft spesifikasi untuk ditinjau dan disetujui pemilik produk |
| Pemilik produk | Respectable Generation |
| Bahasa utama | Bahasa Indonesia |
| Referensi desain awal | https://ppwalisongo.id/home/ |

> Dokumen ini merupakan rancangan kebutuhan produk setelah perubahan ruang lingkup. Fitur portal anggota/Portal Santri pada PRD lama tidak termasuk dalam versi ini. Bagian teknis yang mengadaptasi pola Markaz merupakan rekomendasi rancangan untuk Respectable, bukan pernyataan bahwa implementasinya sudah tersedia.

---

# 1. Ringkasan Eksekutif

Respectable Generation adalah platform website publik dan CMS yang memungkinkan pengelolaan satu atau beberapa website melalui satu sistem. Platform menyediakan halaman publik yang dapat diakses tanpa login serta panel pengelolaan konten untuk Admin dan Superuser.

Sistem memiliki tiga jenis pengguna:

1. **Public Visitor** — pengunjung yang melihat website tanpa perlu memiliki akun.
2. **Admin** — pengguna yang mengelola konten hanya pada website yang ditugaskan oleh Superuser.
3. **Superuser** — pemilik/pengelola platform yang dapat membuat dan mengelola website, mengatur akun dan penugasan Admin, serta mengakses dan mengedit seluruh konten pada semua website.

CMS menggunakan struktur section tetap yang disediakan sistem. Admin dapat mengubah isi section yang tersedia, tetapi tidak dapat membuat section baru, menghapus section, atau mengubah urutan section.

Website Respectable Generation mempertahankan identitas visual angkatan: maroon sebagai warna utama, emas sebagai aksen, serta kesan Islami, elegan, modern, dan profesional. Konten publik dapat mencakup profil angkatan, visi dan misi, struktur organisasi, statistik, galeri, kegiatan, berita, cabang daerah, dan informasi kontak.

## 1.1 Prinsip Produk

- Website publik dapat diakses tanpa login.
- Pengelolaan konten dilakukan melalui CMS, bukan dengan mengubah kode atau berkas JSON secara manual.
- Satu platform dapat mengelola beberapa website.
- Hak akses Admin dibatasi pada website yang ditugaskan oleh Superuser.
- Superuser memiliki akses lintas website, termasuk hak mengedit seluruh konten.
- Struktur section CMS ditetapkan oleh sistem dan konsisten untuk semua website.
- Isolasi data antarwebsite wajib diterapkan di backend.
- Website harus responsif, mudah dikelola, aman, dan mudah dikembangkan.

# 2. Latar Belakang dan Permasalahan

Website awal Respectable menggunakan halaman statis HTML, CSS, dan JavaScript. Sebagian konten disimpan dalam berkas JSON dan perubahan konten memerlukan penyuntingan berkas atau kode secara manual. Pendekatan tersebut menyulitkan pengurus ketika ingin memperbarui berita, galeri, informasi cabang, struktur organisasi, maupun informasi website lainnya.

Ruang lingkup produk diperbarui agar fokus pada dua kebutuhan utama:

1. Menyediakan website publik yang menjadi pusat informasi Respectable Generation.
2. Menyediakan CMS agar pengurus dapat mengelola konten secara mandiri dengan hak akses yang terkontrol.

Fitur akun anggota, registrasi anggota, Portal Santri, dan direktori anggota privat tidak menjadi bagian dari produk pada versi PRD ini.

# 3. Tujuan, Non-Tujuan, dan Metrik Keberhasilan

## 3.1 Tujuan

- **G-01:** Menyediakan website publik Respectable Generation yang dapat diakses tanpa login.
- **G-02:** Memungkinkan Admin memperbarui konten website melalui panel CMS.
- **G-03:** Memungkinkan Superuser mengelola banyak website dari satu platform.
- **G-04:** Memastikan Admin hanya dapat mengelola website yang ditugaskan oleh Superuser.
- **G-05:** Memungkinkan Superuser mengakses dan mengedit seluruh konten dari semua website.
- **G-06:** Menyediakan struktur section CMS yang tetap dan konsisten.
- **G-07:** Mempertahankan identitas visual Respectable Generation: maroon, emas, Islami, elegan, dan modern.
- **G-08:** Menyediakan pengelolaan berita, galeri, kegiatan, dan cabang daerah tanpa perubahan kode.
- **G-09:** Menjaga keamanan akun, media, dan data antarwebsite.

## 3.2 Non-Tujuan

Hal-hal berikut tidak termasuk dalam ruang lingkup versi ini:

- Registrasi dan login anggota/alumni.
- Portal Santri atau portal anggota.
- Direktori anggota yang hanya dapat dilihat setelah login.
- Anggota mengubah profilnya sendiri.
- Fitur chat, forum, atau pesan pribadi.
- Pembayaran, donasi, atau billing berlangganan.
- Aplikasi native Android/iOS.
- CMS page builder bebas yang memungkinkan pengguna membuat section atau layout sendiri.
- Pembuatan section baru, penghapusan section sistem, atau pengurutan ulang section oleh Admin.

## 3.3 Metrik Keberhasilan (Target Awal)

| Metrik | Target awal |
|---|---|
| Ketersediaan halaman publik | Minimal 99,5% per bulan |
| Waktu muat halaman utama | Target LCP di bawah 2,5 detik pada kondisi uji yang disepakati |
| Responsivitas | Tidak ada kerusakan layout pada lebar 360 px hingga desktop |
| Pengelolaan konten | Admin dapat memperbarui konten tanpa bantuan developer |
| Isolasi website | Tidak ada akses lintas website oleh Admin yang tidak ditugaskan |
| Audit aktivitas | Seluruh perubahan konten dan pengelolaan akses tercatat |
| Insiden kebocoran data | 0 insiden yang disebabkan kelemahan kontrol akses |
| Kelengkapan konten | Seluruh informasi wajib website terisi sebelum publikasi |

Target metrik perlu ditinjau kembali setelah baseline performa dan kapasitas hosting diketahui.

# 4. Pengguna dan Hak Akses

## 4.1 Public Visitor

Pengunjung website yang tidak perlu login.

Hak akses:
- Membuka halaman website yang berstatus publik/aktif.
- Melihat profil, visi dan misi, struktur organisasi, statistik, galeri, kegiatan, berita, cabang daerah, dan kontak.
- Membuka detail berita, kegiatan, atau cabang yang dipublikasikan.
- Menggunakan tautan kontak dan media sosial yang tersedia.

Tidak memiliki akses:
- Panel Admin atau Superuser.
- Data draft atau konten yang belum dipublikasikan.
- Endpoint pengelolaan CMS.

## 4.2 Admin

Admin adalah pengelola konten yang ditugaskan oleh Superuser.

Hak akses:
- Login ke panel Admin.
- Melihat daftar website yang ditugaskan kepadanya.
- Memilih website yang sedang dikelola dari daftar penugasan.
- Mengubah konten pada section yang telah disediakan.
- Mengelola item konten di dalam section, sesuai jenis kontennya, misalnya berita, kegiatan, item galeri, dan data cabang.
- Mengunggah, mengganti, dan menghapus media yang digunakan pada website yang ditugaskan.
- Menyimpan draft dan menerbitkan konten jika fitur status publikasi diaktifkan.
- Melihat riwayat aktivitas yang relevan dengan website yang menjadi tanggung jawabnya.

Batasan:
- Admin tidak dapat membuat website baru.
- Admin tidak dapat menugaskan Admin lain.
- Admin tidak dapat mengakses website yang tidak ditugaskan.
- Admin tidak dapat mengubah role atau hak akses Superuser.
- Admin tidak dapat membuat, menghapus, atau mengurutkan ulang section sistem.
- Admin tidak dapat mengubah konfigurasi platform global.
- Admin tidak dapat mengubah domain website kecuali hak tersebut secara eksplisit diberikan pada versi berikutnya.

**Aturan penugasan:** Admin hanya dapat mengelola website yang ditentukan Superuser. Rancangan relasi mendukung seorang Admin ditugaskan ke satu atau beberapa website oleh Superuser; Admin tidak dapat menambahkan penugasan sendiri. Jika kebijakan organisasi menghendaki satu Admin hanya boleh memiliki satu website, pembatasan tersebut dapat diterapkan sebagai aturan konfigurasi.

## 4.3 Superuser

Superuser merupakan pemilik/pengelola tertinggi platform.

Hak akses:
- Melihat seluruh website yang terdaftar.
- Membuat, mengubah, mengaktifkan, menonaktifkan, dan mengarsipkan website.
- Mengelola informasi dasar dan konfigurasi website.
- Membuat, mengubah, menonaktifkan, dan mengelola akun Admin.
- Menugaskan atau mencabut penugasan Admin ke website.
- Masuk ke konteks website mana pun.
- Melihat, membuat, mengubah, menerbitkan, dan menghapus konten pada seluruh website.
- Mengelola seluruh media website.
- Melihat audit log lintas website.
- Mengelola konfigurasi platform yang tidak tersedia bagi Admin.

Superuser tidak harus ditugaskan sebagai Admin untuk dapat mengakses website. Hak lintas website berasal dari role Superuser dan harus divalidasi backend.

## 4.4 Matriks Hak Akses

| Fitur | Public Visitor | Admin | Superuser |
|---|---:|---:|---:|
| Melihat website publik | Ya | Ya | Ya |
| Login CMS | Tidak | Ya | Ya |
| Melihat website di CMS | Tidak | Website yang ditugaskan | Semua website |
| Mengubah konten section | Tidak | Website yang ditugaskan | Semua website |
| Mengelola berita/kegiatan/galeri/cabang | Tidak | Website yang ditugaskan | Semua website |
| Membuat website | Tidak | Tidak | Ya |
| Mengubah konfigurasi website | Tidak | Terbatas pada konten | Ya |
| Membuat akun Admin | Tidak | Tidak | Ya |
| Menugaskan Admin | Tidak | Tidak | Ya |
| Mengelola section sistem | Tidak | Tidak | Tidak melalui CMS standar; perubahan struktur dilakukan melalui pengembangan sistem |
| Melihat audit log | Tidak | Aktivitas website yang ditugaskan | Lintas website |
| Mengelola konfigurasi platform | Tidak | Tidak | Ya |

# 5. Ruang Lingkup Produk

## 5.1 Website Publik

Website publik mencakup:
- Beranda.
- Profil/About.
- Visi dan Misi.
- Sambutan dan struktur organisasi.
- Statistik.
- Galeri.
- Kegiatan.
- Berita dan detail berita.
- Cabang daerah dan detail cabang.
- Kontak.
- Footer.

Navigasi dan section dapat berbeda dalam bentuk halaman atau bagian pada halaman, tetapi struktur yang tersedia tetap ditentukan oleh sistem.

## 5.2 CMS Admin

CMS Admin mencakup:
- Login dan logout.
- Dashboard ringkasan.
- Pemilihan website dari daftar penugasan.
- Pengelolaan identitas website.
- Pengelolaan konten section tetap.
- Pengelolaan berita.
- Pengelolaan kegiatan.
- Pengelolaan galeri dan media.
- Pengelolaan cabang daerah.
- Pengelolaan informasi kontak dan tautan sosial.
- Pratinjau konten.
- Draft dan publikasi jika status publikasi digunakan.
- Riwayat aktivitas.

## 5.3 CMS Superuser

CMS Superuser mencakup:
- Dashboard seluruh website.
- Manajemen website.
- Manajemen akun Admin.
- Penugasan Admin ke website.
- Pengelolaan seluruh konten lintas website.
- Pengelolaan domain dan konfigurasi teknis website.
- Pengelolaan media.
- Audit log.
- Konfigurasi platform.

## 5.4 Di Luar Scope

- Portal anggota/alumni.
- Registrasi dan login anggota.
- Pengelolaan data pribadi anggota.
- Direktori anggota privat.
- Sistem langganan dan billing.
- Page builder bebas.
- Sistem multi-bahasa pada rilis awal.
- Aplikasi mobile native.

# 6. Struktur Website dan Section CMS

Section berikut merupakan struktur tetap yang disediakan sistem. Admin hanya mengubah konten dan media di dalam section yang tersedia.

| Kode | Section | Konten yang dapat dikelola |
|---|---|---|
| SEC-01 | Hero | Judul utama, subjudul, motto, gambar/latar, logo, teks tombol, tautan tombol |
| SEC-02 | About / Profil Angkatan | Deskripsi, sejarah singkat, nilai/identitas angkatan |
| SEC-03 | Vision & Mission | Pernyataan visi dan daftar misi |
| SEC-04 | Leadership / Struktur Organisasi | Nama pengurus, jabatan, foto, deskripsi atau kutipan |
| SEC-05 | Statistics | Label statistik dan nilai yang ditampilkan |
| SEC-06 | Gallery | Kumpulan foto, keterangan, alt text, dan urutan item dalam galeri |
| SEC-07 | Activities | Daftar kegiatan, tanggal, lokasi, gambar, ringkasan, dan detail |
| SEC-08 | News | Daftar berita, gambar utama, tanggal, kategori, ringkasan, dan isi berita |
| SEC-09 | Regional Branches | Nama cabang, wilayah, gambar, deskripsi, dan informasi publik cabang |
| SEC-10 | Contact | Email, nomor telepon, WhatsApp, alamat, peta, dan media sosial |
| SEC-11 | Footer | Nama website, motto, tautan navigasi, kontak ringkas, dan hak cipta |

### 6.1 Aturan Section Tetap

- Semua section di atas disediakan oleh sistem.
- Admin tidak dapat membuat section baru.
- Admin tidak dapat menghapus section sistem.
- Admin tidak dapat mengubah urutan section utama.
- Admin dapat mengubah field konten yang tersedia pada section.
- Admin dapat menambah atau menghapus item data di dalam section yang memang berupa koleksi, seperti berita, kegiatan, galeri, struktur organisasi, atau cabang.
- Penghapusan item konten tidak berarti menghapus section induknya.
- Jika suatu section belum memiliki konten, website menampilkan empty state atau tidak menampilkan blok konten sesuai aturan tampilan yang ditetapkan.
- Perubahan struktur section hanya dilakukan melalui perubahan kode dan proses rilis sistem, bukan melalui CMS.

### 6.2 Aturan Konten

- Field wajib divalidasi sebelum disimpan atau diterbitkan.
- Gambar harus memiliki teks alternatif jika bermakna bagi informasi.
- Tanggal disimpan dengan format yang konsisten dan ditampilkan sesuai zona waktu website.
- Slug berita/kegiatan/cabang harus unik dalam lingkup website.
- Konten yang belum dipublikasikan tidak boleh muncul di halaman publik.
- Penghapusan konten penting sebaiknya menggunakan soft delete atau mekanisme pemulihan sesuai keputusan implementasi.
- Editor konten harus menyediakan pratinjau sebelum publikasi.

# 7. Kebutuhan Fungsional

Prioritas:
- **MUST:** wajib untuk rilis awal.
- **SHOULD:** sangat dianjurkan.
- **COULD:** dapat dikerjakan setelah rilis awal.

## 7.1 Website Publik

| ID | Prioritas | Kebutuhan | Kriteria |
|---|---|---|---|
| PUB-01 | MUST | Website dapat dibuka tanpa login | Pengunjung dapat membuka URL publik tanpa sesi |
| PUB-02 | MUST | Beranda menampilkan section yang dikonfigurasi | Konten berasal dari CMS/API, bukan hardcoded |
| PUB-03 | MUST | Navigasi publik | Tautan menuju section/halaman yang tersedia berfungsi |
| PUB-04 | MUST | Halaman berita | Menampilkan berita yang berstatus publik |
| PUB-05 | MUST | Detail berita | Menampilkan isi berita berdasarkan slug/id |
| PUB-06 | MUST | Halaman cabang daerah | Menampilkan daftar cabang yang dipublikasikan |
| PUB-07 | MUST | Detail cabang | Menampilkan informasi cabang yang dipublikasikan |
| PUB-08 | MUST | Galeri | Gambar dapat dibuka dalam tampilan detail/lightbox |
| PUB-09 | MUST | Kontak dan tautan sosial | Tautan menggunakan data CMS |
| PUB-10 | MUST | Responsif | Layout bekerja pada ponsel, tablet, dan desktop |
| PUB-11 | SHOULD | SEO dasar | Metadata title, description, canonical, dan Open Graph |
| PUB-12 | SHOULD | Sitemap dan robots | Halaman publik yang relevan dapat diindeks mesin pencari |
| PUB-13 | SHOULD | Aksesibilitas | Navigasi keyboard, alt text, kontras, dan fokus terlihat |
| PUB-14 | COULD | Pencarian berita | Pengunjung dapat mencari berita berdasarkan kata kunci |
| PUB-15 | COULD | Filter berita/kegiatan | Pengunjung dapat memfilter berdasarkan kategori atau waktu |

## 7.2 Autentikasi dan Sesi

| ID | Prioritas | Kebutuhan | Kriteria |
|---|---|---|---|
| AUTH-01 | MUST | Login Admin dan Superuser | Pengguna masuk menggunakan kredensial yang valid |
| AUTH-02 | MUST | Logout | Sesi diakhiri dan cookie autentikasi dibersihkan |
| AUTH-03 | MUST | Penyimpanan token aman | Token tidak disimpan di localStorage/sessionStorage |
| AUTH-04 | MUST | Pembatasan percobaan login | Percobaan berulang dibatasi oleh backend |
| AUTH-05 | MUST | Pesan login aman | Pesan gagal tidak membocorkan apakah username atau password yang salah |
| AUTH-06 | MUST | Proteksi halaman CMS | Halaman CMS membutuhkan autentikasi dan otorisasi |
| AUTH-07 | MUST | Validasi role di backend | Role dari klien tidak dapat digunakan untuk menaikkan hak akses |
| AUTH-08 | SHOULD | Reset password | Superuser dapat melakukan reset sesuai kebijakan keamanan |
| AUTH-09 | SHOULD | Rotasi refresh token | Refresh token dirotasi dan token lama tidak dapat digunakan kembali sesuai kebijakan |
| AUTH-10 | SHOULD | Pengakhiran sesi | Superuser dapat mencabut sesi akun jika diperlukan |

## 7.3 Admin CMS

| ID | Prioritas | Kebutuhan | Kriteria |
|---|---|---|---|
| ADM-01 | MUST | Dashboard Admin | Menampilkan ringkasan website yang ditugaskan |
| ADM-02 | MUST | Daftar website tugas | Admin hanya melihat website yang ditugaskan |
| ADM-03 | MUST | Memilih website aktif | Admin dapat berpindah hanya di antara website yang ditugaskan |
| ADM-04 | MUST | Edit konten section | Form mengikuti field section tetap |
| ADM-05 | MUST | Kelola berita | Admin dapat membuat, mengubah, menerbitkan, mengarsipkan/menghapus berita sesuai izin |
| ADM-06 | MUST | Kelola kegiatan | Admin dapat membuat dan mengelola item kegiatan |
| ADM-07 | MUST | Kelola galeri | Admin dapat menambah, mengganti, menghapus, dan mengatur urutan foto di dalam galeri |
| ADM-08 | MUST | Kelola cabang | Admin dapat mengelola item cabang daerah |
| ADM-09 | MUST | Kelola struktur organisasi | Admin dapat mengubah nama, jabatan, foto, dan urutan tampilan anggota struktur di dalam section |
| ADM-10 | MUST | Kelola kontak | Admin dapat memperbarui informasi kontak dan media sosial |
| ADM-11 | MUST | Unggah media | Admin dapat mengunggah media untuk website yang ditugaskan |
| ADM-12 | MUST | Pratinjau | Admin dapat melihat pratinjau sebelum publikasi |
| ADM-13 | SHOULD | Draft | Admin dapat menyimpan konten tanpa menampilkannya ke publik |
| ADM-14 | SHOULD | Riwayat aktivitas | Admin dapat melihat aktivitas yang relevan pada website tugas |
| ADM-15 | MUST | Batas section | UI tidak menyediakan aksi membuat, menghapus, atau mengurutkan section utama |

## 7.4 Superuser CMS

| ID | Prioritas | Kebutuhan | Kriteria |
|---|---|---|---|
| SU-01 | MUST | Dashboard global | Menampilkan ringkasan seluruh website |
| SU-02 | MUST | Daftar website | Superuser dapat melihat dan mencari semua website |
| SU-03 | MUST | Buat website | Superuser dapat membuat website baru |
| SU-04 | MUST | Ubah website | Superuser dapat mengubah informasi website |
| SU-05 | MUST | Aktif/nonaktif website | Website nonaktif tidak disajikan sebagai website publik aktif |
| SU-06 | MUST | Kelola akun Admin | Superuser dapat membuat, mengubah, dan menonaktifkan akun Admin |
| SU-07 | MUST | Penugasan Admin | Superuser dapat menugaskan atau mencabut Admin pada website |
| SU-08 | MUST | Akses konten lintas website | Superuser dapat masuk ke konteks website mana pun |
| SU-09 | MUST | Edit seluruh konten | Superuser dapat mengelola semua section dan item konten seluruh website |
| SU-10 | MUST | Kelola media | Superuser dapat mengelola media seluruh website |
| SU-11 | MUST | Audit log global | Superuser dapat meninjau aktivitas lintas website |
| SU-12 | SHOULD | Konfigurasi domain | Superuser dapat mengatur domain/subdomain website |
| SU-13 | SHOULD | Impersonation yang terkontrol | Jika disediakan, tindakan Superuser dalam konteks Admin harus tercatat jelas; tidak boleh menyamarkan identitas pelaku |

## 7.5 Manajemen Media

| ID | Prioritas | Kebutuhan | Kriteria |
|---|---|---|---|
| MEDIA-01 | MUST | Unggah gambar | File divalidasi tipe dan ukuran di backend |
| MEDIA-02 | MUST | Penyimpanan terpusat | Media disimpan di object storage, bukan sebagai blob database |
| MEDIA-03 | MUST | Pratinjau | CMS menampilkan pratinjau media |
| MEDIA-04 | MUST | Penggantian media | Admin dapat mengganti media pada website yang ditugaskan |
| MEDIA-05 | MUST | Isolasi media | Hak akses media mengikuti website pemiliknya |
| MEDIA-06 | SHOULD | Optimasi gambar | Gambar dioptimalkan untuk ukuran dan format web |
| MEDIA-07 | SHOULD | Penghapusan aman | Media yang masih dipakai konten tidak dapat dihapus tanpa konfirmasi/penanganan referensi |

## 7.6 Audit Log

| ID | Prioritas | Kebutuhan | Kriteria |
|---|---|---|---|
| AUD-01 | MUST | Catat login penting | Login berhasil/gagal dan logout dicatat sesuai kebijakan |
| AUD-02 | MUST | Catat perubahan konten | Create, update, publish, archive, dan delete dicatat |
| AUD-03 | MUST | Catat penugasan Admin | Perubahan akses website dicatat |
| AUD-04 | MUST | Catat perubahan website | Pembuatan, perubahan, aktivasi, dan penonaktifan dicatat |
| AUD-05 | MUST | Identitas pelaku | Log menyimpan user, role, website, waktu, dan jenis aksi |
| AUD-06 | SHOULD | Filter audit log | Superuser dapat memfilter berdasarkan pengguna, website, aksi, dan rentang waktu |

# 8. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-01 | Setiap website memiliki identitas dan konfigurasi sendiri. |
| BR-02 | Setiap data CMS yang terkait website wajib memiliki `website_id`. |
| BR-03 | Admin hanya dapat membaca dan mengubah data dari website yang ditugaskan kepadanya. |
| BR-04 | Penugasan Admin hanya dapat dibuat atau diubah oleh Superuser. |
| BR-05 | Admin tidak dapat mengubah `website_id` untuk memperoleh akses ke website lain. |
| BR-06 | Superuser dapat mengakses seluruh website tanpa harus tercatat sebagai Admin pada website tersebut. |
| BR-07 | Superuser dapat mengedit seluruh konten dari semua website. |
| BR-08 | Pengunjung publik hanya dapat melihat website aktif dan konten yang dipublikasikan. |
| BR-09 | Website nonaktif tidak ditampilkan sebagai website publik aktif dan akses pengelolaan mengikuti kebijakan Superuser. |
| BR-10 | Section CMS utama ditentukan oleh sistem dan tidak dapat dibuat/dihapus/diurutkan ulang oleh Admin. |
| BR-11 | Admin dapat mengelola item di dalam section koleksi, misalnya berita, kegiatan, galeri, dan cabang. |
| BR-12 | Slug konten harus unik dalam lingkup website, bukan harus unik secara global. |
| BR-13 | Media yang diunggah harus terhubung dengan website pemiliknya. |
| BR-14 | Semua perubahan konten penting harus menghasilkan audit log. |
| BR-15 | Data draft tidak boleh tampil di halaman publik. |
| BR-16 | Penghapusan website dan konten penting harus melalui konfirmasi dan mengikuti kebijakan retensi. |
| BR-17 | Superuser adalah role lintas website; Admin bukan role global. |
| BR-18 | Hak akses harus diperiksa di backend pada setiap request, bukan hanya dengan menyembunyikan menu di frontend. |

# 9. Alur Pengguna End-to-End

## 9.1 Pengunjung Publik

1. Pengunjung membuka domain website.
2. Frontend meminta konten publik website terkait kepada API.
3. Backend memeriksa status website dan status publikasi konten.
4. Website menampilkan beranda dan navigasi.
5. Pengunjung membuka berita, kegiatan, galeri, atau detail cabang.
6. Pengunjung menggunakan tautan kontak atau media sosial jika diperlukan.

## 9.2 Superuser Membuat Website dan Menugaskan Admin

1. Superuser login.
2. Superuser membuka dashboard global.
3. Superuser memilih menu Website.
4. Superuser membuat website dan mengisi identitas dasar.
5. Sistem membuat konfigurasi awal dan struktur section tetap.
6. Superuser membuat atau memilih akun Admin.
7. Superuser menugaskan Admin ke website.
8. Sistem menyimpan relasi penugasan.
9. Admin dapat melihat website tersebut setelah login.

## 9.3 Admin Mengelola Konten

1. Admin login.
2. Backend memvalidasi akun dan role.
3. Admin melihat daftar website yang ditugaskan.
4. Admin memilih website yang akan dikelola.
5. Admin membuka section, misalnya Berita.
6. Admin membuat atau mengubah item konten.
7. Backend memvalidasi hak akses berdasarkan user dan `website_id`.
8. Admin menyimpan draft atau menerbitkan konten.
9. Perubahan dicatat dalam audit log.
10. Konten yang dipublikasikan tersedia pada website publik.

## 9.4 Superuser Mengedit Website Mana Pun

1. Superuser login.
2. Superuser membuka daftar website.
3. Superuser memilih website.
4. Sistem membuka konteks pengelolaan website.
5. Superuser mengedit section atau item konten.
6. Backend mengizinkan akses berdasarkan role Superuser.
7. Perubahan disimpan dan dicatat dengan identitas Superuser sebagai pelaku.

## 9.5 Pencabutan Penugasan Admin

1. Superuser membuka detail website atau akun Admin.
2. Superuser mencabut penugasan Admin.
3. Backend menghapus/menonaktifkan relasi penugasan.
4. Request Admin berikutnya ke website tersebut ditolak.
5. Perubahan tercatat di audit log.

# 10. Model Data Konseptual

Model berikut merupakan rancangan awal. Detail kolom, tipe data, constraint, dan relasi final ditetapkan saat desain database.

| Entitas | Fungsi |
|---|---|
| `users` | Akun Admin dan Superuser |
| `websites` | Data setiap website/tenant |
| `website_admins` | Relasi penugasan Admin ke website |
| `website_settings` | Konfigurasi dan identitas website |
| `website_sections` | Instance section tetap untuk setiap website |
| `section_contents` | Konten konfigurasi section |
| `news` | Berita dan artikel |
| `activities` | Data kegiatan |
| `galleries` | Galeri foto |
| `gallery_items` | Item foto dalam galeri |
| `branches` | Data cabang daerah |
| `leadership_members` | Data struktur organisasi |
| `media` | Metadata media yang disimpan di object storage |
| `navigation_items` | Tautan navigasi jika bagian navigasi dibuat dapat dikelola |
| `refresh_tokens` | Token refresh yang disimpan dalam bentuk hash |
| `activity_logs` | Catatan aktivitas pengguna |
| `domains` | Domain/subdomain yang terhubung ke website, bila multi-domain diaktifkan |

## 10.1 Relasi Inti

- Satu website memiliki banyak konten.
- Satu website memiliki konfigurasi section tetap.
- Admin dapat ditugaskan ke satu atau beberapa website oleh Superuser.
- Satu website dapat memiliki satu atau beberapa Admin.
- Superuser dapat mengakses seluruh website berdasarkan role.
- Media terkait dengan website pemiliknya.
- Audit log dapat merujuk pada pengguna dan website terkait.

## 10.2 Isolasi Tenant

Platform menggunakan pendekatan shared database dan shared schema sebagai rancangan awal. Setiap tabel data milik website menyimpan `website_id`.

Ketentuan:
- `website_id` untuk operasi Admin diambil dari konteks akses yang sudah divalidasi backend.
- Backend tidak boleh mempercayai `website_id` dari body/query sebagai bukti hak akses.
- Repository/service harus menerapkan filter website untuk seluruh operasi Admin.
- Superuser dapat melakukan operasi lintas website melalui jalur otorisasi khusus.
- Unique constraint untuk slug/kode konten yang relevan sebaiknya menggunakan kombinasi `website_id` dan nilai unik.
- Uji otomatis wajib membuktikan Admin Website A tidak dapat membaca atau mengubah data Website B.

# 11. Arsitektur Teknis

## 11.1 Rekomendasi Tech Stack

Stack berikut direkomendasikan untuk Respectable dengan mengadaptasi pola teknis pada dokumentasi Markaz.

| Lapisan | Teknologi rekomendasi | Catatan |
|---|---|---|
| Frontend framework | Next.js App Router | Website publik dan dashboard |
| UI | React + TypeScript strict | Komponen bertipe |
| Styling | Tailwind CSS | Token desain melalui CSS variables |
| Komponen | Radix UI + komponen lokal | Disesuaikan dengan design system |
| Data client | TanStack Query | Cache dan sinkronisasi data CMS |
| Tabel | TanStack Table | Untuk tabel Admin/Superuser bila diperlukan |
| Form | React Hook Form + Zod | Validasi form |
| Backend | Node.js + Express + TypeScript | REST API |
| Validasi backend | Zod | Validasi request dan DTO |
| Database | PostgreSQL 15+ | Database relasional |
| ORM | Prisma (opsi rekomendasi) | Perlu diputuskan saat implementasi; constraint khusus dapat memakai SQL migration |
| API contract | OpenAPI 3.1 | Dokumentasi kontrak frontend-backend |
| Object storage | Cloudflare R2 atau layanan S3-compatible | Penyimpanan gambar/media |
| Authentication | JWT access token + opaque refresh token | Token dikelola melalui BFF dan cookie aman |
| Password hashing | Argon2id atau bcrypt | Password tidak disimpan polos |
| Testing | Vitest, Testing Library, MSW, Playwright | Unit, integrasi frontend, dan E2E |
| Lint/format | ESLint + Prettier | Konsistensi kode |

**Catatan penting:** PostgreSQL, Prisma, dan R2 adalah rekomendasi rancangan untuk Respectable. Prisma pada dokumen backend Markaz dinyatakan sebagai asumsi yang dapat diganti; karena itu pemilihan ORM final perlu dikonfirmasi saat implementasi. Tidak ada kebutuhan Redis yang ditetapkan dalam PRD versi ini.

## 11.2 Diagram Arsitektur

```text
                         PUBLIC VISITOR
                               |
                               v
                    Next.js Public Website
                               |
                               v
                         Public BFF/API
                               |
                               v
                         Express REST API
                               |
                 +-------------+-------------+
                 |                           |
                 v                           v
             PostgreSQL                 Object Storage
          (website/content)             (R2 / S3)


                   ADMIN / SUPERUSER
                           |
                           v
                    Next.js CMS
                           |
                           v
                    Next.js BFF
             (session, cookies, proxy)
                           |
                           v
                    Express REST API
                           |
              +------------+------------+
              |                         |
              v                         v
          PostgreSQL              Object Storage
       (RBAC + tenant data)          (R2 / S3)
```

## 11.3 Pemisahan Tanggung Jawab

**Next.js**
- Merender website publik.
- Menyediakan UI Admin dan Superuser.
- Menyediakan BFF untuk mengelola sesi dan meneruskan request terautentikasi.
- Tidak menjadi satu-satunya tempat validasi otorisasi.

**Express API**
- Menjadi sumber kebenaran untuk autentikasi dan otorisasi.
- Memvalidasi role dan penugasan website.
- Menjalankan aturan bisnis.
- Mengelola data website dan konten.
- Mengelola unggahan media.
- Menulis audit log.

**PostgreSQL**
- Menyimpan akun, website, penugasan, konfigurasi, konten, dan audit log.

**Object Storage**
- Menyimpan file gambar dan media.
- Database hanya menyimpan metadata dan referensi URL/key file.

## 11.4 Struktur Backend

Struktur modular yang direkomendasikan:

```text
src/
  modules/
    auth/
    users/
    websites/
    website-admins/
    website-settings/
    cms-sections/
    news/
    activities/
    galleries/
    branches/
    leadership/
    media/
    domains/
    audit-logs/
  middleware/
    auth/
    tenant-guard/
    rbac/
    validate/
    rate-limit/
  common/
    database/
    storage/
    errors/
    logger/
  routes/
  app.ts
  server.ts
```

Alur request:

```text
Route
  -> Middleware Authentication
  -> Middleware RBAC / Website Access
  -> Request Validation
  -> Controller
  -> Service
  -> Repository
  -> PostgreSQL / Object Storage
```

Controller tidak memuat logika bisnis utama. Service menerapkan aturan bisnis. Repository menangani akses data dan filter tenant.

## 11.5 BFF dan Autentikasi

Alur yang direkomendasikan:
1. Browser mengirim kredensial ke route autentikasi BFF.
2. BFF meneruskan request ke Express API.
3. Backend memverifikasi password dan role.
4. Backend mengembalikan access token dan refresh token.
5. BFF menyimpan token pada cookie `httpOnly`, `Secure` di produksi, dan `SameSite` yang sesuai.
6. Request CMS melewati BFF.
7. BFF menambahkan Bearer access token ketika meneruskan request ke backend.
8. Jika access token kedaluwarsa, BFF menjalankan mekanisme refresh sesuai kontrak backend.
9. Jika refresh gagal, sesi dibersihkan dan pengguna diminta login kembali.

Ketentuan:
- Token tidak disimpan di `localStorage` atau `sessionStorage`.
- Cookie autentikasi tidak dapat dibaca JavaScript di browser.
- Backend tetap memvalidasi token pada setiap request.
- Mekanisme refresh token rotation, reuse detection, dan penanganan request paralel harus didefinisikan konsisten antara frontend dan backend serta diuji.
- Jangan mengasumsikan grace period refresh token tersedia kecuali benar-benar dirancang dan diimplementasikan.

# 12. Desain API

Semua endpoint menggunakan prefix versi, misalnya `/api/v1`.

Contoh endpoint konseptual berikut adalah rancangan awal, bukan kontrak API final.

## 12.1 Authentication

| Method | Endpoint | Fungsi | Akses |
|---|---|---|---|
| POST | `/auth/login` | Login Admin/Superuser | Publik |
| POST | `/auth/refresh` | Refresh sesi | Cookie/token refresh |
| POST | `/auth/logout` | Logout dan revoke refresh token | Login |
| GET | `/auth/me` | Informasi pengguna dan role | Login |
| POST | `/auth/change-password` | Mengubah password | Login |

## 12.2 Public Website

| Method | Endpoint | Fungsi | Akses |
|---|---|---|---|
| GET | `/public/websites/:slug` | Informasi dasar website publik | Publik |
| GET | `/public/websites/:slug/home` | Konten beranda | Publik |
| GET | `/public/websites/:slug/news` | Daftar berita terbit | Publik |
| GET | `/public/websites/:slug/news/:newsSlug` | Detail berita terbit | Publik |
| GET | `/public/websites/:slug/activities` | Daftar kegiatan terbit | Publik |
| GET | `/public/websites/:slug/galleries` | Daftar galeri publik | Publik |
| GET | `/public/websites/:slug/branches` | Daftar cabang publik | Publik |
| GET | `/public/websites/:slug/branches/:branchSlug` | Detail cabang publik | Publik |

## 12.3 Admin Website dan Konten

| Method | Endpoint | Fungsi | Akses |
|---|---|---|---|
| GET | `/admin/websites` | Daftar website yang ditugaskan | Admin |
| GET | `/admin/websites/:websiteId` | Detail website dalam lingkup akses | Admin |
| GET | `/admin/websites/:websiteId/content` | Mengambil konten CMS | Admin |
| PATCH | `/admin/websites/:websiteId/sections/:sectionKey` | Mengubah konten section | Admin |
| GET/POST | `/admin/websites/:websiteId/news` | Daftar/buat berita | Admin |
| PATCH/DELETE | `/admin/websites/:websiteId/news/:id` | Ubah/hapus berita | Admin |
| GET/POST | `/admin/websites/:websiteId/activities` | Daftar/buat kegiatan | Admin |
| GET/POST | `/admin/websites/:websiteId/galleries` | Daftar/buat galeri | Admin |
| GET/POST | `/admin/websites/:websiteId/branches` | Daftar/buat cabang | Admin |
| POST | `/admin/websites/:websiteId/media` | Unggah media | Admin |

Setiap endpoint Admin wajib memeriksa bahwa `websiteId` termasuk dalam penugasan pengguna.

## 12.4 Superuser

| Method | Endpoint | Fungsi | Akses |
|---|---|---|---|
| GET | `/superuser/websites` | Daftar seluruh website | Superuser |
| POST | `/superuser/websites` | Membuat website | Superuser |
| GET/PATCH | `/superuser/websites/:id` | Detail/ubah website | Superuser |
| PATCH | `/superuser/websites/:id/status` | Aktif/nonaktif website | Superuser |
| GET/POST | `/superuser/users` | Daftar/buat akun Admin | Superuser |
| PATCH | `/superuser/users/:id` | Ubah/aktif/nonaktif Admin | Superuser |
| POST | `/superuser/websites/:id/admins` | Menugaskan Admin | Superuser |
| DELETE | `/superuser/websites/:id/admins/:userId` | Mencabut penugasan Admin | Superuser |
| GET | `/superuser/audit-logs` | Audit log lintas website | Superuser |

Superuser juga dapat menggunakan endpoint pengelolaan konten lintas website melalui otorisasi khusus. Implementasi dapat menggunakan route khusus Superuser atau service yang sama dengan policy berbeda, tetapi tidak boleh mengandalkan manipulasi parameter dari frontend.

## 12.5 Konvensi API

- Request divalidasi di backend.
- Respons sukses dan error menggunakan format konsisten.
- Error menggunakan kode yang stabil agar frontend dapat memetakan pesan.
- Pagination dilakukan di server.
- Timestamp menggunakan ISO 8601.
- Tanggal konten menggunakan format yang konsisten.
- Upload file memiliki batas ukuran dan tipe.
- Endpoint publik hanya mengembalikan data yang memang boleh ditampilkan.
- Endpoint internal tidak boleh terekspos tanpa autentikasi.

# 13. UX dan Design System

## 13.1 Arah Visual

Identitas Respectable Generation:
- Islami.
- Elegan.
- Modern.
- Profesional.
- Hangat dan berkarakter.
- Tidak terlalu ramai ornamen.

Warna utama:
- Maroon tua: `#4a1216`
- Maroon utama: `#7a1f27`
- Maroon lembut: `#9c2f3a`
- Emas: `#c5a059`
- Emas terang: `#e3c483`
- Krem: `#faf7f0`
- Tinta: `#16211d`
- Abu teks: `#5b6b66`

Nilai warna dapat disesuaikan saat proses desain visual, tetapi maroon dan emas harus tetap menjadi identitas dominan.

## 13.2 Tipografi

- Poppins untuk navigasi, judul, dan tombol.
- Amiri atau serif yang sesuai untuk motto/kutipan bernuansa Islami.
- Ukuran dan bobot font menggunakan token agar konsisten.
- Teks panjang harus nyaman dibaca pada ponsel.

## 13.3 Komponen dan Interaksi

- Navbar sticky.
- Navigasi mobile menggunakan menu hamburger.
- Kartu konten dengan hierarki visual jelas.
- Galeri dengan lightbox.
- Hover dan transisi halus.
- Animasi dekoratif tidak boleh mengganggu aksesibilitas atau performa.
- Hormati `prefers-reduced-motion`.
- Form CMS memiliki label, helper text, validasi, dan pesan error yang jelas.
- Aksi hapus dan publikasi harus meminta konfirmasi.

## 13.4 CMS UX

- Sidebar untuk navigasi modul.
- Pemilih website terlihat jelas jika Admin memiliki lebih dari satu penugasan.
- Nama website aktif harus selalu terlihat agar Admin tidak salah mengedit website.
- Form section hanya menampilkan field yang relevan.
- Pratinjau konten tersedia sebelum publikasi.
- Empty state menjelaskan tindakan berikutnya.
- Pesan sukses dan gagal harus spesifik.
- Perubahan yang belum disimpan harus diberi peringatan ketika pengguna meninggalkan halaman.

# 14. Kebutuhan Non-Fungsional

## 14.1 Keamanan

- Password di-hash dengan Argon2id atau bcrypt.
- Token disimpan melalui cookie `httpOnly`, `Secure` di produksi.
- Backend menerapkan autentikasi dan RBAC.
- Tenant isolation diterapkan pada setiap operasi data Admin.
- Rate limiting diterapkan pada login dan endpoint sensitif.
- Validasi input dilakukan di backend.
- Upload media memvalidasi MIME type, ekstensi, ukuran, dan nama file.
- File `.env`, kredensial, dan secret tidak boleh masuk repositori.
- HTTPS wajib di produksi.
- Header keamanan dikonfigurasi.
- CORS dibatasi pada origin yang diperlukan.
- Audit log tidak boleh menyimpan password, token, atau secret.
- Aksi sensitif harus tercatat.
- Superuser lintas website tetap harus melalui jalur otorisasi yang eksplisit.

## 14.2 Performa

- Halaman publik menggunakan strategi rendering dan caching yang sesuai.
- Konten publik dapat di-cache dengan invalidasi setelah publikasi.
- Gambar dioptimalkan dan menggunakan lazy loading bila sesuai.
- Daftar berita/kegiatan menggunakan pagination.
- Dashboard tidak mengambil semua data sekaligus.
- Target Core Web Vitals ditetapkan pada tahap pengujian dan disesuaikan dengan infrastruktur.

## 14.3 Aksesibilitas

- Semua fungsi utama dapat diakses dengan keyboard.
- Fokus keyboard terlihat.
- Gambar informatif memiliki alt text.
- Kontras teks memadai.
- Status tidak hanya dibedakan melalui warna.
- Heading tersusun secara hierarkis.
- Dialog mengelola fokus dengan benar.
- Animasi mengikuti `prefers-reduced-motion`.

## 14.4 Responsivitas dan Kompatibilitas

- Mendukung lebar layar mulai sekitar 360 px.
- Tampilan desktop, tablet, dan ponsel diuji.
- Tidak ada overflow horizontal yang tidak disengaja.
- Browser modern: Chrome, Edge, Firefox, dan Safari versi terbaru.
- Area sentuh tombol dan kontrol cukup besar untuk penggunaan ponsel.

## 14.5 Keandalan dan Pemulihan

- Database memiliki backup terjadwal.
- Backup disimpan terpisah dari server utama.
- Prosedur restore diuji.
- Error tidak menampilkan stack trace atau detail internal kepada pengunjung.
- Kegagalan penyimpanan tidak menghapus data form yang sedang dikerjakan jika dapat dihindari.
- Perubahan konten penting dapat ditelusuri melalui audit log.

# 15. Pengujian dan Acceptance Criteria

## 15.1 Pengujian Fungsional

- Pengunjung dapat membuka website tanpa login.
- Pengunjung hanya melihat konten yang dipublikasikan.
- Admin dapat login dan melihat website yang ditugaskan.
- Admin dapat mengubah konten website yang ditugaskan.
- Admin tidak dapat membuka atau mengubah website yang tidak ditugaskan.
- Admin tidak dapat membuat website atau menugaskan Admin.
- Admin tidak dapat membuat, menghapus, atau mengurutkan ulang section utama.
- Superuser dapat membuat website.
- Superuser dapat membuat akun Admin.
- Superuser dapat menugaskan dan mencabut penugasan Admin.
- Superuser dapat mengakses seluruh website.
- Superuser dapat mengubah konten seluruh website.
- Perubahan konten menghasilkan audit log.
- Media hanya dapat dikelola oleh pengguna yang berhak.

## 15.2 Pengujian Isolasi Tenant

Skenario wajib:
1. Buat Website A dan Website B.
2. Buat Admin A yang hanya ditugaskan ke Website A.
3. Login sebagai Admin A.
4. Pastikan Admin A dapat membaca dan mengubah Website A.
5. Coba akses endpoint Website B dengan mengganti ID pada URL.
6. Pastikan backend menolak request.
7. Coba mengirim `website_id` Website B pada body request.
8. Pastikan backend tetap menolak request.
9. Login sebagai Superuser.
10. Pastikan Superuser dapat membaca dan mengubah Website A maupun Website B.
11. Pastikan semua tindakan tercatat pada audit log.

## 15.3 Pengujian Section Tetap

- Admin dapat mengubah konten Hero.
- Admin dapat mengubah About dan Vision & Mission.
- Admin dapat mengelola item berita, kegiatan, galeri, dan cabang.
- Admin tidak menemukan fungsi untuk menambahkan section utama.
- Request API untuk membuat atau menghapus section utama ditolak.
- Urutan section utama tidak dapat diubah melalui endpoint Admin.
- Superuser juga tidak mengubah struktur section melalui CMS standar; perubahan struktur dilakukan melalui pengembangan sistem.

## 15.4 Definisi Selesai (Definition of Done)

Fitur dinyatakan selesai apabila:
- Kebutuhan fungsional terpenuhi.
- Validasi frontend dan backend tersedia.
- Hak akses diuji.
- Isolasi tenant diuji otomatis.
- Audit log berjalan untuk aksi penting.
- Tampilan responsif.
- Tidak ada error kritis pada pengujian.
- Dokumentasi API diperbarui.
- Perubahan telah melalui code review.
- Backup dan konfigurasi deployment tersedia untuk rilis produksi.

# 16. Deployment dan Operasional

## 16.1 Lingkungan

- Development: lingkungan lokal developer.
- Staging: lingkungan uji sebelum produksi.
- Production: domain publik Respectable dan domain CMS.

## 16.2 Komponen Deployment

- Next.js frontend.
- Express backend.
- PostgreSQL.
- Object storage (Cloudflare R2 atau S3-compatible).
- Reverse proxy seperti Nginx atau layanan setara.
- HTTPS/TLS.
- Environment variables untuk konfigurasi.
- Monitoring log dan status layanan.

## 16.3 Domain

Rancangan domain dapat menggunakan:
- Domain publik: `respectable-generation.example`
- CMS: `cms.respectable-generation.example`
- API: `api.respectable-generation.example`

Nama domain di atas hanya contoh dan harus diganti dengan domain resmi yang dimiliki.

Untuk multi-website, setiap website dapat menggunakan slug/subdomain atau domain khusus. Pemetaan domain ke `website_id` harus divalidasi backend dan tidak boleh ditentukan secara bebas oleh input pengguna.

## 16.4 Backup dan Pemeliharaan

- Backup database otomatis.
- Uji pemulihan backup secara berkala.
- Kebijakan retensi backup ditetapkan pemilik produk.
- Perbarui dependency secara berkala.
- Audit keamanan sebelum rilis besar.
- Pantau error API, kegagalan login, dan kapasitas storage.

# 17. Roadmap Implementasi

## M0 — Fondasi dan Infrastruktur
- Finalisasi desain UI.
- Setup repository frontend dan backend.
- Setup database.
- Setup autentikasi dan RBAC.
- Setup object storage.
- Setup kontrak API.
- Setup pipeline development/staging.

## M1 — Multi-Website dan Hak Akses
- CRUD website oleh Superuser.
- CRUD akun Admin.
- Penugasan Admin.
- Middleware tenant guard.
- Audit log dasar.
- Pengujian isolasi tenant.

## M2 — CMS Konten
- Section tetap.
- Editor Hero, About, Vision & Mission.
- Struktur organisasi dan statistik.
- Berita.
- Kegiatan.
- Galeri dan media.
- Cabang daerah.
- Kontak dan footer.
- Pratinjau dan publikasi.

## M3 — Website Publik
- Integrasi API konten.
- Halaman beranda.
- Halaman berita dan detail.
- Halaman cabang dan detail.
- Galeri.
- SEO dasar.
- Responsivitas dan aksesibilitas.

## M4 — Hardening dan Rilis
- Pengujian end-to-end.
- Pengujian keamanan.
- Pengujian isolasi tenant.
- Optimasi performa.
- Backup dan restore.
- Deployment production.
- Dokumentasi operasional.

# 18. Risiko dan Pertanyaan yang Perlu Diputuskan

| No. | Topik | Risiko/Keputusan |
|---|---|---|
| 1 | Jumlah website per Admin | Rancangan mendukung satu Admin ditugaskan ke beberapa website. Konfirmasi apakah perlu dibatasi satu website per Admin. |
| 2 | Domain website | Tentukan apakah setiap website memakai subdomain, domain khusus, atau keduanya. |
| 3 | Publikasi konten | Tentukan apakah Admin dapat langsung menerbitkan atau perlu persetujuan Superuser. |
| 4 | Penghapusan konten | Tentukan apakah penghapusan permanen diperbolehkan atau menggunakan arsip/soft delete. |
| 5 | Identitas visual per website | Tentukan apakah semua website wajib memakai identitas Respectable atau dapat memiliki logo/warna sendiri. |
| 6 | ORM | Prisma direkomendasikan, tetapi perlu keputusan final saat implementasi backend. |
| 7 | Refresh token | Tetapkan kebijakan rotasi, reuse detection, dan request paralel secara konsisten pada frontend/backend. |
| 8 | Backup dan retensi | Tentukan frekuensi, lama penyimpanan, dan target pemulihan. |
| 9 | Persetujuan publikasi | Tentukan apakah dibutuhkan workflow review/persetujuan konten pada versi awal. |
| 10 | Multi-bahasa | Bahasa Indonesia menjadi bahasa awal; dukungan bahasa lain dapat masuk roadmap berikutnya. |

# 19. Glosarium

| Istilah | Definisi |
|---|---|
| Website | Satu situs publik yang dikelola di dalam platform |
| Multi-website | Satu platform yang mengelola beberapa website |
| CMS | Content Management System untuk mengelola konten |
| Public Visitor | Pengunjung tanpa akun |
| Admin | Pengelola konten pada website yang ditugaskan |
| Superuser | Pengelola tertinggi yang memiliki akses lintas website |
| Tenant | Batas data dan akses untuk satu website |
| `website_id` | Identitas website yang menjadi lingkup data |
| Section | Bagian tetap pada struktur halaman website |
| Item konten | Data yang berada di dalam section, misalnya berita atau foto |
| BFF | Backend for Frontend, lapisan perantara frontend dan backend |
| RBAC | Role-Based Access Control |
| Audit Log | Catatan aktivitas pengguna dan perubahan data |

---

# 20. Ringkasan Keputusan Produk

1. Produk berfokus pada website publik dan CMS, bukan portal anggota.
2. Pengunjung publik tidak perlu login.
3. Admin hanya dapat mengelola website yang ditugaskan oleh Superuser.
4. Superuser dapat mengelola seluruh website dan mengedit seluruh kontennya.
5. CMS menggunakan section tetap yang disediakan sistem.
6. Admin tidak dapat menambah, menghapus, atau mengurutkan ulang section utama.
7. Admin tetap dapat mengelola item konten di dalam section, seperti berita, kegiatan, galeri, dan cabang.
8. Backend wajib menerapkan RBAC dan isolasi tenant berdasarkan `website_id`.
9. Arsitektur teknis mengikuti pola Next.js + BFF + Express TypeScript + PostgreSQL dengan object storage.
10. Pemilihan ORM, domain, alur persetujuan publikasi, dan beberapa kebijakan operasional perlu dikonfirmasi sebelum implementasi final.
