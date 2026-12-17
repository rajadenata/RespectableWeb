import { prisma } from "../../common/database/prisma";

const SENSITIVE = /password|token|secret|api[_-]?key|authorization|cookie/i;

function sanitize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => sanitize(item));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      out[key] = SENSITIVE.test(key) ? "[redacted]" : sanitize(val);
    }
    return out;
  }
  return value;
}

export interface AuditInput {
  actorUserId?: string | null;
  actorRole?: "admin" | "superuser" | null;
  websiteId?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown> | null;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export const auditLogsService = {
  async write(input: AuditInput) {
    return prisma.activityLogs.create({
      data: {
        actorUserId: input.actorUserId,
        actorRole: input.actorRole,
        websiteId: input.websiteId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        before: sanitize(input.before) as never,
        after: sanitize(input.after) as never,
        metadata: input.metadata as never,
        ip: input.ip,
        userAgent: input.userAgent,
        requestId: input.requestId,
      },
    });
  },

  async list(params: { websiteId?: string; actorUserId?: string; action?: string; from?: string; to?: string; page?: number; limit?: number }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 20));
    const where = {
      ...(params.websiteId ? { websiteId: params.websiteId } : {}),
      ...(params.actorUserId ? { actorUserId: params.actorUserId } : {}),
      ...(params.action ? { action: params.action } : {}),
      ...(params.from ? { createdAt: { gte: new Date(params.from) } } : {}),
      ...(params.to ? { createdAt: { lte: new Date(params.to) } } : {}),
    } as Parameters<typeof prisma.activityLogs.findMany>[0] extends { where: infer W } ? W : never;
    const skip = (page - 1) * limit;
    const [data, total] = await prisma.$transaction([
      prisma.activityLogs.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit }),
      prisma.activityLogs.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },
};
