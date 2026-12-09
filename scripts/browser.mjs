import { chromium } from "playwright";
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    let errors = 0;
    const p = await b.newPage({
      baseURL: process.env.BR_BASE_URL || "http://127.0.0.1:3001",
    });
    p.setDefaultTimeout(6500);
    p.on("response", (r) => {
      if (r.status() >= 400) errors++;
    });
    p.on("pageerror", () => errors++);
    p.on("console", (m) => {
      if (m.type() === "error") errors++;
    });
    for (const [width, height] of [
      [1440, 960],
      [820, 1080],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.goto("/");
      await p.waitForLoadState("networkidle");
      if (
        (await p.evaluate(() => document.documentElement.scrollWidth)) > width
      )
        throw Error("Overflow");
      await p.screenshot({ path: "docs/" + width + ".png", fullPage: true });
      await p.keyboard.press("Tab");
      if (
        (await p.evaluate(() => document.activeElement.textContent)) !==
        "Skip to content"
      )
        throw Error("Skip link");
      if (width === 390) {
        await p.click("#menu");
        console.log(await p.locator("header").innerText());
        await p.getByText("How it works", { exact: true }).first().click();
        await p.waitForURL("**/how-it-works");
      }
    }
    await p.goto("/features");
    await p.getByRole("heading", { name: "BriefBrain AI" }).waitFor();
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.goto("/");
    await p.waitForLoadState("networkidle");
    await p.click('[aria-label="Next stage"]');
    console.log(
      "frame intervals",
      await p.evaluate(
        () =>
          new Promise((resolve) => {
            let a = [];
            function f(t) {
              a.push(t);
              if (t - a[0] < 900) requestAnimationFrame(f);
              else
                resolve([
                  a.length,
                  Math.max(...a.slice(1).map((v, i) => v - a[i])),
                ]);
            }
            requestAnimationFrame(f);
          }),
      ),
    );
    for (const s of [
      "features",
      "tour",
      "about",
      "help",
      "contact",
      "privacy",
      "terms",
      "sign-in",
      "register",
      "settings",
      "projects",
      "api/health",
    ])
      if ((await p.goto("/" + s)).status() !== 200) throw Error(s);
    for (const path of [
      "/sign-in",
      "/register",
      "/account",
      "/reset",
      "/recover",
    ]) {
      await p.goto(path);
      await p.waitForLoadState("networkidle");
      if (
        await p
          .locator("main")
          .getByText(/Opening account/)
          .count()
      )
        throw Error("Account initialization stalled");
    }
    await p.goto("/new?mode=Developer");
    await p.waitForLoadState("networkidle");
    await p.fill("[name=name]", "QA · Local review");
    await p.fill("[name=idea]", "We need a catalogue.");
    await p.click("form button");
    await p.waitForURL("**/workspace?**");
    const base = p.url().split("&")[0];
    for (const t of [
      "Overview",
      "Discovery",
      "BriefBrain",
      "Requirements",
      "BriefVoice",
      "Brief",
      "Deliverables",
      "ScopeLock",
      "ReadyCheck",
      "Participants",
      "Project settings",
    ]) {
      await p.goto(base + "&view=" + encodeURIComponent(t));
      await p.locator(".desk").waitFor();
      if (t === "Overview") {
        await p
          .getByRole("heading", { name: "Next action", exact: true })
          .waitFor();
        await p
          .getByRole("link", { name: "Open BriefBrain →", exact: true })
          .waitFor();
      }
      if (t === "Discovery") {
        await p.fill("[name=q]", "Which colour?");
        await p
          .getByRole("button", { name: "Add question", exact: true })
          .click();
        await p.fill("[name=answer]", "Blue");
        await p.getByRole("button", { name: "Save answer" }).click();
        await p.getByText("Blue", { exact: true }).first().waitFor();
        await p.reload({ waitUntil: "networkidle" });
        await p.getByText("Blue", { exact: true }).first().waitFor();
      }
      if (t === "Requirements") {
        await p.fill("[name=text]", "Catalogue");
        await p.fill("[name=quote]", "invented");
        await p.click("form button");
        await p.getByText(/check the exact quote/).waitFor();
        await p.fill("[name=quote]", "a catalogue");
        await p.click("form button");
        await p.getByText("Accepted", { exact: true }).click();
        await p.getByText("Approve feasibility").click();
        await p.getByText(/Feasible/).waitFor();
        await p.reload();
        await p.getByText(/Feasible/).waitFor();
        await p.screenshot({ path: "docs/review.png", fullPage: true });
      }
      if (t === "BriefVoice") {
        await p
          .getByRole("status")
          .filter({ hasText: /^Offline$/ })
          .waitFor();
        await p.screenshot({ path: "docs/voice.png", fullPage: true });
      }
      if (t === "ScopeLock") {
        await p.click("text=Save snapshot");
        await p.getByText("No requirement differences").waitFor();
        await p.reload();
        await p.getByText("No requirement differences").waitFor();
        await p.screenshot({
          path: "docs/history-desktop.png",
          fullPage: true,
        });
        await p.setViewportSize({ width: 390, height: 844 });
        if (await p.evaluate(() => document.documentElement.scrollWidth > 390))
          throw Error("Mobile history overflow");
        await p.screenshot({ path: "docs/history-mobile.png", fullPage: true });
        await p.setViewportSize({ width: 1280, height: 900 });
      }
      console.log(t, "ok");
    }
    if (errors) throw Error(errors + " browser errors");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
