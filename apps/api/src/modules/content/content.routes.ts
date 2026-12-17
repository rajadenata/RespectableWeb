import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import { orderSchema, publishSchema } from "@respectable/shared";
import { authenticate } from "../../middleware/auth";
import { requireWebsiteAccess } from "../../middleware/rbac";
import { tenantGuard } from "../../middleware/tenant-guard";
import { pagination, qString } from "../../common/http/query";
import { sendPage } from "../../common/http/respond";
import { auditFromRequest } from "../audit-logs/audit-logs.helper";
import { contentService } from "./content.service";

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

function audit(req: Request, action: string, entityType: string, entityId: string, after?: unknown) {
  void auditFromRequest(req, {
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    websiteId: req.params.websiteId as string,
    action,
    entityType,
    entityId,
    after,
  });
}

export function mountContentRoutes(app: Express) {
  const base = "/api/v1/admin/websites/:websiteId";
  const guards: RequestHandler[] = [authenticate, tenantGuard, requireWebsiteAccess];

  // NEWS
  app.get(`${base}/news`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await contentService.news.list(req.params.websiteId as string, { page, limit, q: qString(req, "q"), status: qString(req, "status"), category: qString(req, "category") }));
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/news`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.news.create(req.params.websiteId as string, req.user!.id, req.body);
      audit(req, "news.create", "news", row.id, row);
      send(res, row, 201);
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/news/:newsId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await contentService.news.get(req.params.websiteId as string, req.params.newsId as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/news/:newsId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.news.update(req.params.websiteId as string, req.user!.id, req.params.newsId as string, req.body);
      audit(req, "news.update", "news", row.id, row);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/news/:newsId/publish`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { publishedAt } = publishSchema.parse(req.body ?? {});
      const row = await contentService.news.publish(req.params.websiteId as string, req.params.newsId as string, publishedAt);
      audit(req, "news.publish", "news", row.id, { status: row.status, publishedAt: row.publishedAt });
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/news/:newsId/archive`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.news.archive(req.params.websiteId as string, req.params.newsId as string);
      audit(req, "news.archive", "news", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/news/:newsId/restore`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.news.restore(req.params.websiteId as string, req.params.newsId as string);
      audit(req, "news.restore", "news", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.delete(`${base}/news/:newsId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.news.remove(req.params.websiteId as string, req.params.newsId as string);
      audit(req, "news.delete", "news", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  // ACTIVITIES
  app.get(`${base}/activities`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await contentService.activities.list(req.params.websiteId as string, { page, limit, q: qString(req, "q"), status: qString(req, "status"), from: qString(req, "from"), to: qString(req, "to") }));
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/activities`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.activities.create(req.params.websiteId as string, req.user!.id, req.body);
      audit(req, "activity.create", "activity", row.id, row);
      send(res, row, 201);
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/activities/:activityId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await contentService.activities.get(req.params.websiteId as string, req.params.activityId as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/activities/:activityId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.activities.update(req.params.websiteId as string, req.user!.id, req.params.activityId as string, req.body);
      audit(req, "activity.update", "activity", row.id, row);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/activities/:activityId/publish`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { publishedAt } = publishSchema.parse(req.body ?? {});
      const row = await contentService.activities.publish(req.params.websiteId as string, req.params.activityId as string, publishedAt);
      audit(req, "activity.publish", "activity", row.id, { status: row.status, publishedAt: row.publishedAt });
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/activities/:activityId/archive`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.activities.archive(req.params.websiteId as string, req.params.activityId as string);
      audit(req, "activity.archive", "activity", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/activities/:activityId/restore`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.activities.restore(req.params.websiteId as string, req.params.activityId as string);
      audit(req, "activity.restore", "activity", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.delete(`${base}/activities/:activityId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.activities.remove(req.params.websiteId as string, req.params.activityId as string);
      audit(req, "activity.delete", "activity", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  // GALLERIES
  app.get(`${base}/galleries`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await contentService.galleries.list(req.params.websiteId as string, { page, limit, q: qString(req, "q"), status: qString(req, "status") }));
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/galleries`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.create(req.params.websiteId as string, req.user!.id, req.body);
      audit(req, "gallery.create", "gallery", row.id, row);
      send(res, row, 201);
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/galleries/:galleryId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await contentService.galleries.get(req.params.websiteId as string, req.params.galleryId as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/galleries/:galleryId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.update(req.params.websiteId as string, req.user!.id, req.params.galleryId as string, req.body);
      audit(req, "gallery.update", "gallery", row.id, row);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/galleries/:galleryId/publish`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { publishedAt } = publishSchema.parse(req.body ?? {});
      const row = await contentService.galleries.publish(req.params.websiteId as string, req.params.galleryId as string, publishedAt);
      audit(req, "gallery.publish", "gallery", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/galleries/:galleryId/archive`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.archive(req.params.websiteId as string, req.params.galleryId as string);
      audit(req, "gallery.archive", "gallery", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/galleries/:galleryId/restore`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.restore(req.params.websiteId as string, req.params.galleryId as string);
      audit(req, "gallery.restore", "gallery", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.delete(`${base}/galleries/:galleryId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.remove(req.params.websiteId as string, req.params.galleryId as string);
      audit(req, "gallery.delete", "gallery", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/galleries/:galleryId/items`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.addItem(req.params.websiteId as string, req.params.galleryId as string, req.body);
      audit(req, "gallery.item.create", "gallery_item", row.id);
      send(res, row, 201);
    } catch (error) {
      next(error);
    }
  });

  app.put(`${base}/galleries/:galleryId/items/order`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { ids } = orderSchema.parse(req.body);
      send(res, await contentService.galleries.reorderItems(req.params.websiteId as string, req.params.galleryId as string, ids));
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/galleries/:galleryId/items/:itemId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.updateItem(req.params.websiteId as string, req.params.galleryId as string, req.params.itemId as string, req.body);
      audit(req, "gallery.item.update", "gallery_item", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.delete(`${base}/galleries/:galleryId/items/:itemId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.galleries.removeItem(req.params.websiteId as string, req.params.galleryId as string, req.params.itemId as string);
      audit(req, "gallery.item.delete", "gallery_item", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  // BRANCHES
  app.get(`${base}/branches`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await contentService.branches.list(req.params.websiteId as string, { page, limit, q: qString(req, "q"), status: qString(req, "status"), region: qString(req, "region") }));
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/branches`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.branches.create(req.params.websiteId as string, req.user!.id, req.body);
      audit(req, "branch.create", "branch", row.id, row);
      send(res, row, 201);
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/branches/:branchId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await contentService.branches.get(req.params.websiteId as string, req.params.branchId as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/branches/:branchId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.branches.update(req.params.websiteId as string, req.user!.id, req.params.branchId as string, req.body);
      audit(req, "branch.update", "branch", row.id, row);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/branches/:branchId/publish`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { publishedAt } = publishSchema.parse(req.body ?? {});
      const row = await contentService.branches.publish(req.params.websiteId as string, req.params.branchId as string, publishedAt);
      audit(req, "branch.publish", "branch", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/branches/:branchId/archive`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.branches.archive(req.params.websiteId as string, req.params.branchId as string);
      audit(req, "branch.archive", "branch", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/branches/:branchId/restore`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.branches.restore(req.params.websiteId as string, req.params.branchId as string);
      audit(req, "branch.restore", "branch", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.delete(`${base}/branches/:branchId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.branches.remove(req.params.websiteId as string, req.params.branchId as string);
      audit(req, "branch.delete", "branch", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  // LEADERSHIP
  app.get(`${base}/leadership`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await contentService.leadership.list(req.params.websiteId as string, { page, limit, q: qString(req, "q"), status: qString(req, "status") }));
    } catch (error) {
      next(error);
    }
  });

  app.put(`${base}/leadership/order`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { ids } = orderSchema.parse(req.body);
      send(res, await contentService.leadership.reorder(req.params.websiteId as string, ids));
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/leadership`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.leadership.create(req.params.websiteId as string, req.body);
      audit(req, "leadership.create", "leadership_member", row.id, row);
      send(res, row, 201);
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/leadership/:memberId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await contentService.leadership.get(req.params.websiteId as string, req.params.memberId as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/leadership/:memberId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.leadership.update(req.params.websiteId as string, req.params.memberId as string, req.body);
      audit(req, "leadership.update", "leadership_member", row.id, row);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/leadership/:memberId/publish`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { publishedAt } = publishSchema.parse(req.body ?? {});
      const row = await contentService.leadership.publish(req.params.websiteId as string, req.params.memberId as string, publishedAt);
      audit(req, "leadership.publish", "leadership_member", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/leadership/:memberId/archive`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.leadership.archive(req.params.websiteId as string, req.params.memberId as string);
      audit(req, "leadership.archive", "leadership_member", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/leadership/:memberId/restore`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.leadership.restore(req.params.websiteId as string, req.params.memberId as string);
      audit(req, "leadership.restore", "leadership_member", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.delete(`${base}/leadership/:memberId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await contentService.leadership.remove(req.params.websiteId as string, req.params.memberId as string);
      audit(req, "leadership.delete", "leadership_member", row.id);
      send(res, row);
    } catch (error) {
      next(error);
    }
  });
}
