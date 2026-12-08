import { afterEach, expect, it, vi } from "vitest";
import { POST } from "../app/api/v1/[op]/route";
const host = "http://127.0.0.1:3001";
afterEach(() => vi.unstubAllEnvs());
function post(
  body: string,
  origin = host,
  type = "application/json",
  token = "Bearer " + crypto.randomUUID(),
) {
  vi.stubEnv("APP_ORIGIN", host);
  return POST(
    new Request(host + "/api/v1/account", {
      method: "POST",
      headers: { origin, authorization: token, "content-type": type },
      body,
    }),
    { params: Promise.resolve({ op: "account" }) },
  );
}
it("denies malformed authorization", async () =>
  expect(
    (await post("{}", host, "application/json", "Basic invalid")).status,
  ).toBe(401));
it("denies untrusted origins", async () =>
  expect((await post("{}", "https://example.org")).status).toBe(403));
it("rejects non JSON", async () =>
  expect((await post("{}", host, "text/plain")).status).toBe(415));
it.each(["{", '{"uid":"forged"}', " ".repeat(900001) + "{}"])(
  "rejects malformed, extra or excessive input",
  async (body) => expect((await post(body)).status).toBe(400),
);
it("fails closed without configuration and prevents caching", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  const r = await post("{}");
  expect(r.status).toBe(503);
  expect(r.headers.get("cache-control")).toContain("no-store");
});

it("fails closed on an unreachable identity endpoint", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:1");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const r = await post("{}");
    expect(r.status).toBe(503);
    expect(await r.text()).not.toContain("fetch");
  } finally {
    log.mockRestore();
  }
}, 15000);
