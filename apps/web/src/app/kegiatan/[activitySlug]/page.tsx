import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicImage } from "@/components/public/PublicImage";
import { PublicShell } from "@/components/public/PublicShell";
import { loadDetail, loadSite, stringParam } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, PublicRedirectError, type ActivityRow } from "@/lib/public-api";
import { seoMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ activitySlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export const revalidate = 60;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { activitySlug } = await params;
  const site = await loadSite(searchParams);
  try {
    const result = await publicFetch<ActivityRow>(`/websites/${site.website.slug}/activities/${activitySlug}`);
    return seoMetadata({ site, title: `${result.data.title} — ${site.website.name}`, description: result.data.summary, path: `/kegiatan/${activitySlug}` });
  } catch (error) {
    if (error instanceof PublicRedirectError) {
      return seoMetadata({ site, title: `Kegiatan — ${site.website.name}`, path: "/kegiatan" });
    }
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export default async function ActivityDetailPage({ params, searchParams }: Props) {
  const { activitySlug } = await params;
  const site = await loadSite(searchParams);
  const row = await loadDetail<ActivityRow>(
    `/websites/${site.website.slug}/activities/${activitySlug}`,
    (slug) => `/kegiatan/${slug}`,
  );
  const websiteParam = stringParam((await searchParams).website);
  const suffix = websiteParam ? `?website=${encodeURIComponent(websiteParam)}` : "";
  const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" });

  return (
    <PublicShell site={site}>
      <article className="public-section">
        <div className="public-container">
          <p className="public-meta mb-2">
            <Link href={`/kegiatan${suffix}`}>← Kembali ke kegiatan</Link>
          </p>
          <h1 style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)", lineHeight: 1.2 }}>{row.title}</h1>
          <p className="public-meta mt-2">
            {dateFormat.format(new Date(row.startAt))}
            {row.endAt ? ` — ${dateFormat.format(new Date(row.endAt))}` : ""}
            {row.location ? ` · ${row.location}` : ""}
          </p>
          {row.coverMedia ? (
            <div className="mt-6">
              <PublicImage media={row.coverMedia} variant="hero" alt={row.title} className="w-full rounded object-cover" />
            </div>
          ) : null}
          {row.summary ? <p className="public-meta mt-4">{row.summary}</p> : null}
          <div className="public-prose mt-4" dangerouslySetInnerHTML={{ __html: row.descriptionHtml }} />
        </div>
      </article>
    </PublicShell>
  );
}
