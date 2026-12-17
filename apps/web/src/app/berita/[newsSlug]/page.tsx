import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicImage } from "@/components/public/PublicImage";
import { PublicShell } from "@/components/public/PublicShell";
import { loadDetail, loadSite, stringParam } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, PublicRedirectError, trackView, type NewsRow } from "@/lib/public-api";
import { seoMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ newsSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export const revalidate = 60;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { newsSlug } = await params;
  const site = await loadSite(searchParams);
  try {
    const result = await publicFetch<NewsRow>(`/websites/${site.website.slug}/news/${newsSlug}`);
    const row = result.data;
    return seoMetadata({ site, title: `${row.title} — ${site.website.name}`, description: row.excerpt, path: `/berita/${newsSlug}` });
  } catch (error) {
    if (error instanceof PublicRedirectError) {
      return seoMetadata({ site, title: `Berita — ${site.website.name}`, path: "/berita" });
    }
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export default async function NewsDetailPage({ params, searchParams }: Props) {
  const { newsSlug } = await params;
  const site = await loadSite(searchParams);
  const row = await loadDetail<NewsRow>(`/websites/${site.website.slug}/news/${newsSlug}`, (slug) => `/berita/${slug}`);
  await trackView(site.website.slug, "news_detail");
  const websiteParam = stringParam((await searchParams).website);
  const suffix = websiteParam ? `?website=${encodeURIComponent(websiteParam)}` : "";

  return (
    <PublicShell site={site}>
      <article className="public-section">
        <div className="public-container">
          <p className="public-meta mb-2">
            <Link href={`/berita${suffix}`}>← Kembali ke berita</Link>
            {row.category ? ` · ${row.category}` : ""}
          </p>
          <h1 className="public-section-title" style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)", lineHeight: 1.2 }}>
            {row.title}
          </h1>
          {row.publishedAt ? (
            <p className="public-meta mt-2">
              {new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(row.publishedAt))}
            </p>
          ) : null}
          {row.coverMedia ? (
            <div className="mt-6">
              <PublicImage media={row.coverMedia} variant="hero" alt={row.title} className="w-full rounded object-cover" />
            </div>
          ) : null}
          <div className="public-prose mt-6" dangerouslySetInnerHTML={{ __html: row.bodyHtml }} />
        </div>
      </article>
    </PublicShell>
  );
}
