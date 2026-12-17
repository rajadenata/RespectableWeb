import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../src/common/database/prisma", () => ({
  prisma: {
    websiteAdmins: { findMany: vi.fn(), findFirst: vi.fn() },
    websites: { findFirst: vi.fn() },
  },
}));

import { prisma } from "../../src/common/database/prisma";
import { getAssignedWebsiteIds, requireWebsiteId, resolveTenant } from "../../src/common/tenancy";
import { ApiError } from "../../src/common/errors/errors";

const assignments = vi.mocked(prisma.websiteAdmins.findFirst);
const assignmentList = vi.mocked(prisma.websiteAdmins.findMany);
const websites = vi.mocked(prisma.websites.findFirst);

const ADMIN = "user-admin-1";
const WEBSITE_A = "11111111-1111-4111-8111-111111111111";
const WEBSITE_B = "22222222-2222-4222-8222-222222222222";

function expectApiError(promise: Promise<unknown>, status: number) {
  return expect(promise).rejects.toMatchObject({ status, name: "ApiError" });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getAssignedWebsiteIds", () => {
  it("hanya mengembalikan penugasan aktif", async () => {
    assignmentList.mockResolvedValueOnce([{ websiteId: WEBSITE_A }, { websiteId: WEBSITE_B }] as never);

    await expect(getAssignedWebsiteIds(ADMIN)).resolves.toEqual([WEBSITE_A, WEBSITE_B]);
    expect(assignmentList).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: ADMIN, revokedAt: null } }),
    );
  });
});

describe("resolveTenant — Admin", () => {
  it("menolak Admin tanpa websiteId (scope platform tidak boleh dipakai Admin)", async () => {
    await expectApiError(resolveTenant(ADMIN, "admin"), 403);
    expect(assignments).not.toHaveBeenCalled();
  });

  it("mengizinkan Admin mengakses website yang ditugaskan", async () => {
    assignments.mockResolvedValueOnce({ id: "assignment-1" } as never);

    await expect(resolveTenant(ADMIN, "admin", WEBSITE_A)).resolves.toEqual({
      userId: ADMIN,
      role: "admin",
      websiteId: WEBSITE_A,
    });
    expect(assignments).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: ADMIN, websiteId: WEBSITE_A, revokedAt: null }),
      }),
    );
  });

  it("menolak Admin mengakses website lain (cross-tenant)", async () => {
    assignments.mockResolvedValueOnce(null);

    await expectApiError(resolveTenant(ADMIN, "admin", WEBSITE_B), 403);
  });

  it("menolak Admin bila website tugasnya sudah dihapus", async () => {
    assignments.mockResolvedValueOnce(null);

    await expectApiError(resolveTenant(ADMIN, "admin", WEBSITE_A), 403);
    expect(assignments).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ website: { deletedAt: null } }) }),
    );
  });
});

describe("resolveTenant — Superuser", () => {
  it("memberi scope platform tanpa websiteId", async () => {
    await expect(resolveTenant("user-su-1", "superuser")).resolves.toEqual({
      userId: "user-su-1",
      role: "superuser",
      websiteId: undefined,
      viaSuperuser: true,
    });
    expect(websites).not.toHaveBeenCalled();
  });

  it("dapat mengakses website mana pun tanpa penugasan Admin", async () => {
    websites.mockResolvedValueOnce({ id: WEBSITE_B } as never);

    await expect(resolveTenant("user-su-1", "superuser", WEBSITE_B)).resolves.toEqual({
      userId: "user-su-1",
      role: "superuser",
      websiteId: WEBSITE_B,
      viaSuperuser: true,
    });
    expect(assignments).not.toHaveBeenCalled();
  });

  it("menolak website yang tidak ada atau terhapus", async () => {
    websites.mockResolvedValueOnce(null);

    await expectApiError(resolveTenant("user-su-1", "superuser", WEBSITE_B), 404);
  });
});

describe("requireWebsiteId", () => {
  it("menolak scope tanpa website", () => {
    expect(() => requireWebsiteId({ userId: "user-su-1", role: "superuser", viaSuperuser: true })).toThrow(ApiError);
  });

  it("mengembalikan websiteId pada scope tenant", () => {
    expect(requireWebsiteId({ userId: ADMIN, role: "admin", websiteId: WEBSITE_A })).toBe(WEBSITE_A);
  });
});
