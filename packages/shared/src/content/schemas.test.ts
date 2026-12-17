import { describe, expect, it } from "vitest";
import {
  activityInputSchema,
  galleryItemInputSchema,
  newsInputSchema,
  themeSchema,
  websiteSettingsUpdateSchema,
} from "./schemas";
import { DEFAULT_THEME, contrastRatio } from "./defaults";

describe("content schemas", () => {
  it("menerima berita minimal dan menolak kunci asing", () => {
    expect(newsInputSchema.parse({ title: "Judul" })).toMatchObject({ title: "Judul" });
    expect(() => newsInputSchema.parse({ title: "Judul", websiteId: "lain" })).toThrow();
  });

  it("menolak slug tidak valid", () => {
    expect(() => newsInputSchema.parse({ title: "Judul", slug: "Judul Dengan Spasi" })).toThrow();
    expect(newsInputSchema.parse({ title: "Judul", slug: "judul-valid" })).toMatchObject({ slug: "judul-valid" });
  });

  it("menolak kegiatan dengan waktu selesai sebelum mulai", () => {
    expect(() =>
      activityInputSchema.parse({
        title: "Kegiatan",
        startAt: "2026-12-12T10:00:00.000Z",
        endAt: "2026-12-12T09:00:00.000Z",
      }),
    ).toThrow();
  });

  it("mewajibkan alt text pada item galeri", () => {
    expect(() => galleryItemInputSchema.parse({ mediaId: "00000000-0000-0000-0000-000000000000" })).toThrow();
  });

  it("menerima tema default dan menolak warna/font di luar allowlist", () => {
    expect(themeSchema.parse(DEFAULT_THEME)).toMatchObject({ version: 1 });
    expect(() =>
      themeSchema.parse({ ...DEFAULT_THEME, colors: { ...DEFAULT_THEME.colors, primary: "maroon" } }),
    ).toThrow();
    expect(() =>
      themeSchema.parse({
        ...DEFAULT_THEME,
        typography: { ...DEFAULT_THEME.typography, headingFont: "Comic Sans" },
      }),
    ).toThrow();
  });

  it("menolak pengaturan website dengan kunci asing", () => {
    expect(() => websiteSettingsUpdateSchema.parse({ domain: "example.com" })).toThrow();
  });

  it("menghitung kontras WCAG", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(contrastRatio(DEFAULT_THEME.colors.ink, DEFAULT_THEME.colors.surface)).toBeGreaterThanOrEqual(4.5);
  });
});
