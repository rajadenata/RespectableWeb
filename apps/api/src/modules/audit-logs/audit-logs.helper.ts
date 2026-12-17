import type { Request } from "express";
import { auditLogsService, type AuditInput } from "./audit-logs.service";

export function auditFromRequest(req: Request, input: Omit<AuditInput, "ip" | "userAgent" | "requestId">) {
  return auditLogsService
    .write({
      ...input,
      ip: req.ip ?? null,
      userAgent: req.headers["user-agent"] ?? null,
      requestId: (req as { id?: string }).id ?? null,
    })
    .catch(() => undefined);
}
