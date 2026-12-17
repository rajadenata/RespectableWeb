import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung");

export const contentStatusSchema = z.enum(["draft", "published", "archived"]);

const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => (value.startsWith("/") && !value.startsWith("//")) || /^https?:\/\/[^\s]+$/i.test(value),
    "URL harus path relatif atau http/https",
  );

export const socialLinkInputSchema = z
  .object({ platform: z.string().trim().min(1).max(40), label: z.string().trim().min(1).max(80), url: optionalUrl })
  .strict();

export const newsInputSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    slug: slugSchema.optional(),
    excerpt: z.string().trim().max(500).optional(),
    bodyHtml: z.string().max(100_000).optional(),
    category: z.string().trim().max(80).optional(),
    coverMediaId: z.string().uuid().nullable().optional(),
  })
  .strict();

export const newsUpdateSchema = newsInputSchema.partial().strict();

export const activityInputSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    slug: slugSchema.optional(),
    summary: z.string().trim().max(500).optional(),
    descriptionHtml: z.string().max(100_000).optional(),
    location: z.string().trim().max(200).optional(),
    startAt: z.coerce.date(),
    endAt: z.coerce.date().nullable().optional(),
    coverMediaId: z.string().uuid().nullable().optional(),
  })
  .strict()
  .refine((value) => !value.endAt || value.endAt >= value.startAt, {
    message: "Waktu selesai tidak boleh sebelum waktu mulai",
    path: ["endAt"],
  });

export const activityUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    slug: slugSchema.optional(),
    summary: z.string().trim().max(500).optional(),
    descriptionHtml: z.string().max(100_000).optional(),
    location: z.string().trim().max(200).optional(),
    startAt: z.coerce.date().optional(),
    endAt: z.coerce.date().nullable().optional(),
    coverMediaId: z.string().uuid().nullable().optional(),
  })
  .strict();

export const galleryInputSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    slug: slugSchema.optional(),
    description: z.string().trim().max(1_000).optional(),
    coverMediaId: z.string().uuid().nullable().optional(),
  })
  .strict();

export const galleryUpdateSchema = galleryInputSchema.partial().strict();

export const galleryItemInputSchema = z
  .object({
    mediaId: z.string().uuid(),
    caption: z.string().trim().max(300).optional(),
    altText: z.string().trim().min(1).max(300),
  })
  .strict();

export const galleryItemUpdateSchema = galleryItemInputSchema.partial().strict();

export const orderSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).strict();

export const branchInputSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    slug: slugSchema.optional(),
    region: z.string().trim().max(120).optional(),
    descriptionHtml: z.string().max(100_000).optional(),
    imageMediaId: z.string().uuid().nullable().optional(),
    address: z.string().trim().max(500).optional(),
    contact: z
      .object({
        email: z.string().trim().email().max(254).optional(),
        phone: z.string().trim().max(40).optional(),
        whatsapp: z.string().trim().max(40).optional(),
        mapUrl: optionalUrl.optional(),
        socialLinks: z.array(socialLinkInputSchema).max(20).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const branchUpdateSchema = branchInputSchema.partial().strict();

export const leadershipInputSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    position: z.string().trim().min(1).max(160),
    group: z.enum(["pendiri", "pimpinan", "panuji"]).nullable().optional(),
    photoMediaId: z.string().uuid().nullable().optional(),
    bio: z.string().trim().max(2_000).optional(),
    quote: z.string().trim().max(1_000).optional(),
  })
  .strict();

export const leadershipUpdateSchema = leadershipInputSchema.partial().strict();

export const publishSchema = z.object({ publishedAt: z.coerce.date().optional() }).strict();

export const mediaAltSchema = z.object({ altText: z.string().trim().max(300).nullable() }).strict();

export const THEME_ALLOWED_FONTS = ["Poppins", "Amiri", "Inter", "Lora"] as const;
export const THEME_RADII = ["0rem", "0.375rem", "0.75rem", "1rem", "1.5rem"] as const;
export const THEME_CONTAINERS = ["1080px", "1200px", "1320px"] as const;

const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, "Warna harus hex 6 digit");

export const themeSchema = z
  .object({
    version: z.literal(1).optional(),
    colors: z
      .object({
        primary: hexColor,
        primaryDark: hexColor,
        primarySoft: hexColor,
        accent: hexColor,
        accentSoft: hexColor,
        surface: hexColor,
        ink: hexColor,
        muted: hexColor,
      })
      .strict(),
    typography: z
      .object({
        headingFont: z.enum(THEME_ALLOWED_FONTS),
        bodyFont: z.enum(THEME_ALLOWED_FONTS),
        quoteFont: z.enum(THEME_ALLOWED_FONTS),
        baseSize: z.number().int().min(14).max(20),
        scaleRatio: z.number().min(1.1).max(1.4),
      })
      .strict(),
    assets: z
      .object({ logoMediaId: z.string().uuid().nullable(), faviconMediaId: z.string().uuid().nullable() })
      .strict(),
    layout: z
      .object({
        radius: z.enum(THEME_RADII),
        heroVariant: z.enum(["curtains", "overlay", "split", "centered"]),
        container: z.enum(THEME_CONTAINERS),
      })
      .strict(),
  })
  .strict();

export const websiteSettingsUpdateSchema = z
  .object({
    tagline: z.string().trim().max(200).nullable().optional(),
    metaTitle: z.string().trim().max(200).nullable().optional(),
    metaDescription: z.string().trim().max(320).nullable().optional(),
    theme: themeSchema.optional(),
  })
  .strict();

export type Theme = z.infer<typeof themeSchema>;
export type WebsiteSettingsUpdate = z.infer<typeof websiteSettingsUpdateSchema>;
export type NewsInput = z.infer<typeof newsInputSchema>;
export type ActivityInput = z.infer<typeof activityInputSchema>;
export type GalleryInput = z.infer<typeof galleryInputSchema>;
export type BranchInput = z.infer<typeof branchInputSchema>;
export type LeadershipInput = z.infer<typeof leadershipInputSchema>;
