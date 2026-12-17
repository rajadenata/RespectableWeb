import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/public/CollectionViews";
import { PublicShell } from "@/components/public/PublicShell";
import { loadSite } from "@/lib/public-page";
import { publicFetch, type HomeData } from "@/lib/public-api";
import { seoMetadata } from "@/lib/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await loadSite(searchParams);
  return seoMetadata({ site, title: `Kontak — ${site.website.name}`, description: site.website.metaDescription, path: "/kontak" });
}

export default async function ContactPage({ searchParams }: Props) {
  const site = await loadSite(searchParams);
  const home = (await publicFetch<HomeData>(`/websites/${site.website.slug}/home`)).data;
  const contact = home.sections.contact ?? {};
  const socials = Array.isArray(contact.socialLinks)
    ? (contact.socialLinks as Array<{ platform?: unknown; label?: unknown; url?: unknown }>)
    : [];
  const text = (value: unknown) => (typeof value === "string" ? value : "");

  return (
    <PublicShell site={site}>
      <PageIntro title="Kontak" description={site.website.tagline ?? undefined} />
      <section className="public-section">
        <div className="public-container public-grid public-grid-2">
          <div>
            <h2>Hubungi Kami</h2>
            {text(contact.email) ? <p>Email: {text(contact.email)}</p> : null}
            {text(contact.phone) ? <p>Telepon: {text(contact.phone)}</p> : null}
            {text(contact.whatsapp) ? <p>WhatsApp: {text(contact.whatsapp)}</p> : null}
            {text(contact.address) ? <p>Alamat: {text(contact.address)}</p> : null}
            {socials.length > 0 ? (
              <p className="mt-3">
                {socials.map((social, index) => (
                  <a
                    key={index}
                    className="mr-3"
                    href={text(social.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {text(social.label) || text(social.platform)}
                  </a>
                ))}
              </p>
            ) : null}
            {!text(contact.email) && !text(contact.phone) && !text(contact.address) ? (
              <p className="public-empty">Informasi kontak belum tersedia.</p>
            ) : null}
          </div>
          <div>
            {text(contact.mapEmbedUrl) ? (
              <iframe
                title="Peta lokasi"
                src={text(contact.mapEmbedUrl)}
                className="h-80 w-full rounded border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : null}
            {home.collections.branches.length > 0 ? (
              <div className="mt-4">
                <h2>Cabang</h2>
                <ul className="space-y-1">
                  {home.collections.branches.map((branch) => (
                    <li key={branch.id}>
                      <Link href={`/cabang/${branch.slug}`}>{branch.name}</Link>
                      {branch.region ? <span className="public-meta"> · {branch.region}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
