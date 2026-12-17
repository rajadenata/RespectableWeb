import type { Express, NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/auth";
import { requireSuperuser } from "../../middleware/rbac";
import { auditFromRequest } from "../audit-logs/audit-logs.helper";
import { settingsService } from "./settings.service";

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

export function mountSettingsRoutes(app: Express) {
  const base = "/api/v1/superuser/websites/:id/settings";

  app.get(base, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await settingsService.get(req.params.id as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch(base, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const before = await settingsService.get(req.params.id as string);
      const row = await settingsService.update(req.params.id as string, req.user!.id, req.body);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        websiteId: req.params.id as string,
        action: "website.settings.update",
        entityType: "website_settings",
        entityId: row.id,
        before: { themeVersion: before.themeVersion, tagline: before.tagline, metaTitle: before.metaTitle },
        after: { themeVersion: row.themeVersion, tagline: row.tagline, metaTitle: row.metaTitle },
      });
      send(res, row);
    } catch (error) {
      next(error);
    }
  });
}
