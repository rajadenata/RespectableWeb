import type { Express, NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/auth";
import { requireAdmin, requireSuperuser } from "../../middleware/rbac";
import { tenantGuard } from "../../middleware/tenant-guard";
import { sendPage } from "../../common/http/respond";
import { auditLogsService } from "./audit-logs.service";

function q(req: Request, key: string): string | undefined {
  const value = req.query[key] as unknown;
  if (Array.isArray(value)) return typeof value[0] === "string" ? value[0] : undefined;
  return typeof value === "string" ? value : undefined;
}

function num(req: Request, key: string, fallback: number): number {
  const value = Number(q(req, key));
  return Number.isFinite(value) && value >= 1 ? value : fallback;
}

export function mountAuditLogRoutes(app: Express) {
  app.get(
    "/api/v1/admin/websites/:websiteId/activity-logs",
    authenticate,
    tenantGuard,
    requireAdmin,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await auditLogsService.list({
          websiteId: req.params.websiteId as string,
          page: num(req, "page", 1),
          limit: num(req, "limit", 20),
          action: q(req, "action"),
          from: q(req, "from"),
          to: q(req, "to"),
        });
        const rows = result.data.map(({ before: _before, after: _after, ...rest }) => rest);
        sendPage(res, { data: rows, meta: result.meta });
      } catch (error) {
        next(error);
      }
    },
  );

  app.get(
    "/api/v1/superuser/audit-logs",
    authenticate,
    requireSuperuser,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        sendPage(
          res,
          await auditLogsService.list({
            websiteId: q(req, "websiteId"),
            actorUserId: q(req, "actorUserId"),
            action: q(req, "action"),
            from: q(req, "from"),
            to: q(req, "to"),
            page: num(req, "page", 1),
            limit: num(req, "limit", 20),
          }),
        );
      } catch (error) {
        next(error);
      }
    },
  );
}
