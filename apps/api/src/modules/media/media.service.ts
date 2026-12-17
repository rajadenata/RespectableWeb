import { createHash, randomUUID } from "node:crypto";
import sharp, { type Sharp } from "sharp";
import { prisma } from "../../common/database/prisma";
import { apiConfig } from "../../common/config/config";
import { storage } from "../../common/storage/storage";
import { conflict, notFound, unsupportedMedia, unprocessable } from "../../common/errors/errors";

const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

const VARIANTS = {
  thumb: { width: 320, height: 320 },
  card: { width: 800, height: 600 },
  hero: { width: 1920, height: 1080 },
} as const;

interface UploadInput {
  websiteId: string;
  userId: string;
  file: Express.Multer.File;
  altText?: string | null;
}

function monthPath(websiteId: string, id: string) {
  const now = new Date();
  return `websites/${websiteId}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${id}`;
}

async function processImage(input: UploadInput) {
  const extension = ALLOWED.get(input.file.mimetype);
  if (!extension) throw unsupportedMedia("Format gambar tidak didukung");
  const id = randomUUID();
  const baseKey = monthPath(input.websiteId, id);

  let pipeline: Sharp;
  try {
    const meta = await sharp(input.file.buffer).metadata();
    if (!meta.format || !["jpeg", "png", "webp", "avif"].includes(meta.format)) {
      throw unsupportedMedia("Isi berkas bukan gambar yang didukung");
    }
    if ((meta.width ?? 0) > apiConfig.MEDIA_MAX_DIMENSION || (meta.height ?? 0) > apiConfig.MEDIA_MAX_DIMENSION) {
      throw unprocessable(`Dimensi maksimal ${apiConfig.MEDIA_MAX_DIMENSION}px`);
    }
    pipeline = sharp(input.file.buffer).rotate();
  } catch (error) {
    if (error instanceof Error && error.name === "ApiError") throw error;
    throw unsupportedMedia("Berkas gambar tidak valid");
  }

  const mainBuffer = await pipeline.clone().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  const mainMeta = await sharp(mainBuffer).metadata();

  const main = await storage.upload({ file: mainBuffer, path: `${baseKey}.webp`, contentType: "image/webp" });
  const variants: Record<string, { key: string; url: string; width: number; height: number; format: string }> = {};
  for (const [name, size] of Object.entries(VARIANTS)) {
    const resized = () => sharp(input.file.buffer).rotate().resize({ ...size, fit: "cover", position: "attention" });
    const webp = await resized().webp({ quality: 80 }).toBuffer();
    const uploaded = await storage.upload({ file: webp, path: `${baseKey}-${name}.webp`, contentType: "image/webp" });
    variants[name] = { key: uploaded.key, url: uploaded.url, width: size.width, height: size.height, format: "webp" };

    try {
      const avif = await resized().avif({ quality: 55 }).toBuffer();
      const uploadedAvif = await storage.upload({ file: avif, path: `${baseKey}-${name}.avif`, contentType: "image/avif" });
      variants[`${name}Avif`] = { key: uploadedAvif.key, url: uploadedAvif.url, width: size.width, height: size.height, format: "avif" };
    } catch {
      // AVIF opsional; WebP tetap menjadi fallback.
    }
  }

  return {
    id,
    extension: "webp",
    storageKey: main.key,
    sizeBytes: BigInt(input.file.size),
    width: mainMeta.width ?? null,
    height: mainMeta.height ?? null,
    checksumSha256: createHash("sha256").update(input.file.buffer).digest("hex"),
    variants,
    urls: { main: main.url, ...Object.fromEntries(Object.entries(variants).map(([name, value]) => [name, value.url])) },
  };
}

function withUrls<T extends { storageKey: string; variants: string | unknown }>(row: T) {
  let variants: Record<string, { url?: string; key?: string }> = {};
  try {
    const parsed = typeof row.variants === "string" ? JSON.parse(row.variants) : row.variants;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) variants = parsed as typeof variants;
  } catch {
    variants = {};
  }
  return {
    ...row,
    url: storage.url(row.storageKey),
    variants: Object.fromEntries(
      Object.entries(variants).map(([name, value]) => [name, { ...value, url: value.url ?? storage.url(String(value.key ?? "")) }]),
    ),
  };
}

