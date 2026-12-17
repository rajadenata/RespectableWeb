import { expect, test } from "playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, API, adminWebsiteId, authHeader, loginApi } from "./helpers";

test("Sanitasi rich text dan validasi upload", async ({ request }) => {
  const token = await loginApi(request, ADMIN_EMAIL, ADMIN_PASSWORD);
  const websiteId = await adminWebsiteId(request, token);
  const headers = authHeader(token);
  const newsBase = `${API}/admin/websites/${websiteId}/news`;
  const mediaBase = `${API}/admin/websites/${websiteId}/media`;
  const slug = `e2e-xss-${Date.now()}`;

  const created = await request.post(newsBase, {
    headers,
    data: {
      title: "E2E XSS",
      slug,
      bodyHtml:
        '<p>aman</p><script>alert(1)</script><a href="javascript:alert(2)">tautan</a><img src=x onerror=alert(3)>',
    },
  });
  expect(created.ok()).toBeTruthy();
  const newsId = ((await created.json()) as { data: { id: string } }).data.id;

  try {
    const detail = await request.get(`${newsBase}/${newsId}`, { headers });
    const body = ((await detail.json()) as { data: { bodyHtml: string } }).data.bodyHtml;
    expect(body).toContain("aman");
    expect(body).not.toContain("<script");
    expect(body).not.toContain("javascript:");
    expect(body).not.toContain("onerror");
    expect(body).not.toContain("<img");
  } finally {
    await request.delete(`${newsBase}/${newsId}`, { headers });
  }

  const fakeImage = await request.post(mediaBase, {
    headers,
    multipart: {
      file: { name: "berbahaya.png", mimeType: "image/png", buffer: Buffer.from("bukan gambar") },
    },
  });
  expect([415, 422]).toContain(fakeImage.status());

  const oversized = await request.post(mediaBase, {
    headers,
    multipart: {
      file: { name: "besar.png", mimeType: "image/png", buffer: Buffer.alloc(11 * 1024 * 1024, 1) },
    },
  });
  expect(oversized.status()).toBe(413);
});
