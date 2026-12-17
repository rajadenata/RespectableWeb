import { z } from "zod";

export const RETENTION_MIN_DAYS = 90;
export const RETENTION_CONFIRM = "HAPUS PERMANEN";

export const retentionPreviewQuerySchema = z
  .object({
    days: z.coerce.number().int().min(RETENTION_MIN_DAYS).max(3650).default(RETENTION_MIN_DAYS),
  })
  .strict();

export const retentionHardDeleteSchema = z
  .object({
    days: z.coerce.number().int().min(RETENTION_MIN_DAYS).max(3650).default(RETENTION_MIN_DAYS),
    confirm: z.literal(RETENTION_CONFIRM),
  })
  .strict();
