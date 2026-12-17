import type { Express, NextFunction, Request, Response } from "express";
import { pagination, qString } from "../common/http/query";
import { sendPage } from "../common/http/respond";
import { publicService } from "../modules/public/public.service";

function send(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

function sendDetail(req: Request, res: Response, result: { redirectTo?: string | null; data?: unknown }, segment: string) {
  if (result.redirectTo) {
    const target = `/api/v1/public/websites/${req.params.slug}/${segment}/${result.redirectTo}`;
    res.setHeader("Location", target);
    return res.status(301).json({ success: true, data: { redirectTo: result.redirectTo } });
  }
  send(res, result.data);
}

export function mountPublicRoutes(app: Express) {
  const base = "/api/v1/public/websites/:slug";

  app.get("/api/v1/public/resolve", async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await publicService.resolve(qString(req, "host") ?? ""));
    } catch (error) {
      next(error);
    }
  });

  app.get(base, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await publicService.getWebsite(req.params.slug as string));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/home`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const group = typeof req.query.group === "string" ? req.query.group : undefined;
      send(res, await publicService.getHome(req.params.slug as string, group));
    } catch (error) {
      next(error);
    }
  });

  app.post(`${base}/track`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const kind = (req.body as { kind?: unknown }).kind;
      if (kind !== "home" && kind !== "news_detail") {
        res.status(422).json({ success: false, error: { code: "VALIDASI_GAGAL", message: "Jenis tidak valid" } });
        return;
      }
      send(res, await publicService.track(req.params.slug as string, kind));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/sitemap`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      send(res, await publicService.getSitemap(req.params.slug as string));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/news`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await publicService.listNews(req.params.slug as string, { page, limit, q: qString(req, "q"), category: qString(req, "category") }));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/news/:newsSlug`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      sendDetail(req, res, await publicService.getNews(req.params.slug as string, req.params.newsSlug as string), "news");
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/activities`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await publicService.listActivities(req.params.slug as string, {
        page,
        limit,
        q: qString(req, "q"),
        from: qString(req, "from"),
        to: qString(req, "to"),
      }));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/activities/:activitySlug`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      sendDetail(req, res, await publicService.getActivity(req.params.slug as string, req.params.activitySlug as string), "activities");
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/galleries`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await publicService.listGalleries(req.params.slug as string, { page, limit, q: qString(req, "q") }));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/galleries/:gallerySlug`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      sendDetail(req, res, await publicService.getGallery(req.params.slug as string, req.params.gallerySlug as string), "galleries");
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/branches`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = pagination(req);
      sendPage(res, await publicService.listBranches(req.params.slug as string, { page, limit, q: qString(req, "q"), region: qString(req, "region") }));
    } catch (error) {
      next(error);
    }
  });

  app.get(`${base}/branches/:branchSlug`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      sendDetail(req, res, await publicService.getBranch(req.params.slug as string, req.params.branchSlug as string), "branches");
    } catch (error) {
      next(error);
    }
  });
}
