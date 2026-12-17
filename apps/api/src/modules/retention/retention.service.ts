import type { Prisma } from "@prisma/client";
import { prisma } from "../../common/database/prisma";
import { storage } from "../../common/storage/storage";

type MediaVariant = { key?: string };

function cutoffFor(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function unreferencedMedia(
  tx: Prisma.TransactionClient,
  rows: Array<{ id: string; storageKey: string; variants: unknown }>,
) {
  const safe: Array<{ id: string; storageKey: string; variants: unknown }> = [];
  for (const media of rows) {
    const references = await tx.mediaReferences.count({ where: { mediaId: media.id } });
    const used =
      (await tx.news.count({ where: { coverMediaId: media.id, deletedAt: null } })) +
      (await tx.activities.count({ where: { coverMediaId: media.id, deletedAt: null } })) +
      (await tx.galleries.count({ where: { coverMediaId: media.id, deletedAt: null } })) +
      (await tx.branches.count({ where: { imageMediaId: media.id, deletedAt: null } })) +
      (await tx.leadershipMembers.count({ where: { photoMediaId: media.id, deletedAt: null } })) +
      (await tx.galleryItems.count({ where: { mediaId: media.id, deletedAt: null } }));
    if (references + used === 0) safe.push(media);
  }
  return safe;
}

function mediaFiles(media: { storageKey: string; variants: unknown }) {
  const keys = [media.storageKey];
  let variants: Record<string, MediaVariant> = {};
  try {
    const parsed = typeof media.variants === "string" ? JSON.parse(media.variants) : media.variants;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) variants = parsed as Record<string, MediaVariant>;
  } catch {
    variants = {};
  }
  for (const value of Object.values(variants)) {
    if (value && typeof value.key === "string") keys.push(value.key);
  }
  return [...new Set(keys)];
}

export const retentionService = {
  async preview(days: number) {
    const cutoff = cutoffFor(days);
    const where = { deletedAt: { lte: cutoff } };
    const [news, activities, galleries, branches, leadership, galleryItems, softDeletedMedia] = await Promise.all([
      prisma.news.count({ where }),
      prisma.activities.count({ where }),
      prisma.galleries.count({ where }),
      prisma.branches.count({ where }),
      prisma.leadershipMembers.count({ where }),
      prisma.galleryItems.count({ where }),
      prisma.media.findMany({ where, select: { id: true, storageKey: true, variants: true } }),
    ]);
    const media = await unreferencedMedia(prisma, softDeletedMedia);
    return {
      days,
      cutoff: cutoff.toISOString(),
      candidates: { news, activities, galleries, branches, leadership, galleryItems },
      media: { candidates: media.length, files: media.reduce((total, item) => total + mediaFiles(item).length, 0) },
    };
  },

  async hardDelete(days: number) {
    const cutoff = cutoffFor(days);
    const stale = { deletedAt: { lte: cutoff } };

    const result = await prisma.$transaction(async (tx) => {
      const [newsRows, activityRows, galleryRows, branchRows, leadershipRows] = await Promise.all([
        tx.news.findMany({ where: stale, select: { id: true, slug: true } }),
        tx.activities.findMany({ where: stale, select: { id: true, slug: true } }),
        tx.galleries.findMany({ where: stale, select: { id: true, slug: true } }),
        tx.branches.findMany({ where: stale, select: { id: true, slug: true } }),
        tx.leadershipMembers.findMany({ where: stale, select: { id: true } }),
      ]);

      const newsIds = newsRows.map((row) => row.id);
      const activityIds = activityRows.map((row) => row.id);
      const galleryIds = galleryRows.map((row) => row.id);
      const branchIds = branchRows.map((row) => row.id);
      const leadershipIds = leadershipRows.map((row) => row.id);

      const deletedGalleryItems = await tx.galleryItems.deleteMany({
        where: { OR: [{ galleryId: { in: galleryIds } }, stale] },
      });

      // Redirect dan referensi media yang mengarah ke konten yang dihapus ikut dibersihkan.
      await tx.slugRedirects.deleteMany({
        where: {
          OR: [
            { entityType: "news", toSlug: { in: newsRows.map((row) => row.slug) } },
            { entityType: "activities", toSlug: { in: activityRows.map((row) => row.slug) } },
            { entityType: "galleries", toSlug: { in: galleryRows.map((row) => row.slug) } },
            { entityType: "branches", toSlug: { in: branchRows.map((row) => row.slug) } },
          ],
        },
      });
      await tx.mediaReferences.deleteMany({
        where: {
          OR: [
            { entityType: "news", entityId: { in: newsIds } },
            { entityType: "activity", entityId: { in: activityIds } },
            { entityType: "gallery", entityId: { in: galleryIds } },
            { entityType: "branch", entityId: { in: branchIds } },
            { entityType: "leadership_member", entityId: { in: leadershipIds } },
          ],
        },
      });

      const deleted = {
        news: (await tx.news.deleteMany({ where: { id: { in: newsIds } } })).count,
        activities: (await tx.activities.deleteMany({ where: { id: { in: activityIds } } })).count,
        galleries: (await tx.galleries.deleteMany({ where: { id: { in: galleryIds } } })).count,
        branches: (await tx.branches.deleteMany({ where: { id: { in: branchIds } } })).count,
        leadership: (await tx.leadershipMembers.deleteMany({ where: { id: { in: leadershipIds } } })).count,
        galleryItems: deletedGalleryItems.count,
      };

      const softDeletedMedia = await tx.media.findMany({
        where: stale,
        select: { id: true, storageKey: true, variants: true },
      });
      const safeMedia = await unreferencedMedia(tx, softDeletedMedia);
      const deletedMedia = (await tx.media.deleteMany({ where: { id: { in: safeMedia.map((row) => row.id) } } })).count;

      return { ...deleted, media: deletedMedia, mediaFiles: safeMedia.flatMap(mediaFiles) };
    });

    await Promise.all(result.mediaFiles.map((key) => storage.remove(key)));
    return { days, cutoff: cutoff.toISOString(), deleted: result };
  },
};
