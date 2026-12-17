import type { Request, Response, NextFunction } from "express";
import { forbidden } from "../common/errors/errors";

export function requireSuperuser(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== "superuser") return next(forbidden());
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") return next(forbidden());
  next();
}

export function requireWebsiteAccess(req: Request, _res: Response, next: NextFunction) {
  if (!req.tenant?.websiteId) return next(forbidden());
  if (req.tenant.role !== "admin" && req.tenant.role !== "superuser") return next(forbidden());
  next();
}
