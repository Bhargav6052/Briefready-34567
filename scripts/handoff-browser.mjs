import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const base = process.env.BR_BASE_URL || "http://127.0.0.1:3001";
const env = process.env;
if (
  env.BR_TEST_ONLY !== "yes" ||
  !["EMAIL_A", "PASSWORD_A", "EMAIL_B", "PASSWORD_B"].every(
    (key) => env["BR_TEST_" + key],
  ) ||
  env.BR_TEST_EMAIL_A === env.BR_TEST_EMAIL_B
) {
  throw Error(
    "Configure two disposable, distinct verified QA accounts privately.",
  );
}

const browser = await chromium.launch({ channel: "chrome" });
const stage = (name) => {
  currentStage = name;
  console.log("QA stage · " + name);
};
const button = (page, name) => page.getByRole("button", { name, exact: true });
const text = (page, wording) => page.getByText(wording, { exact: true });
let errors = 0;
let currentStage = "start";

async function login(identity, width) {
  const ctx = await browser.newContext({
    baseURL: base,
    viewport: { width, height: 900 },
  });
  const page = await ctx.newPage();
  const auth = { header: "" };
  page.on("pageerror", () => errors++);
  page.on("request", (req) => {
    if (req.url().startsWith(base + "/api/v1/"))
      auth.header = req.headers().authorization || auth.header;
  });
  await page.goto("/sign-in");
  await page.fill("[name=email]", env["BR_TEST_EMAIL_" + identity]);
  await page.fill("[name=password]", env["BR_TEST_PASSWORD_" + identity]);
  await button(page, "Sign in").click();
  await text(page, "New cloud project")
    .waitFor({ timeout: 12000 })
    .catch(async (e) => {
      const statuses = await page.getByRole("status").allTextContents();
      console.error("Account UI", statuses.join(" ").slice(0, 180));
      throw e;
    });
  stage("signed in account " + identity);
  return { page, auth };
}
async function tab(page, name) {
  await page
    .getByRole("navigation", { name: "Project", exact: true })
    .getByRole("link", { name, exact: true })
    .click();
  await page
    .getByRole("heading", {
      name: name === "ScopeLock" ? "ScopeLock · Project history" : name,
      exact: true,
    })
    .waitFor();
}
async function rpc(account, op, data) {
  assert.ok(account.auth.header);
  return account.page.request.post(base + "/api/v1/" + op, {
    headers: {
      Authorization: account.auth.header,
      Origin: base,
      "Content-Type": "application/json",
    },
    data,
  });
}
async function saved(page) {
  await text(page, "Saved to your account.").waitFor();
}
async function alignment(page, requirement, kind, value, label = kind) {
  await text(page, "Compare expectations and interpretations").click();
  await page
    .getByRole("combobox", { name: "Requirement", exact: true })
    .selectOption({ label: requirement });
  await page
    .getByRole("combobox", { name: "Entry type", exact: true })
    .selectOption({ label: kind });
  await page.getByRole("textbox", { name: label, exact: true }).fill(value);
  await button(page, "Record entry").click();
  await text(page, "Recorded.").waitFor();
}

async function verifyImpact(a) {
  stage("ImpactLens scope comparison");
  await tab(a, "Requirements");
  if (
    !(await a
      .getByRole("heading", { name: "Display search results", exact: true })
      .count())
  ) {
    await a.fill("[name=text]", "Display search results");
    await button(a, "Add proposal").click();
  }
  const dependency = a.locator("article").filter({
    has: a.getByRole("heading", {
      name: "Display search results",
      exact: true,
    }),
  });
  await dependency
    .locator("select[multiple]")
    .selectOption({ label: "Search by title and author" });
  await saved(a);
  await tab(a, "ScopeLock");
  await button(a, "Save snapshot").click();
  await saved(a);
  await tab(a, "Requirements");
  const target = a.locator("article").filter({
    has: a.getByRole("heading", {
      name: "Search by title and author",
      exact: true,
    }),
  });
  a.once("dialog", (d) => d.accept("Search by title, author or year"));
  await target.getByRole("button", { name: "Revise", exact: true }).click();
  await saved(a);
  await tab(a, "ScopeLock");
  await a
    .getByRole("combobox", { name: "History", exact: true })
    .selectOption("1");
  await text(
    a,
    "Changed · Search by title, author or year · wording",
  ).waitFor();
  await text(
    a,
    "Display search results · Review because Search by title, author or year changed",
  ).waitFor();
  await a.screenshot({ path: "docs/qa-impactlens.png", fullPage: true });
}

