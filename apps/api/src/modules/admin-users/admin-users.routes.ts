import type { Express, NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/auth";
import { requireSuperuser } from "../../middleware/rbac";
import { auditFromRequest } from "../audit-logs/audit-logs.helper";
import { adminUsersService } from "./admin-users.service";
import { adminCreateSchema, adminStatusSchema, adminUpdateSchema } from "./admin-users.schemas";

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

export function mountAdminUsersRoutes(app: Express) {
  const base = "/api/v1/superuser/admins";

  app.get(base, authenticate, requireSuperuser, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await adminUsersService.list());
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/:id/websites`, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await adminUsersService.websites(req.params.id as string));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/:id`, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await adminUsersService.get(req.params.id as string));
    } catch (error) {
      next(error);
    }
  });

  app.post(base, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = adminCreateSchema.parse(req.body);
      const admin = await adminUsersService.create(input);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        action: "admin.create",
        entityType: "user",
        entityId: admin.id,
        after: { email: admin.email, name: admin.name },
      });
      send(res, admin, 201);
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/:id`, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = adminUpdateSchema.parse(req.body);
      const admin = await adminUsersService.update(req.params.id as string, input);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        action: "admin.update",
        entityType: "user",
        entityId: admin.id,
        after: admin,
      });
      send(res, admin);
    } catch (error) {
      next(error);
    }
  });

  app.patch(`${base}/:id/status`, authenticate, requireSuperuser, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status } = adminStatusSchema.parse(req.body);
      const admin = await adminUsersService.setStatus(req.params.id as string, status);
      void auditFromRequest(req, {
        actorUserId: req.user!.id,
        actorRole: "superuser",
        action: "admin.status",
        entityType: "user",
        entityId: admin.id,
        after: { status },
      });
      send(res, admin);
    } catch (error) {
      next(error);
    }
  });
}
