import type { Prisma } from "@prisma/client";
import { slugify } from "@respectable/shared";
import { conflict, badRequest } from "../../common/errors/errors";

export type ContentEntityType = "news" | "activities" | "galleries" | "branches";

type SlugLookup = (slug: string) => Promise<{ id: string } | null>;

async function redirectExists(tx: Prisma.TransactionClient, websiteId: string, entityType: string, slug: string) {
  const row = await tx.slugRedirects.findFirst({ where: { websiteId, entityType, fromSlug: slug }, select: { id: true } });
  return Boolean(row);
}

export async function resolveCreateSlug(
  tx: Prisma.TransactionClient,
  input: {
    websiteId: string;
    entityType: ContentEntityType;
    requested?: string;
    title: string;
    findLive: SlugLookup;
  },
): Promise<string> {
  const base = input.requested ?? slugify(input.title);
  if (!base) throw badRequest("Slug tidak dapat dibuat dari judul");
  if (input.requested) {
    if ((await input.findLive(base)) || (await redirectExists(tx, input.websiteId, input.entityType, base))) {
      throw conflict("Slug sudah digunakan", "SLUG_SUDAH_DIGUNAKAN");
    }
    return base;
  }
  let candidate = base;
  let counter = 2;
  while ((await input.findLive(candidate)) || (await redirectExists(tx, input.websiteId, input.entityType, candidate))) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

export async function assertUpdateSlug(
  tx: Prisma.TransactionClient,
  input: { websiteId: string; entityType: ContentEntityType; slug: string; currentId: string; findLive: SlugLookup },
) {
  const live = await input.findLive(input.slug);
  if (live && live.id !== input.currentId) throw conflict("Slug sudah digunakan", "SLUG_SUDAH_DIGUNAKAN");
  if (await redirectExists(tx, input.websiteId, input.entityType, input.slug)) {
    throw conflict("Slug pernah dialihkan dan tidak boleh dipakai ulang", "SLUG_SUDAH_DIGUNAKAN");
  }
}

async function wouldLoop(tx: Prisma.TransactionClient, websiteId: string, entityType: string, start: string) {
  const seen = new Set<string>();
  let current = start;
  for (let hop = 0; hop < 20; hop += 1) {
    if (seen.has(current)) return true;
    seen.add(current);
    const next = await tx.slugRedirects.findFirst({
      where: { websiteId, entityType, fromSlug: current },
      select: { toSlug: true },
    });
    if (!next) return false;
    current = next.toSlug;
  }
  return true;
}

export async function recordSlugChange(
  tx: Prisma.TransactionClient,
  input: { websiteId: string; entityType: ContentEntityType; fromSlug: string; toSlug: string; createdBy?: string | null },
) {
  const { websiteId, entityType, fromSlug, toSlug } = input;
  if (fromSlug === toSlug) return;

  // Slug baru kembali aktif: hapus redirect lama yang berasal dari slug baru.
  await tx.slugRedirects.deleteMany({ where: { websiteId, entityType, fromSlug: toSlug } });
  // Semua redirect yang menunjuk slug lama diarahkan langsung ke slug baru (hindari rantai).
  await tx.slugRedirects.updateMany({ where: { websiteId, entityType, toSlug: fromSlug }, data: { toSlug } });

  if (await wouldLoop(tx, websiteId, entityType, toSlug)) {
    throw badRequest("Perubahan slug akan membuat loop redirect", { code: "REDIRECT_LOOP" });
  }

  await tx.slugRedirects.upsert({
    where: { websiteId_entityType_fromSlug: { websiteId, entityType, fromSlug } },
    create: { websiteId, entityType, fromSlug, toSlug, createdBy: input.createdBy ?? null },
    update: { toSlug },
  });
}

export async function resolveRedirect(
  tx: Prisma.TransactionClient,
  websiteId: string,
  entityType: ContentEntityType,
  slug: string,
): Promise<string | null> {
  const seen = new Set<string>();
  let current = slug;
  for (let hop = 0; hop < 10; hop += 1) {
    if (seen.has(current)) throw badRequest("Loop redirect terdeteksi", { code: "REDIRECT_LOOP" });
    seen.add(current);
    const row = await tx.slugRedirects.findFirst({
      where: { websiteId, entityType, fromSlug: current },
      select: { toSlug: true },
    });
    if (!row) return current === slug ? null : current;
    current = row.toSlug;
  }
  throw badRequest("Loop redirect terdeteksi", { code: "REDIRECT_LOOP" });
}
