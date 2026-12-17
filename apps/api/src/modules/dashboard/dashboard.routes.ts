import type { Express, NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/auth";
import { requireSuperuser, requireWebsiteAccess } from "../../middleware/rbac";
import { tenantGuard } from "../../middleware/tenant-guard";
import { dashboardService } from "./dashboard.service";

function send(res: Response, data: unknown) {
  res.status(200).json({ success: true, data });
}

export function mountDashboardRoutes(app: Express) {
  app.get(
    "/api/v1/admin/websites/:websiteId/summary",
    authenticate,
    tenantGuard,
    requireWebsiteAccess,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        send(res, await dashboardService.summary(req.params.websiteId as string));
      } catch (error) {
        next(error);
      }
    },
  );

  app.get(
    "/api/v1/admin/websites/:websiteId/analytics",
    authenticate,
    tenantGuard,
    requireWebsiteAccess,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const days = Math.min(30, Math.max(2, Number(req.query.days) || 7));
        send(res, await dashboardService.analytics(req.params.websiteId as string, days));
      } catch (error) {
        next(error);
      }
    },
  );

  app.get("/api/v1/superuser/overview", authenticate, requireSuperuser, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await dashboardService.overview());
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/superuser/analytics", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const days = Math.min(30, Math.max(2, Number(req.query.days) || 7));
      send(res, await dashboardService.superAnalytics(days));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/superuser/monitoring", authenticate, requireSuperuser, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await dashboardService.monitoring());
    } catch (error) {
      next(error);
    }
  });
}
