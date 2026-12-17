import { prisma } from "./database/prisma";
import { forbidden, notFound } from "./errors/errors";

export interface TenantContext {
  userId: string;
  role: "admin" | "superuser";
  websiteId?: string;
  viaSuperuser?: boolean;
}

export async function getAssignedWebsiteIds(userId: string): Promise<string[]> {
  const rows = await prisma.websiteAdmins.findMany({ where: { userId, revokedAt: null }, select: { websiteId: true } });
  return rows.map((row) => row.websiteId);
}

export async function resolveTenant(userId: string, role: "admin" | "superuser", websiteId?: string): Promise<TenantContext> {
  if (role === "superuser") {
    if (websiteId) {
      const website = await prisma.websites.findFirst({ where: { id: websiteId, deletedAt: null }, select: { id: true } });
      if (!website) throw notFound("Website tidak ditemukan");
    }
    return { userId, role, websiteId, viaSuperuser: true };
  }

  if (!websiteId) throw forbidden();
  const row = await prisma.websiteAdmins.findFirst({
    where: { userId, websiteId, revokedAt: null, website: { deletedAt: null } },
    select: { id: true },
  });
  if (!row) throw forbidden();
  return { userId, role, websiteId };
}

export function requireWebsiteId(ctx: TenantContext): string {
  if (!ctx.websiteId) throw forbidden();
  return ctx.websiteId;
}

export async function assertWebsiteExists(websiteId: string) {
  const website = await prisma.websites.findFirst({ where: { id: websiteId, deletedAt: null } });
  if (!website) throw notFound("Website tidak ditemukan");
  return website;
}
