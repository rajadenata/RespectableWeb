"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DEFAULT_THEME, type Theme } from "@respectable/shared";
import { apiFetch, formatDate } from "@/lib/api";
import { useCms } from "@/components/cms/CmsProvider";
import { Button, ErrorNote, PageHeader } from "@/components/cms/ui";

interface PreviewPayload {
  website: { id: string; slug: string; name: string; status: string; theme: Theme | Record<string, never> };
  sections: Record<string, Record<string, unknown> | null>;
  collections: {
    news: Array<Record<string, unknown>>;
    activities: Array<Record<string, unknown>>;
    galleries: Array<Record<string, unknown>>;
    branches: Array<Record<string, unknown>>;
    leadership: Array<Record<string, unknown>>;
  };
  isPreview: boolean;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function arr(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? (value as Array<Record<string, unknown>>) : [];
}

export default function PreviewPage() {
  const { websiteId } = useCms();
  const [payload, setPayload] = useState<PreviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!websiteId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<PreviewPayload>(`admin/websites/${websiteId}/preview`);
      setPayload(result.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat pratinjau");
    } finally {
      setLoading(false);
    }
  }, [websiteId]);

  useEffect(() => {
    void load();
  }, [load]);

  const theme: Theme = payload?.website.theme && Object.keys(payload.website.theme).length > 0 ? (payload.website.theme as Theme) : DEFAULT_THEME;
  const sections = payload?.sections ?? {};
  const collections = payload?.collections;
  const hero = sections.hero;
  const about = sections.about;
  const vision = sections.vision_mission;
  const statistics = sections.statistics;
  const contact = sections.contact;
  const footer = sections.footer;

  return (
    <div>
      <PageHeader
        title="Pratinjau"
        description="Menggabungkan draft section dan seluruh item (termasuk draft) untuk pemeriksaan sebelum publikasi. Tidak dapat diakses publik."
        actions={
          <Button onClick={() => void load()} disabled={loading}>
            Muat ulang
          </Button>
        }
      />
      <ErrorNote message={error} />
      <p className="mb-3 text-xs text-[var(--color-muted)]">
        Pratinjau menampilkan draft yang belum dipublikasikan. <Link className="underline" href="/cms/content">Kembali ke editor</Link>
      </p>

      {loading ? (
        <p className="py-8 text-center text-sm text-[var(--color-muted)]">Memuat pratinjau…</p>
      ) : !payload ? null : (
        <div
          className="overflow-hidden border border-[var(--color-ink)]/10"
          style={{ background: theme.colors.surface, color: theme.colors.ink, borderRadius: theme.layout.radius }}
        >
          <header className="px-6 py-4" style={{ background: theme.colors.primary, color: "#ffffff" }}>
            <p className="text-xs uppercase tracking-wide opacity-80">Pratinjau · {payload.website.status}</p>
            <p className="text-lg font-semibold">{str(hero?.heading) || payload.website.name}</p>
          </header>

          <div className="space-y-8 px-6 py-8" style={{ maxWidth: theme.layout.container, margin: "0 auto" }}>
            {hero ? (
              <section className="space-y-2">
                <h1 className="text-2xl font-semibold" style={{ color: theme.colors.primary }}>
                  {str(hero.heading)}
                </h1>
                {str(hero.subheading) ? <p className="text-base">{str(hero.subheading)}</p> : null}
                {str(hero.motto) ? (
                  <p className="text-sm italic" style={{ color: theme.colors.muted }}>
                    {str(hero.motto)}
                  </p>
                ) : null}
                {str(hero.ctaLabel) ? (
                  <span
                    className="inline-block px-3 py-1.5 text-sm text-white"
                    style={{ background: theme.colors.primary, borderRadius: theme.layout.radius }}
                  >
                    {str(hero.ctaLabel)}
                  </span>
                ) : null}
              </section>
            ) : null}

            {about ? (
              <section className="space-y-2">
                <h2 className="text-xl font-semibold">{str(about.heading)}</h2>
                <div className="prose-sm text-sm" dangerouslySetInnerHTML={{ __html: str(about.descriptionHtml) }} />
                {arr(about.values).length > 0 ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {arr(about.values).map((value, index) => (
                      <li key={index} className="rounded border p-3" style={{ borderColor: `${theme.colors.muted}33` }}>
                        <p className="text-sm font-semibold">{str(value.title)}</p>
                        <p className="text-xs" style={{ color: theme.colors.muted }}>
                          {str(value.description)}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}

            {vision ? (
              <section className="space-y-2">
                <h2 className="text-xl font-semibold">{str(vision.heading) || "Visi & Misi"}</h2>
                <div className="text-sm" dangerouslySetInnerHTML={{ __html: str(vision.vision) }} />
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {arr(vision.missions).map((mission, index) => (
                    <li key={index}>{str(mission)}</li>
                  ))}
                </ol>
              </section>
            ) : null}

            {statistics ? (
              <section>
                <h2 className="mb-2 text-xl font-semibold">{str(statistics.heading)}</h2>
                <div className="grid gap-2 sm:grid-cols-3">
                  {arr(statistics.items).map((item, index) => (
                    <div key={index} className="rounded border p-3" style={{ borderColor: `${theme.colors.muted}33` }}>
                      <p className="text-lg font-semibold" style={{ color: theme.colors.primary }}>
                        {str(item.value)}
                        {str(item.suffix)}
                      </p>
                      <p className="text-xs" style={{ color: theme.colors.muted }}>
                        {str(item.label)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {collections ? (
              <>
                <section>
                  <h2 className="mb-2 text-xl font-semibold">{str(sections.news?.heading) || "Berita"}</h2>
                  <ul className="space-y-2">
                    {collections.news.slice(0, 3).map((row) => (
                      <li key={String(row.id)} className="rounded border p-3" style={{ borderColor: `${theme.colors.muted}33` }}>
                        <p className="text-sm font-semibold">{str(row.title)}</p>
                        <p className="text-xs" style={{ color: theme.colors.muted }}>
                          {str(row.excerpt)} · {String(row.status)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h2 className="mb-2 text-xl font-semibold">{str(sections.activities?.heading) || "Kegiatan"}</h2>
                  <ul className="space-y-2">
                    {collections.activities.slice(0, 3).map((row) => (
                      <li key={String(row.id)} className="rounded border p-3" style={{ borderColor: `${theme.colors.muted}33` }}>
                        <p className="text-sm font-semibold">{str(row.title)}</p>
                        <p className="text-xs" style={{ color: theme.colors.muted }}>
                          {str(row.location)} · {formatDate(str(row.startAt))}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h2 className="mb-2 text-xl font-semibold">{str(sections.leadership?.heading) || "Struktur Organisasi"}</h2>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {collections.leadership.map((row) => (
                      <li key={String(row.id)} className="rounded border p-3" style={{ borderColor: `${theme.colors.muted}33` }}>
                        <p className="text-sm font-semibold">{str(row.name)}</p>
                        <p className="text-xs" style={{ color: theme.colors.muted }}>
                          {str(row.position)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h2 className="mb-2 text-xl font-semibold">{str(sections.branches?.heading) || "Cabang"}</h2>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {collections.branches.map((row) => (
                      <li key={String(row.id)} className="rounded border p-3" style={{ borderColor: `${theme.colors.muted}33` }}>
                        <p className="text-sm font-semibold">{str(row.name)}</p>
                        <p className="text-xs" style={{ color: theme.colors.muted }}>
                          {str(row.region)} · {str(row.address)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            ) : null}

            {contact ? (
              <section>
                <h2 className="mb-2 text-xl font-semibold">Kontak</h2>
                <ul className="space-y-1 text-sm">
                  {str(contact.email) ? <li>Email: {str(contact.email)}</li> : null}
                  {str(contact.phone) ? <li>Telepon: {str(contact.phone)}</li> : null}
                  {str(contact.whatsapp) ? <li>WhatsApp: {str(contact.whatsapp)}</li> : null}
                  {str(contact.address) ? <li>Alamat: {str(contact.address)}</li> : null}
                </ul>
              </section>
            ) : null}

            <footer className="border-t pt-4 text-xs" style={{ borderColor: `${theme.colors.muted}33`, color: theme.colors.muted }}>
              {str(footer?.copyright) || `© ${new Date().getFullYear()} ${payload.website.name}`}
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
