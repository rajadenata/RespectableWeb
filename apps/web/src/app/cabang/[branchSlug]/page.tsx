import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicImage } from "@/components/public/PublicImage";
import { PublicShell } from "@/components/public/PublicShell";
import { loadDetail, loadSite, stringParam } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, PublicRedirectError, type BranchRow } from "@/lib/public-api";
import { seoMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ branchSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export const revalidate = 60;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { branchSlug } = await params;
  const site = await loadSite(searchParams);
  try {
    const result = await publicFetch<BranchRow>(`/websites/${site.website.slug}/branches/${branchSlug}`);
    return seoMetadata({ site, title: `${result.data.name} — ${site.website.name}`, path: `/cabang/${branchSlug}` });
  } catch (error) {
    if (error instanceof PublicRedirectError) {
      return seoMetadata({ site, title: `Cabang — ${site.website.name}`, path: "/cabang" });
    }
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export default async function BranchDetailPage({ params, searchParams }: Props) {
  const { branchSlug } = await params;
  const site = await loadSite(searchParams);
  const row = await loadDetail<BranchRow>(
    `/websites/${site.website.slug}/branches/${branchSlug}`,
    (slug) => `/cabang/${slug}`,
  );
  const websiteParam = stringParam((await searchParams).website);
  const suffix = websiteParam ? `?website=${encodeURIComponent(websiteParam)}` : "";
  const contact = row.contact ?? {};
  const email = typeof contact.email === "string" ? contact.email : "";
  const phone = typeof contact.phone === "string" ? contact.phone : "";
  const whatsapp = typeof contact.whatsapp === "string" ? contact.whatsapp : "";
  const mapUrl = typeof contact.mapUrl === "string" ? contact.mapUrl : "";

  return (
    <PublicShell site={site}>
      <article className="public-section">
        <div className="public-container">
          <p className="public-meta mb-2">
            <Link href={`/cabang${suffix}`}>← Kembali ke cabang</Link>
          </p>
          <h1 style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)", lineHeight: 1.2 }}>{row.name}</h1>
          {row.region ? <p className="public-meta mt-2">{row.region}</p> : null}
          <div className="public-grid public-grid-2 mt-6">
            <div>
              {row.imageMedia ? <PublicImage media={row.imageMedia} alt={row.name} className="w-full rounded" /> : null}
              <div className="public-prose mt-4" dangerouslySetInnerHTML={{ __html: row.descriptionHtml }} />
              {row.address ? <p className="mt-3">Alamat: {row.address}</p> : null}
              {email ? <p>Email: {email}</p> : null}
              {phone ? <p>Telepon: {phone}</p> : null}
              {whatsapp ? <p>WhatsApp: {whatsapp}</p> : null}
            </div>
            {mapUrl ? (
              <iframe title={`Peta ${row.name}`} src={mapUrl} className="h-80 w-full rounded border-0" loading="lazy" />
            ) : null}
          </div>
        </div>
      </article>
    </PublicShell>
  );
}
