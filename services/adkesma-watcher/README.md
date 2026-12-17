# Adkesma Info Watcher & Reminder Bot 🤖

Sistem otomatis berbasis Cloud (*GitHub Actions*) untuk memantau informasi akademik/praktikum portal resmi Universitas Gunadarma sekaligus mengirimkan pengingat rutin (*reminder*) ke Telegram Departemen Adkesma BEM FTI UG.

---

## 🚀 Fitur Utama
1. **Penjadwalan Otomatis 2x Sehari:** Berjalan otomatis pukul **08:00 WIB** dan **22:00 WIB**.
2. **Web Scraping Mandiri:** Memantau portal seperti BAAK, FTI, dan Lepkom secara berkala tanpa memerlukan laptop/server pribadi yang menyala 24 jam.
3. **Deteksi Perubahan Otomatis:** Membandingkan informasi terbaru dengan data terakhir (`last_seen.json`) dan hanya melaporkan jika ada pembaruan atau kendala akses web.
4. **Notifikasi Telegram Terstruktur:** Format pesan yang rapi dan mudah dibaca langsung dari *smartphone*.

---

## 📁 Struktur Direktori Proyek
```text
adkesma-info-watcher/
├── .github/
│   └── workflows/
│       └── check_info.yml      # Konfigurasi cron job GitHub Actions (08:00 & 22:00 WIB)
├── src/
│   └── main.py                 # Skrip utama scraper, pembanding, & pengirim Telegram
├── config/
│   └── urls.json               # Daftar URL portal Gunadarma yang dipantau
├── data/
│   └── last_seen.json          # Riwayat status pengumuman terakhir
├── requirements.txt            # Daftar library Python (requests, beautifulsoup4)
└── README.md                   # Dokumentasi panduan penggunaan
```

---

## ⚙️ Cara Instalasi & Konfigurasi Awal

### 1. Buat Telegram Bot
1. Chat dengan [@BotFather](https://t.me/BotFather) di Telegram.
2. Buat bot baru dengan perintah `/newbot` dan ikuti instruksinya.
3. Simpan **Bot Token** yang diberikan.
4. Dapatkan **Chat ID** pribadi atau Grup Telegram Anda (bisa menggunakan bot seperti `@userinfobot`).

### 2. Konfigurasi GitHub Repository Secrets
1. Unggah seluruh file proyek ini ke repositori GitHub privat/publik Anda.
2. Buka repositori di GitHub -> **Settings** -> **Secrets and variables** -> **Actions**.
3. Tambahkan dua *Repository Secrets* baru:
   * Nama: `TELEGRAM_BOT_TOKEN` | Nilai: *Token dari BotFather*
   * Nama: `TELEGRAM_CHAT_ID` | Nilai: *Chat ID Telegram Anda/Grup*

### 3. Menambah atau Mengubah Target URL
Cukup edit file `config/urls.json` langsung melalui web GitHub atau perangkat seluler Anda tanpa perlu mengubah kode Python:
```json
{
  "id": "baak",
  "name": "BAAK Gunadarma",
  "url": "https://baak.gunadarma.ac.id/",
  "selector": "h2.entry-title a",
  "active": true
}
```
* Ubah `active` menjadi `false` jika ingin menonaktifkan pemantauan portal tertentu sementara waktu.

---

## 🧪 Uji Coba Manual (*Manual Trigger*)
Anda dapat menjalankan bot kapan saja secara manual tanpa menunggu jadwal cron:
1. Buka tab **Actions** di repositori GitHub Anda.
2. Pilih *Workflow* **Adkesma Info Watcher & Reminder**.
3. Klik tombol **Run workflow** > **Run workflow**.
