import { SECTION_CODES, SECTION_SCHEMAS, isSectionKey, type SectionKey } from "@respectable/shared";
import { prisma } from "../../common/database/prisma";
import { badRequest, conflict, notFound } from "../../common/errors/errors";
import { sanitizeRichText } from "../../common/sanitize/html";
import { collectMediaIds, mediaService } from "../media/media.service";

function sanitizeValue(key: string, value: unknown): unknown {
  if (typeof value === "string") {
    if (/Html$/.test(key) || key === "vision" || key === "quote") return sanitizeRichText(value);
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(key, item));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([childKey, child]) => [childKey, sanitizeValue(childKey, child)]));
  }
  return value;
}

function parseStoredJson(value: string | null | undefined, fallback: unknown = {}) {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return fallback;
  }
}

function parseSection(key: SectionKey, data: unknown) {
  const schema = SECTION_SCHEMAS[key];
  return schema.parse(sanitizeValue(key, data));
}

function serializeJson(value: unknown): string {
  return JSON.stringify(value);
}

async function loadSection(websiteId: string, key: string) {
  if (!isSectionKey(key)) throw notFound("Section tidak ditemukan");
  const section = await prisma.websiteSections.findFirst({
    where: { websiteId, sectionKey: key },
    include: { sectionContent: true },
  });
  if (!section) throw notFound("Section tidak ditemukan");
  return section;
}

function summary(section: Awaited<ReturnType<typeof loadSection>>) {
  const content = section.sectionContent;
  return {
    sectionKey: section.sectionKey,
    sectionCode: section.sectionCode,
    sortOrder: section.sortOrder,
    hasDraft: content?.draftData !== null && content?.draftData !== undefined,
    draftUpdatedAt: content?.updatedAt ?? null,
    publishedAt: content?.publishedAt ?? null,
    version: content?.version ?? 1,
  };
}

async function syncMediaReferences(websiteId: string, entityType: string, entityId: string, data: unknown) {
  const refs = collectMediaIds(data);
  await prisma.$transaction(async (tx) => {
    await tx.mediaReferences.deleteMany({ where: { websiteId, entityType, entityId } });
    if (refs.length > 0) {
      await tx.mediaReferences.createMany({
        data: refs.map((ref) => ({ websiteId, mediaId: ref.mediaId, entityType, entityId, fieldPath: ref.fieldPath })),
        skipDuplicates: true,
      });
    }
  });
}

export const sectionsService = {
  async list(websiteId: string) {
    const sections = await prisma.websiteSections.findMany({
      where: { websiteId },
      include: { sectionContent: true },
      orderBy: { sortOrder: "asc" },
    });
    return sections.map((section) => ({
      ...summary(section),
      publishedData: parseStoredJson(section.sectionContent?.publishedData),
      draftData: section.sectionContent?.draftData == null ? null : parseStoredJson(section.sectionContent.draftData, null),
    }));
  },

  async get(websiteId: string, key: string) {
    const section = await loadSection(websiteId, key);
    return {
      ...summary(section),
      publishedData: parseStoredJson(section.sectionContent?.publishedData),
      draftData: section.sectionContent?.draftData == null ? null : parseStoredJson(section.sectionContent.draftData, null),
      data: section.sectionContent?.draftData != null
        ? parseStoredJson(section.sectionContent.draftData)
        : parseStoredJson(section.sectionContent?.publishedData),
    };
  },

  async saveDraft(ctx: { websiteId: string; userId: string }, key: string, rawData: unknown) {
    if (!isSectionKey(key)) throw notFound("Section tidak ditemukan");
    if (rawData === undefined || rawData === null) throw badRequest("Field data wajib diisi");
    const data = parseSection(key, rawData);
    const section = await loadSection(ctx.websiteId, key);
    const mediaIds = collectMediaIds(data).map((ref) => ref.mediaId);
    await mediaService.assertOwned(ctx.websiteId, mediaIds);

    const content = await prisma.sectionContents.upsert({
      where: { sectionId: section.id },
      create: {
        sectionId: section.id,
        websiteId: ctx.websiteId,
        publishedData: "{}",
        draftData: serializeJson(data),
        updatedBy: ctx.userId,
      },
      update: { draftData: serializeJson(data), updatedBy: ctx.userId },
    });
    await syncMediaReferences(ctx.websiteId, "section_contents", content.id, data);
    return summary({ ...section, sectionContent: content });
  },

  async publish(ctx: { websiteId: string; userId: string }, key: string, publishedAt?: Date) {
    const section = await loadSection(ctx.websiteId, key);
    const content = section.sectionContent;
    if (!content || content.draftData === null || content.draftData === undefined) {
      throw conflict("Tidak ada draft untuk dipublikasikan", "KONFLIK_STATUS");
    }
    const updated = await prisma.sectionContents.update({
      where: { id: content.id },
      data: {
        publishedData: content.draftData,
        draftData: null,
        version: { increment: 1 },
        publishedAt: publishedAt ?? new Date(),
        updatedBy: ctx.userId,
      },
    });
    await syncMediaReferences(ctx.websiteId, "section_contents", updated.id, parseStoredJson(updated.publishedData));
    return {
      sectionKey: section.sectionKey,
      version: updated.version,
      publishedAt: updated.publishedAt,
      revalidatedTags: [`website:${ctx.websiteId}:home`, `website:${ctx.websiteId}:section:${key}`],
    };
  },

  async discardDraft(ctx: { websiteId: string; userId: string }, key: string) {
    const section = await loadSection(ctx.websiteId, key);
    if (!section.sectionContent) throw notFound("Section belum memiliki konten");
    const content = await prisma.sectionContents.update({
      where: { id: section.sectionContent.id },
      data: { draftData: null, updatedBy: ctx.userId },
    });
    return summary({ ...section, sectionContent: content });
  },

  async preview(websiteId: string) {
    const website = await prisma.websites.findFirst({ where: { id: websiteId, deletedAt: null } });
    if (!website) throw notFound("Website tidak ditemukan");
    const settings = await prisma.websiteSettings.findUnique({ where: { websiteId } });
    const sections = await sectionsService.list(websiteId);
    const sectionMap = Object.fromEntries(
      sections.map((section) => [
        section.sectionKey,
        section.draftData ?? section.publishedData,
      ]),
    );
    const [news, activities, galleries, branches, leadership] = await Promise.all([
      prisma.news.findMany({ where: { websiteId, deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 50 }),
      prisma.activities.findMany({ where: { websiteId, deletedAt: null }, orderBy: { startAt: "desc" }, take: 50 }),
      prisma.galleries.findMany({ where: { websiteId, deletedAt: null }, include: { items: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } }),
      prisma.branches.findMany({ where: { websiteId, deletedAt: null }, orderBy: { sortOrder: "asc" } }),
      prisma.leadershipMembers.findMany({ where: { websiteId, deletedAt: null }, orderBy: { sortOrder: "asc" } }),
    ]);
    return {
      website: { id: website.id, slug: website.slug, name: website.name, status: website.status, theme: parseStoredJson(settings?.theme) },
      sections: sectionMap,
      collections: { news, activities, galleries, branches, leadership },
      isPreview: true,
    };
  },
};

export { SECTION_CODES };
