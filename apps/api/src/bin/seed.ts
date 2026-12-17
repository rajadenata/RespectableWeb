import { prisma } from "../common/database/prisma";
import { apiConfig } from "../common/config/config";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import argon2 from "argon2";
import logger from "../common/logger/logger";
import { createWebsiteWithSections } from "../modules/websites/websites.repository";
import { mediaService } from "../modules/media/media.service";

const ARGON = { type: argon2.argon2id, timeCost: 3, memoryCost: 65_536, parallelism: 4 } as const;

async function upsertUser(input: { email: string; password: string; name: string; role: "superuser" | "admin" }) {
  const email = input.email.toLowerCase();
  const passwordHash = await argon2.hash(input.password, ARGON);
  return prisma.users.upsert({
    where: { email },
    update: { passwordHash, role: input.role, status: "active", deletedAt: null, name: input.name },
    create: { id: randomUUID(), email, passwordHash, name: input.name, role: input.role, status: "active" },
  });
}

async function ensureWebsite(slug: string, name: string, createdBy: string) {
  const existing = await prisma.websites.findFirst({ where: { slug } });
  if (existing) {
    if (existing.status !== "active") {
      return prisma.websites.update({ where: { id: existing.id }, data: { status: "active", deletedAt: null } });
    }
    return existing;
  }
  const website = await createWebsiteWithSections({ slug, name, createdBy });
  return prisma.websites.update({ where: { id: website.id }, data: { status: "active" } });
}

async function seedSection(websiteId: string, key: "hero" | "about" | "contact" | "footer" | "statistics" | "news" | "branches" | "vision_mission" | "leadership" | "gallery" | "activities", data: object) {
  const section = await prisma.websiteSections.findFirst({ where: { websiteId, sectionKey: key } });
  if (!section) return;
  const jsonStr = JSON.stringify(data);
  await prisma.sectionContents.upsert({
    where: { sectionId: section.id },
    create: { sectionId: section.id, websiteId, publishedData: jsonStr, publishedAt: new Date(), version: 1 },
    update: { publishedData: jsonStr, publishedAt: new Date() },
  });
}

const MATERIALS_DIR =
  ["bahan", "../../bahan", "../bahan"]
    .map((candidate) => path.resolve(process.cwd(), candidate))
    .find((candidate) => existsSync(candidate)) ?? path.resolve(process.cwd(), "bahan");

async function seedCover(input: {
  websiteId: string;
  userId: string;
  file: string;
  altText: string;
}): Promise<string | null> {
  const absolute = path.join(MATERIALS_DIR, input.file);
  const existing = await prisma.media.findFirst({
    where: { websiteId: input.websiteId, originalFilename: input.file, deletedAt: null },
  });
  if (existing) return existing.id;
  try {
    const buffer = await readFile(absolute);
    const mime = /\.jpe?g$/i.test(input.file) ? "image/jpeg" : "image/png";
    const media = await mediaService.upload({
      websiteId: input.websiteId,
      userId: input.userId,
      file: {
        buffer,
        originalname: input.file,
        mimetype: mime,
        size: buffer.length,
      } as Express.Multer.File,
      altText: input.altText,
    });
    return media.id;
  } catch (error) {
    logger.warn({ event: "seed.cover.skip", file: input.file, message: (error as Error).message }, "Cover skip");
    return null;
  }
}

