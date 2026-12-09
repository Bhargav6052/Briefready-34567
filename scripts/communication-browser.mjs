import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:3001" });
  await page.goto("/new");
  await page.fill("[name=name]", "Communication QA");
  await page.fill("[name=idea]", "A bookstore wants catalogue search.");
  await page.getByRole("button", { name: "Create local project →" }).click();
  const section = page
    .locator("details")
    .filter({
      has: page.locator("summary", { hasText: /^Communication Bridge$/ }),
    });
  await section.locator("summary").click();
  for (const [mode, source] of [
    [
      "client",
      "Synthetic: debounce catalogue searches by 300 milliseconds and keep checkout out of scope.",
    ],
    [
      "developer",
      "Synthetic feedback: make looking for books feel faster and less confusing.",
    ],
  ]) {
    await section
      .getByRole("combobox", { name: "Output", exact: true })
      .selectOption(mode);
    await section
      .getByRole("textbox", { name: "Source text", exact: true })
      .fill(source);
    page.once("dialog", (d) => d.accept());
    const response = page.waitForResponse(
      (r) => r.url().endsWith("/api/communication"),
      { timeout: 56000 },
    );
    await section
      .getByRole("button", { name: "Generate reviewable draft", exact: true })
      .click();
    const result = await response;
    assert.equal(result.status(), 200);
    const data = await result.json();
    assert.ok(data.draft.trim());
    if (mode === "developer") assert.ok(data.questions.length);
    await section
      .getByRole("textbox", { name: "Draft", exact: true })
      .waitFor();
    await section
      .getByRole("textbox", { name: "Draft", exact: true })
      .fill(data.draft + " Reviewed by QA.");
    console.log("Communication Bridge " + mode + " direction passed");
  }
} finally {
  await browser.close();
}
