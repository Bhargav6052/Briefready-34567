import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ baseURL: "http://127.0.0.1:3001" });
  await p.goto("/new");
  await p.waitForLoadState("networkidle");
  const source =
    "Build a searchable bookstore. Exclude checkout. It should feel fast.";
  await p.fill("[name=name]", "Bookstore discovery");
  await p.fill("[name=idea]", source);
  await p.click("form button");
  await p.waitForURL("**/workspace?**");
  const legacy = new URL(p.url());
  legacy.searchParams.set("view", "BriefBrain");
  await p.goto(legacy.href);
  p.once("dialog", (d) => d.accept());
  const response = p.waitForResponse((r) => r.url().endsWith("/api/analyze"), {
    timeout: 70000,
  });
  await p.getByText("Analyze with BriefBrain").click();
  const r = await response;
  assert.equal(r.status(), 200);
  const data = await r.json();
  assert.ok(data.requirements.length);
  assert.ok(data.requirements.every((x) => source.includes(x.quote)));
  await p.getByText("Append reviewed suggestions to draft").waitFor();
  await p.screenshot({ path: "docs/analysis.png", fullPage: true });
  await p.getByText("Append reviewed suggestions to draft").click();
  await p.getByText("Saved in this browser.").waitFor();
  await p.reload();
  await p
    .getByRole("heading", { name: data.requirements[0].text, exact: true })
    .first()
    .waitFor();
  console.log("Real guest analysis, exact evidence and reload passed");
} finally {
  await browser.close();
}