export const mediaService = {
  async list(websiteId: string, params: { q?: string; mimeType?: string; page: number; limit: number }) {
    const where = {
      websiteId,
      deletedAt: null,
      ...(params.mimeType ? { mimeType: params.mimeType } : {}),
      ...(params.q ? { OR: [{ originalFilename: { contains: params.q, mode: "insensitive" as const } }, { altText: { contains: params.q, mode: "insensitive" as const } }] } : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.media.findMany({ where, orderBy: { createdAt: "desc" }, skip: (params.page - 1) * params.limit, take: params.limit }),
      prisma.media.count({ where }),
    ]);
    return {
      data: rows.map(withUrls),
      meta: { page: params.page, limit: params.limit, total, totalPages: Math.ceil(total / params.limit) },
    };
  },

  async get(websiteId: string, id: string) {
    const row = await prisma.media.findFirst({ where: { id, websiteId, deletedAt: null } });
    if (!row) throw notFound("Media tidak ditemukan");
    return withUrls(row);
  },

  async upload(input: UploadInput) {
    const processed = await processImage(input);
    const row = await prisma.media.create({
      data: {
        id: processed.id,
        websiteId: input.websiteId,
        storageKey: processed.storageKey,
        bucket: "local",
        originalFilename: input.file.originalname,
        mimeType: "image/webp",
        extension: processed.extension,
        sizeBytes: processed.sizeBytes,
        width: processed.width,
        height: processed.height,
        checksumSha256: processed.checksumSha256,
        altText: input.altText?.trim() || null,
        variants: JSON.stringify(processed.variants),
        uploadedBy: input.userId,
      },
    });
    return { ...withUrls(row), urls: processed.urls };
  },

  async replace(websiteId: string, id: string, file: Express.Multer.File) {
    const existing = await prisma.media.findFirst({ where: { id, websiteId, deletedAt: null } });
    if (!existing) throw notFound("Media tidak ditemukan");
    const processed = await processImage({ websiteId, userId: existing.uploadedBy ?? "", file });
    const row = await prisma.media.update({
      where: { id },
      data: {
        storageKey: processed.storageKey,
        originalFilename: file.originalname,
        mimeType: "image/webp",
        extension: processed.extension,
        sizeBytes: processed.sizeBytes,
        width: processed.width,
        height: processed.height,
        checksumSha256: processed.checksumSha256,
        variants: JSON.stringify(processed.variants),
      },
    });
    await storage.remove(existing.storageKey);
    return withUrls(row);
  },

  async updateAlt(websiteId: string, id: string, altText: string | null) {
    const row = await prisma.media.findFirst({ where: { id, websiteId, deletedAt: null } });
    if (!row) throw notFound("Media tidak ditemukan");
    return withUrls(await prisma.media.update({ where: { id }, data: { altText } }));
  },

  async softDelete(websiteId: string, id: string) {
    const row = await prisma.media.findFirst({ where: { id, websiteId, deletedAt: null } });
    if (!row) throw notFound("Media tidak ditemukan");
    const references = await prisma.mediaReferences.count({ where: { mediaId: id } });
    const fkReferences =
      (await prisma.news.count({ where: { coverMediaId: id, deletedAt: null } })) +
      (await prisma.activities.count({ where: { coverMediaId: id, deletedAt: null } })) +
      (await prisma.galleries.count({ where: { coverMediaId: id, deletedAt: null } })) +
      (await prisma.branches.count({ where: { imageMediaId: id, deletedAt: null } })) +
      (await prisma.leadershipMembers.count({ where: { photoMediaId: id, deletedAt: null } })) +
      (await prisma.galleryItems.count({ where: { mediaId: id, deletedAt: null } }));
    if (references + fkReferences > 0) throw conflict("Media masih dipakai konten", "MEDIA_MASIH_DIPAKAI");
    return withUrls(await prisma.media.update({ where: { id }, data: { deletedAt: new Date() } }));
  },

  async assertOwned(websiteId: string, ids: string[]) {
    if (ids.length === 0) return;
    const unique = [...new Set(ids)];
    const count = await prisma.media.count({ where: { id: { in: unique }, websiteId, deletedAt: null } });
    if (count !== unique.length) throw unprocessable("Media tidak ditemukan pada website ini", { mediaIds: unique });
  },
};

export function collectMediaIds(value: unknown, path = ""): Array<{ mediaId: string; fieldPath: string }> {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) return value.flatMap((item, index) => collectMediaIds(item, `${path}[${index}]`));
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => {
      const childPath = path ? `${path}.${key}` : key;
      if (/MediaId$/.test(key) && typeof child === "string") return [{ mediaId: child, fieldPath: childPath }];
      return collectMediaIds(child, childPath);
    });
  }
  return [];
}
