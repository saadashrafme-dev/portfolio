import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 1600, height: 960 },
    reducedMotion: "no-preference",
  });
  await p.goto(process.env.BASE_URL || "http://127.0.0.1:3100/");
  await p.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await p.waitForTimeout(800);
  const grid = p.locator(".closing");
  const rect = await grid.boundingBox();
  const opacity = () =>
    p.locator(".gridLight").evaluate((e) => getComputedStyle(e).opacity);
  await p.mouse.move(150, rect.y + 211);
  await p.waitForSelector("[data-lit]", { timeout: 3000 });
  await p.waitForTimeout(350);
  assert.equal(await opacity(), "1");
  await p.screenshot({ path: "screenshots/grid-hover.png" });
  await p.mouse.move(1430, rect.y + 211);
  await p.waitForTimeout(200);
  assert.equal(
    await p
      .locator(".gridLight")
      .evaluate((e) => e.style.getPropertyValue("--x")),
    "1430px",
  );
  await p.mouse.move(1100, 940);
  await p.waitForTimeout(750);
  assert.equal(await opacity(), "0");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.mouse.move(160, rect.y + 200);
  await p.waitForTimeout(300);
  assert.equal(await opacity(), "0");
  for (const href of await p
    .locator("footer a")
    .evaluateAll((a) =>
      a.map((l) => l.getAttribute("href")).filter((s) => s.startsWith("/")),
    ))
    assert.equal(
      (await p.request.get(new URL(href, p.url()).href)).status(),
      200,
    );
  console.log("Grid and footer links passed");
} finally {
  await b.close();
}
