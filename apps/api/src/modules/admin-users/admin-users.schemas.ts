import { z } from "zod";

export const adminCreateSchema = z
  .object({
    email: z.string().trim().email().max(254),
    name: z.string().trim().min(1).max(120),
    password: z.string().min(8).max(200),
  })
  .strict();

export const adminUpdateSchema = z
  .object({
    email: z.string().trim().email().max(254).optional(),
    name: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

export const adminStatusSchema = z.object({ status: z.enum(["active", "disabled"]) }).strict();
