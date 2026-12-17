# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: critical-flow.spec.ts >> Admin login, simpan draft, publish, lalu tampil di publik
- Location: apps\web\e2e\critical-flow.spec.ts:11:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'E2E Hero 1796102109938', level: 1 })
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'E2E Hero 1796102109938', level: 1 }) with timeout 15000ms
  - waiting for getByRole('heading', { name: 'E2E Hero 1796102109938', level: 1 })

```

```yaml
- link "Lompat ke konten":
  - /url: "#main"
- banner:
  - link "Respectable Generation":
    - /url: /
  - navigation "Navigasi utama":
    - link "Beranda":
      - /url: /
    - button "Tentang"
    - button "Profil"
    - button "Informasi"
    - link "Cabang HKPW":
      - /url: /cabang
    - link "Portal Santri":
      - /url: /login
  - search:
    - searchbox "Cari berita"
- main:
  - img "Lambang Respectable Generation"
  - paragraph: Assalamu'alaikum, selamat datang
  - paragraph: الجيل العزّة
  - paragraph: Angkatan ke-58 · TMI & TMt-I PPWS Ngabar
  - heading "RESPECTABLE GENERATION" [level=1]
  - paragraph: “Bersama membangun ilmu, akhlak, dan persaudaraan yang tak lekang oleh waktu.”
  - link "Jelajahi Angkatan":
    - /url: /profil
  - link "Lihat Galeri":
    - /url: /galeri
  - heading "Sekilas Respectable Generation" [level=2]
  - paragraph:
    - strong: Respectable Generation
    - text: adalah nama resmi angkatan ke-58 TMI dan TMt-I Pondok Pesantren Wali Songo Ngabar —Generasi Kejayaan yang meneruskan estafet kejayaan alumni Ngabar.
  - button "Baca selengkapnya"
  - region "Filosofi Lambang":
    - heading "Filosofi Lambang" [level=2]
    - paragraph: Filosofi di balik setiap simbol
    - article:
      - heading "Lingkaran Bertuliskan Arab" [level=3]
      - paragraph: Tekad bulat bersatu untuk mewujudkan mimpi di dalam maupun luar negeri.
    - article:
      - heading "Globe / Bumi" [level=3]
      - paragraph: Jangkauan global dan wawasan internasional alumni.
    - article:
      - heading "Mahkota Emas" [level=3]
      - paragraph: Kemuliaan, kehormatan, dan prestasi di setiap bidang.
    - article:
      - heading "Ribbon ALUMNI KE-58" [level=3]
      - paragraph: "Mengikat elemen jadi satu: hormat masa lalu, bangun masa depan."
    - link "Lihat Filosofi Lengkap →":
      - /url: /profil
  - heading "Respectable Generation dalam Angka" [level=2]
  - paragraph: Angka yang menggambarkan perjalanan dan jangkauan angkatan ke-58.
  - paragraph: "58"
  - paragraph: Angkatan
  - paragraph: 1.200+
  - paragraph: Alumni
  - paragraph: "24"
  - paragraph: Cabang HKPW
  - paragraph: 15 Tahun
  - paragraph: Tahun Mengabdi
  - link "Thumbnail video profil Respectable Generation Tonton di YouTube":
    - /url: https://www.youtube.com/watch?v=UHzZ20TOb-s
    - img "Thumbnail video profil Respectable Generation"
    - text: Tonton di YouTube
  - paragraph: Pesan & Nasehat Pimpinan
  - heading "Cerminan untuk Generasi Kita" [level=3]
  - blockquote:
    - paragraph: Para santri jadilah kader-kader pendidik yang militan, kuat, penuh dedikasi, dan memiliki loyalitas tinggi dalam memperjuangkan pendidikan Islam di manapun kalian berpijak.
    - text: KH. Heru Saiful Anwar, M.A Pimpinan Pondok
  - blockquote:
    - paragraph: Ilmu yang bermanfaat adalah ilmu yang diamalkan, dan alumni yang baik adalah alumni yang senantiasa menjaga silaturahmi serta memberi manfaat bagi agama, bangsa, dan negara.
    - text: KH. Moh. Ihsan, M.Ag Pimpinan Pondok
  - blockquote:
    - paragraph: Nilai seseorang bukan dilihat dari kaya hartanya, nasabnya, atau jabatannya, melainkan dari ilmu dan budi pekertinya. Bila ia kehilangan akhlaknya, ia kehilangan segalanya.
    - text: KH. Moh. Tholhah Pimpinan Pondok
  - heading "Kegiatan Angkatan" [level=2]
  - paragraph: Dokumentasi kegiatan dan agenda santri angkatan ke-58.
  - article:
    - heading "Ziarah dan Silaturahmi Santri Ngabar ke Pondok Gontor" [level=3]:
      - link "Ziarah dan Silaturahmi Santri Ngabar ke Pondok Gontor":
        - /url: /kegiatan/ziarah-gontor
    - paragraph: Santri angkatan ke-58 bersilaturahmi ke Pondok Pesantren Modern Gontor.
    - link "Baca Selengkapnya":
      - /url: /kegiatan/ziarah-gontor
    - paragraph: 4 Jan 2026 · Pondok Gontor, Ponorogo
  - article:
    - heading "Pembinaan Manasik Haji bagi Santri" [level=3]:
      - link "Pembinaan Manasik Haji bagi Santri":
        - /url: /kegiatan/manasik-haji
    - paragraph: Santri menjalani pembinaan manasik haji sebagai bekal ibadah.
    - link "Baca Selengkapnya":
      - /url: /kegiatan/manasik-haji
    - paragraph: 20 Des 2025 · Masjid Pondok Ngabar
  - article:
    - heading "Pelantikan Pengurus Himpunan Keluarga Pondok Ngabar" [level=3]:
      - link "Pelantikan Pengurus Himpunan Keluarga Pondok Ngabar":
        - /url: /kegiatan/pelantikan-pengurus-hkpw
    - paragraph: Pengurus HKPW dilantik untuk mengoordinasikan alumni di berbagai wilayah.
    - link "Baca Selengkapnya":
      - /url: /kegiatan/pelantikan-pengurus-hkpw
    - paragraph: 12 Des 2025 · Masjid Pondok Ngabar
  - paragraph:
    - link "Lihat semua kegiatan":
      - /url: /kegiatan
  - heading "Cabang HKPW" [level=2]
  - paragraph: Himpunan Keluarga Pondok Pesantren Wali Songo Ngabar di berbagai penjuru.
  - article:
    - heading "HKPW Yogyakarta" [level=3]:
      - link "HKPW Yogyakarta":
        - /url: /cabang/hkpw-yogyakarta
    - paragraph: DI Yogyakarta
  - article:
    - heading "HKPW Jakarta" [level=3]:
      - link "HKPW Jakarta":
        - /url: /cabang/hkpw-jakarta
    - paragraph: DKI Jakarta
  - article:
    - heading "HKPW Malang" [level=3]:
      - link "HKPW Malang":
        - /url: /cabang/hkpw-malang
    - paragraph: Jawa Timur
  - article:
    - heading "HKPW Ponorogo" [level=3]:
      - link "HKPW Ponorogo":
        - /url: /cabang/hkpw-ponorogo
    - paragraph: Jawa Timur
  - article:
    - heading "HKPW Mesir" [level=3]:
      - link "HKPW Mesir":
        - /url: /cabang/hkpw-mesir
    - paragraph: Mesir
  - article:
    - heading "HKPW Sumatera Selatan" [level=3]:
      - link "HKPW Sumatera Selatan":
        - /url: /cabang/hkpw-sumatera-selatan
    - paragraph: Sumatera Selatan
  - paragraph:
    - link "Lihat semua cabang":
      - /url: /cabang
  - heading "Berita Respectable" [level=2]
  - paragraph: Kabar terbaru santri dan alumni angkatan ke-58 di dalam maupun luar negeri.
  - article:
    - heading "Alumni Respectable Bertugas dan Menuntut Ilmu di Mesir" [level=3]:
      - link "Alumni Respectable Bertugas dan Menuntut Ilmu di Mesir":
        - /url: /berita/alumni-bertugas-di-mesir
    - paragraph: Sejumlah alumni angkatan ke-58 saat ini menetap di Mesir untuk studi dan dakwah.
    - link "Baca Selengkapnya":
      - /url: /berita/alumni-bertugas-di-mesir
    - paragraph: 10 Feb 2026
  - article:
    - heading "Alumni Respectable Berkarya di Luar Negeri" [level=3]:
      - link "Alumni Respectable Berkarya di Luar Negeri":
        - /url: /berita/alumni-kerja-luar-negeri
    - paragraph: Beberapa alumni kini bekerja di berbagai negara, membawa nama baik almamater.
    - link "Baca Selengkapnya":
      - /url: /berita/alumni-kerja-luar-negeri
    - paragraph: 5 Feb 2026
  - article:
    - heading "Walimatul Ursy Alumni Angkatan ke-58" [level=3]:
      - link "Walimatul Ursy Alumni Angkatan ke-58":
        - /url: /berita/walimatul-ursy-alumni
    - paragraph: Kabar bahagia pernikahan salah satu alumni Respectable Generation.
    - link "Baca Selengkapnya":
      - /url: /berita/walimatul-ursy-alumni
    - paragraph: 28 Jan 2026
  - article:
    - heading "Kelahiran Buah Hati Alumni Respectable" [level=3]:
      - link "Kelahiran Buah Hati Alumni Respectable":
        - /url: /berita/kelahiran-anak-alumni
    - paragraph: Generasi ke-59 mulai hadir dalam keluarga besar alumni.
    - link "Baca Selengkapnya":
      - /url: /berita/kelahiran-anak-alumni
    - paragraph: 20 Jan 2026
  - article:
    - heading "Alumni Lanjut Studi ke Berbagai Perguruan Tinggi" [level=3]:
      - link "Alumni Lanjut Studi ke Berbagai Perguruan Tinggi":
        - /url: /berita/alumni-studyi-lanjut
    - paragraph: Banyak alumni yang melanjutkan pendidikan ke dalam dan luar negeri.
    - link "Baca Selengkapnya":
      - /url: /berita/alumni-studyi-lanjut
    - paragraph: 15 Jan 2026
  - article:
    - heading "Silaturahmi Alumni Respectable di Mesir" [level=3]:
      - link "Silaturahmi Alumni Respectable di Mesir":
        - /url: /berita/silaturahmi-cabang-mesir
    - paragraph: Alumni di Mesir menggelar silaturahmi untuk mempererat ukhuwah di perantauan.
    - link "Baca Selengkapnya":
      - /url: /berita/silaturahmi-cabang-mesir
    - paragraph: 10 Jan 2026
  - paragraph:
    - link "Lihat semua berita":
      - /url: /berita
  - heading "Kontak" [level=2]
  - paragraph: "Email: halo@respectable.local"
  - paragraph: "Telepon: +62 812 0000 0000"
  - paragraph: "WhatsApp: +62 812 0000 0000"
  - paragraph: "Alamat: Jl. Contoh No. 1, Indonesia"
  - paragraph:
    - link "@respectable.id":
      - /url: https://instagram.com/respectable.id
    - link "ppwalisongo.id":
      - /url: https://ppwalisongo.id
