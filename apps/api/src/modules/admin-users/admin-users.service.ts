import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import { prisma } from "../../common/database/prisma";
import { conflict, notFound } from "../../common/errors/errors";

const ARGON = { type: argon2.argon2id, timeCost: 3, memoryCost: 65_536, parallelism: 4 } as const;

const WEBSITE_SELECT = { id: true, slug: true, name: true, status: true } as const;

export const adminUsersService = {
  async list() {
    return prisma.users.findMany({
      where: { role: "admin", deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        websiteAdmins: {
          where: { revokedAt: null },
          select: { website: { select: WEBSITE_SELECT } },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async get(id: string) {
    const user = await prisma.users.findFirst({
      where: { id, role: "admin", deletedAt: null },
      select: { id: true, email: true, name: true, status: true, lastLoginAt: true, createdAt: true },
    });
    if (!user) throw notFound("Admin tidak ditemukan");
    return user;
  },

  async create(input: { email: string; name: string; password: string }) {
    const email = input.email.toLowerCase();
    const existing = await prisma.users.findFirst({ where: { email } });
    if (existing) throw conflict("Email sudah digunakan", "PENUGASAN_SUDAH_ADA");
    const passwordHash = await argon2.hash(input.password, ARGON);
    return prisma.users.create({
      data: { id: randomUUID(), email, name: input.name, passwordHash, role: "admin", status: "active" },
      select: { id: true, email: true, name: true, status: true, createdAt: true },
    });
  },

  async update(id: string, input: { email?: string; name?: string }) {
    await adminUsersService.get(id);
    const data: { email?: string; name?: string } = {};
    if (input.name) data.name = input.name;
    if (input.email) {
      const email = input.email.toLowerCase();
      const clash = await prisma.users.findFirst({ where: { email, id: { not: id } } });
      if (clash) throw conflict("Email sudah digunakan", "PENUGASAN_SUDAH_ADA");
      data.email = email;
    }
    return prisma.users.update({ where: { id }, data, select: { id: true, email: true, name: true, status: true } });
  },

  async setStatus(id: string, status: "active" | "disabled") {
    await adminUsersService.get(id);
    return prisma.users.update({ where: { id }, data: { status }, select: { id: true, email: true, name: true, status: true } });
  },

  async websites(id: string) {
    await adminUsersService.get(id);
    const rows = await prisma.websiteAdmins.findMany({
      where: { userId: id },
      select: {
        id: true,
        websiteId: true,
        assignedAt: true,
        revokedAt: true,
        website: { select: { id: true, slug: true, name: true, status: true } },
      },
      orderBy: { assignedAt: "desc" },
    });
    return rows.map((row) => ({ ...row, active: row.revokedAt === null }));
  },
};
