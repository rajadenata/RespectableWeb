import type { Express, NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/auth";
import { requireSuperuser } from "../../middleware/rbac";
import { qString } from "../../common/http/query";
import { retentionPreviewQuerySchema, retentionHardDeleteSchema } from "./retention.schemas";
import { retentionService } from "./retention.service";
import { auditFromRequest } from "../audit-logs/audit-logs.helper";

function send(res: Response, data: unknown) {
  res.status(200).json({ success: true, data });
}

export function mountRetentionRoutes(app: Express) {
  const base = "/api/v1/superuser/retention";

  app.get(`${base}/preview`, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { days } = retentionPreviewQuerySchema.parse({ days: qString(req, "days") ?? undefined });
      send(res, await retentionService.preview(days));
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/hard-delete`, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { days } = retentionHardDeleteSchema.parse(req.body);
      const result = await retentionService.hardDelete(days);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        action: "retention.hard_delete",
        entityType: "retention",
        entityId: result.cutoff,
        after: result.deleted,
      });
      send(res, result);
    } catch (error) {
      next(error);
    }
  });
}
