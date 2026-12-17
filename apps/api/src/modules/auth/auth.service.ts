import { createHash, randomUUID } from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { apiConfig } from "../../common/config/config";
import { ApiError, unauthorized, internal, conflict } from "../../common/errors/errors";
import logger from "../../common/logger/logger";
import { metrics } from "../../common/monitoring/metrics";
import { prisma } from "../../common/database/prisma";

const FAMILY_TTL_MS = parseDurationMs(apiConfig.JWT_REFRESH_FAMILY_TTL, 30 * 24 * 60 * 60 * 1000);
const REFRESH_TTL_MS = parseDurationMs(apiConfig.JWT_REFRESH_TTL, 7 * 24 * 60 * 60 * 1000);
const REUSE_REASON = "reuse_detected";

function parseDurationMs(value: string, fallback: number): number {
  const match = value.match(/^(\d+)([smhd])$/i);
  if (!match) return fallback;
  const n = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplier: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return n * multiplier[unit]!;
}

function nowPlus(ms: number) {
  return new Date(Date.now() + ms);
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function randomToken() {
  return randomUUID() + "-" + randomUUID().replaceAll("-", "").slice(0, 32);
}

export interface LoginResult {
  user: { id: string; email: string; name: string; role: "admin" | "superuser" };
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
}

function findActiveUser(id: string) {
  return prisma.users.findFirst({ where: { id, deletedAt: null, status: "active" } });
}

export const authService = {
  hashPassword(password: string) {
    return argon2.hash(password, { type: argon2.argon2id, timeCost: 3, memoryCost: 65_536, parallelism: 4 });
  },

  async verifyPassword(stored: string, candidate: string) {
    return argon2.verify(stored, candidate);
  },

  accessTokenFor(user: { id: string; role: "admin" | "superuser" }) {
    return jwt.sign({ sub: user.id, role: user.role }, apiConfig.JWT_ACCESS_SECRET, {
      expiresIn: apiConfig.JWT_ACCESS_TTL as "15m",
    });
  },

  refreshTokenFor(_user: { id: string }) {
    return randomToken();
  },

  async login(email: string, password: string): Promise<LoginResult> {
    const user = await prisma.users.findFirst({ where: { email: email.toLowerCase() } });
    if (!user || user.deletedAt || user.status !== "active" || !user.passwordHash) {
      metrics.inc("rg_auth_login_failures_total");
      await prisma.loginAttempts.create({ data: { email: email.toLowerCase(), success: false, attemptedAt: new Date() } });
      throw unauthorized("Credentials invalid");
    }
    const valid = await authService.verifyPassword(user.passwordHash, password).catch(() => false);
    if (!valid) {
      metrics.inc("rg_auth_login_failures_total");
      await prisma.loginAttempts.create({ data: { email: email.toLowerCase(), success: false, attemptedAt: new Date() } });
      throw unauthorized("Credentials invalid");
    }
    metrics.inc("rg_auth_login_success_total");
    await prisma.loginAttempts.create({ data: { email: user.email, success: true, attemptedAt: new Date() } });
    await prisma.users.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const familyId = randomUUID();
    const refreshToken = authService.refreshTokenFor(user);
    await prisma.refreshTokens.create({
      data: {
        userId: user.id,
        tokenHash: tokenHash(refreshToken),
        familyId,
        expiresAt: nowPlus(REFRESH_TTL_MS),
        absoluteExpiresAt: nowPlus(FAMILY_TTL_MS),
        ip: undefined,
        userAgent: undefined,
      },
    });

    logger.info({ event: "auth.login.success", userId: user.id, role: user.role }, "login success");
    return { user: { id: user.id, email: user.email, name: user.name, role: user.role as "admin" | "superuser" }, accessToken: authService.accessTokenFor(user), refreshToken };
  },

  async refresh(oldRefreshToken: string, clientIp?: string, userAgent?: string): Promise<RefreshResult> {
    const candidate = await prisma.refreshTokens.findFirst({
      where: { tokenHash: tokenHash(oldRefreshToken) },
    });
    const now = new Date();
    if (!candidate || candidate.revokedAt || candidate.expiresAt <= now) {
      throw unauthorized("Refresh token invalid", "TOKEN_KEDALUWARSA");
    }
    const user = await findActiveUser(candidate.userId);
    if (!user) {
      await prisma.refreshTokens.updateMany({ where: { familyId: candidate.familyId }, data: { revokedAt: now, revokedReason: REUSE_REASON } });
      throw unauthorized("Refresh token invalid", "TOKEN_KEDALUWARSA");
    }

    // Atomic rotation: revoke old token only if still active and unexpired.
    const rotated = await prisma.refreshTokens.updateMany({
      where: {
        id: candidate.id,
        tokenHash: tokenHash(oldRefreshToken),
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: { revokedAt: now, revokedReason: "rotated" },
    });
    if (rotated.count !== 1) {
      // Either concurrent use or already revoked: treat as reuse and revoke the family.
      await prisma.refreshTokens.updateMany({ where: { familyId: candidate.familyId, revokedAt: null }, data: { revokedAt: now, revokedReason: REUSE_REASON } });
      metrics.inc("rg_auth_refresh_reuse_total");
      logger.warn({ event: "auth.refresh.reuse", userId: user.id, familyId: candidate.familyId }, "refresh token reuse detected");
      throw unauthorized("Refresh token reuse detected", "REFRESH_DIGUNAKAN_ULANG");
    }

    const refreshToken = authService.refreshTokenFor(user);
    await prisma.refreshTokens.create({
      data: {
        userId: user.id,
        tokenHash: tokenHash(refreshToken),
        familyId: candidate.familyId,
        expiresAt: nowPlus(REFRESH_TTL_MS),
        absoluteExpiresAt: nowPlus(FAMILY_TTL_MS),
        ip: clientIp,
        userAgent,
      },
    });

    logger.info({ event: "auth.refresh.success", userId: user.id }, "refresh success");
    return { accessToken: authService.accessTokenFor(user), refreshToken };
  },

  async logout(refreshToken: string) {
    const candidate = await prisma.refreshTokens.findFirst({ where: { tokenHash: tokenHash(refreshToken) } });
    if (candidate?.familyId) {
      await prisma.refreshTokens.updateMany({ where: { familyId: candidate.familyId, revokedAt: null }, data: { revokedAt: new Date(), revokedReason: "logout" } });
    }
    logger.info({ event: "auth.logout", familyId: candidate?.familyId }, "logout");
  },

  async verifyAccessToken(token: string) {
    try {
      const decoded = jwt.verify(token, apiConfig.JWT_ACCESS_SECRET) as { sub: string; role: "admin" | "superuser" };
      const user = await findActiveUser(decoded.sub);
      if (!user) throw unauthorized("Invalid session");
      if (user.role !== decoded.role) throw unauthorized("Invalid role");
      return user;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw unauthorized("Invalid session");
    }
  },

  recordLoginFailure(email: string | null, ip: string | null) {
    return prisma.loginAttempts.create({ data: { email, ip, success: false, attemptedAt: new Date() } });
  },
};

export { conflict, internal, unauthorized, randomToken, tokenHash };
