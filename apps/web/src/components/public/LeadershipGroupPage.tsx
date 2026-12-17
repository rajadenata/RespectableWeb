import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicImage } from "./PublicImage";
import { PublicShell } from "./PublicShell";
import { loadSite } from "@/lib/public-page";
import { publicFetch, PublicNotFoundError, type HomeData, type LeadershipRow } from "@/lib/public-api";

export interface LeadershipGroupConfig {
  group: "pendiri" | "pimpinan" | "panuji";
  title: string;
  intro: string;
  historyHtml?: string;
}

function InitialAvatar({ name }: { name: string }) {
  const initials = name
    .replace(/^(KH\.|H\.|Drs\.|Dr\.)/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
  return <div className="leader-avatar" aria-hidden="true">{initials || "?"}</div>;
}

export function renderLeadershipGroup(
  config: LeadershipGroupConfig,
  searchParams: Promise<Record<string, string | string[] | undefined>>,
) {
  return loadSite(searchParams).then(async (site) => {
    let members: LeadershipRow[] = [];
    try {
      const data = await publicFetch<HomeData>(
        `/websites/${site.website.slug}/home?group=${config.group}`,
      );
      members = data.data.collections.leadership;
    } catch (error) {
      if (error instanceof PublicNotFoundError) notFound();
      throw error;
    }

    return (
      <PublicShell site={site}>
        <section className="public-section">
          <div className="public-container">
            <p className="public-meta mb-2">
              <Link href="/">← Beranda</Link>
            </p>
            <h1 style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)" }}>{config.title}</h1>
            <p className="public-meta mt-2">{config.intro}</p>

            {config.historyHtml ? (
              <div className="public-prose leader-history" dangerouslySetInnerHTML={{ __html: config.historyHtml }} />
            ) : null}

            {members.length === 0 ? (
              <p className="public-empty mt-6">Data belum tersedia.</p>
            ) : (
              <div className="leader-grid mt-6">
                {members.map((member) => (
                  <article className="leader-card" key={member.id}>
                    {member.photoMedia ? (
                      <PublicImage media={member.photoMedia} variant="card" alt={member.name} />
                    ) : (
                      <InitialAvatar name={member.name} />
                    )}
                    <div className="leader-card-body">
                      <h3>{member.name}</h3>
                      <p className="public-meta">{member.position}</p>
                      {member.bio ? <p className="leader-bio">{member.bio}</p> : null}
                      {member.quote ? (
                        <blockquote className="leader-quote-small">“{member.quote}”</blockquote>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </PublicShell>
    );
  });
}
