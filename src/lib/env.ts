import { z } from "zod";

const serverEnvironment = z.object({
  GEMINI_API_KEY: z.string().min(1).optional(),
  APP_ORIGIN: z.string().url().default("http://127.0.0.1:3001"),
});

const publicEnvironment = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
});

export function readServerEnvironment() {
  return serverEnvironment.parse(process.env);
}

export function readPublicEnvironment() {
  return publicEnvironment.parse(process.env);
}
