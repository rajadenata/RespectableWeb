# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: apps\web\e2e\role-dashboard.spec.ts >> Dashboard dan navigasi berbeda sesuai peran
- Location: apps\web\e2e\role-dashboard.spec.ts:12:1

# Error details

```
Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "/login", waiting until "load"

```

# Test source

```ts
  1  | import { expect, test } from "playwright/test";
  2  | import { ADMIN_EMAIL, ADMIN_PASSWORD, SUPER_EMAIL, SUPER_PASSWORD } from "./helpers";
  3  | 
  4  | async function login(page: import("playwright/test").Page, email: string, password: string) {
> 5  |   await page.goto("/login");
     |              ^ Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
  6  |   await page.getByLabel("Email").fill(email);
  7  |   await page.getByLabel("Password").fill(password);
  8  |   await page.getByRole("button", { name: "Masuk" }).click();
  9  |   await expect(page).toHaveURL(/\/cms/);
  10 | }
  11 | 
  12 | test("Dashboard dan navigasi berbeda sesuai peran", async ({ page }) => {
  13 |   await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  14 |   await expect(page.getByText(/Selamat datang, Admin/)).toBeVisible();
  15 |   await expect(page.getByRole("link", { name: "Kelola Website" })).toHaveCount(0);
  16 |   await expect(page.getByRole("link", { name: "Tema & Identitas" })).toHaveCount(0);
  17 |   await expect(page.getByRole("link", { name: "Lihat Website" }).first()).toBeVisible();
  18 | 
  19 |   await page.getByRole("button", { name: "Keluar" }).click();
  20 |   await expect(page).toHaveURL(/\/login/);
  21 | 
  22 |   await login(page, SUPER_EMAIL, SUPER_PASSWORD);
  23 |   await expect(page.getByRole("heading", { name: "Ringkasan ekosistem" })).toBeVisible();
  24 |   await expect(page.getByRole("link", { name: "Kelola Website" }).first()).toBeVisible();
  25 |   await expect(page.getByRole("link", { name: "Manajemen Admin" }).first()).toBeVisible();
  26 |   await expect(page.getByRole("link", { name: "Monitoring" }).first()).toBeVisible();
  27 | });
  28 | 
```