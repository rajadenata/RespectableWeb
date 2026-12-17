import type { Prisma } from "@prisma/client";
import { DEFAULT_THEME } from "@respectable/shared";
import { prisma } from "../../common/database/prisma";
import { apiConfig } from "../../common/config/config";
import { notFound } from "../../common/errors/errors";
import { storage } from "../../common/storage/storage";
import { getActiveWebsiteBySlug } from "../websites/websites.repository";
import { resolveRedirect, type ContentEntityType } from "../content/slug";

const MEDIA_SELECT = { id: true, storageKey: true, altText: true, width: true, height: true, variants: true } as const;

function parseStoredJson(value: string | null | undefined, fallback: unknown = {}) {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return fallback;
  }
}

function normalizeTheme(value: string | null | undefined) {
  const parsed = parseStoredJson(value, DEFAULT_THEME);
  if (!parsed || typeof parsed !== "object") return DEFAULT_THEME;
  const theme = parsed as Partial<typeof DEFAULT_THEME>;
  return {
    ...DEFAULT_THEME,
    ...theme,
    colors: { ...DEFAULT_THEME.colors, ...(theme.colors ?? {}) },
    typography: { ...DEFAULT_THEME.typography, ...(theme.typography ?? {}) },
    assets: { ...DEFAULT_THEME.assets, ...(theme.assets ?? {}) },
    layout: { ...DEFAULT_THEME.layout, ...(theme.layout ?? {}) },
  };
}

type MediaRow = { id: string; storageKey: string; altText: string | null; width: number | null; height: number | null; variants: Prisma.JsonValue } | null;

function mediaView(media: MediaRow) {
  if (!media) return null;
  return { id: media.id, url: storage.url(media.storageKey), altText: media.altText, width: media.width, height: media.height, variants: media.variants };
}

function decorate(row: Record<string, unknown>) {
  const { coverMedia, imageMedia, photoMedia, media, ...rest } = row;
  return {
    ...rest,
    ...(coverMedia !== undefined ? { coverMedia: mediaView(coverMedia as MediaRow) } : {}),
    ...(imageMedia !== undefined ? { imageMedia: mediaView(imageMedia as MediaRow) } : {}),
    ...(photoMedia !== undefined ? { photoMedia: mediaView(photoMedia as MediaRow) } : {}),
    ...(media !== undefined ? { media: mediaView(media as MediaRow) } : {}),
  };
}

async function activeWebsite(slug: string) {
  const website = await getActiveWebsiteBySlug(slug);
  if (!website) throw notFound("Website tidak ditemukan");
  return website;
}

