import { exercises } from "./visits.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { validate, MODES_INFO } from "../studio.ts";
import { practices } from "./library.ts";
import {
  compile,
  journeys,
  visits,
  duration,
  startChoices,
  publicProfile,
  rehearse,
  quietPhase,
} from "./sequence.ts";
import { decodeHistory, noteText } from "./storage.ts";

test("Every authored practice is deterministic and portable to the original builder", () => {
  assert.equal(new Set(practices.map((p) => p.id)).size, 8);
  assert.deepEqual(practices.map(duration), [3, 3, 3, 3, 3, 3, 7, 7]);
  for (const p of practices) {
    const profile = publicProfile(p);
    const initial = compile(p, startChoices);
    assert.deepEqual(validate(profile, Object.keys(MODES_INFO)), profile);
    assert.equal(p.phases.length, 5);
    assert.deepEqual(
      initial.map((x) => x.stage),
      profile.steps,
    );
    assert.deepEqual(compile(p, startChoices), initial);
    assert.equal(initial.at(-1).style.motion, "Minimal");
    for (const phase of p.phases) {
      assert.ok(phase.name && phase.line && phase.seconds > 0);
      assert.ok(phase.words.length >= 3);
      assert.equal(new Set(phase.words).size, phase.words.length);
    }
    assert.ok(p.soft && p.question);
    assert.ok(!p.plan || (p.plan.cue && p.plan.action && p.plan.smaller));
  }
});
test("Alternatives, silence, values and rehearsal never alter the public example", () => {
  for (const p of practices) {
    const initial = publicProfile(p);
    for (const [phrase, line] of [
      ["Softer", p.soft],
      ["Question", p.question],
      ["My words", "Private phrase"],
      ["Silence", ""],
    ]) {
      const phase = compile(p, {
        phrase,
        value: "Choice",
        own: " Private phrase ",
      });
      assert.equal(phase[1].stage.affirmation, "Choice · " + p.phases[1].line);
      assert.equal(phase[2].stage.affirmation, line);
      if (!line) assert.deepEqual(phase[2].stage.words, []);
    }
    if (p.plan) {
      for (const smaller of ["Small", ""]) {
        const steps = rehearse(p, {
          cue: "Private cue",
          action: "Private response",
          smaller,
        }).slice(2);
        assert.deepEqual(
          steps.map((x) => x.stage.affirmation),
          ["Private cue", "Private response", smaller || "Private response"],
        );
        assert.ok(steps.every((x) => !x.stage.words.length));
      }
    }
    assert.deepEqual(publicProfile(p), initial);
  }
  assert.equal(quietPhase.stage.duration, 1);
  assert.ok(quietPhase.style.still && !quietPhase.stage.words.length);
});
test("Each of the 35 visits asks a distinct question within each focus and lasts three minutes", () => {
  assert.equal(journeys.length, 5);
  assert.equal(visits.length, 7);
  const all = new Set();
  for (const p of journeys) {
    const questions = new Set();
    visits.forEach((v, i) => {
      const steps = compile(p, { ...startChoices, phrase: "Softer" }, i);
      assert.equal(
        steps.reduce((total, x) => total + x.stage.duration, 0),
        3,
      );
      assert.equal(steps[2].stage.affirmation, p.soft);
      assert.equal(steps[3].stage.affirmation, exercises[p.id][i][1]);
      assert.equal(steps[1].stage.affirmation, exercises[p.id][i][0]);
      all.add(steps[3].stage.affirmation);
      all.add(steps[1].stage.affirmation);
      questions.add(steps[1].stage.affirmation);
    });
    assert.equal(questions.size, 7);
  }
  assert.equal(all.size, 70);
});
test("History drops expired records, deduplicates visit marks and fails closed on invalid data", () => {
  const note = {
    id: "a",
    practice: "return",
    name: "Test",
    reviews: [{ date: 9, outcome: "Tried part" }],
    plan: { cue: "If I pause", action: "Try once", smaller: "" },
    expires: 0,
  };
  const encode = (notes, visits = {}) =>
    decodeHistory(JSON.stringify({ notes, visits }), 10);
  const live = { ...note, id: "b", expires: 11 };
  assert.deepEqual(
    encode([note, { ...note, id: "expired", expires: 10 }, live], {
      return: [0, 6, 0],
    }),
    { notes: [note, live], visits: { return: [0, 6] } },
  );
  assert.equal(noteText(note.plan), "If I pause\nTry once");
  for (const invalid of [
    { practice: "bad" },
    { reviews: [{ date: 0, outcome: "corrupt" }] },
    { plan: null },
    { expires: -1 },
    { name: "x".repeat(61) },
  ])
    assert.throws(() => encode([{ ...note, ...invalid }]));
  for (const invalid of [
    { x: [4] },
    { return: [7] },
    { return: ["1"] },
    { return: [null] },
  ])
    assert.throws(() => encode([], invalid));
  assert.throws(() => decodeHistory("broken"));
});
