import type { Prisma } from "@prisma/client";
import {
  activityInputSchema,
  activityUpdateSchema,
  branchInputSchema,
  branchUpdateSchema,
  galleryInputSchema,
  galleryItemInputSchema,
  galleryItemUpdateSchema,
  galleryUpdateSchema,
  leadershipInputSchema,
  leadershipUpdateSchema,
  newsInputSchema,
  newsUpdateSchema,
} from "@respectable/shared";
import { prisma } from "../../common/database/prisma";
import { badRequest, conflict, notFound } from "../../common/errors/errors";
import { sanitizeRichText } from "../../common/sanitize/html";
import { storage } from "../../common/storage/storage";
import { mediaService } from "../media/media.service";
import { assertUpdateSlug, recordSlugChange, resolveCreateSlug } from "./slug";

type Page = { page: number; limit: number };

function mediaView(media: { id: string; storageKey: string; altText: string | null; width: number | null; height: number | null; variants: Prisma.JsonValue } | null) {
  if (!media) return null;
  return { id: media.id, url: storage.url(media.storageKey), altText: media.altText, width: media.width, height: media.height, variants: media.variants };
}

function decorate(row: Record<string, unknown>) {
  const { coverMedia, imageMedia, photoMedia, ...rest } = row;
  return {
    ...rest,
    ...(coverMedia !== undefined ? { coverMedia: mediaView(coverMedia as Parameters<typeof mediaView>[0]) } : {}),
    ...(imageMedia !== undefined ? { imageMedia: mediaView(imageMedia as Parameters<typeof mediaView>[0]) } : {}),
    ...(photoMedia !== undefined ? { photoMedia: mediaView(photoMedia as Parameters<typeof mediaView>[0]) } : {}),
  };
}

function meta(page: Page, total: number) {
  return { page: page.page, limit: page.limit, total, totalPages: Math.ceil(total / page.limit) };
}

const MEDIA_SELECT = { id: true, storageKey: true, altText: true, width: true, height: true, variants: true } as const;

async function paginate<T>(page: Page, find: (skip: number, take: number) => Promise<T[]>, count: () => Promise<number>) {
  const [data, total] = await Promise.all([find((page.page - 1) * page.limit, page.limit), count()]);
  return { data, meta: meta(page, total) };
}

function assertPublishable(status: string) {
  if (status === "published") throw conflict("Konten sudah dipublikasikan", "KONFLIK_STATUS");
}