try {
  if (env.BR_IMPACT_PROJECT) {
    assert.match(env.BR_IMPACT_PROJECT, /^QA handoff [a-f0-9]{8}$/);
    const { page } = await login("A", 1280);
    await page
      .getByRole("link", { name: env.BR_IMPACT_PROJECT, exact: true })
      .click();
    await verifyImpact(page);
    assert.equal(errors, 0);
    console.log("Hosted ImpactLens comparison passed");
  } else {
    stage("independent identities and cloud project");
    const dev = await login("A", 1280),
      client = await login("B", 390);
    const a = dev.page,
      b = client.page;
    const name = "QA handoff " + crypto.randomUUID().slice(0, 8);
    const source =
      "Build a searchable book catalogue by title. Do not include checkout.";
    const requirement = "Search by book title";
    const question = "Which title must appear in the acceptance check?";
    const answer = "Dune must appear when searching for Dune.";
    await text(a, "New cloud project").click();
    await a
      .getByRole("heading", { name: "Start a project", exact: true })
      .waitFor();
    await button(a, "Create cloud project →").waitFor();
    await a.fill("[name=name]", name);
    await a.fill("[name=idea]", source);
    await a.selectOption("[name=mode]", "Developer");
    stage("creating the developer project");
    const created = a.waitForResponse(
      (r) => r.url().endsWith("/api/v1/create"),
      {
        timeout: 7000,
      },
    );
    await button(a, "Create cloud project →").click();
    const createResponse = await created.catch(async (error) => {
      console.error(
        "Create page status",
        (await a.getByRole("status").allTextContents()).join(" ").slice(0, 250),
      );
      console.error(
        "Invalid inputs",
        await a
          .locator("form :invalid")
          .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("name"))),
      );
      throw error;
    });
    assert.equal(
      createResponse.status(),
      200,
      "create returned " +
        createResponse.status() +
        " " +
        (await createResponse
          .text()
          .then((x) => (createResponse.ok() ? "" : x.slice(0, 200)))),
    );

    await a.getByRole("heading", { name, exact: true }).waitFor();
    const url = new URL(a.url());
    const id = url.searchParams.get("id");
    assert.ok(id);
    await b.goto(url.href);
    await b.getByText(/Access denied/).waitFor();
    assert.equal((await rpc(client, "get", { id })).status(), 403);

    const legacy = new URL(a.url());
    legacy.searchParams.set("view", "BriefBrain");
    await a.goto(legacy.href);
    stage("genuine BriefBrain and authorized interview");
    const provider = a.waitForResponse(
      (r) => r.url().endsWith("/api/analyze"),
      {
        timeout: 90_000,
      },
    );
    a.once("dialog", (d) => d.accept());
    await button(a, "Analyze with BriefBrain").click();
    const response = await provider;
    assert.equal(response.status(), 200);
    assert.equal(response.headers()["x-briefready-provider"], "gemini");
    const analysis = await response.json();
    assert.ok(analysis.requirements.length > 0);
    assert.ok(
      analysis.requirements.every(({ quote }) => source.includes(quote)),
    );
    await button(a, "Append reviewed suggestions to draft").waitFor();
    await tab(a, "Discovery");
    await a.fill("[name=q]", question);
    await button(a, "Add question").click();
    await a
      .getByText(new RegExp(question.replace("?", "\\?")))
      .first()
      .waitFor();
    await tab(a, "Participants");
    await button(a, "Create interview link").click();
    const interview = await a
      .getByLabel("Share privately", { exact: true })
      .inputValue();
    await b.goto(interview);
    await b.getByRole("textbox", { name: question, exact: true }).fill(answer);
    await button(b, "Continue").click();
    await button(b, "Submit for review").click();
    await text(b, "Submitted for developer review.").waitFor();
    await button(a, "Review interviews").click();
    await button(a, "Record exact answer as evidence").click();
    await saved(a);

    stage("email-bound review and mismatched interpretations");
    await a
      .getByRole("textbox", { name: "Reviewer’s verified email", exact: true })
      .fill(env.BR_TEST_EMAIL_B);
    await button(a, "Create email-bound client review link").click();
    await b.goto(
      await a
        .getByLabel("Share this review link privately", { exact: true })
        .inputValue(),
    );
    await button(b, "Accept project invitation").click();
    await b.getByRole("heading", { name, exact: true }).waitFor();
    await tab(a, "Requirements");
    await a.fill("[name=text]", requirement);
    await a.fill("[name=quote]", "searchable book catalogue by title");
    await button(a, "Add proposal").click();
    await a.getByRole("heading", { name: requirement, exact: true }).waitFor();
    await button(a, "Accepted").click();
    await saved(a);
    await alignment(
      a,
      requirement,
      "Developer interpretation",
      "Title search only, exclude ISBN.",
    );
    await b.goto(a.url());
    await alignment(
      b,
      requirement,
      "Client expectation",
      "Include title and ISBN search.",
    );
    await a.reload();
    await text(a, "Compare expectations and interpretations").click();
    await a
      .getByRole("combobox", { name: "Requirement", exact: true })
      .selectOption({ label: requirement });
    await text(a, "Possible scope conflict").waitFor();
    const agreed =
      "Search by title only in this version. ISBN search will be reviewed separately.";
    await a.getByRole("textbox", { name: "Proposed resolution" }).fill(agreed);
    await button(a, "Propose agreement").click();
    a.once("dialog", (d) => d.accept());
    await button(a, "Confirm agreement as developer").click();
    await text(a, "Awaiting the other party.").waitFor();
    await b.reload();
    await text(b, "Compare expectations and interpretations").click();
    await b
      .getByRole("combobox", { name: "Requirement", exact: true })
      .selectOption({ label: requirement });
    b.once("dialog", (d) => d.accept());
    await button(b, "Confirm agreement as client").click();
    await b.getByText(/Client and developer confirmed this wording/).waitFor();

    stage("criteria and independent approvals");
    await a
      .getByRole("combobox", { name: "Entry type", exact: true })
      .selectOption({ label: "Measurable acceptance criterion" });
    await a
      .getByRole("textbox", {
        name: "Describe the test, threshold and expected result",
      })
      .fill("Searching for Dune returns the exact title Dune.");
    await button(a, "Record entry").click();
    await text(a, "Recorded.").waitFor();
    await tab(a, "ScopeLock");
    await button(a, "Save snapshot").click();
    await saved(a);
    const snapshotBefore = await (await rpc(dev, "get", { id })).json();
    assert.equal(snapshotBefore.project.versions.length, 1);
    assert.equal(
      (
        await rpc(dev, "approve", {
          id,
          n: 0,
          revision: snapshotBefore.revision,
          side: "client",
        })
      ).status(),
      403,
    );
    assert.equal(
      (
        await rpc(client, "approve", {
          id,
          n: 0,
          revision: snapshotBefore.revision,
          side: "developer",
        })
      ).status(),
      403,
    );
    const legacyScope = a.url();
    const guidedReview = new URL(legacyScope);
    guidedReview.searchParams.delete("view");
    guidedReview.searchParams.set("stage", "Review");
    await a.goto(guidedReview.href);
    await button(a, "Confirm the scope is feasible").waitFor();
    assert.equal(await button(a, "Agree to the project scope").count(), 0);
    await button(a, "Confirm the scope is feasible").click();
    await saved(a);
    await b.goto(guidedReview.href);
    await button(b, "Agree to the project scope").waitFor();
    assert.equal(await button(b, "Confirm the scope is feasible").count(), 0);
    await button(b, "Agree to the project scope").click();
    await saved(b);
    await a.goto(guidedReview.href);
    await a
      .getByText("Client and developer agreed on this version.", {
        exact: true,
      })
      .waitFor();
    await a.goto(legacyScope);
    await tab(a, "ReadyCheck");

    stage("verification, readiness, export and refresh");
    const evidence = a.getByRole("textbox", {
      name: "Observed evidence",
      exact: true,
    });
    await a
      .getByRole("combobox", { name: "Outcome", exact: true })
      .selectOption("Failed");
    await evidence.fill(
      "Synthetic QA · the title was missing on the first test.",
    );
    await button(a, "Record verification").click();
    await text(a, "Verification recorded.").waitFor();
    await a
      .getByRole("heading", { name: "Not ready for handoff", exact: true })
      .waitFor();
    await a
      .getByRole("combobox", { name: "Outcome", exact: true })
      .selectOption("Passed");
    await evidence.fill(
      "Synthetic QA · the Dune fixture returned Dune on retest.",
    );
    await button(a, "Record verification").click();
    await a
      .getByRole("heading", {
        name: "Recorded handoff checks passed",
        exact: true,
      })
      .waitFor();
    await a.reload();
    await a
      .getByRole("heading", {
        name: "Recorded handoff checks passed",
        exact: true,
      })
      .waitFor();
    await text(a, "Recent verification history").click();
    await a.getByText(/title was missing on the first test/).waitFor();
    await a.screenshot({ path: "docs/qa-handoff-ready.png", fullPage: true });
    await tab(a, "Brief");
    const downloadPromise = a.waitForEvent("download");
    await button(a, "Export development Markdown").click();
    const download = await downloadPromise;
    const body = await readFile(await download.path(), "utf8");
    assert.ok(body.includes(requirement) && body.includes(source));

    stage("immutable scope after changed draft");
    await tab(a, "Requirements");
    a.once("dialog", (d) => d.accept("Search by title and author"));
    await button(a, "Revise").click();
    await saved(a);
    const after = await (await rpc(dev, "get", { id })).json();
    assert.deepEqual(after.project.versions, snapshotBefore.project.versions);
    assert.equal(after.approvals.length, 2);
    await tab(a, "ReadyCheck");
    await a
      .getByText("The current draft needs a matching snapshot.", {
        exact: true,
      })
      .waitFor();
    await verifyImpact(a);
    assert.equal(errors, 0);
    console.log("Hosted two-account handoff passed");
  }
} catch (error) {
  console.error(
    "Hosted handoff failed during " +
      currentStage +
      " · " +
      (error?.name || "Error"),
  );
  if (error?.code === "ERR_ASSERTION")
    console.error(error.message.slice(0, 260));
  if (error?.name === "TimeoutError")
    console.error(
      error.message
        .split("\n")
        .find(
          (line) => line.includes("waiting for") || line.includes("waiting on"),
        )
        ?.replace(/https?:\/\/\S+/g, "[URL]") || "Locator timed out",
    );
  process.exitCode = 1;
} finally {
  await browser.close();
}
