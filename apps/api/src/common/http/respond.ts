import type { Response } from "express";

export function sendPage(res: Response, page: { data: unknown; meta: unknown }, status = 200) {
  res.status(status).json({ success: true, data: page.data, meta: page.meta });
}
