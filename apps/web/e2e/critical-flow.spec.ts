import { expect, test } from "playwright/test";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  API,
  adminWebsiteId,
  getPublishedHero,
  loginApi,
} from "./helpers";

test("Admin login, simpan draft, publish, lalu tampil di publik", async ({ page, request }) => {
  const token = await loginApi(request, ADMIN_EMAIL, ADMIN_PASSWORD);
  const websiteId = await adminWebsiteId(request, token);
  const original = await getPublishedHero(request, token, websiteId);
  const heading = `E2E Hero ${Date.now()}`;

  try {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/cms/);

    await page.goto("/cms/content");
    const headingInput = page.getByLabel(/Judul Utama/);
    await expect(headingInput).toBeVisible();
    await headingInput.fill(heading);
    await page.getByRole("button", { name: "Simpan draft" }).click();
    await expect(page.getByText("Draft tersimpan.")).toBeVisible();

    // Draft terlihat di pratinjau terautentikasi, belum di publik.
    await page.goto("/cms/preview");
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    const publicBefore = await request.get(`${API}/public/websites/respectable/home`);
    const publicBeforeBody = (await publicBefore.json()) as { data: { sections: { hero: { heading: string } } } };
    expect(publicBeforeBody.data.sections.hero.heading).not.toBe(heading);

    await page.goto("/cms/content");
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Section dipublikasikan.")).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  } finally {
    // Pulihkan lewat UI CMS agar revalidasi ISR ikut berjalan dengan cookie sesi yang benar.
    await page.goto("/cms/content");
    const headingInput = page.getByLabel(/Judul Utama/);
    await headingInput.fill(String(original.heading ?? "RESPECTABLE GENERATION"));
    await page.getByRole("button", { name: "Simpan draft" }).click();
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Section dipublikasikan.")).toBeVisible();
  }
});
