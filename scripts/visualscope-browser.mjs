import assert from "node:assert/strict";
import { chromium } from "playwright";

const fixtures = [
  [
    "Website",
    "Sitemap",
    "A museum website needs an exhibitions index and opening hours.",
  ],
  [
    "E-commerce",
    "Wireframe",
    "A shoe store needs a product catalogue with size filters and product detail pages.",
  ],
  [
    "Mobile",
    "User journey",
    "A mobile appointment app needs reminders and a screen for rescheduling an appointment.",
  ],
  [
    "SaaS",
    "Client and developer flow",
    "A client portal needs to collect design feedback and show developers which requests are awaiting review.",
  ],
  [
    "Screen map",
    "Screen hierarchy",
    "A cinema booking app needs a film listing, showtime selection and an order summary.",
  ],
  [
    "Dependencies",
    "Feature dependency",
    "The analytics dashboard requires account login, an initial data import, and a completed background aggregation before showing metrics.",
  ],
];
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [name, kind, source] of fixtures.filter(
    ([name]) =>
      !process.env.BR_VISUAL_CASE || name === process.env.BR_VISUAL_CASE,
  )) {
    const page = await browser.newPage({
      baseURL: "http://127.0.0.1:3001",
      viewport: { width: name === "Mobile" ? 390 : 1280, height: 900 },
    });
    await page.goto("/new");
    await page.fill("[name=name]", name + " visual QA");
    await page.fill("[name=idea]", source);
    await page
      .getByRole("button", { name: "Create local project →", exact: true })
      .click();
    await page.waitForURL("**/workspace?**");
    const legacy = new URL(page.url());
    legacy.searchParams.set("view", "Requirements");
    await page.goto(legacy.href);
    await page.fill("[name=text]", source);
    await page.fill("[name=quote]", source);
    await page
      .getByRole("button", { name: "Add proposal", exact: true })
      .click();
    await page.getByRole("heading", { name: source, exact: true }).waitFor();
    await page.getByRole("button", { name: "Accepted", exact: true }).click();
    await page.getByText("Saved in this browser.", { exact: true }).waitFor();
    await page
      .getByRole("navigation", { name: "Project", exact: true })
      .getByRole("link", { name: "BriefBrain", exact: true })
      .click();
    const pane = page.locator(".visualscope");
    await pane.locator("summary").click();
    await pane
      .getByRole("combobox", { name: "Visual format", exact: true })
      .selectOption(kind);
    const ids = await pane
      .getByRole("listbox", { name: "Source requirements", exact: true })
      .selectOption({ label: source });
    if (
      kind === "Feature dependency" &&
      process.env.BR_VISUAL_RECORDED === "yes"
    ) {
      await pane
        .getByRole("button", { name: "Build from recorded links", exact: true })
        .click();
      await pane
        .getByRole("heading", {
          name: "Recorded feature dependencies",
          exact: true,
        })
        .waitFor();
      await pane
        .getByText(
          "No dependency links are recorded between these requirements.",
          { exact: true },
        )
        .waitFor();
      await page.close();
      console.log("Recorded dependency diagram and empty-link state passed");
      continue;
    }
    page.once("dialog", (dialog) => dialog.accept());
    const pending = page.waitForResponse(
      (r) => r.url().endsWith("/api/visualscope"),
      { timeout: 115000 },
    );
    await pane
      .getByRole("button", { name: "Generate visual proposal", exact: true })
      .click();
    const r = await pending;
    if (!r.ok()) console.error(name, (await r.json()).error);
    assert.equal(r.status(), 200, name + " generation HTTP " + r.status());
    const graph = await r.json();
    assert.ok(
      graph.nodes.length &&
        graph.nodes.every(
          (n) =>
            n.requirements.length &&
            n.requirements.every((id) => ids.includes(id)),
        ),
    );
    await pane
      .getByText("Visual proposal generated. Review before sharing.", {
        exact: true,
      })
      .waitFor();
    await pane
      .getByRole("textbox", { name: "Proposal title", exact: true })
      .fill(name + " draft visual");
    await pane
      .getByRole("heading", { name: name + " draft visual", exact: true })
      .waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (name === "E-commerce")
      await pane.screenshot({ path: "docs/qa-visualscope.png" });
    await page.close();
    console.log(name + " · " + kind + " passed");
  }
} finally {
  await browser.close();
}
