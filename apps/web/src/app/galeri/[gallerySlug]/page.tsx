import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GalleryLightbox } from "@/components/public/GalleryLightbox";
import { PublicShell } from "@/components/public/PublicShell";
import { loadDetail, loadSite, stringParam } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, PublicRedirectError, type GalleryRow } from "@/lib/public-api";
import { seoMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ gallerySlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export const revalidate = 60;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { gallerySlug } = await params;
  const site = await loadSite(searchParams);
  try {
    const result = await publicFetch<GalleryRow>(`/websites/${site.website.slug}/galleries/${gallerySlug}`);
    return seoMetadata({ site, title: `${result.data.title} — ${site.website.name}`, description: result.data.description, path: `/galeri/${gallerySlug}` });
  } catch (error) {
    if (error instanceof PublicRedirectError) {
      return seoMetadata({ site, title: `Galeri — ${site.website.name}`, path: "/galeri" });
    }
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export default async function GalleryDetailPage({ params, searchParams }: Props) {
  const { gallerySlug } = await params;
  const site = await loadSite(searchParams);
  const row = await loadDetail<GalleryRow>(
    `/websites/${site.website.slug}/galleries/${gallerySlug}`,
    (slug) => `/galeri/${slug}`,
  );
  const websiteParam = stringParam((await searchParams).website);
  const suffix = websiteParam ? `?website=${encodeURIComponent(websiteParam)}` : "";
  const items = row.items ?? [];

  return (
    <PublicShell site={site}>
      <section className="public-section">
        <div className="public-container">
          <p className="public-meta mb-2">
            <Link href={`/galeri${suffix}`}>← Kembali ke galeri</Link>
          </p>
          <h1 style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)", lineHeight: 1.2 }}>{row.title}</h1>
          {row.description ? <p className="public-meta mt-2">{row.description}</p> : null}
          <div className="mt-6">
            {items.length === 0 ? <p className="public-empty">Belum ada foto pada galeri ini.</p> : <GalleryLightbox items={items} />}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
