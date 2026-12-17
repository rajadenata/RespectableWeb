import { describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { requireAdmin, requireSuperuser, requireWebsiteAccess } from "../../src/middleware/rbac";

const WEBSITE_A = "11111111-1111-4111-8111-111111111111";

function run(middleware: (req: Request, res: Response, next: NextFunction) => void, req: Partial<Request>) {
  const next = vi.fn();
  middleware(req as Request, {} as Response, next);
  return next;
}

function denied(next: ReturnType<typeof vi.fn>, status = 403) {
  expect(next).toHaveBeenCalledTimes(1);
  const error = next.mock.calls[0][0];
  expect(error).toMatchObject({ status, name: "ApiError" });
}

describe("requireSuperuser", () => {
  it("mengizinkan superuser", () => {
    expect(run(requireSuperuser, { user: { role: "superuser" } } as never)).toHaveBeenCalledWith();
  });

  it("menolak admin", () => {
    denied(run(requireSuperuser, { user: { role: "admin" } } as never));
  });

  it("menolak request tanpa autentikasi", () => {
    denied(run(requireSuperuser, {}));
  });
});

describe("requireAdmin", () => {
  it("mengizinkan admin", () => {
    expect(run(requireAdmin, { user: { role: "admin" } } as never)).toHaveBeenCalledWith();
  });

  it("menolak superuser (jalur eksplisit terpisah)", () => {
    denied(run(requireAdmin, { user: { role: "superuser" } } as never));
  });
});

describe("requireWebsiteAccess", () => {
  it("mengizinkan Admin pada website tugasnya", () => {
    const next = run(requireWebsiteAccess, {
      user: { role: "admin" },
      tenant: { userId: "u1", role: "admin", websiteId: WEBSITE_A },
    } as never);
    expect(next).toHaveBeenCalledWith();
  });

  it("mengizinkan Superuser dengan websiteId", () => {
    const next = run(requireWebsiteAccess, {
      user: { role: "superuser" },
      tenant: { userId: "su1", role: "superuser", websiteId: WEBSITE_A, viaSuperuser: true },
    } as never);
    expect(next).toHaveBeenCalledWith();
  });

  it("menolak scope platform tanpa websiteId", () => {
    denied(run(requireWebsiteAccess, {
      user: { role: "superuser" },
      tenant: { userId: "su1", role: "superuser", viaSuperuser: true },
    } as never));
  });

  it("menolak tenant dengan role tidak dikenal", () => {
    denied(run(requireWebsiteAccess, {
      user: { role: "admin" },
      tenant: { userId: "u1", role: "viewer", websiteId: WEBSITE_A },
    } as never));
  });
});
