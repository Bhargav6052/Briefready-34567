import { expect, it, vi } from "vitest";
import { readBoundedBody } from "./request";
import { POST as analyze } from "../../app/api/analyze/route";
import { POST as examples } from "../../app/api/analyze/examples/route";

function request(body: object, id?: string) {
  const origin = process.env.APP_ORIGIN || "http://127.0.0.1:3001";
  return new Request(origin, {
    method: "POST",
    headers: {
      origin,
      "Content-Type": "application/json",
      ...(id ? { "BriefReady-Request-ID": id } : {}),
    },
    body: JSON.stringify(body),
  });
}
it("bounds a streamed body independently of declared length", async () => {
  await expect(
    readBoundedBody(request({ text: "x".repeat(30000) }), 24000),
  ).rejects.toThrow("Payload too large");
});
it("rejects credential-shaped project memory before analysis", async () => {
  const credential = "sb_" + "secret_" + "a".repeat(32);
  const response = await analyze(
    request({
      consent: true,
      sources: ["Build a shop"],
      questions: [],
      answeredQuestions: [{ text: "How?", answer: credential }],
    }),
  );
  expect(response.status).toBe(400);
  expect(await response.text()).not.toContain(credential);
});
it("rejects credential-shaped example questions before provider routing", async () => {
  const response = await examples(
    request({ consent: true, question: "AQ." + "a".repeat(45) }),
  );
  expect(response.status).toBe(400);
});

it("blocks duplicate in-flight analysis and honors Gemini's daily cooldown", async () => {
  const upstream = vi.fn<typeof fetch>();
  let finish!: (response: Response) => void;
  upstream.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("GEMINI_API_KEY", "unit-test-fixture");
  vi.stubEnv("AI_PRIMARY_PROVIDER", "gemini");
  vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash");
  vi.stubEnv("AI_FALLBACK_PROVIDER", "none");
  const input = {
    consent: true,
    sources: ["Publish the bakery menu."],
    questions: [],
  };
  try {
    const id = crypto.randomUUID();
    const first = analyze(request(input, id));
    await vi.waitFor(() => expect(upstream).toHaveBeenCalledTimes(1));
    expect((await analyze(request(input, id))).status).toBe(409);
    finish(
      Response.json(
        {
          error: {
            details: [
              {
                "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                violations: [
                  {
                    quotaId:
                      "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
                  },
                ],
              },
              {
                "@type": "type.googleapis.com/google.rpc.RetryInfo",
                retryDelay: "500s",
              },
            ],
          },
        },
        { status: 429 },
      ),
    );
    for (const result of [await first, await analyze(request(input))]) {
      expect(result.status).toBe(429);
      expect(Number(result.headers.get("Retry-After"))).toBeGreaterThan(0);
      expect((await result.json()).error).toContain("daily request limit");
    }
    expect(upstream).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
