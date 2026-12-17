import path from "node:path";
import { randomUUID } from "node:crypto";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { ApiError } from "./common/errors/errors";
import { apiConfig } from "./common/config/config";
import logger from "./common/logger/logger";
import { metrics } from "./common/monitoring/metrics";
import { cors, securityHeaders } from "./common/http/security";
import { mountApiRoutes } from "./routes/index";

export function createApp(): Express {
  const app = express();
  app.set("json replacer", (_key: string, value: unknown) => (typeof value === "bigint" ? value.toString() : value));
  app.use(securityHeaders);
  app.use(cors);
  app.use(express.json({ limit: "1mb" }));

  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = (req.headers["x-request-id"] as string | undefined) ?? randomUUID();
    (req as { id?: string }).id = requestId;
    res.setHeader("X-Request-Id", requestId);
    const started = Date.now();
    res.on("finish", () => {
      const labels = {
        method: req.method,
        route: (req as { route?: { path?: string } }).route?.path ?? "unmatched",
        status: String(res.statusCode),
      };
      metrics.inc("rg_http_requests_total", labels);
      if (res.statusCode >= 500) metrics.inc("rg_http_errors_total", labels);
      metrics.observe("rg_http_request_duration_seconds", labels, (Date.now() - started) / 1000);
    });
    next();
  });

  app.get("/health", (_req: Request, res: Response) => res.json({ success: true, data: { status: "ok" } }));
  app.get("/health/ready", async (_req: Request, res: Response) => {
    try {
      const { prisma } = await import("./common/database/prisma");
      await prisma.$queryRaw`SELECT 1`;
      res.json({ success: true, data: { status: "ok", database: "up" } });
    } catch {
      res.status(503).json({ success: false, error: { code: "ERROR_INTERNAL", message: "Database unavailable" } });
    }
  });
  app.get("/health/metrics", (_req: Request, res: Response) => {
    res.setHeader("content-type", "text/plain; version=0.0.4; charset=utf-8");
    res.send(metrics.render());
  });

  app.use("/media", express.static(path.resolve(process.cwd(), apiConfig.STORAGE_LOCAL_DIR), { maxAge: "7d" }));

  mountApiRoutes(app);

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const requestId = (req as { id?: string }).id;

    if (err instanceof ZodError) {
      return res.status(422).json({
        success: false,
        error: {
          code: "VALIDASI_GAGAL",
          message: "Data tidak valid.",
          details: err.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
          requestId,
        },
      });
    }

    if (err instanceof multer.MulterError) {
      const tooBig = err.code === "LIMIT_FILE_SIZE";
      return res.status(tooBig ? 413 : 400).json({
        success: false,
        error: { code: tooBig ? "MEDIA_TERLALU_BESAR" : "VALIDASI_GAGAL", message: tooBig ? "Ukuran berkas melebihi batas" : err.message, requestId },
      });
    }

    if (err instanceof ApiError) {
      return res.status(err.status).json({
        success: false,
        error: { code: err.code, message: err.message, details: err.details, requestId },
      });
    }

    if (err instanceof Error && err.message === "MEDIA_TIDAK_VALID") {
      return res.status(415).json({ success: false, error: { code: "MEDIA_TIDAK_VALID", message: "Format berkas tidak didukung", requestId } });
    }

    logger.error({ event: "api.error", method: req.method, url: req.url, message: (err as Error)?.message });
    res.status(500).json({
      success: false,
      error: { code: "ERROR_INTERNAL", message: "Internal server error", requestId },
    });
  });

  return app;
}

export default createApp;
