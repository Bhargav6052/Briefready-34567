import { chromium } from "playwright";
import assert from "node:assert/strict";

const fixture = process.env.BR_VOICE_FIXTURE;
if (!fixture)
  throw Error("Set BR_VOICE_FIXTURE to a synthetic WAV test recording.");
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    "--use-file-for-fake-audio-capture=" + fixture,
  ],
});
let received = false,
  audioFrames = 0,
  serverEvents = [];
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:3001",
    permissions: ["microphone"],
  });
  page.on("websocket", (socket) => {
    socket.on("framesent", ({ payload }) => {
      if (payload.toString().includes("realtimeInput")) audioFrames++;
    });
    socket.on("framereceived", ({ payload }) => {
      try {
        const data = JSON.parse(payload.toString());
        serverEvents.push(...Object.keys(data.serverContent || data));
        received ||= !!data.serverContent?.modelTurn?.parts?.some((p) =>
          p.inlineData?.mimeType?.startsWith("audio/pcm"),
        );
      } catch {}
    });
  });
  await page.goto("/new");
  await page.fill("[name=name]", "Synthetic voice QA");
  await page.fill("[name=idea]", "A searchable bookstore catalogue.");
  await page.click("form button");
  await page.waitForURL("**/workspace?**");
  const legacy = new URL(page.url());
  legacy.searchParams.set("view", "BriefVoice");
  await page.goto(legacy.href);
  await page.getByLabel("Conversation language").selectOption("English");
  const automatic = process.env.BR_VOICE_AUTO === "yes";
  if (automatic)
    await page.getByLabel("Detect speech turns automatically").check();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Start voice conversation" }).click();
  if (!automatic) {
    await page
      .getByText("Ready to speak", { exact: true })
      .waitFor({ timeout: 25000 });
    await page.getByRole("button", { name: "Speak", exact: true }).click();
    await new Promise((resolve) => setTimeout(resolve, 12500)); // Cover the known synthetic fixture duration.
    await page
      .getByRole("button", { name: "Send audio turn", exact: true })
      .click();
  }
  await page.waitForFunction(
    () =>
      /bookstore|catalogue|checkout/i.test(
        document.querySelector("textarea")?.value || "",
      ),
    {},
    { timeout: 35000 },
  );
  await page
    .getByText("Speaking", { exact: true })
    .waitFor({ timeout: 20000 })
    .catch(() => {
      if (!received) throw Error("No streamed audio");
    });
  await page
    .getByRole("button", { name: "End conversation", exact: true })
    .click();
  assert.ok(received, "Expected genuine provider PCM audio");
  await page
    .getByLabel("Review and correct your transcript")
    .fill("The bookstore needs a searchable catalogue.");
  await page
    .getByRole("button", { name: "Save reviewed transcript as source" })
    .click();
  await page.getByText("Saved in this browser.").waitFor();
  await page.screenshot({
    path: automatic ? "docs/voice-auto.png" : "docs/voice-live.png",
    fullPage: true,
  });
  console.log(
    "Browser microphone path, live PCM response and reviewed transcript save passed",
  );
} finally {
  console.log({ audioFrames, serverEvents: [...new Set(serverEvents)] });
  await browser.close();
}
