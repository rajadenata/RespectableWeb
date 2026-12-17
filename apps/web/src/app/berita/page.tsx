import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, NewsCard, PageIntro, Pagination } from "@/components/public/CollectionViews";
import { PublicShell } from "@/components/public/PublicShell";
import { loadList, loadSite, positivePage, stringParam } from "@/lib/public-page";
import { seoMetadata } from "@/lib/seo";
import type { NewsRow } from "@/lib/public-api";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `Berita — ${site.website.name}`, description: site.website.metaDescription, path: "/berita" });
}

export default async function NewsPage({ searchParams }: Props) {
  const params = await searchParams;
  const site = await loadSite(searchParams);
  const q = stringParam(params.q);
  const category = stringParam(params.category);
  const page = positivePage(params.page);
  const query = new URLSearchParams({ q, category, page: String(page), limit: "12" });
  const { rows, meta } = await loadList<NewsRow>(`/websites/${site.website.slug}/news?${query.toString()}`);
  const baseParams = { ...(q ? { q } : {}), ...(category ? { category } : {}) };

  return (
    <PublicShell site={site}>
      <PageIntro title="Berita" description={site.website.tagline ?? undefined} />
      <section className="public-section">
        <div className="public-container">
          <form className="public-filter" action="/berita" method="get">
            {params.website ? <input type="hidden" name="website" value={stringParam(params.website)} /> : null}
            <input name="q" defaultValue={q} placeholder="Cari berita…" aria-label="Cari berita" />
            <input name="category" defaultValue={category} placeholder="Kategori" aria-label="Filter kategori" />
            <button className="public-button" type="submit">Terapkan</button>
            <Link className="public-button" href="/berita">Reset</Link>
          </form>
          {rows.length === 0 ? <EmptyState /> : (
            <div className="news-grid">
              {rows.map((row) => <NewsCard key={row.id} row={row} />)}
            </div>
          )}
          <Pagination meta={meta} path="/berita" params={baseParams} />
        </div>
      </section>
    </PublicShell>
  );
}
