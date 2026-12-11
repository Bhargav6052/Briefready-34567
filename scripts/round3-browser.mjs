import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";

const browser = await chromium.launch({
  channel: process.env.BR_BROWSER_CHANNEL === "bundled" ? undefined : "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const baseURL = process.env.BR_BASE_URL || "http://127.0.0.1:3001";
const normalize = (s) => s.replace(/\r\n/g, "\n");
await mkdir("test-results/round3", { recursive: true });
let debugPage;
try {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 850 },
    permissions: ["clipboard-read", "clipboard-write", "microphone"],
  });
  const page = await context.newPage();
  debugPage = page;
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name, scope = page) =>
    scope.getByRole("button", { name, exact: true });
  const requests = [];
  let responseMode = "valid";
  const source =
    "Build a searchable book catalogue. No checkout. Budget to be confirmed.";
  await page.route("**/api/analyze", async (route) => {
    const input = route.request().postDataJSON();
    requests.push(input);
    if (responseMode === "rate")
      return route.fulfill({
        status: 429,
        json: { error: "Quota reached. Keep editing manually." },
        headers: { "Retry-After": "1" },
      });
    if (responseMode === "failure")
      return route.fulfill({
        status: 503,
        json: { error: "Analysis unavailable. Keep editing manually." },
      });
    const followup = input.sources.length > 1;
    const data = {
      brief: "Draft catalogue. Budget and schedule: To be confirmed.",
      requirements: followup
        ? [
            {
              text: "Catalogue contains only children's books",
              category: "Scope",
              source: 1,
              quote: input.sources[1],
              kind: "Explicit",
            },
          ]
        : [
            {
              text: "Search book catalogue",
              category: "Features",
              source: 0,
              quote: "searchable book catalogue",
              kind: "Explicit",
            },
            {
              text: "Checkout excluded",
              category: "Exclusions",
              source: 0,
              quote: "No checkout.",
              kind: "Explicit",
            },
          ],
      missing: ["Budget and schedule"],
      recommendations: [],
      deliverables: ["Catalogue UI"],
      questions: followup
        ? []
        : [
            { text: "Which books should appear at launch?", priority: 1 },
            { text: "Any theme preference?", priority: 2 },
          ],
    };
    if (responseMode === "invalid")
      data.requirements[0].quote = "INVENTED QUOTATION";
    await route.fulfill({ json: data });
  });
  await page.goto("/new?mode=Developer");
  await page
    .getByRole("textbox", { name: "Project name", exact: true })
    .fill("Round 3 catalogue QA");
  await page
    .getByRole("textbox", { name: "What do you want to build?", exact: true })
    .fill(source);
  await button("Create local project →").click();
  await page.getByRole("navigation", { name: "Project stages" }).waitFor();
  assert.equal(
    requests.length,
    0,
    "No external analysis without an explicit action",
  );
  await button("Analyze request").click();
  await button("Add suggestions to draft").click();
  await page
    .getByRole("textbox", { name: "Your answer", exact: true })
    .fill("Only children's books.");
  await button("Save answer").click();
  await page
    .getByRole("heading", { name: "Any theme preference?", exact: true })
    .waitFor();
  await button("Analyze latest answers").click();
  await button("Add suggestions to draft").waitFor();
  assert.equal(
    requests[1].answeredQuestions[0].answer,
    "Only children's books.",
  );
  assert.deepEqual(
    requests[1].confirmedSummary,
    [],
    "Draft retention must not imply confirmation",
  );
  assert.ok(requests[1].unclearSummary.includes("Search book catalogue"));
  await page
    .getByRole("textbox", { name: "Your answer", exact: true })
    .fill("No theme preference.");
  await button("Save answer").click();
  await page
    .getByText("The request or its answers changed.", { exact: false })
    .waitFor();
  assert.equal(
    await button("Add suggestions to draft").isDisabled(),
    true,
    "Stale AI output cannot be imported",
  );
  await button("Analyze latest answers").click();
  await button("Add suggestions to draft").click();
  await button("Review and agree").click();
  await button("Keep clear suggestions in the draft").click();
  await page.getByText("Add a requirement manually", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "New requirement", exact: true })
    .fill("Search matches book titles");
  await page
    .getByRole("textbox", { name: "Exact quotation (optional)", exact: true })
    .fill("invented");
  await button("Add requirement").click();
  await page.getByText("Use an exact quotation", { exact: false }).waitFor();
  await page
    .getByRole("textbox", { name: "Exact quotation (optional)", exact: true })
    .fill("searchable book catalogue");
  await button("Add requirement").click();
  await page
    .getByRole("heading", { name: "Search matches book titles", exact: true })
    .waitFor();
  const item = page.locator("article").filter({
    has: page.getByRole("heading", {
      name: "Search matches book titles",
      exact: true,
    }),
  });
  await button("Edit wording", item).click();
  await item
    .getByRole("textbox", { name: "Requirement wording", exact: true })
    .fill("Search books by title");
  await item
    .getByRole("combobox", { name: "Requirement category", exact: true })
    .selectOption("Acceptance criteria");
  await button("Save requirement", item).click();
  await button("Keep clear suggestions in the draft").click();
  await page.getByText(/^Deliverables checklist/).click();
  await page
    .getByRole("textbox", { name: "Deliverable", exact: true })
    .fill("Review first release");
  await button("Add deliverable").click();
  await page
    .getByRole("checkbox", { name: "Review first release", exact: true })
    .click();
  await page
    .getByText("Deliverables checklist · 1 of 2 complete", { exact: true })
    .waitFor();
  await button("Copy brief").click();
  await page.getByText("Brief copied.", { exact: true }).waitFor();
  const copied = normalize(
    await page.evaluate(() => navigator.clipboard.readText()),
  );
  assert.ok(
    copied.includes("Search books by title") &&
      copied.includes("Client intent: pending") &&
      copied.includes("[x] Review first release"),
  );
  assert.ok(
    copied.includes("No checkout.") &&
      copied.includes("Only children's books."),
  );
  const downloaded = page.waitForEvent("download");
  await button("Export brief").click();
  assert.equal(
    normalize(await readFile(await (await downloaded).path(), "utf8")),
    copied,
  );
  const printable = page.waitForEvent("download");
  await button("Export printable document").click();
  const document = await readFile(await (await printable).path(), "utf8");
  assert.ok(
    document.includes("Search books by title") &&
      document.includes("default-src 'none'"),
  );
  console.log(
    "PASS guest Describe → Clarify → Review; adaptive request memory; stale AI guard; exact quotations; editing; checklist; copy and document exports (AI responses mocked)",
  );

  const visual = page.locator(".visualscope");
  await visual.locator("summary").first().click();
  const options = await visual
    .getByRole("listbox", { name: "Source requirements", exact: true })
    .locator("option")
    .allTextContents();
  assert.ok(
    !options.includes("Checkout excluded"),
    "Exclusions cannot generate visuals",
  );
  await visual
    .getByRole("listbox", { name: "Source requirements", exact: true })
    .selectOption({ label: "Search book catalogue" });
  await button("Build from confirmed requirements", visual).click();
  await visual
    .getByRole("heading", {
      name: "Wireframe · confirmed requirements outline",
      exact: true,
    })
    .waitFor();
  await visual
    .getByRole("textbox", { name: "Proposal title", exact: true })
    .fill("Catalogue layout proposal");
  const visualDownload = page.waitForEvent("download");
  await button("Export visual JSON", visual).click();
  const graph = JSON.parse(
    await readFile(await (await visualDownload).path(), "utf8"),
  );
  assert.equal(graph.graph.nodes[0].label, "Search book catalogue");
  assert.equal(graph.graph.edges.length, 0, "No inferred navigation");
  console.log(
    "PASS confirmed-requirement VisualScope outline, exclusion filtering, editing and JSON export; no provider request",
  );

  for (const [width, height] of [
    [390, 850],
    [820, 1080],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `No workspace overflow at ${width}px`,
    );
    await page.screenshot({
      path: `test-results/round3/workspace-${width}.png`,
      fullPage: true,
    });
  }
  console.log("PASS workspace layouts at 390, 820 and 1440px");
  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByText("Edit brief wording", { exact: true }).click();
  await second
    .getByRole("textbox", { name: "Brief overview", exact: true })
    .fill("Saved from a second tab");
  await button("Save overview", second).click();
  await second.getByText("Saved in this browser.", { exact: true }).waitFor();
  await page.bringToFront();
  await page
    .getByText("Newer changes are available.", { exact: false })
    .waitFor({ timeout: 20000 });
  assert.equal(await button("Keep clear suggestions in the draft").count(), 0);
  await button("Load latest changes").click();
  await page
    .getByText("Saved from a second tab", { exact: true })
    .first()
    .waitFor();
  assert.ok(
    (await page
      .getByRole("heading", { name: "Search books by title", exact: true })
      .count()) > 0,
  );
  await second.close();
  console.log(
    "PASS cross-tab change notification and explicit reload without overwriting newer data",
  );

  await button("Clarify").click();
  responseMode = "invalid";
  await button("Analyze latest answers").click();
  await page.getByText("Evidence mismatch", { exact: true }).waitFor();
  assert.equal(await button("Add suggestions to draft").count(), 0);
  responseMode = "rate";
  await button("Analyze latest answers").click();
  await page
    .getByText("Quota reached. Keep editing manually.", { exact: true })
    .waitFor();
  assert.equal(await button("Analyze latest answers").isDisabled(), true);
  await button("Analyze latest answers").waitFor({ state: "visible" });
  await page.waitForFunction(() =>
    [...document.querySelectorAll("button")].some(
      (b) => b.textContent === "Analyze latest answers" && !b.disabled,
    ),
  );
  responseMode = "failure";
  await button("Analyze latest answers").click();
  await page
    .getByText("Analysis unavailable. Keep editing manually.", { exact: true })
    .waitFor();
  await button("Review and agree").click();
  await button("Copy brief").click();
  await page.getByText("Brief copied.", { exact: true }).waitFor();
  console.log(
    "PASS malformed evidence, rate-limit cooldown and provider outage keep manual review/export available (simulated failures)",
  );

  await button("Clarify").click();
  await page.getByText("Speak instead of typing", { exact: true }).click();
  await page.route("**/api/voice", (route) =>
    route.fulfill({
      status: 503,
      json: { error: "Live voice is unavailable. Continue in text." },
    }),
  );
  page.once("dialog", (d) => d.accept());
  await button("Start voice conversation").click();
  await page
    .getByText(/(Live voice is unavailable|Voice unavailable)/)
    .first()
    .waitFor();
  await page
    .getByRole("textbox", {
      name: "Review and correct your transcript",
      exact: true,
    })
    .fill("తెలుగు పుస్తకాలు · தமிழ் புத்தகங்கள் · हिंदी किताबें");
  await button("Save reviewed transcript as source").click();
  await page.getByText("Saved in this browser.", { exact: true }).waitFor();
  await button("Review and agree").click();
  await button("Copy brief").click();
  await page.getByText("Brief copied.", { exact: true }).waitFor();
  const afterVoice = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(afterVoice.includes("తెలుగు పుస్తకాలు · தமிழ் புத்தகங்கள் · हिंदी किताबें"));
  assert.deepEqual(errors, []);
  console.log(
    "PASS voice outage → reviewed multilingual text fallback → explicit source import; no real speech or translation quality claim",
  );
} catch (error) {
  if (debugPage) {
    await debugPage.screenshot({
      path: "test-results/round3/failure.png",
      fullPage: true,
    });
    console.error((await debugPage.locator("main").innerText()).slice(-14000));
    console.error(
      await debugPage
        .locator("textarea[name=wording]")
        .evaluateAll((elements) =>
          elements.map((e) => ({
            html: e.outerHTML,
            labels: [...e.labels].map((l) => l.textContent),
            article: e.closest("article")?.querySelector("h4")?.textContent,
          })),
        ),
    );
  }
  throw error;
} finally {
  await browser.close();
}
