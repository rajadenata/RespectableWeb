import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeSections } from "@/components/public/HomeSections";
import { PublicShell } from "@/components/public/PublicShell";
import { resolveSlug } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, trackView, type HomeData } from "@/lib/public-api";
import { DEFAULT_THEME } from "@respectable/shared";
import { seoMetadata } from "@/lib/seo";

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const site = await resolveSlug(searchParams);
  const { data } = await publicFetch<HomeData>(`/websites/${site.slug}/home`);
  return seoMetadata({
    site: data,
    title: data.website.metaTitle || data.website.name,
    description: data.website.metaDescription || data.website.tagline,
    path: "/",
  });
}

export default async function HomePage({ searchParams }: PageProps) {
  const site = await resolveSlug(searchParams);
  let home: HomeData;
  try {
    home = (await publicFetch<HomeData>(`/websites/${site.slug}/home`)).data;
  } catch (error) {
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }

  await trackView(site.slug, "home");

  return (
    <PublicShell site={home}>
      <HomeSections
        data={home}
        siteName={home.footer.siteName || home.website.name}
        tagline={home.website.tagline}
        heroVariant={home.website.theme?.layout?.heroVariant ?? DEFAULT_THEME.layout.heroVariant}
      />
    </PublicShell>
  );
}
