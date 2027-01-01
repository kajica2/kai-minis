import test from "node:test";
import assert from "node:assert/strict";
import { collections } from "./vocabulary.ts";
import {
  wordTimeline,
  arrivals,
  rhythm,
  timingFor,
  cycleSeconds,
  loopOpacity,
} from "./wordMotion.ts";
import { parseList, uniqueWords, keywords } from "./wordSource.ts";
import { defaults, validate, preset } from "./studio.ts";

test("Collection names and entries within each set are unique", () => {
  assert.equal(
    new Set(collections.map((p) => p.name)).size,
    collections.length,
  );
  assert.ok(collections.length >= 24);
  assert.ok(
    uniqueWords(
      collections.flatMap((p) => p.words),
      1000,
    ).length >= 505,
  );
  for (const p of collections) {
    assert.deepEqual(uniqueWords(p.words), p.words, p.name);
    assert.ok(p.words.length >= 24);
  }
});

test("Every list size rotates through all entries with no simultaneous duplicates", () => {
  for (let size = 1; size <= 500; size++) {
    const words = Array.from({ length: size }, (_, i) => String(i));
    const deck = wordTimeline(words, 1 + (size % 35), rhythm, 294 + size);
    const seen = new Set();
    for (let step = 0; step <= size + deck.count; step++) {
      const now = (step * deck.cycle) / deck.count;
      const unique = new Set();
      for (let slot = 0; slot < deck.count; slot++) {
        const { text, alpha } = deck.sample(slot, now);
        if (alpha > 0.99) seen.add(text);
        unique.add(text);
      }
      assert.equal(unique.size, deck.count);
    }
    assert.equal(seen.size, size);
  }
});
test("Transitions ease up, hold, ease down and swap at zero opacity", () => {
  for (const transition of arrivals)
    for (const fade of [0.5, 1.5, 3]) {
      const hold = 6;
      const deck = wordTimeline(["a", "b", "c"], 1, { transition, hold, fade });
      // With one slot its first boundary is at half a cycle.
      const frame = (age) => deck.sample(0, deck.cycle / 2 + age);
      assert.equal(frame(-0.05).alpha, 0);
      assert.notEqual(frame(-0.05).text, frame(0.05).text);
      assert.equal(frame(0).alpha, 0);
      let prev = 0;
      for (let i = 0; i <= 50; i++) {
        const rising = frame((i * fade) / 50);
        assert.ok(rising.alpha >= prev);
        assert.ok(
          Math.abs(
            frame(2 * fade + hold - (i * fade) / 50).alpha - rising.alpha,
          ) < 1e-10,
        );
        prev = rising.alpha;
        const held = frame(fade + (hold * i) / 50);
        assert.ok(held.alpha > 1 - 1e-10 && Math.abs(held.lane) <= 1);
      }
    }
});
test("Still, single-word and seeded playback stay consistent when seeking", () => {
  const words = collections[2].words.slice();
  const a = wordTimeline(words, 7, rhythm, 33),
    b = wordTimeline(words, 7, rhythm, 33);
  assert.equal(wordTimeline([], 3, rhythm).count, 0);
  assert.equal(wordTimeline(words, 0, rhythm).count, 0);
  assert.deepEqual(a.sample(3, 0, true), a.sample(3, 999, true));
  const one = wordTimeline(["Rest", "rest"], 8, rhythm);
  assert.deepEqual(one.sample(0, 0), one.sample(0, 99));
  for (const t of [1000, 1, 0, 2.14])
    assert.deepEqual(a.sample(2, t), b.sample(2, t));
  assert.deepEqual(words, collections[2].words);
});
test("List import preserves phrases, case and accents, with clear limits", () => {
  assert.deepEqual(
    parseList("Cafe\u0301\nCAFÉ;can't,can’t\t  Come   home \r\n海").list,
    ["Café", "can't", "Come home", "海"],
  );
  assert.ok(parseList("a".repeat(501)).error);
  assert.ok(
    parseList(Array.from({ length: 501 }, (_, i) => String(i)).join(",")).error,
  );
});
test("Local keywords handle accented and Cyrillic words, limits and fallback", () => {
  const input = "The rain and the fox. Мир и тишина. Mir i tišina. RAIN.";
  const verify = () =>
    assert.deepEqual(
      new Set(keywords(input)),
      new Set(["rain", "fox", "Мир", "тишина", "Mir", "tišina"]),
    );
  verify();
  assert.equal(keywords(input, 3).length, 3);
  assert.deepEqual(keywords("the 99 and"), []);
  const original = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    verify();
  } finally {
    Intl.Segmenter = original;
  }
});
test("Old profiles receive timing defaults and invalid timing is rejected", () => {
  const { hold, fade, transition, ...style } = defaults;
  const old = { name: "Older session", steps: [preset()], style };
  const read = (p) => validate(p, ["kineticField"]);
  assert.deepEqual(read(old).style, defaults);
  for (const update of [
    { fade: 0 },
    { hold: Infinity },
    { transition: "Flash" },
    { hold: 13 },
  ]) {
    assert.throws(() => read({ ...old, style: { ...style, ...update } }));
  }
});

test("Cycle length follows each mode and loop endpoints match", () => {
  for (const [mode, expected] of [
    ["kineticField", 8.2],
    ["subliminalField", 14.7],
    ["mindfulObservation", 15.2],
  ]) {
    const t = timingFor(mode, rhythm);
    assert.equal(cycleSeconds(t), expected);
    assert.equal(loopOpacity(0, expected), 0);
    assert.equal(loopOpacity(expected, expected), 0);
    assert.equal(loopOpacity(expected / 2, expected), 1);
  }
});