async function main() {
  if (!apiConfig.SEED_SUPERUSER_EMAIL || !apiConfig.SEED_SUPERUSER_PASSWORD) {
    throw new Error("SEED_SUPERUSER_EMAIL and SEED_SUPERUSER_PASSWORD are required for seeds");
  }

  const superuser = await upsertUser({
    email: apiConfig.SEED_SUPERUSER_EMAIL,
    password: apiConfig.SEED_SUPERUSER_PASSWORD,
    name: "Superuser",
    role: "superuser",
  });

  const website = await ensureWebsite("respectable", "Respectable Generation", superuser.id);
  const second = await ensureWebsite("respectable-cabang", "Respectable Generation Cabang", superuser.id);

  if (apiConfig.SEED_ADMIN_EMAIL && apiConfig.SEED_ADMIN_PASSWORD) {
    const admin = await upsertUser({
      email: apiConfig.SEED_ADMIN_EMAIL,
      password: apiConfig.SEED_ADMIN_PASSWORD,
      name: "Admin Website",
      role: "admin",
    });
    for (const targetWebsite of [website, second]) {
      const previous = await prisma.websiteAdmins.findFirst({ where: { userId: admin.id, websiteId: targetWebsite.id } });
      if (previous) {
        await prisma.websiteAdmins.update({ where: { id: previous.id }, data: { revokedAt: null, assignedBy: superuser.id, assignedAt: new Date() } });
      } else {
        await prisma.websiteAdmins.create({ data: { websiteId: targetWebsite.id, userId: admin.id, assignedBy: superuser.id } });
      }
    }
    logger.info({ event: "seed.admin", email: admin.email }, "Admin seed completed for Respectable websites");
  }

  await seedSection(website.id, "hero", {
    heading: "RESPECTABLE GENERATION",
    arabicHeadline: "الجيل العزّة",
    kicker: "Angkatan ke-58 · TMI & TMt-I PPWS Ngabar",
    greeting: "Assalamu'alaikum, selamat datang",
    subheading: "",
    motto: "",
    quote: "Bersama membangun ilmu, akhlak, dan persaudaraan yang tak lekang oleh waktu.",
    backgroundMediaId: null,
    logoMediaId: null,
    ctaLabel: "Jelajahi Angkatan",
    ctaUrl: "/profil",
    secondaryCtaLabel: "Lihat Galeri",
    secondaryCtaUrl: "/galeri",
  });
  await seedSection(website.id, "about", {
    heading: "Sekilas Respectable Generation",
    arabicHeadline: "الجيل العزّة",
    summaryHtml:
      "<p><strong>Respectable Generation</strong> adalah nama resmi angkatan ke-58 TMI dan TMt-I Pondok Pesantren Wali Songo Ngabar —Generasi Kejayaan yang meneruskan estafet kejayaan alumni Ngabar.</p>",
    descriptionHtml:
      "<p>Respectable Generation adalah nama resmi angkatan ke-58 TMI dan TMt-I Pondok Pesantren Wali Songo Ngabar — جيل العزّة للتربية المعلمين والمعلمات الإسلامية, Generasi Kejayaan yang meneruskan estafet kejayaan alumni Ngabar.</p><p>Nama ini dipilih melalui musyawarah santri di bulan Ramadan, diajukan dalam tiga usulan terbaik, lalu disahkan oleh Ayahanda Pimpinan Pondok. Kami adalah komunitas alumni yang tersebar di berbagai penjuru — dari Sumatera Selatan, Malang, hingga Mesir — yang menjaga ukhuwah, mengamalkan ilmu, dan mengabdi untuk agama dan bangsa.</p><p>Kata “Respectable” berarti terhormat dan cukup baik: mampu menjadi generasi yang terhormat, menjunjung tinggi almamater, serta menjadi alumni yang dapat dihargai sekaligus menghargai di masyarakat luas.</p>",
    historyHtml:
      "<p>Setiap elemen lambang menyimpan makna: tekad bersatu, cita setinggi bintang, tauhid, dakwah lintas dunia, taqwa dan shalawat, kerendahan hati layaknya padi, pedoman Al-Qur’an dan Hadis, serta jenjang pendidikan enam dan empat tahun.</p><p>“Nilai seseorang bukan dilihat dari kaya hartanya, nasabnya, atau jabatannya, melainkan dari ilmu dan budi pekertinya. Bila ia kehilangan akhlaknya, ia kehilangan segalanya.” — KH. Moh. Tholhah, S.Ag.</p>",
    values: [
      {
        title: "Lingkaran Bertuliskan Arab",
        description:
          "Alumni ke-58 TMI dan TMt-I bertekad bulat bersatu dengan ijtihad demi mewujudkan mimpi di dalam maupun luar negeri.",
      },
      {
        title: "Bintang Bersudut Lima Bertuliskan Angka 6 Arab",
        description: "Santri akhir TMI dan TMt-I memiliki harapan dan cita setinggi bintang untuk membawa pembaruan di negeri dan dunia.",
      },
      {
        title: "Lafazd Dua Kalimat Syahadat",
        description: "Yakin bahwa kepercayaan hanya kepada Allah SWT dan Nabi Muhammad SAW sebagai nabi penutup akhir zaman.",
      },
      {
        title: "Bumi Dilingkari Ciri Khas Warna Bendera PPWS",
        description: "Alumni Ngabar tersebar luas ke penjuru dunia dan menjadi ladang dakwah kelak di masa yang akan datang.",
      },
      {
        title: "Mahkota Berlafazdkan Allah dengan 2 Permata",
        description:
          "Kiblat usaha dan kejayaan umat Muslim hanya Allah SWT; dua permata bermakna taqwa kepada Allah dan shalawat kepada Rasulullah SAW.",
      },
      {
        title: "Padi dengan 4 Berlian Terhubung Bendera PPWS",
        description: "Respectable Generation memiliki sifat layaknya padi: tunduk walaupun namanya terhormat.",
      },
      {
        title: "Pena dan Kitab Bertuliskan Al-Qur’an dan Hadist",
        description: "Al-Qur’an dan Hadis menjadi pedoman ketika menuliskan perjalanan hidup di masa depan.",
      },
      {
        title: "6 Tingkat Tangga",
        description: "Tingkatan pendidikan TMI dan TMt-I yang sudah ditempuh selama 6 dan 4 tahun.",
      },
      {
        title: "Pita Bertuliskan “ALUMNI KE-58”",
        description: "Identitas bahwa Respectable Generation merupakan alumni ke-58 dan melambangkan ikatan ukhuwah islamiyah.",
      },
    ],
  });
  await seedSection(website.id, "statistics", {
    heading: "Respectable Generation dalam Angka",
    intro: "Angka yang menggambarkan perjalanan dan jangkauan angkatan ke-58.",
    items: [
      { label: "Angkatan", value: "58", suffix: "", sortOrder: 1 },
      { label: "Alumni", value: "1.200", suffix: "+", sortOrder: 2 },
      { label: "Cabang HKPW", value: "24", suffix: "", sortOrder: 3 },
      { label: "Tahun Mengabdi", value: "15", suffix: " Tahun", sortOrder: 4 },
    ],
    quotes: [
      {
        name: "KH. Heru Saiful Anwar, M.A",
        role: "Pimpinan Pondok",
        text: "Para santri jadilah kader-kader pendidik yang militan, kuat, penuh dedikasi, dan memiliki loyalitas tinggi dalam memperjuangkan pendidikan Islam di manapun kalian berpijak.",
      },
      {
        name: "KH. Moh. Ihsan, M.Ag",
        role: "Pimpinan Pondok",
        text: "Ilmu yang bermanfaat adalah ilmu yang diamalkan, dan alumni yang baik adalah alumni yang senantiasa menjaga silaturahmi serta memberi manfaat bagi agama, bangsa, dan negara.",
      },
      {
        name: "KH. Moh. Tholhah",
        role: "Pimpinan Pondok",
        text: "Nilai seseorang bukan dilihat dari kaya hartanya, nasabnya, atau jabatannya, melainkan dari ilmu dan budi pekertinya. Bila ia kehilangan akhlaknya, ia kehilangan segalanya.",
      },
    ],
    videoUrl: "https://www.youtube.com/watch?v=UHzZ20TOb-s",
  });
  await seedSection(website.id, "activities", {
    heading: "Kegiatan Angkatan",
    intro: "Dokumentasi kegiatan dan agenda santri angkatan ke-58.",
  });
  await seedSection(website.id, "news", {
    heading: "Berita Respectable",
    intro: "Kabar terbaru santri dan alumni angkatan ke-58 di dalam maupun luar negeri.",
  });
  await seedSection(website.id, "branches", {
    heading: "Cabang HKPW",
    intro: "Himpunan Keluarga Pondok Pesantren Wali Songo Ngabar di berbagai penjuru.",
  });
  await seedSection(website.id, "contact", {
    email: "halo@respectable.local",
    phone: "+62 812 0000 0000",
    whatsapp: "+62 812 0000 0000",
    address: "Jl. Contoh No. 1, Indonesia",
    socialLinks: [
      { platform: "instagram", label: "@respectable.id", url: "https://instagram.com/respectable.id" },
      { platform: "website", label: "ppwalisongo.id", url: "https://ppwalisongo.id" },
    ],
  });
  await seedSection(website.id, "footer", {
    siteName: null,
    motto: null,
    navLinks: [
      { label: "Beranda", url: "/" },
      {
        label: "Tentang",
        url: "/tentang/pimpinan",
        children: [
          { label: "Pendiri & Wakif", url: "/tentang/pendiri-wakif" },
          { label: "Pimpinan Pondok", url: "/tentang/pimpinan" },
          { label: "Panuji VI", url: "/tentang/panuji" },
        ],
      },
      {
        label: "Profil",
        url: "/profil",
        children: [
          { label: "Sekilas Angkatan", url: "/profil" },
          { label: "Filosofi Lambang", url: "/profil" },
          { label: "Struktur Organisasi", url: "/struktur" },
          { label: "Galeri", url: "/galeri" },
        ],
      },
      {
        label: "Informasi",
        url: "/berita",
        children: [
          { label: "Berita", url: "/berita" },
          { label: "Kegiatan", url: "/kegiatan" },
          { label: "Kontak", url: "/kontak" },
        ],
      },
      { label: "Cabang HKPW", url: "/cabang" },
      { label: "Portal Santri", url: "/login" },
    ],
    contactSummary: null,
    copyright: "© 2026 Respectable Generation",
  });

  // KEGIATAN: konten yang sebelumnya ada di Berita dipindah ke sini.
  const activitySeeds = [
    { slug: "ziarah-gontor", title: "Ziarah dan Silaturahmi Santri Ngabar ke Pondok Gontor", summary: "Santri angkatan ke-58 bersilaturahmi ke Pondok Pesantren Modern Gontor.", body: "<p>Dalam rangkaian Panitia Bulan Ramadhan 1444 H, santri TMI dan TMt-I PPWS Ngabar menggelar kunjungan ziarah dan silaturahmi ke Pondok Pesantren Modern Gontor, Ponorogo.</p>", location: "Pondok Gontor, Ponorogo", date: "2026-01-04T08:00:00+07:00", cover: "ziarah.JPG" },
    { slug: "manasik-haji", title: "Pembinaan Manasik Haji bagi Santri", summary: "Santri menjalani pembinaan manasik haji sebagai bekal ibadah.", body: "<p>Santri angkatan ke-58 mengikuti pembinaan manasik haji yang dipandu oleh para ustadz, mulai dari niat, ihram, hingga rangkaian wukuf dan sai.</p>", location: "Masjid Pondok Ngabar", date: "2025-12-20T08:00:00+07:00", cover: "manasik-haji.jpeg" },
    { slug: "pelantikan-pengurus-hkpw", title: "Pelantikan Pengurus Himpunan Keluarga Pondok Ngabar", summary: "Pengurus HKPW dilantik untuk mengoordinasikan alumni di berbagai wilayah.", body: "<p>Acara pelantikan pengurus Himpunan Keluarga Pondok Pesantren Wali Songo Ngabar (HKPW) dilaksanakan di Masjid Pondok Ngabar.</p>", location: "Masjid Pondok Ngabar", date: "2025-12-12T08:00:00+07:00", cover: "pelantikan.JPG" },
    { slug: "mukim-quran", title: "Mukim Al-Qur’an: Menjaga Tradisi Kajian Ngabar", summary: "Santri mengikuti halaqah mukim Al-Qur’an sebagai pembinaan akhlak.", body: "<p>Halaqah mukim Al-Qur’an menjadi salah satu tradisi pembinaan di Pondok Ngabar. Santri duduk bersimpuh dalam majelis kajian.</p>", location: "Masjid Pondok Ngabar", date: "2025-12-05T08:00:00+07:00", cover: "mukim.JPG" },
    { slug: "pon-2022", title: "Pekan Olahraga Ngabar 2022", summary: "Santri meraih semangat kebersamaan dalam Pekan Olahraga Ngabar.", body: "<p>PON 2022 menjadi ajang pembinaan jasmani dan ukhuwah dengan tema 'Move Forward Beyond the Victory'.</p>", location: "Lapangan Olahraga Ngabar", date: "2025-11-20T08:00:00+07:00", cover: "PON.JPG" },
    { slug: "kajian-pagi-ahad-legi", title: "Kajian Pagi Ahad Legi Bersama Ust. Herfi Ghulam Faizi", summary: "Kajian pagi Ahad Legi di Halaman Masjid Pondok Ngabar.", body: "<p>Halaman Masjid Pondok Ngabar dipenuhi jamaah yang antusias mengikuti kajian pagi Ahad Legi bersama Ust. Herfi Ghulam Faizi, Lc., M.A.</p>", location: "Halaman Masjid Pondok Ngabar", date: "2025-11-10T08:00:00+07:00", cover: "ziarah.JPG" },
    { slug: "apresiasi-santri-berprestasi", title: "Apresiasi Santri Berprestasi & Pembagian Rapor", summary: "Apresiasi santri berprestasi dan pembagian rapor semester 1.", body: "<p>Lapangan Gedung Al Azhar menjadi lokasi apresiasi santri berprestasi sekaligus pembagian rapor semester 1 Tarbiyatul Mu'allimin Al-Islamiyah.</p>", location: "Gedung Al Azhar", date: "2025-11-01T08:00:00+07:00", cover: "pelantikan.JPG" },
  ];
  for (const item of activitySeeds) {
    const coverMediaId = await seedCover({ websiteId: website.id, userId: superuser.id, file: item.cover, altText: item.title });
    const existing = await prisma.activities.findFirst({ where: { websiteId: website.id, slug: item.slug } });
    const data = {
      title: item.title,
      summary: item.summary,
      descriptionHtml: item.body,
      location: item.location,
      startAt: new Date(item.date),
      status: "published" as const,
      coverMediaId,
      updatedBy: superuser.id,
    };
    if (existing) await prisma.activities.update({ where: { id: existing.id }, data });
    else await prisma.activities.create({ data: { websiteId: website.id, slug: item.slug, ...data, publishedAt: new Date(item.date), createdBy: superuser.id } });
  }
  await prisma.activities.deleteMany({ where: { websiteId: website.id, slug: "musyawarah-angkatan" } });

  // BERITA: kabar santri & alumni Respectable saat ini.
  const newsSeeds = [
    { slug: "alumni-bertugas-di-mesir", title: "Alumni Respectable Bertugas dan Menuntut Ilmu di Mesir", excerpt: "Sejumlah alumni angkatan ke-58 saat ini menetap di Mesir untuk studi dan dakwah.", body: "<p>Kabar terbaru dari alumni Respectable Generation yang saat ini menuntut ilmu dan berdakwah di Mesir. Mereka saling menjaga ukhuwah dan terus mengamalkan ilmu yang didapat di almamater.</p>", category: "Alumni", date: "2026-02-10T08:00:00+07:00", cover: "manasik-haji.jpeg" },
    { slug: "alumni-kerja-luar-negeri", title: "Alumni Respectable Berkarya di Luar Negeri", excerpt: "Beberapa alumni kini bekerja di berbagai negara, membawa nama baik almamater.", body: "<p>Respectable Generation bangga atas alumni yang kini berkarya di luar negeri. Mereka membawa nilai-nilai kejayaan angkatan ke-58 ke panggung global.</p>", category: "Alumni", date: "2026-02-05T08:00:00+07:00", cover: "ziarah.JPG" },
    { slug: "walimatul-ursy-alumni", title: "Walimatul Ursy Alumni Angkatan ke-58", excerpt: "Kabar bahagia pernikahan salah satu alumni Respectable Generation.", body: "<p>Selamat kepada alumni angkatan ke-58 yang baru saja melangsungkan pernikahan. Semoga menjadi keluarga yang sakinah, mawaddah, dan rahmah.</p>", category: "Alumni", date: "2026-01-28T08:00:00+07:00", cover: "pelantikan.JPG" },
    { slug: "kelahiran-anak-alumni", title: "Kelahiran Buah Hati Alumni Respectable", excerpt: "Generasi ke-59 mulai hadir dalam keluarga besar alumni.", body: "<p>Kabar gembira dari keluarga alumni Respectable Generation yang dikaruniai buah hati. Semoga tumbuh menjadi generasi yang terhormat seperti namanya.</p>", category: "Keluarga", date: "2026-01-20T08:00:00+07:00", cover: "mukim.JPG" },
    { slug: "alumni-studyi-lanjut", title: "Alumni Lanjut Studi ke Berbagai Perguruan Tinggi", excerpt: "Banyak alumni yang melanjutkan pendidikan ke dalam dan luar negeri.", body: "<p>Alumni Respectable Generation terus menuntut ilmu. Mereka kini tersebar di berbagai perguruan tinggi untuk memperdalam keilmuan.</p>", category: "Alumni", date: "2026-01-15T08:00:00+07:00", cover: "PON.JPG" },
    { slug: "silaturahmi-cabang-mesir", title: "Silaturahmi Alumni Respectable di Mesir", excerpt: "Alumni di Mesir menggelar silaturahmi untuk mempererat ukhuwah di perantauan.", body: "<p>Alumni Respectable Generation yang menuntut ilmu di Mesir kembali menggelar acara silaturahmi untuk mempererat ukhuwah di perantauan.</p>", category: "Cabang", date: "2026-01-10T08:00:00+07:00", cover: "manasik-haji.jpeg" },
  ];
  for (const item of newsSeeds) {
    const coverMediaId = await seedCover({ websiteId: website.id, userId: superuser.id, file: item.cover, altText: item.title });
    const existing = await prisma.news.findFirst({ where: { websiteId: website.id, slug: item.slug } });
    const data = {
      title: item.title,
      excerpt: item.excerpt,
      bodyHtml: item.body,
      category: item.category,
      status: "published" as const,
      publishedAt: new Date(item.date),
      coverMediaId,
      updatedBy: superuser.id,
    };
    if (existing) await prisma.news.update({ where: { id: existing.id }, data });
    else await prisma.news.create({ data: { websiteId: website.id, slug: item.slug, ...data, createdBy: superuser.id } });
  }
  await prisma.news.deleteMany({
    where: { websiteId: website.id, slug: { in: ["selamat-datang", "uji-berita-baru", "halo-bangkitnya-respectable", "ziarah-gontor", "manasik-haji", "pelantikan-pengurus-hkpw", "mukim-quran", "pon-2022", "kajian-pagi-ahad-legi", "apresiasi-santri-berprestasi", "kajian-pagi-hkpw"] } },
  });

  const branchSeeds = [
    { slug: "hkpw-sumatera-selatan", name: "HKPW Sumatera Selatan", region: "Sumatera Selatan", description: "Himpunan Keluarga Pondok Pesantren Wali Songo Ngabar wilayah Sumatera Selatan.", photo: "PON.JPG" },
    { slug: "hkpw-malang", name: "HKPW Malang", region: "Jawa Timur", description: "Komunitas alumni Respectable Generation di Malang dan sekitarnya.", photo: "pelantikan.JPG" },
    { slug: "hkpw-mesir", name: "HKPW Mesir", region: "Mesir", description: "Alumni angkatan ke-58 yang menuntut ilmu dan berdakwah di Mesir.", photo: "manasik-haji.jpeg" },
    { slug: "hkpw-jakarta", name: "HKPW Jakarta", region: "DKI Jakarta", description: "Koordinasi alumni Respectable Generation di wilayah Jakarta.", photo: "ziarah.JPG" },
    { slug: "hkpw-ponorogo", name: "HKPW Ponorogo", region: "Jawa Timur", description: "Komunitas alumni di seputar Ngabar, Ponorogo, sebagai pusat almamater.", photo: "mukim.JPG" },
    { slug: "hkpw-yogyakarta", name: "HKPW Yogyakarta", region: "DI Yogyakarta", description: "Himpunan alumni Respectable Generation di Yogyakarta.", photo: "PON.JPG" },
  ];
  for (const item of branchSeeds) {
    const imageMediaId = await seedCover({
      websiteId: website.id,
      userId: superuser.id,
      file: item.photo,
      altText: `${item.name} — kegiatan alumni Respectable Generation`,
    });
    const exists = await prisma.branches.findFirst({ where: { websiteId: website.id, slug: item.slug } });
    if (exists) {
      await prisma.branches.update({
        where: { id: exists.id },
        data: { descriptionHtml: `<p>${item.description}</p>`, imageMediaId, updatedBy: superuser.id },
      });
    } else {
      await prisma.branches.create({
        data: {
          websiteId: website.id,
          slug: item.slug,
          name: item.name,
          region: item.region,
          descriptionHtml: `<p>${item.description}</p>`,
          imageMediaId,
          address: item.region,
          contact: JSON.stringify({ email: "hkpw@respectable.local" }),
          status: "published",
          publishedAt: new Date(),
          createdBy: superuser.id,
          updatedBy: superuser.id,
        },
      });
    }
  }

  // Hapus cabang demo lama yang tidak relevan.
  await prisma.branches.deleteMany({ where: { websiteId: website.id, slug: "cabang-pusat" } });

  const leaderSeeds = [
    // Umum — Struktur Organisasi (HKPW)
    { name: "H. Nurkholis, S.Ag, M.Pd.I", position: "Ketua HKPW", group: null, bio: "Himpunan Keluarga Pondok Pesantren Wali Songo Ngabar.", quote: null },
    { name: "Imam Mahfudz, S.H.I, M.Pd", position: "Wakil Ketua Bidang Data & Pemetaan Alumni", group: null, bio: "Mengelola data dan pemetaan alumni angkatan ke-58.", quote: null },
    { name: "Dr. Kharisul Wathon, M.Pd.I", position: "Wakil Ketua Bidang Kerjasama", group: null, bio: "Mengembangkan kerjasama antar alumni dan lembaga.", quote: null },
    // Pendiri & Wakif
    { name: "KH. Muhammad Thoyyib", position: "Pendiri", group: "pendiri", bio: "Pendiri Pondok Pesantren Wali Songo Ngabar yang mendirikan pesantren pada 4 April 1961.", quote: "Mendidik dengan ilmu dan akhlak untuk kejayaan umat." },
    { name: "KH. Ibrahim Thoyyib", position: "Wakif I", group: "pendiri", bio: "Putra pendiri yang meneruskan kepemimpinan dan mewakafkan Pondok Ngabar kepada umat Islam pada 1980.", quote: "Dakwah Islam harus dilakukan dengan cara yang halus tanpa paksaan." },
    { name: "KH. Ahmad Thoyyib", position: "Wakif II", group: "pendiri", bio: "Putra pendiri yang memimpin Madrasah Ibtidaiyyah Bustanul Ulum dan ikut mewakafkan pondok.", quote: null },
    // Pimpinan Pondok
    { name: "KH. Heru Saiful Anwar, M.A", position: "Pimpinan Pondok", group: "pimpinan", bio: "Pimpinan Pondok Pesantren Wali Songo Ngabar.", quote: "Para santri jadilah kader-kader pendidik yang militan, kuat, penuh dedikasi, dan memiliki loyalitas tinggi dalam memperjuangkan pendidikan Islam di manapun kalian berpijak." },
    { name: "KH. Moh. Ihsan, M.Ag", position: "Pimpinan Pondok", group: "pimpinan", bio: "Pimpinan Pondok Pesantren Wali Songo Ngabar.", quote: "Ilmu yang bermanfaat adalah ilmu yang diamalkan, dan alumni yang baik adalah alumni yang senantiasa menjaga silaturahmi serta memberi manfaat bagi agama, bangsa, dan negara." },
    { name: "KH. Moh. Tholhah", position: "Pimpinan Pondok", group: "pimpinan", bio: "Pimpinan Pondok Pesantren Wali Songo Ngabar.", quote: "Nilai seseorang bukan dilihat dari kaya hartanya, nasabnya, atau jabatannya, melainkan dari ilmu dan budi pekertinya. Bila ia kehilangan akhlaknya, ia kehilangan segalanya." },
    // Panuji VI — demo sementara samakan dengan Pimpinan
    { name: "KH. Heru Saiful Anwar, M.A", position: "Panuji VI", group: "panuji", bio: "Panuji VI Pondok Pesantren Wali Songo Ngabar.", quote: "Para santri jadilah kader-kader pendidik yang militan, kuat, penuh dedikasi, dan memiliki loyalitas tinggi dalam memperjuangkan pendidikan Islam di manapun kalian berpijak." },
    { name: "KH. Moh. Ihsan, M.Ag", position: "Panuji VI", group: "panuji", bio: "Panuji VI Pondok Pesantren Wali Songo Ngabar.", quote: "Ilmu yang bermanfaat adalah ilmu yang diamalkan, dan alumni yang baik adalah alumni yang senantiasa menjaga silaturahmi serta memberi manfaat bagi agama, bangsa, dan negara." },
    { name: "KH. Moh. Tholhah", position: "Panuji VI", group: "panuji", bio: "Panuji VI Pondok Pesantren Wali Songo Ngabar.", quote: "Nilai seseorang bukan dilihat dari kaya hartanya, nasabnya, atau jabatannya, melainkan dari ilmu dan budi pekertinya. Bila ia kehilangan akhlaknya, ia kehilangan segalanya." },
  ];
  let leaderOrder = 100;
  for (const item of leaderSeeds) {
    const existing = await prisma.leadershipMembers.findFirst({
      where: { websiteId: website.id, name: item.name, group: item.group, deletedAt: null },
    });
    const data = {
      position: item.position,
      group: item.group,
      bio: item.bio,
      quote: item.quote,
      status: "published" as const,
      sortOrder: leaderOrder,
    };
    if (existing) await prisma.leadershipMembers.update({ where: { id: existing.id }, data });
    else await prisma.leadershipMembers.create({ data: { websiteId: website.id, name: item.name, ...data, publishedAt: new Date() } });
    leaderOrder += 100;
  }

  logger.info({ event: "seed.complete", websites: [website.slug, second.slug] }, "Seed completed");
  await prisma.$disconnect();
}

void main().catch((error) => {
  logger.error({ event: "seed.error", message: error.message });
  process.exit(1);
});
