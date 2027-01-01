const { join } = require("node:path"),
  dir = require("node:fs").mkdtempSync(
    join(require("node:os").tmpdir(), "kai-test-"),
  );
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({
        viewport: { width: 1280, height: 850 },
      }),
      errors = [];
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("404"))
        errors.push(m.text());
    });
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    page.setDefaultTimeout(9000);
    const btn = (name) => page.getByRole("button", { name, exact: true }),
      click = (name) => btn(name).click(),
      home = () =>
        page.goto(
          process.env.URL ||
            "http://127.0.0.1:8173/kai-minis/tools/kinetic-affirmations/",
        );
    await home();
    await page.waitForSelector(".hero");
    await page.screenshot({ path: join(dir, "desktop.png") });
    await click("Start 3 minutes");
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(dir, "play.png") });
    await click("Pause");
    const read = () => page.locator("time").textContent(),
      before = await read();
    await page.waitForTimeout(1200);
    assert.equal(await read(), before);
    await click("Resume");
    await click("Settings");
    await click("Mutate");
    await click("Undo mutation");
    await click("Export");
    for (const k of process.env.FAST ? [] : ["PNG", "GIF", "WEBM", "MP4"]) {
      if (!(await btn(k).count())) continue;
      const [dl] = await Promise.all([
        page.waitForEvent("download", { timeout: 30000 }),
        click(k),
      ]);
      const path = await dl.path();
      assert.ok(fs.statSync(path).size > 1000);
      console.log(k, fs.statSync(path).size);
      await dl.saveAs(join(dir, dl.suggestedFilename()));
    }
    await click("Done");
    await click("Exit");
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 812 });
      await home();
      await page.waitForSelector(".hero");
      if (width === 375)
        await page.screenshot({
          path: join(dir, "mobile.png"),
          fullPage: true,
        });
      for (const title of await page
        .locator(".cards strong")
        .allTextContents()) {
        await page.locator(".cards button").filter({ hasText: title }).click();
        if (title.includes("Field")) await click("Calm Reflection");
        if (title.includes("Thought"))
          await page.getByLabel("Thought").fill("A thought");
        if (title.includes("Text Focus"))
          await page
            .getByLabel("Reading text")
            .fill("This is my reading test. And here is the second line.");
        await click("30 sec");
        await click("Begin");
        await click("Pause");
        if (width === 375)
          await page.screenshot({ path: join(dir, title + ".png") });
        await click("Resume");
        await click("Exit");
        console.log(width, title);
      }
    }
    await click("Build a sequence");
    await click("Creative warm-up · 6 min");
    await click("Play sequence");
    await click("Next stage");
    await click("Next stage");
    await click("Finish");
    await click("Main menu");
    page.once("dialog", (d) => d.accept());
    await click("Clear draft");
    await click("Close builder");
    await click("Build a sequence");
    await click("Morning clarity · 10 min");
    await btn("Move down").first().click();
    await btn("Duplicate").first().click();
    await btn("Remove").first().click();
    const [session] = await Promise.all([
      page.waitForEvent("download"),
      click("Export JSON"),
    ]);
    page.once("dialog", (d) => d.accept());
    await click("Clear draft");
    await click("Close builder");
    await click("Build a sequence");
    await page.locator("input[type=file]").setInputFiles(await session.path());
    await page.waitForSelector(".stage");
    assert.equal(await page.locator(".stage").count(), 5);
    page.once("dialog", (d) => d.accept());
    await click("Clear draft");
    await click("Close builder");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await click("Start 3 minutes");
    const field = () =>
      page.locator(".scene canvas").evaluate((c) => c.toDataURL());
    await page.waitForTimeout(450);
    const still = await field();
    await page.waitForTimeout(400);
    assert.ok(
      still === (await field()),
      "Reduced motion field should stand still",
    );
    await click("Favorite affirmation");
    await click("Next affirmation");
    await click("Previous affirmation");
    await click("Settings");
    await click("Audio");
    const music = page.waitForResponse(
      (r) => r.url().endsWith("aurora.mp3") && r.ok(),
    );
    await page.getByLabel(/original ambient loop/).check();
    await page.getByLabel("Noise & ambience").selectOption("Rain");
    await Promise.all([music, click("Done")]);
    await click("Mute");
    await click("Exit");
    await page.clock.install();
    await page.reload();
    await page
      .locator(".cards button")
      .filter({ hasText: "Somatic Breathing" })
      .click();
    await click("1 min");
    await click("Begin");
    await page.clock.fastForward(45000);
    await page.waitForSelector(".pacer");
    await page.clock.fastForward(16000);
    await click("Main menu");
    await page
      .locator(".cards button")
      .filter({ hasText: "Mindful Journaling" })
      .click();
    await click("30 sec");
    await click("Begin");
    await page.getByLabel("Journal draft").fill("Unsaved test draft");
    await page.clock.fastForward(31000);
    assert.equal(
      await page.getByLabel("Journal draft").inputValue(),
      "Unsaved test draft",
    );
    await click("Save Entry");
    await click("Finish");
    await click("Main menu");
    assert.deepEqual(errors, []);
    console.log("Passed. Test files in", dir);
  } finally {
    await browser.close();
  }
})();