async function pageOf<T>(page: number, limit: number, find: (skip: number, take: number) => Promise<T[]>, count: () => Promise<number>) {
  const [data, total] = await Promise.all([find((page - 1) * limit, limit), count()]);
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

function dayBoundary(value: string | undefined, endOfDay: boolean): Date | null {
  if (!value) return null;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`
    : value;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function resolveOrThrow(websiteId: string, entityType: ContentEntityType, slug: string) {
  const redirectTo = await resolveRedirect(prisma, websiteId, entityType, slug);
  if (redirectTo && redirectTo !== slug) return { redirectTo };
  return { redirectTo: null };
}

const DEFAULT_NAVIGATION: Array<{ label: string; url: string }> = [
  { label: "Home", url: "/" },
  { label: "Profil Angkatan", url: "/profil" },
  { label: "Struktur Organisasi", url: "/struktur" },
  { label: "Galeri", url: "/galeri" },
  { label: "Berita", url: "/berita" },
  { label: "Cabang Daerah", url: "/cabang" },
  { label: "Kontak", url: "/kontak" },
  { label: "Portal Santri", url: "/login" },
];

export const publicService = {
  async resolve(host: string) {
    const hostname = host.toLowerCase().split(":")[0].replace(/\.$/, "");
    const domain = await prisma.domains.findFirst({
      where: { hostname, status: "verified", website: { status: "active", deletedAt: null } },
      select: { website: { select: { slug: true } } },
    });
    if (domain) return { slug: domain.website.slug, source: "domain" as const, hostname };

    const label = hostname.split(".")[0];
    if (label && label !== "www" && label !== "localhost" && label !== "app") {
      const website = await getActiveWebsiteBySlug(label);
      if (website) return { slug: website.slug, source: "subdomain" as const, hostname };
    }

    const fallback = await getActiveWebsiteBySlug(apiConfig.PUBLIC_DEFAULT_SLUG || "respectable");
    if (!fallback) throw notFound("Website tidak ditemukan");
    return { slug: fallback.slug, source: "fallback" as const, hostname };
  },

  async track(slug: string, kind: "home" | "news_detail") {
    const website = await activeWebsite(slug);
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    return prisma.pageViews.upsert({
      where: { websiteId_date_kind: { websiteId: website.id, date, kind } },
      create: { websiteId: website.id, date, kind },
      update: { count: { increment: 1 } },
      select: { count: true },
    });
  },

  async getWebsite(slug: string) {
    const website = await activeWebsite(slug);
    const settings = await prisma.websiteSettings.findUnique({ where: { websiteId: website.id } });
    const theme = normalizeTheme(settings?.theme);
    const [footer, contactSection] = await Promise.all([
      prisma.websiteSections.findFirst({
        where: { websiteId: website.id, sectionKey: "footer" },
        include: { sectionContent: true },
      }),
      prisma.websiteSections.findFirst({
        where: { websiteId: website.id, sectionKey: "contact" },
        include: { sectionContent: true },
      }),
    ]);
    const footerData = parseStoredJson(footer?.sectionContent?.publishedData, null) as Record<string, unknown> | null;
    const contactData = parseStoredJson(contactSection?.sectionContent?.publishedData, null) as Record<string, unknown> | null;
    const configured = Array.isArray(footerData?.navLinks)
      ? (footerData!.navLinks as unknown[]).filter(
          (item): item is { label: string; url: string; children?: Array<{ label: string; url: string }> } =>
            Boolean(item) && typeof (item as { label?: unknown }).label === "string" && typeof (item as { url?: unknown }).url === "string",
        )
      : [];
    const navigation = configured.length > 0 ? configured : DEFAULT_NAVIGATION;
    return {
      website: {
        id: website.id,
        slug: website.slug,
        name: website.name,
        status: website.status,
        timezone: "Asia/Jakarta",
        defaultLocale: "id-ID",
        tagline: settings?.tagline ?? null,
        metaTitle: settings?.metaTitle ?? null,
        metaDescription: settings?.metaDescription ?? null,
        theme,
      },
      navigation,
      footer: {
        siteName: typeof footerData?.siteName === "string" ? footerData.siteName : null,
        motto: typeof footerData?.motto === "string" ? footerData.motto : null,
        copyright: typeof footerData?.copyright === "string" ? footerData.copyright : `© ${new Date().getFullYear()} ${website.name}`,
        contactSummary: typeof footerData?.contactSummary === "string" ? footerData.contactSummary : null,
        email: typeof contactData?.email === "string" ? contactData.email : null,
        phone: typeof contactData?.phone === "string" ? contactData.phone : null,
        address: typeof contactData?.address === "string" ? contactData.address : null,
        socialLinks: Array.isArray(contactData?.socialLinks)
          ? (contactData!.socialLinks as Array<{ label?: unknown; url?: unknown }>).filter(
              (item): item is { label: string; url: string } =>
                Boolean(item) && typeof item.label === "string" && typeof item.url === "string",
            )
          : [],
      },
    };
  },

  async getHome(slug: string, leadershipGroup?: string) {
    const base = await publicService.getWebsite(slug);
    const websiteId = base.website.id;
    const sections = await prisma.websiteSections.findMany({ where: { websiteId }, include: { sectionContent: true }, orderBy: { sortOrder: "asc" } });
    const sectionMap = Object.fromEntries(sections.map((section) => [section.sectionKey, parseStoredJson(section.sectionContent?.publishedData, null)]));

    // Sertakan URL media untuk aset hero agar publik tidak perlu mengakses library CMS.
    const heroData = sectionMap.hero as Record<string, unknown> | null;
    if (heroData) {
      for (const field of ["logoMediaId", "backgroundMediaId"] as const) {
        const mediaId = heroData[field];
        if (typeof mediaId !== "string") continue;
        const media = await prisma.media.findFirst({ where: { id: mediaId, websiteId, deletedAt: null }, select: MEDIA_SELECT });
        if (media) {
          heroData[`${field.replace("Id", "")}Url`] = storage.url(media.storageKey);
          heroData[`${field.replace("Id", "")}Alt`] = media.altText ?? "";
        }
      }
    }

    const [news, activities, galleries, branches, leadership] = await Promise.all([
      prisma.news.findMany({ where: { websiteId, status: "published", deletedAt: null }, include: { coverMedia: { select: MEDIA_SELECT } }, orderBy: { publishedAt: "desc" }, take: 8 }),
      prisma.activities.findMany({ where: { websiteId, status: "published", deletedAt: null }, include: { coverMedia: { select: MEDIA_SELECT } }, orderBy: { startAt: "desc" }, take: 3 }),
      prisma.galleries.findMany({ where: { websiteId, status: "published", deletedAt: null }, include: { coverMedia: { select: MEDIA_SELECT } }, orderBy: { sortOrder: "asc" }, take: 3 }),
      prisma.branches.findMany({ where: { websiteId, status: "published", deletedAt: null }, include: { imageMedia: { select: MEDIA_SELECT } }, orderBy: { sortOrder: "asc" }, take: 6 }),
      prisma.leadershipMembers.findMany({
        where: {
          websiteId,
          status: "published",
          deletedAt: null,
          ...(leadershipGroup ? { group: leadershipGroup } : { group: null }),
        },
        include: { photoMedia: { select: MEDIA_SELECT } },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    return {
      ...base,
      sections: {
        hero: sectionMap.hero ?? null,
        about: sectionMap.about ?? null,
        vision_mission: sectionMap.vision_mission ?? null,
        leadership: sectionMap.leadership ?? null,
        statistics: sectionMap.statistics ?? null,
        gallery: sectionMap.gallery ?? null,
        activities: sectionMap.activities ?? null,
        news: sectionMap.news ?? null,
        branches: sectionMap.branches ?? null,
        contact: sectionMap.contact ?? null,
        footer: sectionMap.footer ?? null,
      },
      collections: {
        leadership: leadership.map((row) => decorate(row as unknown as Record<string, unknown>)),
        news: news.map((row) => decorate(row as unknown as Record<string, unknown>)),
        activities: activities.map((row) => decorate(row as unknown as Record<string, unknown>)),
        galleries: galleries.map((row) => decorate(row as unknown as Record<string, unknown>)),
        branches: branches.map((row) => decorate(row as unknown as Record<string, unknown>)),
      },
    };
  },

  async listNews(slug: string, params: { page: number; limit: number; q?: string; category?: string }) {
    const website = await activeWebsite(slug);
    const where: Prisma.NewsWhereInput = {
      websiteId: website.id,
      status: "published",
      deletedAt: null,
      ...(params.category ? { category: params.category } : {}),
      ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { excerpt: { contains: params.q, mode: "insensitive" } }] } : {}),
    };
    return pageOf(
      params.page,
      params.limit,
      (skip, take) => prisma.news.findMany({ where, include: { coverMedia: { select: MEDIA_SELECT } }, orderBy: { publishedAt: "desc" }, skip, take }),
      () => prisma.news.count({ where }),
    );
  },

  async getNews(slug: string, newsSlug: string) {
    const website = await activeWebsite(slug);
    const row = await prisma.news.findFirst({ where: { websiteId: website.id, slug: newsSlug, status: "published", deletedAt: null }, include: { coverMedia: { select: MEDIA_SELECT } } });
    if (!row) {
      const { redirectTo } = await resolveOrThrow(website.id, "news", newsSlug);
      return { redirectTo };
    }
    return { data: decorate(row as unknown as Record<string, unknown>) };
  },

  async listActivities(slug: string, params: { page: number; limit: number; q?: string; from?: string; to?: string }) {
    const website = await activeWebsite(slug);
    const startAt: Prisma.DateTimeFilter = {};
    const from = dayBoundary(params.from, false);
    const to = dayBoundary(params.to, true);
    if (from) startAt.gte = from;
    if (to) startAt.lte = to;
    const where: Prisma.ActivitiesWhereInput = {
      websiteId: website.id,
      status: "published",
      deletedAt: null,
      ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { location: { contains: params.q, mode: "insensitive" } }] } : {}),
      ...(Object.keys(startAt).length > 0 ? { startAt } : {}),
    };
    return pageOf(
      params.page,
      params.limit,
      (skip, take) => prisma.activities.findMany({ where, include: { coverMedia: { select: MEDIA_SELECT } }, orderBy: { startAt: "desc" }, skip, take }),
      () => prisma.activities.count({ where }),
    );
  },

  async getActivity(slug: string, activitySlug: string) {
    const website = await activeWebsite(slug);
    const row = await prisma.activities.findFirst({ where: { websiteId: website.id, slug: activitySlug, status: "published", deletedAt: null }, include: { coverMedia: { select: MEDIA_SELECT } } });
    if (!row) {
      const { redirectTo } = await resolveOrThrow(website.id, "activities", activitySlug);
      return { redirectTo };
    }
    return { data: decorate(row as unknown as Record<string, unknown>) };
  },

  async listGalleries(slug: string, params: { page: number; limit: number; q?: string }) {
    const website = await activeWebsite(slug);
    const where: Prisma.GalleriesWhereInput = {
      websiteId: website.id,
      status: "published",
      deletedAt: null,
      ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { description: { contains: params.q, mode: "insensitive" } }] } : {}),
    };
    return pageOf(
      params.page,
      params.limit,
      (skip, take) => prisma.galleries.findMany({ where, include: { coverMedia: { select: MEDIA_SELECT }, _count: { select: { items: { where: { deletedAt: null } } } } }, orderBy: { sortOrder: "asc" }, skip, take }),
      () => prisma.galleries.count({ where }),
    );
  },

  async getGallery(slug: string, gallerySlug: string) {
    const website = await activeWebsite(slug);
    const row = await prisma.galleries.findFirst({
      where: { websiteId: website.id, slug: gallerySlug, status: "published", deletedAt: null },
      include: { coverMedia: { select: MEDIA_SELECT }, items: { where: { deletedAt: null }, include: { media: { select: MEDIA_SELECT } }, orderBy: { sortOrder: "asc" } } },
    });
    if (!row) {
      const { redirectTo } = await resolveOrThrow(website.id, "galleries", gallerySlug);
      return { redirectTo };
    }
    return { data: { ...row, items: row.items.map((item) => decorate(item as unknown as Record<string, unknown>)) } };
  },

  async listBranches(slug: string, params: { page: number; limit: number; q?: string; region?: string }) {
    const website = await activeWebsite(slug);
    const where: Prisma.BranchesWhereInput = {
      websiteId: website.id,
      status: "published",
      deletedAt: null,
      ...(params.region ? { region: params.region } : {}),
      ...(params.q ? { OR: [{ name: { contains: params.q, mode: "insensitive" } }, { region: { contains: params.q, mode: "insensitive" } }] } : {}),
    };
    return pageOf(
      params.page,
      params.limit,
      (skip, take) => prisma.branches.findMany({ where, include: { imageMedia: { select: MEDIA_SELECT } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], skip, take }),
      () => prisma.branches.count({ where }),
    );
  },

  async getBranch(slug: string, branchSlug: string) {
    const website = await activeWebsite(slug);
    const row = await prisma.branches.findFirst({ where: { websiteId: website.id, slug: branchSlug, status: "published", deletedAt: null }, include: { imageMedia: { select: MEDIA_SELECT } } });
    if (!row) {
      const { redirectTo } = await resolveOrThrow(website.id, "branches", branchSlug);
      return { redirectTo };
    }
    return { data: decorate(row as unknown as Record<string, unknown>) };
  },

  async getSitemap(slug: string) {
    const website = await activeWebsite(slug);
    const [news, activities, galleries, branches] = await Promise.all([
      prisma.news.findMany({ where: { websiteId: website.id, status: "published", deletedAt: null }, select: { slug: true, publishedAt: true, updatedAt: true } }),
      prisma.activities.findMany({ where: { websiteId: website.id, status: "published", deletedAt: null }, select: { slug: true, publishedAt: true, updatedAt: true } }),
      prisma.galleries.findMany({ where: { websiteId: website.id, status: "published", deletedAt: null }, select: { slug: true, publishedAt: true, updatedAt: true } }),
      prisma.branches.findMany({ where: { websiteId: website.id, status: "published", deletedAt: null }, select: { slug: true, publishedAt: true, updatedAt: true } }),
    ]);
    const entry = (path: string, date: Date | null) => ({ path, lastModified: (date ?? new Date()).toISOString() });
    return {
      website: { slug: website.slug, name: website.name },
      entries: [
        entry("/", null),
        entry("/tentang/pendiri-wakif", null),
        entry("/tentang/pimpinan", null),
        entry("/tentang/panuji", null),
        ...news.map((row) => entry(`/berita/${row.slug}`, row.publishedAt ?? row.updatedAt)),
        ...activities.map((row) => entry(`/kegiatan/${row.slug}`, row.publishedAt ?? row.updatedAt)),
        ...galleries.map((row) => entry(`/galeri/${row.slug}`, row.publishedAt ?? row.updatedAt)),
        ...branches.map((row) => entry(`/cabang/${row.slug}`, row.publishedAt ?? row.updatedAt)),
      ],
    };
  },
};
