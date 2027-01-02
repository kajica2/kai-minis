// Run against the static build. OFFLINE points to the standalone HTML instead.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const offline = process.env.OFFLINE;
const url = offline
  ? "http://127.0.0.1:3030/"
  : process.env.URL ||
    "http://127.0.0.1:8173/kai-minis/tools/kinetic-affirmations/";
(async () => {
  const { STORAGE } = await import("./storage.ts");
  const { LOCAL_STORAGE_JOURNAL_ENTRIES_KEY: journal } =
    await import("../constants.ts");
  const b = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 840 },
      offline: !!offline,
    });
    if (offline)
      await p.route(url, (r) =>
        r.fulfill({ path: offline, contentType: "text/html" }),
      );
    p.setDefaultTimeout(5500);
    const errors = [],
      traffic = [],
      logs = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => traffic.push(r.url() + " " + (r.postData() || "")));
    p.on("console", (m) => logs.push(m.text()));
    p.on("dialog", async (d) => d.accept());
    const button = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    const field = (name) =>
      p.getByRole(
        ["Practice", "Choose a focus"].includes(name)
          ? "combobox"
          : [
                "Self-paced",
                "Still words",
                "Remember visits for this focus",
              ].includes(name)
            ? "checkbox"
            : "textbox",
        { name, exact: true },
      );
    const read = () =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), STORAGE);
    const store = () =>
      p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
    const line = () => p.locator(".gp-scene canvas").getAttribute("aria-label");
    const download = async (name) => {
      const file = p.waitForEvent("download");
      await click(name);
      return fs.readFileSync(await (await file).path(), "utf8");
    };
    const advance = async (name = "Next step →") => {
      await p.clock.fastForward(375);
      await click(name);
    };
    const start = () => click("Guided practice →");
    const enter = () => click("Begin practice →");
    const finish = () => click("Finish & clear");
    const checkWidth = async () =>
      assert.ok(
        await p
          .locator(".gp")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        "horizontal overflow",
      );
    await p.clock.install();
    await p.goto(url);
    await button("Guided practice →").waitFor();
    await p.evaluate((k) => localStorage.setItem(k, '["keep me"]'), journal);
    const untouched = await store();
    const secret = "Private test phrase 19427";
    await start();
    assert.equal(await p.locator(".gp-list button").count(), 8);
    await click("Softer");
    assert.match(
      await p.locator(".gp-preview canvas").getAttribute("aria-label"),
      /one moment/,
    );
    await click("Question");
    assert.match(
      await p.locator(".gp-preview canvas").getAttribute("aria-label"),
      /\?$/,
    );
    await click("My words");
    assert.ok(await button("Begin practice →").isDisabled());
    await field("My phrase").fill(secret);
    await click("Warmth");
    const example = await download("Original JSON ↓");
    assert.equal(JSON.parse(example).steps.length, 5);
    assert.ok(!example.includes(secret));
    await enter();
    await click("Pause");
    const paused = await p.locator("time").innerText();
    await p.clock.fastForward(35000);
    assert.equal(await p.locator("time").innerText(), paused);
    await click("Resume");
    await p.clock.fastForward(31000);
    await p.locator(".gp-phase").filter({ hasText: "What matters" }).waitFor();
    assert.match(await line(), /^Warmth/);
    await button("Next step →").dblclick();
    assert.equal(await line(), secret);
    await click("Text only");
    assert.equal(await p.locator(".gp-readable").innerText(), secret);
    await click("Self-paced");
    await p.clock.fastForward(65000);
    assert.equal(await p.locator(".gp-readable").innerText(), secret);
    await advance("Back");
    await advance();
    await advance();
    await advance();
    await advance("Complete practice");
    await click("Make my plan");
    await field("My response").fill("Try " + secret);
    assert.match(
      await download("Download note"),
      /Try Private test phrase 19427/,
    );
    await click("Rehearse plan");
    await advance();
    await advance();
    assert.equal(await line(), "If I miss a note");
    await advance();
    assert.equal(await line(), "Try " + secret);
    await advance();
    assert.equal(await line(), "Tap one beat.");
    await advance("Complete practice");
    await click("Review an attempt");
    await click("I tried part of it");
    await click("Use smaller step");
    assert.equal(await field("My response").inputValue(), "Tap one beat.");
    await finish();
    await p.reload();
    await button("Guided practice →").waitFor();
    assert.equal(await store(), untouched);
    assert.ok(
      ![...traffic, ...logs, p.url(), await p.locator("body").innerText()]
        .join(" ")
        .includes(secret),
    );
    console.log(
      "Timed, paused, manual, double tap, text, rehearsal, download and private exit passed",
    );
    // Drive a complete session without using Next. Only the final stage lasts a minute.
    await start();
    await enter();
    for (const [index, step] of JSON.parse(example).steps.entries()) {
      await p
        .locator(".gp-phase")
        .filter({ hasText: index + 1 + " / 5" })
        .waitFor();
      assert.equal(await line(), step.affirmation);
      await p.clock.fastForward(step.duration * 60000 + 500);
    }
    await button("Make my plan").waitFor();
    await finish();
    assert.equal(await store(), untouched);
    await click("Library (0)");
    await p.locator('input[accept=".json"]').setInputFiles({
      name: "original.json",
      mimeType: "application/json",
      buffer: Buffer.from(example),
    });
    await button("Play sequence").waitFor();
    assert.equal(await p.locator(".stage").count(), 5);
    await p.reload();
    await start();
    await click("Go straight to a plan");
    await field("When this happens").fill("If I lose the beat");
    await click("Save on device");
    assert.equal(await read(), null);
    await field("Plan name").fill("My test");
    await click("Confirm save");
    await p.getByText(/Plan saved on this device/).waitFor();
    assert.ok((await read()).notes[0].expires > 0);
    await finish();
    await p.reload();
    await start();
    await click("Saved plans");
    await click("Rehearse plan");
    await advance();
    await advance();
    assert.equal(await line(), "If I lose the beat");
    await click("Exit & clear");
    await start();
    await click("Saved plans");
    await click("Review");
    await click("I tried it");
    await button("Revisit my plan").waitFor();
    await click("The moment never came");
    await click("Change the cue");
    assert.equal(
      await field("When this happens").inputValue(),
      "If I lose the beat",
    );
    await click("Review an attempt");
    await click("It didn’t fit");
    await button("Choose a different practice").waitFor();
    await click("I tried part of it");
    assert.equal((await read()).notes[0].reviews.length, 0);
    await click("Record this review");
    await click("Use smaller step");
    await click("Update saved plan");
    await click("Confirm save");
    assert.equal((await read()).notes[0].plan.action, "Tap one beat.");
    await finish();
    await start();
    await click("Saved plans");
    await click("1 recorded review +");
    await p
      .locator(".gp-reviews li")
      .filter({ hasText: "Tried part" })
      .waitFor();
    await click("Delete");
    assert.equal((await read()).notes.length, 0);
    console.log(
      "Compatibility, explicit saving, all review branches, revision and deletion passed",
    );
    await p.setViewportSize({ width: 320, height: 568 });
    await click("Seven visits");
    await checkWidth();
    await field("Choose a focus").selectOption("draft");
    async function visit() {
      await p.getByRole("button", { name: /Notice what usually/ }).click();
      await checkWidth();
      await enter();
      await checkWidth();
      for (let i = 0; i < 4; i++) await advance();
      await advance("Complete practice");
      await click("Mark visit 1 complete");
      await click("All seven visits");
    }
    await visit();
    assert.deepEqual((await read()).visits, {});
    await field("Remember visits for this focus").check();
    assert.deepEqual((await read()).visits, { draft: [0] });
    await p.reload();
    await start();
    await click("Saved plans");
    await click("Continue visits");
    await p.getByText("1 of 7 visits marked").waitFor();
    await field("Remember visits for this focus").uncheck();
    assert.deepEqual((await read()).visits, {});
    await field("Remember visits for this focus").check();
    await click("Saved plans");
    await click("Clear guided data");
    assert.equal(await read(), null);
    assert.equal(
      await p.evaluate((k) => localStorage.getItem(k), journal),
      '["keep me"]',
    );
    await click("Practices");
    await checkWidth();
    await field("Practice").selectOption("ritam");
    await click("Silence");
    await enter();
    assert.equal(await p.locator(".gp-scene").getAttribute("lang"), "sr-Latn");
    await advance();
    await advance();
    assert.equal(await line(), "");
    await click("Quiet minute");
    await button("Finish").waitFor();
    await click("Finish");
    await click("Quiet minute");
    await p.clock.fastForward(61000);
    await button("Guided practice →").waitFor();
    console.log(
      "320px, selected visit storage, deletion scope, Serbian, silence and quiet minute passed",
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await start();
    assert.ok(await field("Self-paced").isChecked());
    assert.ok(await field("Still words").isChecked());
    await field("Practice").selectOption("notice");
    await enter();
    await p.clock.fastForward(500000);
    assert.equal(await p.locator("time").innerText(), "Your pace");
    for (let i = 0; i < 4; i++) await advance();
    await advance("Complete practice");
    assert.equal(await button("Make my plan").count(), 0);
    await finish();
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await start();
    await enter();
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForFunction(
      () => document.querySelector(".gp-more button:nth-child(2)").disabled,
    );
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
    });
    await button("Resume").waitFor();
    await p.keyboard.press("Escape");
    await button("Guided practice →").waitFor();
    await p.evaluate((k) => localStorage.setItem(k, "bad json"), STORAGE);
    await start();
    await p.getByText(/Saved practices are unavailable/).waitFor();
    await click("Saved plans");
    await click("Clear guided data");
    await p.keyboard.press("Escape");
    await p.evaluate(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("blocked");
        },
      }),
    );
    await start();
    await click("Go straight to a plan");
    await click("Save on device");
    await click("Confirm save");
    await p.getByText(/Couldn’t save/).waitFor();
    assert.match(await download("Download note"), /If I miss a note/);
    await finish();
    assert.deepEqual(errors, []);
    if (offline) assert.deepEqual([...new Set(traffic)], [url + " "]);
    console.log(
      "Reduced motion, background pause, keyboard exit, damaged or blocked storage passed",
    );
  } finally {
    await b.close();
  }
})();
