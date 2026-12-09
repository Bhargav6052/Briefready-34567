import { expect, it } from "vitest";
import { geminiResponseError } from "./gemini";

const quotaFailure = (quotaId: string, retryDelay: string) =>
  Response.json(
    {
      error: {
        message: "Private provider diagnostic",
        details: [
          {
            "@type": "type.googleapis.com/google.rpc.QuotaFailure",
            violations: [{ quotaId }],
          },
          {
            "@type": "type.googleapis.com/google.rpc.RetryInfo",
            retryDelay,
          },
        ],
      },
    },
    { status: 429 },
  );

it("keeps daily quota denials out of the retry loop", async () => {
  const error = await geminiResponseError(
    quotaFailure("GenerateRequestsPerDayPerProjectPerModel-FreeTier", "547s"),
  );
  expect(error).toMatchObject({
    code: "QUOTA_EXHAUSTED",
    retryable: false,
    retryAfterMs: 547_000,
  });
  expect(error.message).toContain("daily request limit");
  expect(error.message).not.toContain("Private provider diagnostic");
});

it.each([
  ["GenerateContentInputTokensPerModelPerMinute-FreeTier", "token limit"],
  ["GenerateRequestsPerMinutePerProjectPerModel-FreeTier", "this minute"],
])(
  "distinguishes short-lived quota signals from daily quota",
  async (id, text) => {
    const error = await geminiResponseError(quotaFailure(id, "1.2s"));
    expect(error).toMatchObject({ retryable: true, retryAfterMs: 1200 });
    expect(error.message).toContain(text);
  },
);

it("uses retry headers for capacity errors and treats unknown limits conservatively", async () => {
  const error = await geminiResponseError(
    new Response("", { status: 503, headers: { "Retry-After": "2" } }),
  );
  expect(error).toMatchObject({
    status: 503,
    retryable: true,
    retryAfterMs: 2000,
  });
  expect(
    await geminiResponseError(new Response("", { status: 429 })),
  ).toMatchObject({ retryable: false, retryAfterMs: 15_000 });
});
