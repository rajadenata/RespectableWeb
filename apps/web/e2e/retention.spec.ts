import { expect, test } from "playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, API, SUPER_EMAIL, SUPER_PASSWORD, authHeader, loginApi } from "./helpers";

test("Retention hanya dapat diakses Superuser dengan ambang dan konfirmasi yang benar", async ({ request }) => {
  const adminToken = await loginApi(request, ADMIN_EMAIL, ADMIN_PASSWORD);
  const superToken = await loginApi(request, SUPER_EMAIL, SUPER_PASSWORD);
  const adminHeaders = authHeader(adminToken);
  const superHeaders = authHeader(superToken);
  const base = `${API}/superuser/retention`;

  expect((await request.get(`${base}/preview`, { headers: adminHeaders })).status()).toBe(403);
  expect((await request.post(`${base}/hard-delete`, { headers: adminHeaders, data: { days: 90, confirm: "HAPUS PERMANEN" } })).status()).toBe(403);

  expect((await request.get(`${base}/preview?days=30`, { headers: superHeaders })).status()).toBe(422);
  const preview = await request.get(`${base}/preview?days=90`, { headers: superHeaders });
  expect(preview.ok()).toBeTruthy();
  const previewBody = (await preview.json()) as { data: { days: number; candidates: Record<string, number> } };
  expect(previewBody.data.days).toBe(90);
  expect(previewBody.data.candidates).toHaveProperty("news");

  expect((await request.post(`${base}/hard-delete`, { headers: superHeaders, data: { days: 30, confirm: "HAPUS PERMANEN" } })).status()).toBe(422);
  expect((await request.post(`${base}/hard-delete`, { headers: superHeaders, data: { days: 90, confirm: "SALAH" } })).status()).toBe(422);

  const execute = await request.post(`${base}/hard-delete`, {
    headers: superHeaders,
    data: { days: 90, confirm: "HAPUS PERMANEN" },
  });
  expect(execute.ok()).toBeTruthy();
  const result = (await execute.json()) as { data: { deleted: Record<string, number> } };
  expect(result.data.deleted).toHaveProperty("media");
});
