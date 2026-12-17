import Link from "next/link";
import { PublicImage } from "./PublicImage";
import type { ActivityRow, BranchRow, GalleryRow, NewsRow, PageMeta } from "@/lib/public-api";

function date(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(value));
}

function plainText(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function EmptyState({ children = "Belum ada konten yang dipublikasikan." }: { children?: React.ReactNode }) {
  return <p className="public-empty">{children}</p>;
}

export function Pagination({ meta, path, params }: { meta?: PageMeta; path: string; params: Record<string, string> }) {
  if (!meta || meta.totalPages <= 1) return null;
  const link = (page: number) => {
    const search = new URLSearchParams({ ...params, page: String(page) });
    return `${path}?${search.toString()}`;
  };
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm" aria-label="Pagination">
      {meta.page > 1 ? <Link className="public-button" href={link(meta.page - 1)}>← Sebelumnya</Link> : null}
      <span className="public-meta">
        Halaman {meta.page} dari {meta.totalPages}
      </span>
      {meta.page < meta.totalPages ? <Link className="public-button" href={link(meta.page + 1)}>Berikutnya →</Link> : null}
    </nav>
  );
}

export function NewsCard({ row }: { row: NewsRow }) {
  return (
    <article className="news-card">
      {row.coverMedia ? (
        <Link className="news-card-media" href={`/berita/${row.slug}`} tabIndex={-1} aria-hidden="true">
          <PublicImage media={row.coverMedia} alt={row.title} />
        </Link>
      ) : null}
      <div className="news-card-body">
        <h3 className="news-card-title">
          <Link href={`/berita/${row.slug}`}>{row.title}</Link>
        </h3>
        {row.excerpt ? <p className="news-card-excerpt">{row.excerpt}</p> : null}
        <Link className="news-card-more" href={`/berita/${row.slug}`}>
          Baca Selengkapnya
        </Link>
        <p className="news-card-date">
          <span aria-hidden="true">🕑</span> {date(row.publishedAt)}
          {row.category ? ` · ${row.category}` : ""}
        </p>
      </div>
    </article>
  );
}

export function ActivityCard({ row }: { row: ActivityRow }) {
  return (
    <article className="news-card">
      {row.coverMedia ? (
        <Link className="news-card-media" href={`/kegiatan/${row.slug}`} tabIndex={-1} aria-hidden="true">
          <PublicImage media={row.coverMedia} alt={row.title} />
        </Link>
      ) : null}
      <div className="news-card-body">
        <h3 className="news-card-title">
          <Link href={`/kegiatan/${row.slug}`}>{row.title}</Link>
        </h3>
        <p className="news-card-excerpt">
          {row.summary || plainText(row.descriptionHtml)}
        </p>
        <Link className="news-card-more" href={`/kegiatan/${row.slug}`}>
          Baca Selengkapnya
        </Link>
        <p className="news-card-date">
          <span aria-hidden="true">🕑</span> {date(row.startAt)}
          {row.location ? ` · ${row.location}` : ""}
        </p>
      </div>
    </article>
  );
}

export function GalleryCard({ row }: { row: GalleryRow }) {
  return (
    <article className="news-card">
      {row.coverMedia ? (
        <Link className="news-card-media" href={`/galeri/${row.slug}`} tabIndex={-1} aria-hidden="true">
          <PublicImage media={row.coverMedia} alt={row.title} />
        </Link>
      ) : null}
      <div className="news-card-body">
        <h3 className="news-card-title">
          <Link href={`/galeri/${row.slug}`}>{row.title}</Link>
        </h3>
        {row.description ? <p className="news-card-excerpt">{row.description}</p> : null}
        <Link className="news-card-more" href={`/galeri/${row.slug}`}>
          Lihat Galeri
        </Link>
        <p className="news-card-date">
          <span aria-hidden="true">🖼️</span> {row._count ? `${row._count.items} foto` : "Galeri foto"}
        </p>
      </div>
    </article>
  );
}

export function BranchCard({ row }: { row: BranchRow }) {
  return (
    <article className="news-card">
      {row.imageMedia ? (
        <Link className="news-card-media" href={`/cabang/${row.slug}`} tabIndex={-1} aria-hidden="true">
          <PublicImage media={row.imageMedia} alt={row.name} />
        </Link>
      ) : null}
      <div className="news-card-body">
        <h3 className="news-card-title">
          <Link href={`/cabang/${row.slug}`}>{row.name}</Link>
        </h3>
        <p className="news-card-excerpt">{plainText(row.descriptionHtml) || row.address || row.region || ""}</p>
        <Link className="news-card-more" href={`/cabang/${row.slug}`}>
          Baca Selengkapnya
        </Link>
        <p className="news-card-date">
          <span aria-hidden="true">📍</span> {row.region}
        </p>
      </div>
    </article>
  );
}

export function PageIntro({ title, description }: { title: string; description?: string }) {
  return (
    <div className="public-hero" style={{ paddingBlock: "2.5rem" }}>
      <div className="public-container">
        <h1 style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)" }}>{title}</h1>
        {description ? <p className="mt-2 opacity-90">{description}</p> : null}
      </div>
    </div>
  );
}
