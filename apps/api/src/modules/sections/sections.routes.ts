import type { Express, NextFunction, Request, Response } from "express";
import { publishSchema } from "@respectable/shared";
import { authenticate } from "../../middleware/auth";
import { requireWebsiteAccess } from "../../middleware/rbac";
import { tenantGuard } from "../../middleware/tenant-guard";
import { auditFromRequest } from "../audit-logs/audit-logs.helper";
import { sectionsService } from "./sections.service";

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

export function mountSectionsRoutes(app: Express) {
  const base = "/api/v1/admin/websites/:websiteId";
  const guards = [authenticate, tenantGuard, requireWebsiteAccess] as const;

  app.get(`${base}/content`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await sectionsService.list(req.params.websiteId as string));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/preview`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      send(res, await sectionsService.preview(req.params.websiteId as string));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/sections/:sectionKey`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await sectionsService.get(req.params.websiteId as string, req.params.sectionKey as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/sections/:sectionKey`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await sectionsService.saveDraft(
        { websiteId: req.params.websiteId as string, userId: req.user!.id },
        req.params.sectionKey as string,
        (req.body as { data?: unknown }).data,
      );
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        websiteId: req.params.websiteId as string,
        action: "section.save_draft",
        entityType: "section",
        entityId: result.sectionCode,
        after: { sectionKey: result.sectionKey, version: result.version },
      });
      send(res, result);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/sections/:sectionKey/publish`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { publishedAt } = publishSchema.parse(req.body ?? {});
      const result = await sectionsService.publish(
        { websiteId: req.params.websiteId as string, userId: req.user!.id },
        req.params.sectionKey as string,
        publishedAt,
      );
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        websiteId: req.params.websiteId as string,
        action: "section.publish",
        entityType: "section",
        entityId: result.sectionKey,
        after: { version: result.version, publishedAt: result.publishedAt },
      });
      send(res, result);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/sections/:sectionKey/discard-draft`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await sectionsService.discardDraft(
        { websiteId: req.params.websiteId as string, userId: req.user!.id },
        req.params.sectionKey as string,
      );
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        websiteId: req.params.websiteId as string,
        action: "section.discard_draft",
        entityType: "section",
        entityId: result.sectionKey,
      });
      send(res, result);
    } catch (error) {
      next(error);
    }
  });
}
