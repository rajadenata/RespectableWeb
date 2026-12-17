import type { Express, NextFunction, Request, Response } from "express";
import { z } from "zod";
import { authService } from "../modules/auth/auth.service";
import { prisma } from "../common/database/prisma";
import { rateLimit } from "../common/http/security";

const loginBody = z.object({
  email: z.string().email("Email wajib berupa alamat email"),
  password: z.string().min(1, "Password wajib diisi"),
});

const refreshBody = z.object({ refreshToken: z.string().min(1, "Refresh token wajib diisi") });
const logoutBody = z.object({ refreshToken: z.string().min(1, "Refresh token wajib diisi") });

export function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

export function clientIp(req: Request): string | undefined {
  const x = req.headers["x-forwarded-for"];
  if (typeof x === "string" && x) return x.split(",")[0]?.trim();
  return req.socket?.remoteAddress;
}

export function mountAuthRoutes(app: Express, prefix = "/api/v1") {
  app.post(`${prefix}/auth/login`, rateLimit(100, 60_000), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = loginBody.parse(req.body);
      const result = await authService.login(body.email, body.password);
      send(res, result, 201);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${prefix}/auth/refresh`, rateLimit(200, 60_000), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = refreshBody.parse(req.body);
      const result = await authService.refresh(body.refreshToken, clientIp(req), req.headers["user-agent"]);
      send(res, result);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${prefix}/auth/logout`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = logoutBody.parse(req.body);
      await authService.logout(body.refreshToken);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.get(`${prefix}/auth/me`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await authService.verifyAccessToken(req.headers.authorization?.split(" ")[1] ?? "");
      const websites = await prisma.websites.findMany({
        where: {
          deletedAt: null,
          ...(user.role === "superuser" ? {} : { websiteAdmins: { some: { userId: user.id, revokedAt: null } } }),
        },
        select: { id: true, slug: true, name: true, status: true },
        orderBy: { name: "asc" },
      });
      send(res, {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        websites,
      });
    } catch (error) {
      next(error);
    }
  });
}
