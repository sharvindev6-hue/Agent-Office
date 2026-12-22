import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("shots", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.OFFICE_TEST ? process.env.OFFICE_BROWSER : "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1350, height: 820 },
  });
  page.on("pageerror", console.error);
  await page.goto(
    process.env.OFFICE_TEST ? "http://127.0.0.1:4318" : "http://127.0.0.1:4317",
  );
  const shot = async (name) => {
    await page.waitForTimeout(1400);
    await page.screenshot({
      animations: "disabled",
      path: "shots/" + name + ".png",
    });
  };
  await shot("ready");
  assert.equal(await page.locator(".speech").count(), 0);
  await page.getByText("Try demo", { exact: true }).click();
  await page.getByTitle("Pause", { exact: true }).click();
  await page.getByLabel("Replay time").fill("18");
  await shot("solo");
  const room = page.locator(".scene canvas");
  const frame = () => room.evaluate((canvas) => canvas.toDataURL());
  await page.getByTitle("Play", { exact: true }).click();
  const runningFrame = await frame();
  await page.waitForTimeout(450);
  assert.notEqual(await frame(), runningFrame);
  await page.getByTitle("Pause", { exact: true }).click();
  const pausedFrame = await frame();
  await page.waitForTimeout(250);
  assert.equal(await frame(), pausedFrame);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator(".cloudLayer")
      .evaluate((cloud) => getComputedStyle(cloud).animationName),
    "none",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.match(await page.locator(".speech").innerText(), /Edited cart.ts/);
  const slider = page.locator("input[type=range]");
  await page.getByRole("button", { name: "Previous event" }).click();
  assert.equal(await slider.inputValue(), "16");
  await page.getByRole("button", { name: "Next event" }).click();
  assert.equal(await slider.inputValue(), "22");
  assert.match(await page.locator(".speech").innerText(), /Reran cart tests/);
  await slider.press("Home");
  await slider.press("PageUp");
  await slider.press("PageUp");
  await slider.press("ArrowLeft");
  await shot("bookshelf");
  await slider.press("End");
  await page
    .locator(".feed button")
    .filter({ hasText: "Edited cart.ts" })
    .click();
  await page.getByText(/Recalculated/).waitFor({ timeout: 2000 });
  await page.getByTitle("Restart").click();
  await page.getByTitle("Pause", { exact: true }).click();
  await page.locator("input[type=range]").press("End");
  await page.getByText("All 6 tests passed").first().waitFor({ timeout: 2000 });
  await shot("passed");
  await page.getByText("Watch team demo").click();
  await page.getByText("Echo", { exact: true }).first().waitFor();
  await page.getByTitle("Pause", { exact: true }).click();
  await shot("team");
  await page.locator(".officeDoor").filter({ hasText: "Nova" }).click();
  await page.locator(".profile").getByText("Nova").waitFor({ timeout: 2000 });
  await shot("nova");
  await page.getByRole("button", { name: "Company", exact: true }).click();
  await page.locator(".officeDoor").filter({ hasText: "Echo" }).click();
  await shot("echo");
  await page.getByLabel("Session", { exact: true }).selectOption("2");
  await page.getByText("Sources", { exact: true }).click();
  await shot("connect");
  await page.getByLabel("Close", { exact: true }).click();
  const origin = new URL(page.url()).origin;
  const stream = await fetch(origin + "/api/live", {
    method: "POST",
    headers: { origin, "x-office": "local" },
  });
  const url = stream.headers.get("x-bridge");
  await stream.body.cancel();
  await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      agent: "Local",
      kind: "edit",
      label: "Edited index.ts",
      project: "/example/Shop",
      model: "fixture-model",
    }),
  });
  await page.getByText("Edited index.ts").first().waitFor({ timeout: 5000 });
  await page.locator(".profile").getByText("Shop", { exact: true }).waitFor();
  await page.locator(".profile").getByText("Model · fixture-model").waitFor();
  const workspace = page.url();
  await page.goto("about:blank");
  await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      agent: "Local",
      kind: "test",
      label: "Tests passed",
      status: "passed",
    }),
  });
  await page.goto(workspace);
  await page
    .locator(".feed")
    .getByText("Edited index.ts")
    .waitFor({ timeout: 5000 });
  await page
    .locator(".speech")
    .getByText("Tests passed")
    .waitFor({ timeout: 5000 });
  for (let i = 1; i <= 30; i++) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        agent: "Worker " + i,
        parent: "Local",
        kind: "delegate",
        label: "Assigned job " + i,
        task: "Job " + i,
      }),
    });
    assert.equal(response.status, 202);
  }
  await page
    .getByRole("button", { name: "31 agents · View company" })
    .waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Office", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await page.getByRole("button", { name: "31 agents · View company" }).click();
  await page.getByText("31 agents", { exact: true }).waitFor({ timeout: 5000 });
  assert.equal(await page.locator(".floorSign").count(), 6);
  assert.equal(await page.locator(".officeDoor canvas").count(), 6);
  await page.locator(".floorSign").last().click();
  await shot("swarm");
  assert.equal(await page.locator(".officeDoor canvas").count(), 6);
  await page.locator(".officeDoor").filter({ hasText: "Worker 30" }).click();
  await page
    .locator(".profile")
    .getByText("Worker 30")
    .waitFor({ timeout: 3000 });
  await page.getByLabel("Session", { exact: true }).selectOption("0");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await page.getByText("Watch team demo").click();
  await page.locator(".officeDoor").filter({ hasText: "Echo" }).waitFor();
  await page.getByTitle("Pause", { exact: true }).click();
  await shot("company-mobile");
  assert.equal(await page.locator(".officeDoor").count(), 2);
} finally {
  await browser.close();
}
