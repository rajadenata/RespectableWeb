import type { Request } from "express";

export function qString(req: Request, key: string): string | undefined {
  const value = req.query[key] as unknown;
  if (Array.isArray(value)) return typeof value[0] === "string" ? value[0] : undefined;
  return typeof value === "string" ? value : undefined;
}

export function qNumber(req: Request, key: string, fallback: number, max = 100): number {
  const parsed = Number(qString(req, key));
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(Math.floor(parsed), max);
}

export function pagination(req: Request) {
  return { page: qNumber(req, "page", 1, 10_000), limit: qNumber(req, "limit", 20, 100) };
}
