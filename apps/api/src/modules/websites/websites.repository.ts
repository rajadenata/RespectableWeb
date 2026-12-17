import { prisma } from "../../common/database/prisma";
import { SECTION_METAS } from "@respectable/shared";

export type WebsiteRow = Awaited<ReturnType<typeof createWebsiteWithSections>>;
export type { TenantContext } from "../../common/tenancy";

export async function createWebsiteWithSections(data: { slug: string; name: string; createdBy: string }) {
  const { slug, name, createdBy } = data;
  return prisma.$transaction(async (tx) => {
    const website = await tx.websites.create({ data: { slug, name, status: "draft", createdBy } });
    const sectionRows = SECTION_METAS.map((m) => ({
      websiteId: website.id,
      sectionKey: m.key,
      sectionCode: m.code,
      sortOrder: m.sortOrder,
    }));
    await tx.websiteSections.createMany({ data: sectionRows });
    await tx.websiteSettings.create({ data: { websiteId: website.id } });
    return website;
  });
}

export async function listAllWebsites() {
  return prisma.websites.findMany({ where: { deletedAt: null }, orderBy: { slug: "asc" } });
}

export async function findActiveWebsite(id: string) {
  return prisma.websites.findFirst({ where: { id, deletedAt: null } });
}

export async function getActiveWebsiteBySlug(slug: string) {
  return prisma.websites.findFirst({ where: { slug, status: "active", deletedAt: null } });
}

export async function updateWebsite(id: string, data: { slug?: string; name?: string }) {
  return prisma.websites.update({ where: { id }, data: { ...data, updatedAt: new Date() } });
}

export async function setStatus(id: string, status: string) {
  return prisma.websites.update({
    where: { id },
    data: { status: status as never, archivedAt: status === "archived" ? new Date() : null },
  });
}

export async function softDeleteWebsite(id: string) {
  return prisma.websites.update({ where: { id }, data: { deletedAt: new Date() } });
}

export async function restoreWebsite(id: string) {
  return prisma.websites.update({ where: { id }, data: { deletedAt: null, status: "active" as never } });
}
