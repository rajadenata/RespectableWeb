import type { Request, Response, NextFunction } from "express";
import { resolveTenant } from "../common/tenancy";

declare module "express-serve-static-core" {
  interface Request {
    tenant?: import("../common/tenancy").TenantContext;
  }
}

export async function tenantGuard(req: Request, _res: Response, next: NextFunction) {
  try {
    if (!req.user) return next(new Error("Unauthorized"));
    const websiteId = (req.params.websiteId ?? req.params.id) as string | undefined;
    req.tenant = await resolveTenant(req.user.id, req.user.role, websiteId);
    next();
  } catch (error) {
    next(error);
  }
}
