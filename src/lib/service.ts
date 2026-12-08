import { repository } from "./repository";
import { response } from "./contracts";
const failure = (status: number, error: string) => ({
  status,
  data: { error },
});
export async function execute(
  op: string,
  b: Record<string, unknown>,
  token: string,
  signal: AbortSignal,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key?.startsWith("sb_publishable_"))
    return failure(503, "Account service is not configured.");
  try {
    const db = repository(url, key, token, signal);
    const {
      data: { user },
      error: authError,
    } = await db.verify();
    if (authError && (!authError.status || authError.status >= 500))
      throw Error();
    if (authError || !user?.email_confirmed_at)
      return failure(401, "Verify your email or sign in again.");
    const { data, error } = await db.execute(op, b);
    if (error) {
      if (error.message === "denied")
        return failure(403, "Access denied or invitation expired.");
      if (error.message === "conflict" || error.code === "23505")
        return failure(
          409,
          "Already recorded or changed elsewhere. Reload before retrying.",
        );
      if (error.code === "P0001" || /^2[23]/.test(error.code))
        return failure(
          422,
          "Change rejected. Check evidence, permissions and immutable history.",
        );
      throw Error();
    }
    return { status: 200, data: response(op).parse(data) };
  } catch {
    console.warn("BriefReady operation unavailable", {
      op,
      timeout: signal.aborted,
    });
    return failure(503, "Could not verify the result. Reload before retrying.");
  }
}
