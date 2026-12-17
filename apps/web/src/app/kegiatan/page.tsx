import type { Metadata } from "next";
import Link from "next/link";
import { ActivityCard, EmptyState, PageIntro, Pagination } from "@/components/public/CollectionViews";
import { PublicShell } from "@/components/public/PublicShell";
import { loadList, loadSite, positivePage, stringParam } from "@/lib/public-page";
import { seoMetadata } from "@/lib/seo";
import type { ActivityRow } from "@/lib/public-api";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `Kegiatan — ${site.website.name}`, description: site.website.metaDescription, path: "/kegiatan" });
}

export default async function ActivitiesPage({ searchParams }: Props) {
  const params = await searchParams;
  const site = await loadSite(searchParams);
  const q = stringParam(params.q);
  const from = stringParam(params.from);
  const to = stringParam(params.to);
  const page = positivePage(params.page);
  const query = new URLSearchParams({ q, from, to, page: String(page), limit: "12" });
  const { rows, meta } = await loadList<ActivityRow>(`/websites/${site.website.slug}/activities?${query.toString()}`);
  const baseParams = { ...(q ? { q } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) };

  return (
    <PublicShell site={site}>
      <PageIntro title="Kegiatan" description="Agenda dan dokumentasi kegiatan." />
      <section className="public-section">
        <div className="public-container">
          <form className="public-filter" action="/kegiatan" method="get">
            {params.website ? <input type="hidden" name="website" value={stringParam(params.website)} /> : null}
            <input name="q" defaultValue={q} placeholder="Cari kegiatan…" aria-label="Cari kegiatan" />
            <input name="from" type="date" defaultValue={from} aria-label="Dari tanggal" />
            <input name="to" type="date" defaultValue={to} aria-label="Sampai tanggal" />
            <button className="public-button" type="submit">Terapkan</button>
            <Link className="public-button" href="/kegiatan">Reset</Link>
          </form>
          {rows.length === 0 ? <EmptyState /> : (
            <div className="news-grid">
              {rows.map((row) => <ActivityCard key={row.id} row={row} />)}
            </div>
          )}
          <Pagination meta={meta} path="/kegiatan" params={baseParams} />
        </div>
      </section>
    </PublicShell>
  );
}
