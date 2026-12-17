import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicImage } from "@/components/public/PublicImage";
import { PublicShell } from "@/components/public/PublicShell";
import { loadSite } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, type HomeData } from "@/lib/public-api";
import { seoMetadata } from "@/lib/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `Struktur Organisasi — ${site.website.name}`, path: "/struktur" });
}

export default async function StrukturPage({ searchParams }: Props) {
  const site = await loadSite(searchParams);
  let home: HomeData;
  try {
    home = (await publicFetch<HomeData>(`/websites/${site.website.slug}/home`)).data;
  } catch (error) {
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
  const section = home.sections.leadership ?? {};
  const heading = typeof section.heading === "string" ? section.heading : "Struktur Organisasi";
  const intro = typeof section.intro === "string" ? section.intro : "";
  const members = home.collections.leadership;

  return (
    <PublicShell site={site}>
      <section className="public-section">
        <div className="public-container">
          <h1 style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)" }}>{heading}</h1>
          {intro ? <p className="public-meta mt-2">{intro}</p> : null}
          {members.length === 0 ? (
            <p className="public-empty mt-6">Struktur organisasi belum tersedia.</p>
          ) : (
            <div className="public-grid public-grid-2 lg:public-grid-3 mt-6">
              {members.map((member) => (
                <div className="public-card" key={member.id}>
                  {member.photoMedia ? (
                    <PublicImage media={member.photoMedia} variant="card" alt={member.name} />
                  ) : null}
                  <div className="public-card-body">
                    <h3>{member.name}</h3>
                    <p className="public-meta">{member.position}</p>
                    {member.bio ? <p className="mt-2 text-sm">{member.bio}</p> : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
