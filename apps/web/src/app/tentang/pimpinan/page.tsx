import type { Metadata } from "next";
import { loadSite } from "@/lib/public-page";
import { seoMetadata } from "@/lib/seo";
import { renderLeadershipGroup } from "@/components/public/LeadershipGroupPage";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

const config = {
  group: "pimpinan" as const,
  title: "Pimpinan Pondok",
  intro: "Para pimpinan yang memegang amanah memimpin Pondok Pesantren Wali Songo Ngabar.",
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `${config.title} — ${site.website.name}`, path: "/tentang/pimpinan" });
}

export default function PimpinanPage({ searchParams }: Props) {
  return renderLeadershipGroup(config, searchParams);
}
