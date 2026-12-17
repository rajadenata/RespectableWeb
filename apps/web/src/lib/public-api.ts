import { headers } from "next/headers";

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";
const PUBLIC_BASE = `${API_BASE}/api/v1/public`;

export class PublicApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PublicApiError";
  }
}

export class PublicNotFoundError extends PublicApiError {
  constructor() {
    super(404, "Website atau konten tidak ditemukan");
  }
}

export class PublicRedirectError extends Error {
  constructor(public readonly redirectTo: string) {
    super(`Redirect ke ${redirectTo}`);
    this.name = "PublicRedirectError";
  }
}

export interface Theme {
  version?: number;
  colors: {
    primary: string;
    primaryDark: string;
    primarySoft: string;
    accent: string;
    accentSoft: string;
    surface: string;
    ink: string;
    muted: string;
  };
  typography: {
    headingFont: string;
    bodyFont: string;
    quoteFont: string;
    baseSize: number;
    scaleRatio: number;
  };
  assets: { logoMediaId: string | null; faviconMediaId: string | null };
  layout: { radius: string; heroVariant: string; container: string };
}

export interface SiteInfo {
  website: {
    id: string;
    slug: string;
    name: string;
    status: string;
    timezone: string;
    defaultLocale: string;
    tagline: string | null;
    metaTitle: string | null;
    metaDescription: string | null;
    theme: Theme;
  };
  navigation: Array<{
    label: string;
    url: string;
    children?: Array<{ label: string; url: string }>;
  }>;
  footer: {
    siteName: string | null;
    motto: string | null;
    copyright: string;
    contactSummary: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    socialLinks: Array<{ label: string; url: string }>;
  };
}

export interface ResolveResult {
  slug: string;
  source: "domain" | "subdomain" | "fallback";
  hostname: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListEnvelope<T> {
  data: T[];
  meta?: PageMeta;
}

export interface MediaView {
  id: string;
  url: string;
  altText: string | null;
  width: number | null;
  height: number | null;
  variants?: Record<string, { url?: string; width?: number; height?: number }>;
}

export interface NewsRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  category: string | null;
  coverMedia: MediaView | null;
  publishedAt: string | null;
}

export interface ActivityRow {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  descriptionHtml: string;
  location: string | null;
  startAt: string;
  endAt: string | null;
  coverMedia: MediaView | null;
}

export interface GalleryRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverMedia: MediaView | null;
  items?: GalleryItemRow[];
  _count?: { items: number };
}

export interface GalleryItemRow {
  id: string;
  caption: string | null;
  altText: string;
  sortOrder: number;
  media: MediaView | null;
}

export interface BranchRow {
  id: string;
  slug: string;
  name: string;
  region: string | null;
  descriptionHtml: string;
  address: string | null;
  contact: Record<string, unknown>;
  imageMedia: MediaView | null;
}

export interface LeadershipRow {
  id: string;
  name: string;
  position: string;
  photoMedia: MediaView | null;
  bio: string | null;
  quote: string | null;
}

export interface HomeData extends SiteInfo {
  sections: Record<string, Record<string, unknown> | null>;
  collections: {
    news: NewsRow[];
    activities: ActivityRow[];
    galleries: GalleryRow[];
    branches: BranchRow[];
    leadership: LeadershipRow[];
  };
}

export interface SitemapData {
  website: { slug: string; name: string };
  entries: Array<{ path: string; lastModified: string }>;
}

interface FetchOptions {
  revalidate?: number;
  tags?: string[];
}

export async function publicFetch<T>(path: string, options: FetchOptions = {}): Promise<{ data: T; meta?: PageMeta }> {
  const slugMatch = path.match(/^\/websites\/([^/?]+)/);
  const tags = [
    ...new Set([
      ...(options.tags ?? []),
      ...(slugMatch ? [`website:${slugMatch[1]}`, `website:${slugMatch[1]}:home`] : []),
    ]),
  ];
  const response = await fetch(`${PUBLIC_BASE}${path}`, {
    redirect: "manual",
    cache: "no-store",
    headers: { "x-requested-by": "public-web" },
    next: { tags },
  });

  if (response.status === 301) {
    const body = (await response.json().catch(() => ({}))) as { data?: { redirectTo?: string } };
    if (body.data?.redirectTo) throw new PublicRedirectError(body.data.redirectTo);
  }
  if (response.status === 404) throw new PublicNotFoundError();
  if (!response.ok) throw new PublicApiError(response.status, "Gagal memuat data publik");

  const body = (await response.json()) as {
    success: boolean;
    data: T;
    meta?: PageMeta;
    error?: { message?: string };
  };
  if (!body.success) throw new PublicApiError(response.status, body.error?.message ?? "Gagal memuat data publik");
  return { data: body.data, meta: body.meta };
}

export async function getSiteContext(searchParams?: Promise<Record<string, string | string[] | undefined>>) {
  const params = searchParams ? await searchParams : {};
  const override = typeof params.website === "string" ? params.website : undefined;
  const requestHeaders = await headers();
  if (override) {
    // Eksplisit ?website= tidak boleh diam-diam jatuh ke website default.
    await publicFetch<unknown>(`/websites/${override}`, { revalidate: 300 });
    return { slug: override, source: "fallback" as const, hostname: `${override}.localhost` };
  }
  const host = requestHeaders.get("host") ?? "localhost";
  const { data } = await publicFetch<ResolveResult>(`/resolve?host=${encodeURIComponent(host)}`, { revalidate: 300 });
  return data;
}

export function siteTags(slug: string) {
  return [`website:${slug}`, `website:${slug}:home`];
}

export async function trackView(slug: string, kind: "home" | "news_detail") {
  await fetch(`${PUBLIC_BASE}/websites/${encodeURIComponent(slug)}/track`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind }),
    cache: "no-store",
  }).catch(() => undefined);
}
