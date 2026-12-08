import { z } from "zod";

const boolFlag = (fallback: boolean) =>
  z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? fallback : v === "true"));

const serverEnvironment = z.object({
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash"),
  GEMINI_LIVE_MODEL: z.string().min(1).default("models/gemini-4-live"),
  APINEX_ENABLED: boolFlag(false),
  APINEX_API_KEY: z.string().min(1).optional(),
  APINEX_BASE_URL: z.string().url().default("https://api.apinex.bond/v1"),
  APINEX_MODEL: z.string().min(1).default("free/gemini-3.8-flash"),
  AI_PRIMARY_PROVIDER: z.enum(["gemini", "apinex"]).default("gemini"),
  AI_FALLBACK_PROVIDER: z.enum(["gemini", "apinex", "none"]).default("none"),
  AI_ALLOW_PAID_MODELS: boolFlag(false),
  APP_ORIGIN: z.string().url().default("http://127.0.0.1:3001"),
});

const publicEnvironment = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
});

export type ServerEnvironment = z.infer<typeof serverEnvironment>;

export function readServerEnvironment(): ServerEnvironment {
  return serverEnvironment.parse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || undefined,
    GEMINI_MODEL: process.env.GEMINI_MODEL || undefined,
    GEMINI_LIVE_MODEL: process.env.GEMINI_LIVE_MODEL || undefined,
    APINEX_ENABLED: process.env.APINEX_ENABLED || undefined,
    APINEX_API_KEY: process.env.APINEX_API_KEY || undefined,
    APINEX_BASE_URL: process.env.APINEX_BASE_URL || undefined,
    APINEX_MODEL: process.env.APINEX_MODEL || undefined,
    AI_PRIMARY_PROVIDER: process.env.AI_PRIMARY_PROVIDER || undefined,
    AI_FALLBACK_PROVIDER: process.env.AI_FALLBACK_PROVIDER || undefined,
    AI_ALLOW_PAID_MODELS: process.env.AI_ALLOW_PAID_MODELS || undefined,
    APP_ORIGIN: process.env.APP_ORIGIN || undefined,
  });
}

export function readPublicEnvironment() {
  return publicEnvironment.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined,
  });
}
