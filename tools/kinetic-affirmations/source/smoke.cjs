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
    const field = () =>
      page.locator(".scene canvas").evaluate((c) => c.toDataURL());
    await home();
    await page.waitForSelector(".hero");
    await page.screenshot({ path: join(dir, "desktop.png") });
    await click("Start 3 minutes");
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(dir, "play.png") });
    await click("Pause");
    const pausedImage = await field();
    const read = () => page.locator("time").textContent(),
      before = await read();
    await page.waitForTimeout(1200);
    assert.equal(await read(), before);
    assert.ok(pausedImage === (await field()), "Pause must freeze the frame");
    await click("Resume");
    await click("Settings");
    await click("Mutate");
    await click("Undo mutation");
    await click("Export");
    for (const k of process.env.FAST ? [] : ["PNG", "GIF", "WEBM", "MP4"]) {
      if (!(await btn(k).count())) continue;
      if (k === "GIF") await page.getByLabel(/Use one word cycle/).check();
      if (k === "WEBM") await page.getByLabel(/Use one word cycle/).uncheck();
      const [dl] = await Promise.all([
        page.waitForEvent("download", { timeout: 30000 }),
        click(k),
      ]);
      const path = await dl.path();
      assert.ok(fs.statSync(path).size > 1000);
      console.log(k, fs.statSync(path).size);
      await dl.saveAs(join(dir, dl.suggestedFilename()));
      // WebM duration metadata can be empty. Inspect the actual video packet timestamps.
      if (["WEBM", "MP4"].includes(k)) {
        const result = require("node:child_process").spawnSync(
          "ffprobe",
          [
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "packet=pts_time",
            "-of",
            "json",
            path,
          ],
          { encoding: "utf8" },
        );
        if (result.error?.code === "ENOENT")
          console.log("ffprobe unavailable, skipped packet timing");
        else {
          assert.equal(result.status, 0, result.stderr);
          const packets = JSON.parse(result.stdout).packets;
          const end = Math.max(...packets.map((p) => +p.pts_time));
          console.log(k, packets.length, "frames, last timestamp", end);
          assert.ok(
            end > 5.5 && end < 6.5 && packets.length >= 60,
            "Expected at least ten frames per second and a complete six-second export",
          );
        }
      }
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
    await page.setViewportSize({ width: 360, height: 800 });
    await click("Customize →");
    await click("Pause preview");
    const preview = () =>
      page.locator(".sample canvas").evaluate((c) => c.toDataURL());
    const pausedPreview = await preview();
    await page.waitForTimeout(300);
    assert.ok(
      pausedPreview === (await preview()),
      "Pause preview must freeze the frame",
    );
    await click("Resume preview");
    await page.waitForTimeout(300);
    assert.ok(
      pausedPreview !== (await preview()),
      "Preview must advance after resuming",
    );
    const phrase = page.getByLabel("Core affirmation");
    await phrase.fill("My chosen phrase");
    const search = page.getByLabel("Find collections or words");
    await search.fill("Rhythm");
    await click("Music Practice");
    await page.getByLabel(/Mix with current/).check();
    await search.fill("Stage Pres");
    await click("Stage Presence");
    assert.equal(await phrase.inputValue(), "My chosen phrase");
    await click("Edit list");
    const edit = page.getByLabel("Edit words");
    const blended = (await edit.inputValue()).split("\n");
    assert.ok(blended.length > 24 && blended.length <= 48);
    assert.equal(blended.length, new Set(blended).size);
    await click("My text");
    await page.getByLabel(/Mix with current/).uncheck();
    await page.locator("input[type=file]").setInputFiles({
      name: "test.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Mir, MIR, Slow down\nМир\nТишина"),
    });
    await click("Preview list");
    await click("Exclude Мир");
    await click("Use 3 entries");
    await click("Edit list");
    assert.equal(await edit.inputValue(), "Mir\nSlow down\nТишина");
    await click("My text");
    await click("Keywords");
    await page
      .getByLabel("Source text")
      .fill("The sea and the sky. The sea, the sky and the forest.");
    await click("Find keywords");
    await click("Exclude sky");
    await click("Use 2 entries");
    assert.ok(
      await page
        .locator(".word-library")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Mobile library fits",
    );
    page.once("dialog", (d) => d.accept("My two words"));
    await click("Save list");
    await click("Collections");
    await search.fill("My two words");
    await click("My two words · 2");
    await click("Begin");
    await click("Settings");
    await click("Words");
    await click("Edit list");
    assert.deepEqual(
      new Set((await edit.inputValue()).split("\n")),
      new Set(["forest", "sea"]),
    );
    await click("Style");
    await click("Glide");
    await page.getByRole("slider", { name: "Hold (seconds)" }).press("End");
    await click("Lock transition");
    await click("Mutate");
    assert.equal(await btn("Glide").getAttribute("aria-pressed"), "true");
    assert.equal(
      await page.getByRole("slider", { name: "Hold (seconds)" }).inputValue(),
      "12",
    );
    await click("Reset style");
    await click("Done");
    await click("Next affirmation");
    await page.waitForTimeout(750);
    assert.equal(
      await page.locator(".scene canvas").getAttribute("aria-label"),
      "My focus is absolute.",
    );
    await click("Exit");
    console.log(
      "Word library, local imports, preview, pause, timing and transitions",
    );
    await page.setViewportSize({ width: 1280, height: 812 });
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
