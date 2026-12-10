import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chrome" });
const realAI = process.env.BR_GUIDED_LIVE === "yes";
try {
  const page = await browser.newPage({
    baseURL: process.env.BR_BASE_URL || "http://127.0.0.1:3001",
    viewport: { width: 390, height: 850 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.name));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const timing = performance.now();
  await page.goto("/new?mode=Developer");
  await page
    .getByRole("textbox", { name: "Project name" })
    .fill("Guided catalogue QA");
  const source =
    process.env.BR_GUIDED_SOURCE ||
    "Create a searchable catalogue by book title. Checkout is excluded. Clarify which titles must appear in the first release.";
  await page
    .getByRole("textbox", { name: "What do you want to build?" })
    .fill(source);
  if (realAI)
    await page
      .getByLabel("Analyze this request with Google Gemini after saving")
      .check();
  const response = realAI
    ? page.waitForResponse((r) => r.url().endsWith("/api/analyze"), {
        timeout: 125000,
      })
    : null;
  const submitAt = performance.now();
  await button("Create local project →").click();
  await page.getByRole("navigation", { name: "Project stages" }).waitFor();
  assert.equal(
    await page
      .getByRole("navigation", { name: "Project stages" })
      .getByRole("button")
      .count(),
    3,
  );
  let generated = false;
  if (response) {
    const r = await response;
    if (r.status() === 429 && process.env.BR_GUIDED_ALLOW_LIMIT === "yes") {
      const error = await r.json();
      await page.getByText(error.error, { exact: true }).waitFor();
      assert.ok(Number(r.headers()["retry-after"]) > 0);
      assert.equal(await button("Analyze request").isDisabled(), true);
      await button("Clarify").click();
      console.log(
        "Genuine Gemini quota denial shown; manual workflow still available",
      );
    } else {
      assert.equal(r.status(), 200, "Gemini returned " + r.status());
      generated = true;
      const data = await r.json();
      assert.ok(
        data.requirements.length > 0 &&
          data.requirements.every((x) => source.includes(x.quote)),
      );
      assert.equal(data._meta.provider, "gemini");
      assert.ok(
        data.questions.length > 0 &&
          data.questions.every(
            (q, i, list) => i === 0 || list[i - 1].priority <= q.priority,
          ),
      );
      await page
        .getByRole("heading", { name: "Suggested brief", exact: true })
        .waitFor();
      console.log(
        "Submit to first genuine draft:",
        Math.round(performance.now() - submitAt),
        `ms from ${data._meta.model}; 1 consent selection and 1 create click after input`,
      );
      await page.screenshot({
        path: `docs/qa-guided-${process.env.BR_GUIDED_SOURCE ? "custom-" : ""}suggestions.png`,
        fullPage: true,
      });
      await button("Add suggestions to draft").click();
      await page.getByText("Saved in this browser.", { exact: true }).waitFor();
    }
  } else {
    assert.equal(
      await page
        .getByRole("heading", { name: "Describe the project", exact: true })
        .count(),
      1,
    );
    await button("Clarify").click();
  }
  await page.getByText("Add a clarification question", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Question", exact: true })
    .fill("Optional launch colour?");
  await button("Add question").click();
  await (
    generated
      ? page.getByText(/more open questions/)
      : page.getByRole("heading", {
          name: "Optional launch colour?",
          exact: true,
        })
  ).waitFor({ timeout: 8000 });
  if (!generated) {
    await button("Skip for now").click();
    await page
      .getByText(
        "No open questions. You can keep editing or review the brief.",
        { exact: true },
      )
      .waitFor();
  }
  await button("Review and agree").click();
  await page
    .getByRole("heading", { name: "Review and agree", exact: true })
    .waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  const addition = "The project lead reviews the first milestone on Friday.";
  await page.getByText("Edit brief wording", { exact: true }).click();
  const originalNotes = await page
    .getByRole("textbox", { name: "Brief overview" })
    .inputValue();
  await page
    .getByRole("textbox", { name: "Brief overview" })
    .fill([originalNotes, addition].filter(Boolean).join("\n\n"));
  await button("Save overview").click();
  await page.getByText(addition, { exact: !generated }).first().waitFor();
  await button("Copy brief").click();
  await page.getByText("Brief copied.", { exact: true }).waitFor();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(clipboard.includes(addition));
  const pending = page.waitForEvent("download");
  await button("Export brief").click();
  const exported = await readFile(await (await pending).path(), "utf8");
  assert.ok(
    exported.includes("Guided catalogue QA") &&
      exported.includes("Optional launch colour?") &&
      exported.replace(/\r\n/g, "\n") === clipboard.replace(/\r\n/g, "\n"),
  );
  await page.reload();
  await page
    .getByRole("heading", { name: "Review and agree", exact: true })
    .waitFor();
  await page.getByText(addition, { exact: !generated }).first().waitFor();
  if (generated)
    await page
      .getByRole("heading", { name: "Requirements to review", exact: true })
      .waitFor();
  assert.deepEqual(errors, []);
  await page.screenshot({
    path: generated ? "docs/qa-guided-review.png" : "docs/qa-guided-mobile.png",
    fullPage: true,
  });
  console.log(
    "Guided workspace creation, clarification, export and reload passed in",
    Math.round(performance.now() - timing),
    "ms",
  );
} finally {
  await browser.close();
}
