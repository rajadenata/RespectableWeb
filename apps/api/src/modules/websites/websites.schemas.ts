import { z } from "zod";

export const websiteCreateSchema = z.object({
  slug: z.string().min(1).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan dash"),
  name: z.string().min(1).max(255).trim(),
});

export const websiteUpdateSchema = z.object({
  slug: websiteCreateSchema.shape.slug.optional(),
  name: websiteCreateSchema.shape.name.optional(),
});

export const websiteStatusSchema = z.object({
  status: z.enum(["draft", "active", "inactive", "archived"]),
});

export type WebsiteStatus = z.infer<typeof websiteStatusSchema>;
