import { chromium } from "playwright";
import assert from "node:assert/strict";

const b = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  const p = await b.newPage({
    baseURL: process.env.BASE_URL || "http://127.0.0.1:3100",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const check = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + p.url() + JSON.stringify(p.viewportSize()),
    );
  const go = async (path) => {
    const r = await p.goto(path, { waitUntil: "domcontentloaded" });
    assert.equal(r.status(), 200);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await check();
  };
  const shot = async (name, fullPage = false) => {
    if (fullPage) {
      await p.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += innerHeight) {
          window.scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => requestAnimationFrame(r));
        }
        window.scrollTo({ top: 0, behavior: "instant" });
        for (const img of document.images) {
          img.loading = "eager";
          await img.decode();
        }
      });
    }
    await p.screenshot({
      path: "screenshots/" + name + ".png",
      fullPage,
      animations: "disabled",
    });
  };
  for (const [width, height] of [
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
    [1366, 768],
    [768, 1024],
    [390, 844],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height });
    await go("/");
    await shot("hero-" + width);
    assert.equal(
      await p.locator(".hero").evaluate((el) => el.offsetHeight),
      height,
    );
    console.log(
      width,
      await p.locator(".hero").evaluate((el) => el.offsetHeight),
    );
    if (width === 1440 || width === 390) {
      await shot("home-" + width, true);
      for (const route of [
        "/projects",
        "/projects/voice-agents",
        "/projects/podda",
        "/blog",
        "/blog/similarity",
        "/blog/transformers",
        "/contact",
      ]) {
        await go(route);
        if (route === "/blog") {
          assert.equal(await p.locator(".blog-hero").evaluate((el) => el.offsetHeight), height);
          assert.equal(await p.locator(".blog-hero__image").evaluate(async (img) => {
            await img.decode();
            return img.naturalWidth + "x" + img.naturalHeight;
          }), "1052x586");
          assert.equal(await p.locator("h1").count(), 1);
          assert.equal(await p.locator(".blog-hero a[href=\"#articles\"]").count(), 1);
        }
        await shot(route.slice(1).replace("/", "-") + "-" + width, true);
      }
    }
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  await go("/");
  assert.equal(await p.locator('link[rel="icon"][href="/favicon.png"]').count(), 1);
  assert((await p.request.get("/favicon.png")).ok());
  assert((await p.request.get("/favicon.ico")).ok());
  assert.equal(
    await p.locator("h1").evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );
  await p.keyboard.press("Tab");
  assert(
    await p.locator(".skip").evaluate((e) => e === document.activeElement),
  );
  await p.click("#toggle");
  await p.keyboard.press("Escape");
  assert.equal(await p.getAttribute("#toggle", "aria-expanded"), "false");
  await p.click("#toggle");
  await p.click('nav a[href="/projects"]');
  await p.waitForURL("**/projects");
  for (const route of ["/projects", "/blog"]) {
    await go(route);
    const links = await p
      .locator("article > a")
      .evaluateAll((a) => a.map((e) => e.pathname));
    assert.equal(links.length, 4);
    await p.fill("input", "zzzzzzz");
    await p.waitForSelector("[role=status]");
    await p.fill("input", route === "/blog" ? "rolling" : "livekit");
    assert.equal(await p.locator("article").count(), 1);
    await p.fill("input", "");
    await p.locator(".filters button").nth(1).click();
    assert((await p.locator("article").count()) < links.length);
    for (const path of links) await go(path);
  }
  await go("/projects/podda");
  assert((await p.locator(".case-study-prose table").count()) >= 7);
  assert((await p.locator(".case-study-prose .katex").count()) >= 10);
  assert.equal(await p.locator(".case-study-prose .case-figure").count(), 7);
  assert.equal(await p.locator(".case-study-toc a").count(), 12);
  await p.locator('.languages button[lang="de"]').click();
  await p.getByRole("heading", { name: "CNN-Architektur für mobile Geräte" }).waitFor();
  await check();
  await p.locator('.languages button[lang="en"]').click();
  await go("/blog/similarity");
  await p.waitForSelector(".katex");
  await p.click("pre button");
  assert(
    (await p.evaluate(() => navigator.clipboard.readText())).includes(
      "def cosine",
    ),
  );
  await go("/blog/transformers");
  assert((await p.locator(".prose table").count()) >= 5);
  assert((await p.locator(".prose .katex").count()) >= 3);
  assert.equal(await p.locator('.prose img[src^="/blog-transformer-"]').count(), 2);
  assert.equal(await p.locator('.prose a[href="https://arxiv.org/abs/1706.03762"]').count(), 2);
  await p.locator('.languages button[lang="de"]').click();
  await p.getByRole("heading", { name: "So funktioniert Self-Attention" }).waitFor();
  await check();
  await p.locator('.languages button[lang="en"]').click();
  await go("/contact");
  assert.equal(await p.locator('a[href="tel:+491791787676"]').innerText(), "+49 179 1787676");
  await p.click("form button");
  assert(await p.locator("form").evaluate((f) => !f.checkValidity()));
  assert.equal(
    (await p.request.post("/api/contact", { data: {} })).status(),
    400,
  );
  if (process.env.TEST_UNCONFIGURED === "1") {
    for (const [k, v] of Object.entries({
      Name: "Test",
      Email: "test@example.com",
      Subject: "Local check",
      Message: "Test",
    }))
      await p.fill("[name=" + k + "]", v);
    await p.click("form button");
    await p.getByText(/not configured/).waitFor();
  }
  for (const path of ["/missing", "/blog/missing", "/projects/missing"]) {
    await p.goto(path);
    await p.getByText("Page not found").waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Passed");
} finally {
  await b.close();
}
