import { conflict, forbidden, notFound } from "../../common/errors/errors";
import {
  createWebsiteWithSections,
  listAllWebsites,
  findActiveWebsite,
  updateWebsite,
  setStatus,
  softDeleteWebsite,
  restoreWebsite,
} from "./websites.repository";
import { websiteStatusSchema } from "./websites.schemas";
import type { TenantContext } from "../../common/tenancy";
import { prisma } from "../../common/database/prisma";

function assertSuperuser(ctx: TenantContext) {
  if (ctx.role !== "superuser") throw forbidden();
}

export const websitesService = {
  async create(ctx: TenantContext, data: { slug: string; name: string }) {
    assertSuperuser(ctx);
    const existing = await findActiveWebsite(data.slug);
    if (existing) throw conflict("Slug sudah dipakai", "SLUG_SUDAH_DIGUNAKAN");
    return createWebsiteWithSections({ ...data, createdBy: ctx.userId });
  },

  async list(ctx: TenantContext) {
    assertSuperuser(ctx);
    return listAllWebsites();
  },

  async listForAdmin(userId: string) {
    return prisma.websites.findMany({
      where: { deletedAt: null, websiteAdmins: { some: { userId, revokedAt: null } } },
      orderBy: { name: "asc" },
    });
  },

  async get(ctx: TenantContext, id: string) {
    if (ctx.role === "admin" && ctx.websiteId !== id) throw forbidden();
    const website = await findActiveWebsite(id);
    if (!website) throw notFound();
    return website;
  },

  async update(ctx: TenantContext, id: string, data: { slug?: string; name?: string }) {
    assertSuperuser(ctx);
    const existing = await findActiveWebsite(id);
    if (!existing) throw notFound();
    if (data.slug && data.slug !== existing.slug) {
      const clash = await findActiveWebsite(data.slug);
      if (clash) throw conflict("Slug sudah dipakai");
    }
    return updateWebsite(id, data);
  },

  async setStatus(ctx: TenantContext, id: string, status: string) {
    assertSuperuser(ctx);
    const website = await findActiveWebsite(id);
    if (!website) throw notFound();
    return setStatus(id, websiteStatusSchema.parse({ status }).status);
  },

  async archive(ctx: TenantContext, id: string) {
    assertSuperuser(ctx);
    return setStatus(id, "archived");
  },

  async restore(ctx: TenantContext, id: string) {
    assertSuperuser(ctx);
    return restoreWebsite(id);
  },

  async deleteSoft(ctx: TenantContext, id: string) {
    assertSuperuser(ctx);
    return softDeleteWebsite(id);
  },
};
