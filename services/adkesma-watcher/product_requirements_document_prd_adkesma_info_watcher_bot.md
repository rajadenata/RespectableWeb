# Product Requirements Document (PRD)

**Nama Produk:** Adkesma Info Watcher & Reminder Bot  
**Organisasi:** Departemen Advokasi dan Kesejahteraan Mahasiswa (Adkesma) — BEM FTI Universitas Gunadarma  
**Versi:** 1.0 (MVP)  
**Status:** Draft Siap Implementasi  

---

## 1. Ringkasan Eksekutif & Latar Belakang
Pengurus Departemen Adkesma BEM FTI UG memiliki kewajiban rutin untuk memantau pembaruan informasi akademik maupun praktikum dari berbagai portal resmi Universitas Gunadarma setiap hari pada pukul **08:00 WIB** dan **22:00 WIB**. 

Saat ini, pengecekan dilakukan secara manual dan sangat bergantung pada ingatan pengurus, sehingga berisiko terlewat atau terlambat diteruskan kepada mahasiswa FTI. Sistem ini dirancang untuk mengotomatisasi kedua hal tersebut: bertindak sebagai pengingat disiplin pada jadwal yang ditentukan sekaligus memindai portal web Gunadarma secara mandiri di *cloud* (tanpa bergantung pada perangkat pribadi yang menyala).

## 2. Tujuan Produk (Objectives)
* **Zero Missed Schedules:** Memastikan notifikasi pengingat selalu terkirim tepat waktu setiap pukul 08:00 WIB dan 22:00 WIB tanpa ketergantungan pada laptop atau ponsel pengguna.
* **Automated Web Monitoring:** Mengurangi beban pengecekan manual dengan mendeteksi secara otomatis apakah terdapat pembaruan konten pada daftar web Gunadarma yang didaftarkan.
* **Zero Operational Cost:** Berjalan sepenuhnya menggunakan infrastruktur *cloud* gratis (GitHub Actions & Telegram Bot API) agar berkelanjutan dan mudah diwariskan ke kepengurusan periode berikutnya.
* **Easy URL Management:** Memungkinkan pengurus menambah, mengubah, atau menonaktifkan target URL pemantauan dengan mudah (bahkan melalui *smartphone*).

## 3. Target Pengguna (User Personas)
1. **Pengurus Adkesma (Primary User):** Membutuhkan notifikasi terjadwal di ponsel yang langsung memberikan kepastian apakah ada informasi baru atau tidak di portal kampus.
2. **Admin / Pengelola Sistem (Maintainer):** Anggota departemen yang bertugas mendaftarkan atau memperbarui daftar tautan web Gunadarma yang perlu dipantau melalui file konfigurasi.

---

## 4. Lingkup Fitur (Functional Requirements)

### FR-01: Penjadwalan Otomatis (*Cloud Cron Scheduler*)
* Sistem wajib berjalan otomatis 2 kali sehari pada pukul **08:00 WIB** (`01:00 UTC`) dan **22:00 WIB** (`15:00 UTC`).
* Sistem harus menyediakan pemicu manual (*Manual Trigger / Workflow Dispatch*) agar pengurus dapat melakukan pengetesan kapan saja di luar jadwal.

### FR-02: Manajemen Daftar Target Web (`urls.json`)
* Daftar web yang dipantau disimpan dalam file konfigurasi terpisah (`urls.json`) yang mudah diedit.
* Setiap entri web minimal memiliki atribut:
  * `id`: Pengenal unik portal (misal: `baak`, `fti`, `lepkom`).
  * `name`: Nama tampilan portal (misal: `BAAK Gunadarma`).
  * `url`: Alamat lengkap halaman pengumuman/berita.
  * `selector`: Elemen HTML target yang dipantau perubahannya.
  * `active`: Status boolean (`true`/`false`) untuk mengaktifkan atau menjeda pemantauan tanpa menghapus data.

### FR-03: Pemindaian Mandiri (*Web Scraper & Change Detector*)
* Sistem mengunjungi setiap URL berstatus `active: true` dan mengekstrak teks/judul pengumuman terbaru serta tautannya.
* Sistem membandingkan hasil pemindaian saat ini dengan *state* pengecekan sebelumnya yang tersimpan di file `last_seen.json`.
* Klasifikasi status per portal:
  * **ADA INFO BARU:** Konten/judul terbaru berbeda dari catatan terakhir di `last_seen.json`.
  * **TIDAK ADA UPDATE:** Konten/judul masih identik dengan pengecekan sebelumnya.
  * **GAGAL AKSES / ERROR:** Server tujuan lambat (*timeout*), *down* (HTTP 5xx), atau struktur HTML berubah sehingga elemen gagal dibaca.

