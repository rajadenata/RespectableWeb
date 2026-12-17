import type { Metadata } from "next";
import { loadSite } from "@/lib/public-page";
import { seoMetadata } from "@/lib/seo";
import { renderLeadershipGroup } from "@/components/public/LeadershipGroupPage";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

const config = {
  group: "pendiri" as const,
  title: "Pendiri & Wakif",
  intro: "Tokoh-tokoh yang mendirikan dan mewakafkan Pondok Pesantren Wali Songo Ngabar.",
  historyHtml:
    "<p>Pondok Pesantren “Wali Songo” Ngabar didirikan pada 4 April 1961 oleh KH. Mohammad Thoyyib dan dibantu oleh kedua putranya, KH. Ibrahim Thoyyib dan KH. Ahmad Thoyyib. Pada 8 Juli 1980, KH. Ibrahim Thoyyib mengambil langkah penting dengan mewakafkan Pondok Ngabar kepada umat Islam.</p>",
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `${config.title} — ${site.website.name}`, path: "/tentang/pendiri-wakif" });
}

export default function PendiriWakifPage({ searchParams }: Props) {
  return renderLeadershipGroup(config, searchParams);
}
