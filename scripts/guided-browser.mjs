import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chrome" });
const realAI = process.env.BR_GUIDED_LIVE === "yes";
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:3001",
    viewport: { width: 390, height: 850 },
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
      await page
        .getByRole("heading", { name: "Suggested brief", exact: true })
        .waitFor();
      console.log(
        "Submit to first genuine draft:",
        Math.round(performance.now() - submitAt),
        "ms; 1 consent selection and 1 create click after input",
      );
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
  await page
    .getByRole("heading", { name: "Optional launch colour?", exact: true })
    .waitFor({ timeout: 8000 })
    .catch(async () => {
      if (generated)
        assert.ok((await page.getByText(/more open questions/).count()) > 0);
      else throw Error("Manual question unavailable");
    });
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
  const pending = page.waitForEvent("download");
  await button("Export brief").click();
  const exported = await readFile(await (await pending).path(), "utf8");
  assert.ok(
    exported.includes("Guided catalogue QA") &&
      exported.includes("Optional launch colour?"),
  );
  await page.reload();
  await page
    .getByRole("heading", { name: "Review and agree", exact: true })
    .waitFor();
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
