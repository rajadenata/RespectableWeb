import { expect, test } from "playwright/test";
import { API } from "./helpers";

declare global {
  interface Window {
    __rgPerf?: { lcp: number; cls: number };
  }
}

test("Baseline performa halaman publik dan endpoint publik", async ({ page, request }) => {
  await page.addInitScript(() => {
    window.__rgPerf = { lcp: 0, cls: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__rgPerf!.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
        if (!shift.hadRecentInput) window.__rgPerf!.cls += shift.value ?? 0;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  // Warm up agar pengukuran tidak terpengaruh kompilasi/CSR awal.
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForTimeout(500);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForTimeout(500);

  const perf = await page.evaluate(() => window.__rgPerf ?? { lcp: 0, cls: 0 });
  const timing = await page.evaluate(() => {
    const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    return {
      responseEnd: entry?.responseEnd ?? 0,
      domContentLoaded: entry?.domContentLoadedEventEnd ?? 0,
      load: entry?.loadEventEnd ?? 0,
    };
  });

  console.log("Web metrics:", { lcp: Math.round(perf.lcp), cls: Number(perf.cls.toFixed(3)), timing });
  expect(perf.lcp).toBeGreaterThan(0);
  expect(perf.lcp).toBeLessThan(2500);
  expect(perf.cls).toBeLessThan(0.1);
  expect(timing.load).toBeLessThan(4000);

  const durations: number[] = [];
  let payloadSize = 0;
  for (let index = 0; index < 20; index += 1) {
    const started = Date.now();
    const response = await request.get(`${API}/public/websites/respectable/home`);
    durations.push(Date.now() - started);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    payloadSize = JSON.stringify(body).length;
  }
  durations.sort((a, b) => a - b);
  const p95 = durations[Math.floor(durations.length * 0.95)] ?? durations.at(-1) ?? 0;
  console.log("API metrics:", { p95ms: p95, payloadBytes: payloadSize });
  expect(p95).toBeLessThan(1500);
  expect(payloadSize).toBeLessThan(250_000);

  await page.goto("/");
  const started = Date.now();
  await page.getByRole("button", { name: /Informasi/ }).hover();
  await page.getByRole("menuitem", { name: "Berita" }).click();
  await page.waitForURL(/\/berita/);
  const interactionMs = Date.now() - started;
  console.log("Interaction to route:", interactionMs, "ms");
  expect(interactionMs).toBeLessThan(3000);
});