export const contentService = {
  news: {
    async list(websiteId: string, params: Page & { q?: string; status?: string; category?: string }) {
      const where: Prisma.NewsWhereInput = {
        websiteId,
        deletedAt: null,
        ...(params.status ? { status: params.status as never } : {}),
        ...(params.category ? { category: params.category } : {}),
        ...(params.q
          ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { excerpt: { contains: params.q, mode: "insensitive" } }] }
          : {}),
      };
      return paginate(
        params,
        (skip, take) => prisma.news.findMany({ where, include: { coverMedia: { select: MEDIA_SELECT } }, orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }], skip, take }),
        () => prisma.news.count({ where }),
      );
    },

    async get(websiteId: string, id: string) {
      const row = await prisma.news.findFirst({ where: { id, websiteId, deletedAt: null }, include: { coverMedia: { select: MEDIA_SELECT } } });
      if (!row) throw notFound("Berita tidak ditemukan");
      return row;
    },

    async create(websiteId: string, userId: string, raw: unknown) {
      const input = newsInputSchema.parse(raw);
      if (input.coverMediaId) await mediaService.assertOwned(websiteId, [input.coverMediaId]);
      return prisma.$transaction(async (tx) => {
        const slug = await resolveCreateSlug(tx, {
          websiteId,
          entityType: "news",
          requested: input.slug,
          title: input.title,
          findLive: (value) => tx.news.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
        });
        return tx.news.create({
          data: {
            websiteId,
            slug,
            title: input.title,
            excerpt: input.excerpt,
            bodyHtml: sanitizeRichText(input.bodyHtml ?? ""),
            category: input.category,
            coverMediaId: input.coverMediaId ?? null,
            createdBy: userId,
            updatedBy: userId,
          },
          include: { coverMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async update(websiteId: string, userId: string, id: string, raw: unknown) {
      const input = newsUpdateSchema.parse(raw);
      const existing = await prisma.news.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!existing) throw notFound("Berita tidak ditemukan");
      if (input.coverMediaId) await mediaService.assertOwned(websiteId, [input.coverMediaId]);
      return prisma.$transaction(async (tx) => {
        if (input.slug && input.slug !== existing.slug) {
          await assertUpdateSlug(tx, {
            websiteId,
            entityType: "news",
            slug: input.slug,
            currentId: id,
            findLive: (value) => tx.news.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
          });
          await recordSlugChange(tx, { websiteId, entityType: "news", fromSlug: existing.slug, toSlug: input.slug, createdBy: userId });
        }
        return tx.news.update({
          where: { id },
          data: {
            ...(input.slug ? { slug: input.slug } : {}),
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.excerpt !== undefined ? { excerpt: input.excerpt } : {}),
            ...(input.bodyHtml !== undefined ? { bodyHtml: sanitizeRichText(input.bodyHtml) } : {}),
            ...(input.category !== undefined ? { category: input.category } : {}),
            ...(input.coverMediaId !== undefined ? { coverMediaId: input.coverMediaId } : {}),
            updatedBy: userId,
          },
          include: { coverMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async publish(websiteId: string, id: string, publishedAt?: Date) {
      const row = await prisma.news.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Berita tidak ditemukan");
      assertPublishable(row.status);
      return prisma.news.update({
        where: { id },
        data: { status: "published", publishedAt: row.publishedAt ?? publishedAt ?? new Date() },
      });
    },

    async archive(websiteId: string, id: string) {
      const row = await prisma.news.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Berita tidak ditemukan");
      return prisma.news.update({ where: { id }, data: { status: "archived" } });
    },

    async restore(websiteId: string, id: string) {
      const row = await prisma.news.findFirst({ where: { id, websiteId } });
      if (!row) throw notFound("Berita tidak ditemukan");
      const clash = await prisma.news.findFirst({ where: { websiteId, slug: row.slug, deletedAt: null, id: { not: id } } });
      if (clash) throw conflict("Slug sudah dipakai berita lain", "SLUG_SUDAH_DIGUNAKAN");
      return prisma.news.update({ where: { id }, data: { deletedAt: null, status: row.status === "archived" ? "draft" : row.status } });
    },

    async remove(websiteId: string, id: string) {
      const row = await prisma.news.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Berita tidak ditemukan");
      return prisma.news.update({ where: { id }, data: { deletedAt: new Date() } });
    },
  },

  activities: {
    async list(websiteId: string, params: Page & { q?: string; status?: string; from?: string; to?: string }) {
      const where: Prisma.ActivitiesWhereInput = {
        websiteId,
        deletedAt: null,
        ...(params.status ? { status: params.status as never } : {}),
        ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { location: { contains: params.q, mode: "insensitive" } }] } : {}),
        ...(params.from ? { startAt: { gte: new Date(params.from) } } : {}),
        ...(params.to ? { startAt: { lte: new Date(params.to) } } : {}),
      };
      return paginate(
        params,
        (skip, take) => prisma.activities.findMany({ where, include: { coverMedia: { select: MEDIA_SELECT } }, orderBy: { startAt: "desc" }, skip, take }),
        () => prisma.activities.count({ where }),
      );
    },

    async get(websiteId: string, id: string) {
      const row = await prisma.activities.findFirst({ where: { id, websiteId, deletedAt: null }, include: { coverMedia: { select: MEDIA_SELECT } } });
      if (!row) throw notFound("Kegiatan tidak ditemukan");
      return row;
    },

    async create(websiteId: string, userId: string, raw: unknown) {
      const input = activityInputSchema.parse(raw);
      if (input.coverMediaId) await mediaService.assertOwned(websiteId, [input.coverMediaId]);
      return prisma.$transaction(async (tx) => {
        const slug = await resolveCreateSlug(tx, {
          websiteId,
          entityType: "activities",
          requested: input.slug,
          title: input.title,
          findLive: (value) => tx.activities.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
        });
        return tx.activities.create({
          data: {
            websiteId,
            slug,
            title: input.title,
            summary: input.summary,
            descriptionHtml: sanitizeRichText(input.descriptionHtml ?? ""),
            location: input.location,
            startAt: input.startAt,
            endAt: input.endAt ?? null,
            coverMediaId: input.coverMediaId ?? null,
            createdBy: userId,
            updatedBy: userId,
          },
          include: { coverMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async update(websiteId: string, userId: string, id: string, raw: unknown) {
      const input = activityUpdateSchema.parse(raw);
      const existing = await prisma.activities.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!existing) throw notFound("Kegiatan tidak ditemukan");
      if (input.coverMediaId) await mediaService.assertOwned(websiteId, [input.coverMediaId]);
      const startAt = input.startAt ?? existing.startAt;
      const endAt = input.endAt === undefined ? existing.endAt : input.endAt;
      if (endAt && endAt < startAt) throw badRequest("Waktu selesai tidak boleh sebelum waktu mulai");
      return prisma.$transaction(async (tx) => {
        if (input.slug && input.slug !== existing.slug) {
          await assertUpdateSlug(tx, {
            websiteId,
            entityType: "activities",
            slug: input.slug,
            currentId: id,
            findLive: (value) => tx.activities.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
          });
          await recordSlugChange(tx, { websiteId, entityType: "activities", fromSlug: existing.slug, toSlug: input.slug, createdBy: userId });
        }
        return tx.activities.update({
          where: { id },
          data: {
            ...(input.slug ? { slug: input.slug } : {}),
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.summary !== undefined ? { summary: input.summary } : {}),
            ...(input.descriptionHtml !== undefined ? { descriptionHtml: sanitizeRichText(input.descriptionHtml) } : {}),
            ...(input.location !== undefined ? { location: input.location } : {}),
            ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
            ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
            ...(input.coverMediaId !== undefined ? { coverMediaId: input.coverMediaId } : {}),
            updatedBy: userId,
          },
          include: { coverMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async publish(websiteId: string, id: string, publishedAt?: Date) {
      const row = await prisma.activities.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Kegiatan tidak ditemukan");
      assertPublishable(row.status);
      return prisma.activities.update({
        where: { id },
        data: { status: "published", publishedAt: row.publishedAt ?? publishedAt ?? new Date() },
      });
    },

    async archive(websiteId: string, id: string) {
      const row = await prisma.activities.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Kegiatan tidak ditemukan");
      return prisma.activities.update({ where: { id }, data: { status: "archived" } });
    },

    async restore(websiteId: string, id: string) {
      const row = await prisma.activities.findFirst({ where: { id, websiteId } });
      if (!row) throw notFound("Kegiatan tidak ditemukan");
      const clash = await prisma.activities.findFirst({ where: { websiteId, slug: row.slug, deletedAt: null, id: { not: id } } });
      if (clash) throw conflict("Slug sudah dipakai kegiatan lain", "SLUG_SUDAH_DIGUNAKAN");
      return prisma.activities.update({ where: { id }, data: { deletedAt: null, status: row.status === "archived" ? "draft" : row.status } });
    },

    async remove(websiteId: string, id: string) {
      const row = await prisma.activities.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Kegiatan tidak ditemukan");
      return prisma.activities.update({ where: { id }, data: { deletedAt: new Date() } });
    },
  },

  galleries: {
    async list(websiteId: string, params: Page & { q?: string; status?: string }) {
      const where: Prisma.GalleriesWhereInput = {
        websiteId,
        deletedAt: null,
        ...(params.status ? { status: params.status as never } : {}),
        ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { description: { contains: params.q, mode: "insensitive" } }] } : {}),
      };
      return paginate(
        params,
        (skip, take) =>
          prisma.galleries.findMany({
            where,
            include: { coverMedia: { select: MEDIA_SELECT }, _count: { select: { items: { where: { deletedAt: null } } } } },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
            skip,
            take,
          }),
        () => prisma.galleries.count({ where }),
      );
    },

    async get(websiteId: string, id: string) {
      const row = await prisma.galleries.findFirst({
        where: { id, websiteId, deletedAt: null },
        include: { coverMedia: { select: MEDIA_SELECT }, items: { where: { deletedAt: null }, include: { media: { select: MEDIA_SELECT } }, orderBy: { sortOrder: "asc" } } },
      });
      if (!row) throw notFound("Galeri tidak ditemukan");
      return { ...row, items: row.items.map((item) => decorate(item as unknown as Record<string, unknown>)) };
    },

    async create(websiteId: string, userId: string, raw: unknown) {
      const input = galleryInputSchema.parse(raw);
      if (input.coverMediaId) await mediaService.assertOwned(websiteId, [input.coverMediaId]);
      return prisma.$transaction(async (tx) => {
        const slug = await resolveCreateSlug(tx, {
          websiteId,
          entityType: "galleries",
          requested: input.slug,
          title: input.title,
          findLive: (value) => tx.galleries.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
        });
        return tx.galleries.create({
          data: { websiteId, slug, title: input.title, description: input.description, coverMediaId: input.coverMediaId ?? null, createdBy: userId, updatedBy: userId },
          include: { coverMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async update(websiteId: string, userId: string, id: string, raw: unknown) {
      const input = galleryUpdateSchema.parse(raw);
      const existing = await prisma.galleries.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!existing) throw notFound("Galeri tidak ditemukan");
      if (input.coverMediaId) await mediaService.assertOwned(websiteId, [input.coverMediaId]);
      return prisma.$transaction(async (tx) => {
        if (input.slug && input.slug !== existing.slug) {
          await assertUpdateSlug(tx, {
            websiteId,
            entityType: "galleries",
            slug: input.slug,
            currentId: id,
            findLive: (value) => tx.galleries.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
          });
          await recordSlugChange(tx, { websiteId, entityType: "galleries", fromSlug: existing.slug, toSlug: input.slug, createdBy: userId });
        }
        return tx.galleries.update({
          where: { id },
          data: {
            ...(input.slug ? { slug: input.slug } : {}),
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.coverMediaId !== undefined ? { coverMediaId: input.coverMediaId } : {}),
            updatedBy: userId,
          },
          include: { coverMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async publish(websiteId: string, id: string, publishedAt?: Date) {
      const row = await prisma.galleries.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Galeri tidak ditemukan");
      assertPublishable(row.status);
      return prisma.galleries.update({ where: { id }, data: { status: "published", publishedAt: row.publishedAt ?? publishedAt ?? new Date() } });
    },

    async archive(websiteId: string, id: string) {
      const row = await prisma.galleries.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Galeri tidak ditemukan");
      return prisma.galleries.update({ where: { id }, data: { status: "archived" } });
    },

    async restore(websiteId: string, id: string) {
      const row = await prisma.galleries.findFirst({ where: { id, websiteId } });
      if (!row) throw notFound("Galeri tidak ditemukan");
      const clash = await prisma.galleries.findFirst({ where: { websiteId, slug: row.slug, deletedAt: null, id: { not: id } } });
      if (clash) throw conflict("Slug sudah dipakai galeri lain", "SLUG_SUDAH_DIGUNAKAN");
      return prisma.galleries.update({ where: { id }, data: { deletedAt: null, status: row.status === "archived" ? "draft" : row.status } });
    },

    async remove(websiteId: string, id: string) {
      const row = await prisma.galleries.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Galeri tidak ditemukan");
      return prisma.galleries.update({ where: { id }, data: { deletedAt: new Date() } });
    },

    async addItem(websiteId: string, galleryId: string, raw: unknown) {
      const input = galleryItemInputSchema.parse(raw);
      const gallery = await prisma.galleries.findFirst({ where: { id: galleryId, websiteId, deletedAt: null } });
      if (!gallery) throw notFound("Galeri tidak ditemukan");
      await mediaService.assertOwned(websiteId, [input.mediaId]);
      const last = await prisma.galleryItems.findFirst({ where: { galleryId, deletedAt: null }, orderBy: { sortOrder: "desc" } });
      return prisma.galleryItems.create({
        data: { websiteId, galleryId, mediaId: input.mediaId, caption: input.caption, altText: input.altText, sortOrder: (last?.sortOrder ?? 0) + 100 },
        include: { media: { select: MEDIA_SELECT } },
      });
    },

    async updateItem(websiteId: string, galleryId: string, itemId: string, raw: unknown) {
      const input = galleryItemUpdateSchema.parse(raw);
      const item = await prisma.galleryItems.findFirst({ where: { id: itemId, galleryId, websiteId, deletedAt: null } });
      if (!item) throw notFound("Item galeri tidak ditemukan");
      if (input.mediaId) await mediaService.assertOwned(websiteId, [input.mediaId]);
      return prisma.galleryItems.update({
        where: { id: itemId },
        data: {
          ...(input.mediaId !== undefined ? { mediaId: input.mediaId } : {}),
          ...(input.caption !== undefined ? { caption: input.caption } : {}),
          ...(input.altText !== undefined ? { altText: input.altText } : {}),
        },
        include: { media: { select: MEDIA_SELECT } },
      });
    },

    async removeItem(websiteId: string, galleryId: string, itemId: string) {
      const item = await prisma.galleryItems.findFirst({ where: { id: itemId, galleryId, websiteId, deletedAt: null } });
      if (!item) throw notFound("Item galeri tidak ditemukan");
      return prisma.galleryItems.update({ where: { id: itemId }, data: { deletedAt: new Date() } });
    },

    async reorderItems(websiteId: string, galleryId: string, ids: string[]) {
      const items = await prisma.galleryItems.findMany({ where: { galleryId, websiteId, deletedAt: null }, select: { id: true } });
      const owned = new Set(items.map((item) => item.id));
      if (ids.some((id) => !owned.has(id)) || ids.length !== items.length) throw badRequest("Daftar urutan tidak sesuai item galeri");
      await prisma.$transaction(ids.map((id, index) => prisma.galleryItems.update({ where: { id }, data: { sortOrder: (index + 1) * 100 } })));
      return prisma.galleryItems.findMany({ where: { galleryId, deletedAt: null }, orderBy: { sortOrder: "asc" } });
    },
  },

  branches: {
    async list(websiteId: string, params: Page & { q?: string; status?: string; region?: string }) {
      const where: Prisma.BranchesWhereInput = {
        websiteId,
        deletedAt: null,
        ...(params.status ? { status: params.status as never } : {}),
        ...(params.region ? { region: params.region } : {}),
        ...(params.q ? { OR: [{ name: { contains: params.q, mode: "insensitive" } }, { region: { contains: params.q, mode: "insensitive" } }] } : {}),
      };
      return paginate(
        params,
        (skip, take) => prisma.branches.findMany({ where, include: { imageMedia: { select: MEDIA_SELECT } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], skip, take }),
        () => prisma.branches.count({ where }),
      );
    },

    async get(websiteId: string, id: string) {
      const row = await prisma.branches.findFirst({ where: { id, websiteId, deletedAt: null }, include: { imageMedia: { select: MEDIA_SELECT } } });
      if (!row) throw notFound("Cabang tidak ditemukan");
      return row;
    },

    async create(websiteId: string, userId: string, raw: unknown) {
      const input = branchInputSchema.parse(raw);
      if (input.imageMediaId) await mediaService.assertOwned(websiteId, [input.imageMediaId]);
      return prisma.$transaction(async (tx) => {
        const slug = await resolveCreateSlug(tx, {
          websiteId,
          entityType: "branches",
          requested: input.slug,
          title: input.name,
          findLive: (value) => tx.branches.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
        });
        return tx.branches.create({
          data: {
            websiteId,
            slug,
            name: input.name,
            region: input.region,
            descriptionHtml: sanitizeRichText(input.descriptionHtml ?? ""),
            imageMediaId: input.imageMediaId ?? null,
            address: input.address,
            contact: JSON.stringify(input.contact ?? {}),
            createdBy: userId,
            updatedBy: userId,
          },
          include: { imageMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async update(websiteId: string, userId: string, id: string, raw: unknown) {
      const input = branchUpdateSchema.parse(raw);
      const existing = await prisma.branches.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!existing) throw notFound("Cabang tidak ditemukan");
      if (input.imageMediaId) await mediaService.assertOwned(websiteId, [input.imageMediaId]);
      return prisma.$transaction(async (tx) => {
        if (input.slug && input.slug !== existing.slug) {
          await assertUpdateSlug(tx, {
            websiteId,
            entityType: "branches",
            slug: input.slug,
            currentId: id,
            findLive: (value) => tx.branches.findFirst({ where: { websiteId, slug: value, deletedAt: null }, select: { id: true } }),
          });
          await recordSlugChange(tx, { websiteId, entityType: "branches", fromSlug: existing.slug, toSlug: input.slug, createdBy: userId });
        }
        return tx.branches.update({
          where: { id },
          data: {
            ...(input.slug ? { slug: input.slug } : {}),
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.region !== undefined ? { region: input.region } : {}),
            ...(input.descriptionHtml !== undefined ? { descriptionHtml: sanitizeRichText(input.descriptionHtml) } : {}),
            ...(input.imageMediaId !== undefined ? { imageMediaId: input.imageMediaId } : {}),
            ...(input.address !== undefined ? { address: input.address } : {}),
            ...(input.contact !== undefined ? { contact: JSON.stringify(input.contact) } : {}),
            updatedBy: userId,
          },
          include: { imageMedia: { select: MEDIA_SELECT } },
        });
      });
    },

    async publish(websiteId: string, id: string, publishedAt?: Date) {
      const row = await prisma.branches.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Cabang tidak ditemukan");
      assertPublishable(row.status);
      return prisma.branches.update({ where: { id }, data: { status: "published", publishedAt: row.publishedAt ?? publishedAt ?? new Date() } });
    },

    async archive(websiteId: string, id: string) {
      const row = await prisma.branches.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Cabang tidak ditemukan");
      return prisma.branches.update({ where: { id }, data: { status: "archived" } });
    },

    async restore(websiteId: string, id: string) {
      const row = await prisma.branches.findFirst({ where: { id, websiteId } });
      if (!row) throw notFound("Cabang tidak ditemukan");
      const clash = await prisma.branches.findFirst({ where: { websiteId, slug: row.slug, deletedAt: null, id: { not: id } } });
      if (clash) throw conflict("Slug sudah dipakai cabang lain", "SLUG_SUDAH_DIGUNAKAN");
      return prisma.branches.update({ where: { id }, data: { deletedAt: null, status: row.status === "archived" ? "draft" : row.status } });
    },

    async remove(websiteId: string, id: string) {
      const row = await prisma.branches.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Cabang tidak ditemukan");
      return prisma.branches.update({ where: { id }, data: { deletedAt: new Date() } });
    },
  },

  leadership: {
    async list(websiteId: string, params: Page & { q?: string; status?: string }) {
      const where: Prisma.LeadershipMembersWhereInput = {
        websiteId,
        deletedAt: null,
        ...(params.status ? { status: params.status as never } : {}),
        ...(params.q ? { OR: [{ name: { contains: params.q, mode: "insensitive" } }, { position: { contains: params.q, mode: "insensitive" } }] } : {}),
      };
      return paginate(
        params,
        (skip, take) => prisma.leadershipMembers.findMany({ where, include: { photoMedia: { select: MEDIA_SELECT } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], skip, take }),
        () => prisma.leadershipMembers.count({ where }),
      );
    },

    async get(websiteId: string, id: string) {
      const row = await prisma.leadershipMembers.findFirst({ where: { id, websiteId, deletedAt: null }, include: { photoMedia: { select: MEDIA_SELECT } } });
      if (!row) throw notFound("Anggota tidak ditemukan");
      return row;
    },

    async create(websiteId: string, raw: unknown) {
      const input = leadershipInputSchema.parse(raw);
      if (input.photoMediaId) await mediaService.assertOwned(websiteId, [input.photoMediaId]);
      const last = await prisma.leadershipMembers.findFirst({ where: { websiteId, deletedAt: null }, orderBy: { sortOrder: "desc" } });
      return prisma.leadershipMembers.create({
        data: {
          websiteId,
          name: input.name,
          position: input.position,
          group: input.group ?? null,
          photoMediaId: input.photoMediaId ?? null,
          bio: input.bio,
          quote: input.quote,
          sortOrder: (last?.sortOrder ?? 0) + 100,
        },
        include: { photoMedia: { select: MEDIA_SELECT } },
      });
    },

    async update(websiteId: string, id: string, raw: unknown) {
      const input = leadershipUpdateSchema.parse(raw);
      const existing = await prisma.leadershipMembers.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!existing) throw notFound("Anggota tidak ditemukan");
      if (input.photoMediaId) await mediaService.assertOwned(websiteId, [input.photoMediaId]);
      return prisma.leadershipMembers.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.position !== undefined ? { position: input.position } : {}),
          ...(input.group !== undefined ? { group: input.group } : {}),
          ...(input.photoMediaId !== undefined ? { photoMediaId: input.photoMediaId } : {}),
          ...(input.bio !== undefined ? { bio: input.bio } : {}),
          ...(input.quote !== undefined ? { quote: input.quote } : {}),
        },
        include: { photoMedia: { select: MEDIA_SELECT } },
      });
    },

    async publish(websiteId: string, id: string, publishedAt?: Date) {
      const row = await prisma.leadershipMembers.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Anggota tidak ditemukan");
      assertPublishable(row.status);
      return prisma.leadershipMembers.update({ where: { id }, data: { status: "published", publishedAt: row.publishedAt ?? publishedAt ?? new Date() } });
    },

    async archive(websiteId: string, id: string) {
      const row = await prisma.leadershipMembers.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Anggota tidak ditemukan");
      return prisma.leadershipMembers.update({ where: { id }, data: { status: "archived" } });
    },

    async restore(websiteId: string, id: string) {
      const row = await prisma.leadershipMembers.findFirst({ where: { id, websiteId } });
      if (!row) throw notFound("Anggota tidak ditemukan");
      return prisma.leadershipMembers.update({ where: { id }, data: { deletedAt: null, status: row.status === "archived" ? "draft" : row.status } });
    },

    async remove(websiteId: string, id: string) {
      const row = await prisma.leadershipMembers.findFirst({ where: { id, websiteId, deletedAt: null } });
      if (!row) throw notFound("Anggota tidak ditemukan");
      return prisma.leadershipMembers.update({ where: { id }, data: { deletedAt: new Date() } });
    },

    async reorder(websiteId: string, ids: string[]) {
      const rows = await prisma.leadershipMembers.findMany({ where: { websiteId, deletedAt: null }, select: { id: true } });
      const owned = new Set(rows.map((row) => row.id));
      if (ids.some((id) => !owned.has(id)) || ids.length !== rows.length) throw badRequest("Daftar urutan tidak sesuai anggota");
      await prisma.$transaction(ids.map((id, index) => prisma.leadershipMembers.update({ where: { id }, data: { sortOrder: (index + 1) * 100 } })));
      return prisma.leadershipMembers.findMany({ where: { websiteId, deletedAt: null }, orderBy: { sortOrder: "asc" } });
    },
  },
};

export { decorate };
