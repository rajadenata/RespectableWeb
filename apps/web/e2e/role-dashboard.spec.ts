import { expect, test } from "playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, SUPER_EMAIL, SUPER_PASSWORD } from "./helpers";

async function login(page: import("playwright/test").Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/cms/);
}

test("Dashboard dan navigasi berbeda sesuai peran", async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await expect(page.getByText(/Selamat datang, Admin/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Kelola Website" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Tema & Identitas" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Lihat Website" }).first()).toBeVisible();

  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/login/);

  await login(page, SUPER_EMAIL, SUPER_PASSWORD);
  await expect(page.getByRole("heading", { name: "Ringkasan ekosistem" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Kelola Website" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Manajemen Admin" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Monitoring" }).first()).toBeVisible();
});
