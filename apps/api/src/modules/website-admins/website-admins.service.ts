import { prisma } from "../../common/database/prisma";
import { conflict, notFound } from "../../common/errors/errors";

export const websiteAdminsService = {
  async listAdminAssignments(websiteId: string) {
    return prisma.websiteAdmins.findMany({
      where: { websiteId, revokedAt: null },
      include: { user: { select: { id: true, name: true, email: true, role: true, status: true } } },
      orderBy: { assignedAt: "desc" },
    });
  },

  async assign(userId: string, websiteId: string, assignedBy: string) {
    const user = await prisma.users.findFirst({ where: { id: userId, role: "admin", deletedAt: null } });
    if (!user) throw notFound("Admin tidak ditemukan");
    const active = await prisma.websiteAdmins.findFirst({ where: { userId, revokedAt: null } });
    if (active) throw conflict("Admin sudah memiliki website aktif", "PENUGASAN_SUDAH_ADA");
    const previous = await prisma.websiteAdmins.findFirst({ where: { userId, websiteId } });
    if (previous) {
      return prisma.websiteAdmins.update({
        where: { id: previous.id },
        data: { revokedAt: null, assignedBy, assignedAt: new Date() },
      });
    }
    return prisma.websiteAdmins.create({ data: { websiteId, userId, assignedBy } });
  },

  async revoke(userId: string, websiteId: string) {
    return prisma.websiteAdmins.updateMany({
      where: { userId, websiteId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async listAssignmentsForAdmin(userId: string) {
    return prisma.websiteAdmins.findMany({
      where: { userId, revokedAt: null },
      select: { websiteId: true },
      orderBy: { assignedAt: "desc" },
    });
  },
};
