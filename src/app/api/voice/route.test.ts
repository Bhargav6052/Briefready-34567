import { afterEach, expect, it, vi } from "vitest";

const origin = "http://127.0.0.1:3001";
const input = { consent: true, language: "Tamil", context: "Which books?" };
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
async function post(body: object = input, requestOrigin = origin) {
  vi.stubEnv("APP_ORIGIN", origin);
  vi.resetModules();
  const { POST } = await import("./route");
  return POST(
    new Request(origin + "/api/voice", {
      method: "POST",
      headers: { origin: requestOrigin, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

it("denies cross-origin requests, absent consent and credential-bearing context before external calls", async () => {
  const upstream = vi.fn();
  vi.stubGlobal("fetch", upstream);
  expect((await post(input, "https://example.org")).status).toBe(403);
  expect((await post({ ...input, consent: false })).status).toBe(400);
  const credential = "sb_" + "secret_" + "a".repeat(32);
  const response = await post({ ...input, context: credential });
  expect(response.status).toBe(400);
  expect(await response.text()).not.toContain(credential);
  expect(upstream).not.toHaveBeenCalled();
});

it("fails closed without voice configuration and never returns a provider key", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  const upstream = vi.fn();
  vi.stubGlobal("fetch", upstream);
  const response = await post();
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(upstream).not.toHaveBeenCalled();
});

it.each(["English", "Hindi", "Telugu", "Tamil"])(
  "binds %s, reviewed context and one-use short expiry into an ephemeral session",
  async (language) => {
    vi.stubEnv("GEMINI_API_KEY", "unit-test-provider-key");
    vi.stubEnv("GEMINI_LIVE_MODEL", "models/gemini-4-live");
    const upstream = vi
      .fn()
      .mockResolvedValue(Response.json({ name: "ephemeral-unit-fixture" }));
    vi.stubGlobal("fetch", upstream);
    const before = Date.now(),
      response = await post({ ...input, language });
    expect(response.status).toBe(200);
    const issued = JSON.parse(upstream.mock.calls[0][1].body);
    expect(issued.uses).toBe(1);
    expect(Date.parse(issued.expireTime) - before).toBeLessThanOrEqual(301000);
    expect(
      issued.bidiGenerateContentSetup.systemInstruction.parts[0].text,
    ).toContain(language);
    expect(issued.bidiGenerateContentSetup.inputAudioTranscription).toEqual({});
    const result = await response.text();
    expect(result).toContain("ephemeral-unit-fixture");
    expect(result).not.toContain("unit-test-provider-key");
  },
);

it.each([429, 503])(
  "returns a text-recovery message for provider HTTP %s without leaking diagnostics",
  async (status) => {
    vi.stubEnv("GEMINI_API_KEY", "unit-test-provider-key");
    vi.stubEnv("GEMINI_LIVE_MODEL", "models/gemini-4-live");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("private provider diagnostic", { status }),
        ),
    );
    const response = await post();
    expect(response.status).toBe(status);
    const body = await response.text();
    expect(body).toContain("Continue in text");
    expect(body).not.toContain("private provider diagnostic");
  },
);

it("keeps network timeout recovery bounded to a safe error", async () => {
  vi.stubEnv("GEMINI_API_KEY", "unit-test-provider-key");
  vi.stubEnv("GEMINI_LIVE_MODEL", "models/gemini-4-live");
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValue(
        new DOMException("private network detail", "TimeoutError"),
      ),
  );
  const response = await post();
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private network detail");
});