- contentinfo:
  - paragraph: Respectable Generation
  - paragraph: "Email: halo@respectable.local"
  - paragraph: "Telepon: +62 812 0000 0000"
  - paragraph: Jl. Contoh No. 1, Indonesia
  - paragraph:
    - link "@respectable.id":
      - /url: https://instagram.com/respectable.id
    - link "ppwalisongo.id":
      - /url: https://ppwalisongo.id
  - text: © 2026 Respectable Generation
- alert
```

# Test source

```ts
  1  | import { expect, test } from "playwright/test";
  2  | import {
  3  |   ADMIN_EMAIL,
  4  |   ADMIN_PASSWORD,
  5  |   API,
  6  |   adminWebsiteId,
  7  |   getPublishedHero,
  8  |   loginApi,
  9  | } from "./helpers";
  10 | 
  11 | test("Admin login, simpan draft, publish, lalu tampil di publik", async ({ page, request }) => {
  12 |   const token = await loginApi(request, ADMIN_EMAIL, ADMIN_PASSWORD);
  13 |   const websiteId = await adminWebsiteId(request, token);
  14 |   const original = await getPublishedHero(request, token, websiteId);
  15 |   const heading = `E2E Hero ${Date.now()}`;
  16 | 
  17 |   try {
  18 |     await page.goto("/login");
  19 |     await page.getByLabel("Email").fill(ADMIN_EMAIL);
  20 |     await page.getByLabel("Password").fill(ADMIN_PASSWORD);
  21 |     await page.getByRole("button", { name: "Masuk" }).click();
  22 |     await expect(page).toHaveURL(/\/cms/);
  23 | 
  24 |     await page.goto("/cms/content");
  25 |     const headingInput = page.getByLabel(/Judul Utama/);
  26 |     await expect(headingInput).toBeVisible();
  27 |     await headingInput.fill(heading);
  28 |     await page.getByRole("button", { name: "Simpan draft" }).click();
  29 |     await expect(page.getByText("Draft tersimpan.")).toBeVisible();
  30 | 
  31 |     // Draft terlihat di pratinjau terautentikasi, belum di publik.
  32 |     await page.goto("/cms/preview");
  33 |     await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  34 |     const publicBefore = await request.get(`${API}/public/websites/respectable/home`);
  35 |     const publicBeforeBody = (await publicBefore.json()) as { data: { sections: { hero: { heading: string } } } };
  36 |     expect(publicBeforeBody.data.sections.hero.heading).not.toBe(heading);
  37 | 
  38 |     await page.goto("/cms/content");
  39 |     page.once("dialog", (dialog) => void dialog.accept());
  40 |     await page.getByRole("button", { name: "Publish" }).click();
  41 |     await expect(page.getByText("Section dipublikasikan.")).toBeVisible();
  42 | 
  43 |     await page.goto("/");
> 44 |     await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
     |                                                                          ^ Error: expect(locator).toBeVisible() failed
  45 |   } finally {
  46 |     // Pulihkan lewat UI CMS agar revalidasi ISR ikut berjalan dengan cookie sesi yang benar.
  47 |     await page.goto("/cms/content");
  48 |     const headingInput = page.getByLabel(/Judul Utama/);
  49 |     await headingInput.fill(String(original.heading ?? "RESPECTABLE GENERATION"));
  50 |     await page.getByRole("button", { name: "Simpan draft" }).click();
  51 |     page.once("dialog", (dialog) => void dialog.accept());
  52 |     await page.getByRole("button", { name: "Publish" }).click();
  53 |     await expect(page.getByText("Section dipublikasikan.")).toBeVisible();
  54 |   }
  55 | });
  56 | 
```