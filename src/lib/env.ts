import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().optional(),
  AUTH_SECRET: z.string().min(16).optional(),
  AUTH_TRUST_HOST: z.enum(["true", "false"]).optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  AI_PROVIDER: z.enum(["openai", "anthropic"]).default("openai"),
  GCP_PROJECT_ID: z.string().optional(),
  GCS_MEDIA_BUCKET: z.string().optional(),
  NEWS_API_KEY: z.string().optional(),
  GNEWS_API_KEY: z.string().optional(),
  INGESTION_CRON_SECRET: z.string().optional(),
  NEXT_PUBLIC_ADSENSE_CLIENT: z.string().optional(),
});

export const env = envSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  AI_PROVIDER: process.env.AI_PROVIDER,
  GCP_PROJECT_ID: process.env.GCP_PROJECT_ID,
  GCS_MEDIA_BUCKET: process.env.GCS_MEDIA_BUCKET,
  NEWS_API_KEY: process.env.NEWS_API_KEY,
  GNEWS_API_KEY: process.env.GNEWS_API_KEY,
  INGESTION_CRON_SECRET: process.env.INGESTION_CRON_SECRET,
  NEXT_PUBLIC_ADSENSE_CLIENT: process.env.NEXT_PUBLIC_ADSENSE_CLIENT,
});

export function requireSecret(name: keyof typeof env): string {
  const value = env[name];
  if (typeof value !== "string" || !value) {
    throw new Error(`${name} is required for this operation`);
  }
  return value;
}
