import type { Express, NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/auth";
import { requireSuperuser } from "../../middleware/rbac";
import { websiteAdminsService } from "./website-admins.service";
import { auditFromRequest } from "../audit-logs/audit-logs.helper";

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

export function mountWebsiteAdminsRoutes(app: Express) {
  app.get(
    "/api/v1/superuser/websites/:websiteId/admins",
    authenticate,
    requireSuperuser,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        send(res, await websiteAdminsService.listAdminAssignments(req.params.websiteId as string));
      } catch (error) {
        next(error);
      }
    },
  );

  app.post(
    "/api/v1/superuser/websites/:websiteId/admins",
    authenticate,
    requireSuperuser,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { userId } = req.body as { userId?: string };
        if (!userId) return next(new Error("userId is required"));
        const row = await websiteAdminsService.assign(userId, req.params.websiteId as string, req.user!.id);
        void auditFromRequest(req, {
          actorUserId: req.user!.id,
          actorRole: "superuser",
          websiteId: req.params.websiteId as string,
          action: "website.admin.assign",
          entityType: "website_admin",
          entityId: row.id,
          after: { userId },
        });
        send(res, row, 201);
      } catch (error) {
        next(error);
      }
    },
  );

  app.delete(
    "/api/v1/superuser/websites/:websiteId/admins/:userId",
    authenticate,
    requireSuperuser,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await websiteAdminsService.revoke(req.params.userId as string, req.params.websiteId as string);
        void auditFromRequest(req, {
          actorUserId: req.user!.id,
          actorRole: "superuser",
          websiteId: req.params.websiteId as string,
          action: "website.admin.revoke",
          entityType: "website_admin",
          entityId: req.params.userId as string,
        });
        send(res, result);
      } catch (error) {
        next(error);
      }
    },
  );
}
