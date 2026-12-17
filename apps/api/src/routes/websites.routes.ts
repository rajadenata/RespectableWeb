import type { Express, NextFunction, Request, Response } from "express";
import { authenticate } from "../middleware/auth";
import { tenantGuard } from "../middleware/tenant-guard";
import { requireAdmin, requireSuperuser, requireWebsiteAccess } from "../middleware/rbac";
import { prisma } from "../common/database/prisma";
import { websitesService } from "../modules/websites/websites.service";
import { websiteCreateSchema, websiteUpdateSchema } from "../modules/websites/websites.schemas";
import { auditFromRequest } from "../modules/audit-logs/audit-logs.helper";
import type { TenantContext } from "../common/tenancy";

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

function superuserContext(req: Request): TenantContext {
  return { userId: req.user!.id, role: req.user!.role, websiteId: req.params.id as string | undefined, viaSuperuser: true };
}

export function mountWebsitesRoutes(app: Express) {
  app.get("/api/v1/superuser/websites", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await websitesService.list(superuserContext(req)));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/v1/superuser/websites", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = websiteCreateSchema.parse(req.body);
      const website = await websitesService.create(superuserContext(req), data);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        websiteId: website.id,
        action: "website.create",
        entityType: "website",
        entityId: website.id,
        after: website,
      });
      send(res, website, 201);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/superuser/websites/:id", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await websitesService.get(superuserContext(req), req.params.id as string));
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/v1/superuser/websites/:id", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = websiteUpdateSchema.parse(req.body);
      const before = await websitesService.get(superuserContext(req), req.params.id as string);
      const website = await websitesService.update(superuserContext(req), req.params.id as string, data);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        websiteId: website.id,
        action: "website.update",
        entityType: "website",
        entityId: website.id,
        before,
        after: website,
      });
      send(res, website);
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/v1/superuser/websites/:id/status", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const before = await websitesService.get(superuserContext(req), req.params.id as string);
      const website = await websitesService.setStatus(superuserContext(req), req.params.id as string, (req.body as { status?: string }).status ?? "");
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        websiteId: website.id,
        action: "website.status",
        entityType: "website",
        entityId: website.id,
        before: { status: before.status },
        after: { status: website.status },
      });
      send(res, website);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/v1/superuser/websites/:id/restore", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await websitesService.restore(superuserContext(req), req.params.id as string));
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/v1/superuser/websites/:id", authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const website = await websitesService.deleteSoft(superuserContext(req), req.params.id as string);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        websiteId: website.id,
        action: "website.delete",
        entityType: "website",
        entityId: website.id,
      });
      send(res, website);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/admin/websites", authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await websitesService.listForAdmin(req.user!.id));
    } catch (error) {
      next(error);
    }
  });

  app.get(
    "/api/v1/admin/websites/:websiteId",
    authenticate,
    tenantGuard,
    requireWebsiteAccess,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const website = await websitesService.get(req.tenant!, req.params.websiteId as string);
        const settings = await prisma.websiteSettings.findUnique({ where: { websiteId: website.id } });
        send(res, {
          ...website,
          settings: settings
            ? {
                tagline: settings.tagline,
                metaTitle: settings.metaTitle,
                metaDescription: settings.metaDescription,
                theme: settings.theme,
                themeVersion: settings.themeVersion,
              }
            : null,
        });
      } catch (error) {
        next(error);
      }
    },
  );
}
