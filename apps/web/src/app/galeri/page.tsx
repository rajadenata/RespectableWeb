import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, GalleryCard, PageIntro, Pagination } from "@/components/public/CollectionViews";
import { PublicShell } from "@/components/public/PublicShell";
import { loadList, loadSite, positivePage, stringParam } from "@/lib/public-page";
import { seoMetadata } from "@/lib/seo";
import type { GalleryRow } from "@/lib/public-api";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `Galeri — ${site.website.name}`, description: site.website.metaDescription, path: "/galeri" });
}

export default async function GalleriesPage({ searchParams }: Props) {
  const params = await searchParams;
  const site = await loadSite(searchParams);
  const q = stringParam(params.q);
  const page = positivePage(params.page);
  const query = new URLSearchParams({ q, page: String(page), limit: "12" });
  const { rows, meta } = await loadList<GalleryRow>(`/websites/${site.website.slug}/galleries?${query.toString()}`);

  return (
    <PublicShell site={site}>
      <PageIntro title="Galeri" description="Dokumentasi kegiatan dalam album." />
      <section className="public-section">
        <div className="public-container">
          <form className="public-filter" action="/galeri" method="get">
            {params.website ? <input type="hidden" name="website" value={stringParam(params.website)} /> : null}
            <input name="q" defaultValue={q} placeholder="Cari galeri…" aria-label="Cari galeri" />
            <button className="public-button" type="submit">Terapkan</button>
            <Link className="public-button" href="/galeri">Reset</Link>
          </form>
          {rows.length === 0 ? <EmptyState /> : (
            <div className="news-grid">
              {rows.map((row) => <GalleryCard key={row.id} row={row} />)}
            </div>
          )}
          <Pagination meta={meta} path="/galeri" params={q ? { q } : {}} />
        </div>
      </section>
    </PublicShell>
  );
}
