import type { Express, NextFunction, Request, Response } from "express";
import multer from "multer";
import { apiConfig } from "../../common/config/config";
import { badRequest } from "../../common/errors/errors";
import { pagination, qString } from "../../common/http/query";
import { sendPage } from "../../common/http/respond";
import { authenticate } from "../../middleware/auth";
import { requireWebsiteAccess } from "../../middleware/rbac";
import { tenantGuard } from "../../middleware/tenant-guard";
import { auditFromRequest } from "../audit-logs/audit-logs.helper";
import { mediaService } from "./media.service";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: apiConfig.MEDIA_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.mimetype)) {
      callback(new Error("MEDIA_TIDAK_VALID"));
      return;
    }
    callback(null, true);
  },
});

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

export function mountMediaRoutes(app: Express) {
  const base = "/api/v1/admin/websites/:websiteId/media";
  const guards = [authenticate, tenantGuard, requireWebsiteAccess] as const;

  app.get(base, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await mediaService.list(req.params.websiteId as string, { q: qString(req, "q"), mimeType: qString(req, "mimeType"), page, limit }));
    } catch (error) {
      next(error);
    }
  });

  app.post(base, ...guards, upload.single("file"), async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) throw badRequest("Berkas wajib diunggah");
      const row = await mediaService.upload({
        websiteId: req.params.websiteId as string,
        userId: req.user!.id,
        file: req.file,
        altText: typeof req.body?.altText === "string" ? req.body.altText : null,
      });
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        websiteId: req.params.websiteId as string,
        action: "media.upload",
        entityType: "media",
        entityId: row.id,
        after: { originalFilename: row.originalFilename, sizeBytes: row.sizeBytes.toString() },
      });
      send(res, row, 201);
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/:mediaId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const altText = (req.body as { altText?: string | null }).altText ?? null;
      const row = await mediaService.updateAlt(req.params.websiteId as string, req.params.mediaId as string, altText);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        websiteId: req.params.websiteId as string,
        action: "media.update",
        entityType: "media",
        entityId: row.id,
        after: { altText: row.altText },
      });
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/:mediaId/replace`, ...guards, upload.single("file"), async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) throw badRequest("Berkas wajib diunggah");
      const row = await mediaService.replace(req.params.websiteId as string, req.params.mediaId as string, req.file);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        websiteId: req.params.websiteId as string,
        action: "media.replace",
        entityType: "media",
        entityId: row.id,
      });
      send(res, row);
    } catch (error) {
      next(error);
    }
  });

  app.delete(`${base}/:mediaId`, ...guards, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await mediaService.softDelete(req.params.websiteId as string, req.params.mediaId as string);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        websiteId: req.params.websiteId as string,
        action: "media.delete",
        entityType: "media",
        entityId: row.id,
      });
      send(res, row);
    } catch (error) {
      next(error);
    }
  });
}
