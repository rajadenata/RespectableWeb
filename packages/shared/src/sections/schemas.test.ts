import { describe, expect, it } from "vitest";
import {
  SECTION_SCHEMAS,
  contactSectionSchema,
  footerSectionSchema,
  heroSectionSchema,
  statisticsSectionSchema,
} from "./schemas";

describe("section schemas", () => {
  it("mendaftarkan seluruh section tetap", () => {
    expect(Object.keys(SECTION_SCHEMAS).sort()).toEqual(
      [
        "about",
        "activities",
        "branches",
        "contact",
        "footer",
        "gallery",
        "hero",
        "leadership",
        "news",
        "statistics",
        "vision_mission",
      ].sort(),
    );
  });

  it("menerima hero minimal dengan heading", () => {
    expect(heroSectionSchema.parse({ heading: "Respectable Generation" })).toMatchObject({
      heading: "Respectable Generation",
    });
  });

  it("menolak kunci yang tidak dikenal", () => {
    expect(() => heroSectionSchema.parse({ heading: "Halo", tidakDikenal: true })).toThrow();
  });

  it("mewajibkan heading hero", () => {
    expect(() => heroSectionSchema.parse({ subheading: "Tanpa judul" })).toThrow();
  });

  it("mewajibkan email atau telepon pada kontak", () => {
    expect(() => contactSectionSchema.parse({ address: "Jl. Contoh" })).toThrow();
    expect(contactSectionSchema.parse({ phone: "+62 812" })).toMatchObject({ phone: "+62 812" });
  });

  it("menolak URL peta selain Google Maps embed", () => {
    expect(() => contactSectionSchema.parse({ email: "a@b.co", mapEmbedUrl: "https://evil.example/map" })).toThrow();
  });

  it("membatasi statistik maksimal 12 item", () => {
    const items = Array.from({ length: 13 }, (_, index) => ({ label: `Label ${index}`, value: String(index) }));
    expect(() => statisticsSectionSchema.parse({ heading: "Statistik", items })).toThrow();
  });

  it("mewajibkan copyright footer", () => {
    expect(() => footerSectionSchema.parse({})).toThrow();
    expect(footerSectionSchema.parse({ copyright: "© 2026" })).toMatchObject({ copyright: "© 2026" });
  });
});
