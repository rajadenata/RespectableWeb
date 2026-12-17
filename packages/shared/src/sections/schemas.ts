import { z } from "zod";

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const mediaId = z.string().uuid().nullable().optional();

const relativeOrAbsoluteUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) =>
      (value.startsWith("/") && !value.startsWith("//")) ||
      /^https?:\/\/[^\s]+$/i.test(value),
    "URL harus path relatif atau http/https",
  );

const socialLinkSchema = z
  .object({
    platform: trimmed(1, 40),
    label: trimmed(1, 80),
    url: relativeOrAbsoluteUrl,
  })
  .strict();

export const heroSectionSchema = z
  .object({
    heading: trimmed(1, 160),
    arabicHeadline: optionalText(200),
    kicker: optionalText(160),
    greeting: optionalText(160),
    subheading: optionalText(240),
    motto: optionalText(160),
    quote: optionalText(500),
    backgroundMediaId: mediaId,
    logoMediaId: mediaId,
    ctaLabel: optionalText(60),
    ctaUrl: relativeOrAbsoluteUrl.optional(),
    secondaryCtaLabel: optionalText(60),
    secondaryCtaUrl: relativeOrAbsoluteUrl.optional(),
  })
  .strict();

export const aboutSectionSchema = z
  .object({
    heading: trimmed(1, 160),
    arabicHeadline: optionalText(200),
    summaryHtml: z.string().max(10_000).optional(),
    descriptionHtml: z.string().max(50_000),
    historyHtml: z.string().max(50_000).optional(),
    values: z
      .array(
        z
          .object({
            title: trimmed(1, 80),
            description: z.string().trim().max(500),
          })
          .strict(),
      )
      .max(20)
      .optional(),
  })
  .strict();

export const leaderQuoteSchema = z
  .object({
    name: trimmed(1, 120),
    role: trimmed(1, 120),
    text: z.string().trim().max(2_000),
  })
  .strict();

export const visionMissionSectionSchema = z
  .object({
    heading: trimmed(1, 160),
    vision: z.string().max(20_000),
    missions: z.array(trimmed(1, 500)).min(1).max(20),
    quote: z.string().max(2_000).optional(),
  })
  .strict();

const headingIntroSchema = z
  .object({
    heading: trimmed(1, 160),
    intro: optionalText(500),
  })
  .strict();

export const leadershipSectionSchema = headingIntroSchema;
export const gallerySectionSchema = headingIntroSchema;
export const activitiesSectionSchema = headingIntroSchema;
export const newsSectionSchema = headingIntroSchema;
export const branchesSectionSchema = headingIntroSchema;

export const statisticsSectionSchema = z
  .object({
    heading: trimmed(1, 160),
    intro: optionalText(500),
    items: z
      .array(
        z
          .object({
            label: trimmed(1, 80),
            value: trimmed(1, 20),
            suffix: optionalText(10),
            sortOrder: z.number().int().min(0).max(9999).optional(),
          })
          .strict(),
      )
      .max(12)
      .optional(),
    quotes: z.array(leaderQuoteSchema).max(6).optional(),
    videoUrl: z
      .string()
      .trim()
      .max(2048)
      .refine(
        (value) => /^https?:\/\/(www\.)?(youtube\.com\/(watch\?v=|embed\/)|youtu\.be\/)[^\s]+/i.test(value),
        "URL harus berupa tautan YouTube",
      )
      .optional(),
  })
  .strict();

export const contactSectionSchema = z
  .object({
    email: z.string().trim().email().max(254).optional(),
    phone: optionalText(40),
    whatsapp: optionalText(40),
    address: optionalText(500),
    mapEmbedUrl: z
      .string()
      .trim()
      .max(2048)
      .refine(
        (value) => /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/i.test(value),
        "Hanya URL embed Google Maps yang diizinkan",
      )
      .optional(),
    coordinates: z
      .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
      .strict()
      .optional(),
    socialLinks: z.array(socialLinkSchema).max(20).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.email || value.phone), {
    message: "Email atau telepon wajib diisi",
    path: ["email"],
  });

export const footerSectionSchema = z
  .object({
    siteName: z.string().trim().max(160).nullable().optional(),
    motto: z.string().trim().max(160).nullable().optional(),
    navLinks: z
      .array(
        z
          .object({
            label: trimmed(1, 60),
            url: relativeOrAbsoluteUrl,
            children: z
              .array(z.object({ label: trimmed(1, 60), url: relativeOrAbsoluteUrl }).strict())
              .max(12)
              .optional(),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    contactSummary: z.string().trim().max(500).nullable().optional(),
    copyright: trimmed(1, 200),
  })
  .strict();

export const SECTION_SCHEMAS = {
  hero: heroSectionSchema,
  about: aboutSectionSchema,
  vision_mission: visionMissionSectionSchema,
  leadership: leadershipSectionSchema,
  statistics: statisticsSectionSchema,
  gallery: gallerySectionSchema,
  activities: activitiesSectionSchema,
  news: newsSectionSchema,
  branches: branchesSectionSchema,
  contact: contactSectionSchema,
  footer: footerSectionSchema,
} as const;

export type SectionData<K extends keyof typeof SECTION_SCHEMAS> = z.infer<(typeof SECTION_SCHEMAS)[K]>;
export type AnySectionData = { [K in keyof typeof SECTION_SCHEMAS]: SectionData<K> }[keyof typeof SECTION_SCHEMAS];
