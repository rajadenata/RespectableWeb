import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public/PublicShell";
import { loadSite } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, type HomeData } from "@/lib/public-api";
import { seoMetadata } from "@/lib/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `Filosofi Lambang — ${site.website.name}`, path: "/profil" });
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

type PosterElement = {
  id: string;
  icon: string;
  title: string;
  description: string;
};

const ICONS = {
  lingkaran: "/brand/philosophy/01_LOGO_DAN_LAMBANG/08_emblem_lingkaran_merah.webp",
  bintang: "/brand/philosophy/01_LOGO_DAN_LAMBANG/09_bintang_merah_tengah.webp",
  pita: "/brand/philosophy/02_ORNAMEN/16_ribbon_alumni_ke_58.webp",
  bumi: "/brand/philosophy/03_ILUSTRASI/10_globe_bumi.webp",
  mahkota: "/brand/philosophy/02_ORNAMEN/11_ornamen_mahkota_emas.webp",
  syahadat: "/brand/philosophy/04_TYPOGRAPHY/12_lafadz_dua_kalimat_syahadat.webp",
  pena: "/brand/philosophy/03_ILUSTRASI/14_pena_dan_kitab_quran_hadist.webp",
  tangga: "/brand/philosophy/03_ILUSTRASI/15_enam_tingkat_tangga.webp",
  padi: "/brand/philosophy/02_ORNAMEN/13_ornamen_padi_4_berlian_ppws.webp",
};

function iconForTitle(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("lingkaran")) return ICONS.lingkaran;
  if (t.includes("bintang")) return ICONS.bintang;
  if (t.includes("pita")) return ICONS.pita;
  if (t.includes("bumi")) return ICONS.bumi;
  if (t.includes("mahkota")) return ICONS.mahkota;
  if (t.includes("syahadat")) return ICONS.syahadat;
  if (t.includes("pena") || t.includes("kitab")) return ICONS.pena;
  if (t.includes("tangga")) return ICONS.tangga;
  if (t.includes("padi")) return ICONS.padi;
  return ICONS.lingkaran;
}

const POSTER_ELEMENTS: PosterElement[] = [
  {
    id: "lingkaran",
    icon: "/brand/philosophy/01_LOGO_DAN_LAMBANG/08_emblem_lingkaran_merah.webp",
    title: "Lingkaran Bertuliskan Arab",
    description:
      "Bermakna bahwa Alumni ke-58 TMI dan TMt-I bertekad bulat untuk bersatu dengan ijtihad demi mewujudkan mimpi-mimpi alumni di dalam maupun luar negeri.",
  },
  {
    id: "bintang",
    icon: "/brand/philosophy/01_LOGO_DAN_LAMBANG/09_bintang_merah_tengah.webp",
    title: "Bintang Bersudut Lima Bertuliskan Angka 6 Arab",
    description:
      "Melambangkan santri akhir TMI dan TMt-I memiliki harapan dan cita-cita setinggi bintang yang akan memberikan pembaruan di negeri dan dunia.",
  },
  {
    id: "pita",
    icon: "/brand/philosophy/02_ORNAMEN/16_ribbon_alumni_ke_58.webp",
    title: 'Pita Bertuliskan "ALUMNI KE-58"',
    description:
      "Identitas bahwa Respectable Generation merupakan alumni ke-58 dan melambangkan ikatan ukhuwah islamiyah.",
  },
  {
    id: "bumi",
    icon: "/brand/philosophy/03_ILUSTRASI/10_globe_bumi.webp",
    title: "Bumi Dilingkari Ciri Khas Warna Bendera PPWS",
    description:
      "Bermakna bahwa alumni Ngabar tersebar luas ke penjuru dunia dan menjadi ladang berda'wah kelak di masa yang akan datang.",
  },
  {
    id: "mahkota",
    icon: "/brand/philosophy/02_ORNAMEN/11_ornamen_mahkota_emas.webp",
    title: "Mahkota Berlafazdkan Allah dengan 2 Permata",
    description:
      "Melambangkan bahwa kiblat usaha dan kejayaan umat muslim hanya pada Allah Subhanahu Wa Ta'ala. Dua permata bermakna Taqwa kepada Allah dan Shalawat kepada Rasulullah SAW.",
  },
  {
    id: "syahadat",
    icon: "/brand/philosophy/04_TYPOGRAPHY/12_lafadz_dua_kalimat_syahadat.webp",
    title: "Lafadz Dua Kalimat Syahadat",
    description:
      "Yakin bahwa kepercayaan hanya kepada Allah SWT dan Nabi Muhammad SAW sebagai nabi penutup akhir zaman.",
  },
  {
    id: "pena",
    icon: "/brand/philosophy/03_ILUSTRASI/14_pena_dan_kitab_quran_hadist.webp",
    title: "Pena dan Kitab Bertuliskan Al-Qur'an dan Hadist",
    description:
      "Menjadikan Al-Qur'an dan Hadist sebagai pedoman ketika menuliskan perjalanan hidup di masa depan.",
  },
  {
    id: "tangga",
    icon: "/brand/philosophy/03_ILUSTRASI/15_enam_tingkat_tangga.webp",
    title: "6 Tingkat Tangga",
    description:
      "Tingkatan pendidikan TMI dan TMt-I yang sudah ditempuh selama 6 dan 4 tahun.",
  },
  {
    id: "padi",
    icon: "/brand/philosophy/02_ORNAMEN/13_ornamen_padi_4_berlian_ppws.webp",
    title: "Padi dengan 4 Berlian yang Terhubung dengan Bendera PPWS",
    description:
      "Melambangkan bahwa Respectable Generation memiliki sifat layaknya padi yang tunduk walaupun memiliki arti nama yang terhormat.",
  },
];

