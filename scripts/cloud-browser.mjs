// Opt-in against a dedicated test environment and two independently verified test identities.
// Creates a QA project and leaves it for inspection. Never prints credentials or invitation URLs.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const env = process.env;
if (
  env.BR_TEST_ONLY !== "yes" ||
  ![
    "BR_TEST_EMAIL_A",
    "BR_TEST_PASSWORD_A",
    "BR_TEST_EMAIL_B",
    "BR_TEST_PASSWORD_B",
  ].every((k) => env[k]) ||
  env.BR_TEST_EMAIL_A === env.BR_TEST_EMAIL_B
)
  throw Error("Requires two separate test identities and BR_TEST_ONLY=yes");
const browser = await chromium.launch({ channel: "chrome" });
let stage = "sign in",
  errors = 0;
try {
  const login = async (key, width) => {
    const p = await browser.newPage({
      baseURL: "http://127.0.0.1:3001",
      viewport: { width, height: 900 },
    });
    p.on("pageerror", () => errors++);
    await p.goto("/sign-in");
    await p.fill("[name=email]", env["BR_TEST_EMAIL_" + key]);
    await p.fill("[name=password]", env["BR_TEST_PASSWORD_" + key]);
    await p.click("form button");
    await p.getByText("New cloud project").waitFor();
    return p;
  };
  const a = await login("A", 1280),
    b = await login("B", 390);
  stage = "create";
  const name = "QA " + crypto.randomUUID();
  await a.getByText("New cloud project").click();
  await a.fill("[name=name]", name);
  await a.fill("[name=idea]", "A blue shop");
  await a.click("form button");
  await a.getByRole("heading", { name }).waitFor();
  const legacy = new URL(a.url());
  legacy.searchParams.set("view", "Overview");
  await a.goto(legacy.href);
  const url = a.url();
  stage = "isolation";
  await b.goto(url);
  await b.getByText(/Access denied/).waitFor();
  assert.equal(await b.getByRole("heading", { name }).count(), 0);
  const tab = async (t) => {
    await a.locator(".desk nav").getByText(t, { exact: true }).click();
    await a.locator(".desk").waitFor();
  };
  stage = "evidence";
  await tab("Discovery");
  await a.fill("[name=q]", "Colour?");
  await a.getByRole("button", { name: "Add question", exact: true }).click();
  await a.fill("[name=answer]", "Blue");
  await a.getByText("Save answer").click();
  await a.getByText("Blue", { exact: true }).first().waitFor();
  await tab("Requirements");
  await a.fill("[name=text]", "Shop");
  await a.fill("[name=quote]", "blue shop");
  await a.click("form button");
  a.once("dialog", (d) => d.accept("Blue shop"));
  await a.getByText("Revise", { exact: true }).click();
  await a.getByRole("heading", { name: "Blue shop" }).waitFor();
  await a.getByText("Accepted", { exact: true }).click();
  await a.locator("button:disabled").filter({ hasText: "Accepted" }).waitFor();
  stage = "history";
  await tab("Brief");
  await a.fill("[name=notes]", "QA overview");
  await a.getByText("Save notes").click();
  await a.getByText("Saved to your account.").waitFor();
  await tab("ScopeLock");
  await a.getByText("Save snapshot").click();
  await a.getByText("No requirement differences").waitFor();
  await a.reload();
  await a.getByText("No requirement differences").waitFor();
  stage = "invitation";
  await tab("Participants");
  await a.getByText("Create single-use link").click();
  const invite = await a.getByLabel(/Share privately/).inputValue();
  await b.goto(invite);
  await b.getByText("Accept project invitation").click();
  await b.getByRole("heading", { name }).waitFor();
  stage = "sign out";
  await b.goto("/account");
  await b.getByText("Sign out", { exact: true }).click();
  await b.waitForURL("**/sign-in");
  await b.goto(url);
  await b.getByText(/Sign in to open account projects/).waitFor();
  assert.equal(await b.getByRole("heading", { name }).count(), 0);
  assert.equal(errors, 0);
  console.log("Cloud workflow passed");
} catch {
  console.error("Cloud verification failed during " + stage);
  process.exitCode = 1;
} finally {
  await browser.close();
}
