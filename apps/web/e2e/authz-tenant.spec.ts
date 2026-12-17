import { expect, test } from "playwright/test";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  API,
  SUPER_EMAIL,
  SUPER_PASSWORD,
  adminWebsiteId,
  authHeader,
  loginApi,
  superuserWebsiteId,
} from "./helpers";

test("Matriks otorisasi dan tenant ditegakkan di backend", async ({ request }) => {
  const adminToken = await loginApi(request, ADMIN_EMAIL, ADMIN_PASSWORD);
  const superToken = await loginApi(request, SUPER_EMAIL, SUPER_PASSWORD);
  const adminHeaders = authHeader(adminToken);
  const superHeaders = authHeader(superToken);
  const ownedId = await adminWebsiteId(request, adminToken);
  const otherId = await superuserWebsiteId(request, superToken, "respectable-cabang");

  const adminOwn = await request.get(`${API}/admin/websites/${ownedId}/content`, { headers: adminHeaders });
  expect(adminOwn.ok()).toBeTruthy();

  const adminOther = await request.get(`${API}/admin/websites/${otherId}/content`, { headers: adminHeaders });
  expect(adminOther.status()).toBe(403);

  const adminSuperuser = await request.get(`${API}/superuser/websites`, { headers: adminHeaders });
  expect(adminSuperuser.status()).toBe(403);

  const adminTheme = await request.get(`${API}/superuser/websites/${ownedId}/settings`, { headers: adminHeaders });
  expect(adminTheme.status()).toBe(403);

  const adminAudit = await request.get(`${API}/admin/websites/${ownedId}/activity-logs`, { headers: adminHeaders });
  expect(adminAudit.ok()).toBeTruthy();
  const adminRows = ((await adminAudit.json()) as { data: Array<Record<string, unknown>> }).data;
  for (const row of adminRows) {
    expect(row).not.toHaveProperty("before");
    expect(row).not.toHaveProperty("after");
  }

  const superAny = await request.get(`${API}/admin/websites/${otherId}/content`, { headers: superHeaders });
  expect(superAny.ok()).toBeTruthy();

  const superAudit = await request.get(`${API}/superuser/audit-logs?limit=20`, { headers: superHeaders });
  expect(superAudit.ok()).toBeTruthy();
  const superRows = ((await superAudit.json()) as { data: Array<Record<string, unknown>> }).data;
  expect(superRows.length).toBeGreaterThan(0);
  expect(superRows.some((row) => "before" in row || "after" in row)).toBeTruthy();

  // Admin tidak boleh memakai endpoint audit lintas website.
  const adminCrossAudit = await request.get(`${API}/superuser/audit-logs`, { headers: adminHeaders });
  expect(adminCrossAudit.status()).toBe(403);
});
