import type { Theme } from "./schemas";

export const DEFAULT_THEME: Theme = {
  version: 1,
  colors: {
    primary: "#7a1f27",
    primaryDark: "#4a1216",
    primarySoft: "#9c2f3a",
    accent: "#c5a059",
    accentSoft: "#e3c483",
    surface: "#faf7f0",
    ink: "#16211d",
    muted: "#5b6b66",
  },
  typography: {
    headingFont: "Poppins",
    bodyFont: "Poppins",
    quoteFont: "Amiri",
    baseSize: 16,
    scaleRatio: 1.25,
  },
  assets: { logoMediaId: null, faviconMediaId: null },
  layout: { radius: "0.75rem", heroVariant: "curtains", container: "1200px" },
};

export const SECTION_DEFAULT_DATA = {
  hero: {
    heading: "",
    arabicHeadline: "",
    kicker: "",
    greeting: "",
    subheading: "",
    motto: "",
    quote: "",
    backgroundMediaId: null,
    logoMediaId: null,
    ctaLabel: "",
    ctaUrl: "",
    secondaryCtaLabel: "",
    secondaryCtaUrl: "",
  },
  about: { heading: "", arabicHeadline: "", summaryHtml: "", descriptionHtml: "", historyHtml: "", values: [] },
  vision_mission: { heading: "", vision: "", missions: [""], quote: "" },
  leadership: { heading: "", intro: "" },
  statistics: { heading: "", intro: "", items: [], quotes: [], videoUrl: "" },
  gallery: { heading: "", intro: "" },
  activities: { heading: "", intro: "" },
  news: { heading: "", intro: "" },
  branches: { heading: "", intro: "" },
  contact: { email: "", phone: "", whatsapp: "", address: "", mapEmbedUrl: "", socialLinks: [] },
  footer: { siteName: null, motto: null, navLinks: [], contactSummary: null, copyright: "" },
} as const;

export function contrastRatio(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const value = hex.replace("#", "");
    const channels = [0, 2, 4].map((index) => {
      const channel = parseInt(value.slice(index, index + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
