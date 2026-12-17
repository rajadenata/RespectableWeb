import { expect, test } from "playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, API, adminWebsiteId, authHeader, loginApi } from "./helpers";

test("Perubahan slug berita menghasilkan 301 dan slug lama tidak bisa dipakai ulang", async ({ request }) => {
  const token = await loginApi(request, ADMIN_EMAIL, ADMIN_PASSWORD);
  const websiteId = await adminWebsiteId(request, token);
  const headers = authHeader(token);
  const base = `${API}/admin/websites/${websiteId}/news`;
  const oldSlug = `e2e-slug-${Date.now()}`;
  const newSlug = `${oldSlug}-baru`;

  const created = await request.post(base, {
    headers,
    data: { title: "E2E Redirect Slug", slug: oldSlug, excerpt: "Uji redirect" },
  });
  expect(created.ok()).toBeTruthy();
  const newsId = ((await created.json()) as { data: { id: string } }).data.id;

  try {
    const published = await request.post(`${base}/${newsId}/publish`, { headers, data: {} });
    expect(published.ok()).toBeTruthy();

    const updated = await request.patch(`${base}/${newsId}`, { headers, data: { slug: newSlug } });
    expect(updated.ok()).toBeTruthy();

    const oldResponse = await request.get(`${API}/public/websites/respectable/news/${oldSlug}`, { maxRedirects: 0 });
    expect(oldResponse.status()).toBe(301);
    expect(oldResponse.headers()["location"]).toContain(`/news/${newSlug}`);

    const reuse = await request.post(base, { headers, data: { title: "E2E Reuse", slug: oldSlug } });
    expect(reuse.status()).toBe(409);

    const newResponse = await request.get(`${API}/public/websites/respectable/news/${newSlug}`);
    expect(newResponse.ok()).toBeTruthy();
    expect(((await newResponse.json()) as { data: { slug: string } }).data.slug).toBe(newSlug);
  } finally {
    await request.delete(`${base}/${newsId}`, { headers });
  }
});
