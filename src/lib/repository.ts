import { createClient } from "@supabase/supabase-js";
export function repository(
  url: string,
  key: string,
  token: string,
  signal: AbortSignal,
) {
  const db = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { Authorization: "Bearer " + token },
      fetch: (url, init) => fetch(url, { ...init, signal, cache: "no-store" }),
    },
  });
  return {
    verify: () => db.auth.getUser(token),
    execute: (op: string, b: Record<string, unknown>) =>
      db.rpc("br_command", { op, b }).abortSignal(signal),
  };
}
