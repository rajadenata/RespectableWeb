import type { Metadata } from "next";
import { loadSite } from "@/lib/public-page";
import { seoMetadata } from "@/lib/seo";
import { renderLeadershipGroup } from "@/components/public/LeadershipGroupPage";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

const config = {
  group: "panuji" as const,
  title: "Panuji VI",
  intro: "Panitia Pengurus Unit Usaha dan Jasa Pondok Pesantren Wali Songo Ngabar.",
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `${config.title} — ${site.website.name}`, path: "/tentang/panuji" });
}

export default function PanujiPage({ searchParams }: Props) {
  return renderLeadershipGroup(config, searchParams);
}