### FR-04: Pembaruan State Otomatis (*State Persistence*)
* Jika terdeteksi informasi baru yang valid, sistem wajib memperbarui data pada `last_seen.json` dan menyimpannya kembali ke repositori (*auto-commit*) agar tidak dilaporkan berulang kali pada jadwal berikutnya.

### FR-05: Pengiriman Notifikasi Terstruktur (*Telegram Notifier*)
* Sistem mengirimkan pesan laporan ke Chat ID pribadi maupun Grup Telegram Departemen Adkesma pada setiap eksekusi jadwal—baik saat ada informasi baru maupun saat tidak ada pembaruan (sebagai fungsi *reminder* wajib).
* **Format Pesan Standar:**
  ```text
  🔔 REMINDER CEK INFO ADKESMA ([08:00 / 22:00] WIB)
  Tanggal: [DD-MM-YYYY]

  1. BAAK Gunadarma
  Status: 🆕 ADA INFO BARU!
  Info: [Judul Pengumuman Terbaru]
  Link: [URL]

  2. LEPKOM Gunadarma
  Status: ➖ Tidak ada perubahan info.

  3. FTI Gunadarma
  Status: ⚠️ Web tidak dapat diakses (Timeout) - Harap cek manual.

  📌 Catatan: Segera tindak lanjuti jika terdapat informasi penting untuk mahasiswa FTI.
  ```

---

## 5. Spesifikasi Teknis & Arsitektur

| Komponen | Teknologi / Layanan | Keterangan |
| :--- | :--- | :--- |
| **Bahasa Pemrograman** | Python 3.11+ | Ringan, stabil, dan kaya ekosistem *scraping*. |
| **Library Scraping** | `requests`, `beautifulsoup4` | Untuk portal statis (BAAK, FTI, LEPKOM). |
| **Headless Browser (Opsional)** | `playwright` | Hanya digunakan jika ada portal berbasis JavaScript dinamis. |
| **Server & Scheduler** | GitHub Actions | Eksekusi *cron job* gratis di *cloud* 24/7 tanpa memerlukan server/VPS. |
| **Database Ringan** | JSON (`urls.json` & `last_seen.json`) | Disimpan langsung di dalam repositori GitHub. |
| **Kanal Notifikasi** | Telegram Bot API | Pengiriman pesan instan gratis via HTTP POST ke `api.telegram.org`. |
| **Keamanan Kredensial** | GitHub Repository Secrets | Menyimpan `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` secara terenkripsi. |

---

## 6. Persyaratan Non-Fungsional (Non-Functional Requirements)
* **Keandalan (*Fault Tolerance*):** Jika satu web kampus mengalami *down* atau *timeout* (batas waktu tunggu maksimal 15 detik per web), proses tidak boleh berhenti total; skrip harus tetap melanjutkan pengecekan ke URL berikutnya.
* **Kemudahan Pemeliharaan (*Maintainability*):** Penambahan URL baru tidak boleh memerlukan perubahan pada logika kode utama Python (`main.py`), cukup dengan menambahkan objek baru pada `urls.json`.
* **Portabilitas:** Dokumentasi `README.md` harus menyertakan panduan singkat cara mengganti `TELEGRAM_CHAT_ID` agar sistem mudah dipindahtangankan saat regenerasi kepengurusan BEM.

---

## 7. Struktur Direktori Proyek
```text
adkesma-info-watcher/
├── .github/
│   └── workflows/
│       └── check_info.yml      # Konfigurasi jadwal cron (08:00 & 22:00 WIB)
├── src/
│   └── main.py                 # Skrip utama scraper, pembanding, dan pengirim Telegram
├── config/
│   └── urls.json               # Daftar portal Gunadarma yang didaftarkan
├── data/
│   └── last_seen.json          # Penyimpanan status pengumuman terakhir
├── requirements.txt            # Daftar library Python (requests, beautifulsoup4)
└── README.md                   # Panduan instalasi & cara menambah link dari HP
```

---

## 8. Tahapan Implementasi (Milestones)
* **Fase 1 (Setup & Kredensial):** Membuat Bot Telegram melalui `@BotFather`, mendapatkan `Chat ID`, dan menyiapkan repositori GitHub beserta *Secrets*.
* **Fase 2 (Pemetaan Selector Web):** Mengumpulkan daftar URL resmi Gunadarma yang menjadi tanggung jawab Adkesma dan mengidentifikasi *CSS Selector* judul berita/pengumuman pada masing-masing web.
* **Fase 3 (Pengembangan Kode & Workflow):** Menulis skrip `main.py`, menyusun `urls.json`, dan mengonfigurasi file `check_info.yml`.
* **Fase 4 (Uji Coba & Serah Terima):** Melakukan pengujian melalui *Manual Trigger* di HP/laptop, memverifikasi format pesan di Telegram, dan mengaktifkan jadwal otomatis harian.