import { expect, it } from "vitest";
import { readBoundedBody } from "./request";
import { POST as analyze } from "../../app/api/analyze/route";
import { POST as examples } from "../../app/api/analyze/examples/route";

function request(body: object) {
  const origin = process.env.APP_ORIGIN || "http://127.0.0.1:3001";
  return new Request(origin, {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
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