export default async function ProfilPage({ searchParams }: Props) {
  const site = await loadSite(searchParams);
  let home: HomeData;
  try {
    home = (await publicFetch<HomeData>(`/websites/${site.website.slug}/home`)).data;
  } catch (error) {
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }

  const about = home.sections.about ?? {};
  const arabic = text(about.arabicHeadline) || "الجيل العزّة";
  const values = Array.isArray(about.values)
    ? (about.values as Array<{ title?: unknown; description?: unknown }>)
    : [];

  const elements = POSTER_ELEMENTS.map((el, index) => {
    const cms = values[index];
    const title =
      cms && typeof cms.title === "string" && cms.title.trim() ? cms.title : el.title;
    return {
      ...el,
      icon: iconForTitle(title),
      title,
      description:
        cms && typeof cms.description === "string" && cms.description.trim()
          ? cms.description
          : el.description,
    };
  });

  return (
    <PublicShell site={site}>
      <section className="poster-page" aria-labelledby="poster-title">
        <div className="poster-band poster-band-top" aria-hidden="true">
          <img
            className="poster-logo"
            src="/brand/logo-transparan.webp"
            alt={`Lambang ${site.website.name}`}
          />
        </div>

        <div className="poster-paper">
          <div className="poster-paper-bg" aria-hidden="true">
            <img
              className="poster-paper-pink"
              src="/brand/philosophy/05_BACKGROUND/20b_background_effect_pink_terisi_interpolasi.webp"
              alt=""
            />
            <img
              className="poster-paper-grid"
              src="/brand/philosophy/05_BACKGROUND/19_grid_background.webp"
              alt=""
            />
          </div>
          <img
            className="poster-tear poster-tear-top"
            src="/brand/philosophy/05_BACKGROUND/17_sobekan_kertas_atas.webp"
            alt=""
            aria-hidden="true"
          />
          <img
            className="poster-tear poster-tear-bottom"
            src="/brand/philosophy/05_BACKGROUND/18_sobekan_kertas_bawah.webp"
            alt=""
            aria-hidden="true"
          />

          <div className="poster-content">
            <header className="poster-header">
              <p className="poster-kicker">MAKNA LAMBANG ALUMNI KE - 58</p>
              <h1 id="poster-title" className="poster-brand">RESPECTABLE GENERATION</h1>
              <p className="poster-arabic" lang="ar" dir="rtl">{arabic}</p>
            </header>

            <div className="poster-elements">
              {elements.map((el) => (
                <article key={el.id} className="poster-element">
                  <div className="poster-element-icon">
                    <img src={el.icon} alt="" aria-hidden="true" loading="lazy" />
                  </div>
                  <div className="poster-element-text">
                    <h2 className="poster-element-title">{el.title}</h2>
                    <p className="poster-element-desc">{el.description}</p>
                  </div>
                </article>
              ))}
            </div>

            <footer className="poster-footer">
              <span>RESPECTABLE</span>
              <span>GENERATION</span>
            </footer>
          </div>
        </div>

        <div className="poster-band poster-band-bottom" aria-hidden="true" />
      </section>
    </PublicShell>
  );
}