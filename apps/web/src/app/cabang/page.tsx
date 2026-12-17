import type { Metadata } from "next";
import Link from "next/link";
import { BranchCard, EmptyState, PageIntro, Pagination } from "@/components/public/CollectionViews";
import { PublicShell } from "@/components/public/PublicShell";
import { loadList, loadSite, positivePage, stringParam } from "@/lib/public-page";
import { seoMetadata } from "@/lib/seo";
import type { BranchRow } from "@/lib/public-api";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `Cabang — ${site.website.name}`, description: site.website.metaDescription, path: "/cabang" });
}

export default async function BranchesPage({ searchParams }: Props) {
  const params = await searchParams;
  const site = await loadSite(searchParams);
  const q = stringParam(params.q);
  const region = stringParam(params.region);
  const page = positivePage(params.page);
  const query = new URLSearchParams({ q, region, page: String(page), limit: "12" });
  const { rows, meta } = await loadList<BranchRow>(`/websites/${site.website.slug}/branches?${query.toString()}`);

  return (
    <PublicShell site={site}>
      <PageIntro title="Cabang" description="Jaringan cabang di berbagai wilayah." />
      <section className="public-section">
        <div className="public-container">
          <form className="public-filter" action="/cabang" method="get">
            {params.website ? <input type="hidden" name="website" value={stringParam(params.website)} /> : null}
            <input name="q" defaultValue={q} placeholder="Cari cabang…" aria-label="Cari cabang" />
            <input name="region" defaultValue={region} placeholder="Wilayah" aria-label="Filter wilayah" />
            <button className="public-button" type="submit">Terapkan</button>
            <Link className="public-button" href="/cabang">Reset</Link>
          </form>
          {rows.length === 0 ? <EmptyState /> : (
            <div className="news-grid">
              {rows.map((row) => <BranchCard key={row.id} row={row} />)}
            </div>
          )}
          <Pagination meta={meta} path="/cabang" params={q || region ? { q, region } : {}} />
        </div>
      </section>
    </PublicShell>
  );
}
