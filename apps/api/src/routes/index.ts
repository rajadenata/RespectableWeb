import type { Express } from "express";
import { mountAuthRoutes } from "./auth.routes";
import { mountWebsitesRoutes } from "./websites.routes";
import { mountPublicRoutes } from "./public.routes";
import { mountWebsiteAdminsRoutes } from "../modules/website-admins/website-admins.routes";
import { mountAuditLogRoutes } from "../modules/audit-logs/audit-logs.routes";
import { mountSectionsRoutes } from "../modules/sections/sections.routes";
import { mountContentRoutes } from "../modules/content/content.routes";
import { mountMediaRoutes } from "../modules/media/media.routes";
import { mountSettingsRoutes } from "../modules/settings/settings.routes";
import { mountRetentionRoutes } from "../modules/retention/retention.routes";
import { mountDashboardRoutes } from "../modules/dashboard/dashboard.routes";
import { mountAdminUsersRoutes } from "../modules/admin-users/admin-users.routes";

export function mountApiRoutes(app: Express) {
  mountAuthRoutes(app, "/api/v1");
  mountWebsitesRoutes(app);
  mountSectionsRoutes(app);
  mountContentRoutes(app);
  mountMediaRoutes(app);
  mountSettingsRoutes(app);
  mountRetentionRoutes(app);
  mountDashboardRoutes(app);
  mountAdminUsersRoutes(app);
  mountWebsiteAdminsRoutes(app);
  mountAuditLogRoutes(app);
  mountPublicRoutes(app);
}
