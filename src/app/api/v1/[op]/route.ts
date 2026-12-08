import { command } from "../../../../lib/contracts";
import { execute } from "../../../../lib/service";
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (status: number, error: string) => json({ error }, status);
async function read(req: Request, signal: AbortSignal) {
  const reader = req.body?.getReader();
  if (!reader) throw Error();
  const abort = () => void reader.cancel();
  signal.addEventListener("abort", abort);
  try {
    let size = 0,
      s = "";
    const decoder = new TextDecoder("utf-8", { fatal: true });
    while (true) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      size += value.length;
      if (size > 900000) {
        await reader.cancel();
        throw Error();
      }
      s += decoder.decode(value, { stream: true });
    }
    return JSON.parse(s + decoder.decode());
  } finally {
    signal.removeEventListener("abort", abort);
  }
}
export async function POST(
  req: Request,
  { params }: { params: Promise<{ op: string }> },
) {
  const { op } = await params,
    signal = AbortSignal.timeout(12000);
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([\w.-]{20,8192})$/)?.[1];
  if (!token) return fail(401, "Sign in again.");
  if (
    req.headers.get("origin") !==
    (process.env.APP_ORIGIN || new URL(req.url).origin)
  )
    return fail(403, "Origin denied.");
  if (req.headers.get("content-type") !== "application/json")
    return fail(415, "Expected JSON.");
  let b;
  try {
    b = command(op, await read(req, signal));
  } catch {
    return fail(
      400,
      "Invalid or oversized request. Check evidence, duplicate questions and document limits.",
    );
  }
  const result = await execute(op, b, token, signal);
  return json(result.data, result.status);
}
