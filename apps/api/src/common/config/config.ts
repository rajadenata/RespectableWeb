import { z } from "zod";
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

const env = process.env;

export const Config = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.string().default("development"),
  JWT_ACCESS_SECRET: z.string().min(1, "JWT_ACCESS_SECRET is required"),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("7d"),
  JWT_REFRESH_FAMILY_TTL: z.string().default("30d"),
  CORS_ORIGINS: z.string().default(""),
  TRUST_PROXY: z.string().default("false"),
  LOG_LEVEL: z.string().default("info"),
  SEED_SUPERUSER_EMAIL: z.string().default(""),
  SEED_SUPERUSER_PASSWORD: z.string().default(""),
  SEED_ADMIN_EMAIL: z.string().default(""),
  SEED_ADMIN_PASSWORD: z.string().default(""),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  S3_PUBLIC_BASE_URL: z.string().default(""),
  PUBLIC_API_URL: z.string().default("http://localhost:4000"),
  PUBLIC_DEFAULT_SLUG: z.string().default("respectable"),
  STORAGE_DRIVER: z.enum(["local"]).default("local"),
  STORAGE_LOCAL_DIR: z.string().default("storage/media"),
  MEDIA_MAX_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
  MEDIA_MAX_DIMENSION: z.coerce.number().int().positive().default(6000),
});

const parsed = Config.safeParse(env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`);
}

export type ApiConfig = z.infer<typeof Config>;
export const apiConfig: ApiConfig = parsed.data;
