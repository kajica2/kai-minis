import { defaults, type Profile, type Style, type Stage } from "../studio.ts";
import { practices, type Plan, type Practice } from "./library.ts";

import { visits, exercises } from "./visits.ts";
export { visits };
export type Choices = {
  phrase: "Original" | "Softer" | "Question" | "My words" | "Silence";
  own: string;
  value: string;
};
export const startChoices: Choices = { phrase: "Original", own: "", value: "" };
export function chosenLine(p: Practice, c: Choices) {
  return {
    Original: p.phases[2].line,
    Softer: p.soft,
    Question: p.question,
    "My words": c.own.trim(),
    Silence: "",
  }[c.phrase];
}
export const journeys = practices.filter((p) => p.plan && exercises[p.id]);
export function practiceStyle(p: Practice): Style {
  const long = duration(p) === 7;
  return {
    ...defaults,
    theme: p.theme,
    transition: p.transition,
    still: p.still,
    speed: long ? 22 : 26,
    density: long ? 23 : 32,
    depth: long ? 22 : 38,
    glow: long ? 4 : 6,
    color: 48,
    fade: long ? 2 : 1.5,
    hold: long ? 8 : 6,
  };
}
export function duration(p: Practice) {
  return p.phases.reduce((n, x) => n + x.seconds, 0) / 60;
}
// Portable profiles always contain the original public prompts. A user's
// answers never pass through session export, recent presets or the audio mixer.
export function publicProfile(p: Practice): Profile {
  return {
    name: p.title + " · " + duration(p) + " min",
    style: practiceStyle(p),
    steps: p.phases.map((x, i) => ({
      mode: "kineticField",
      duration: x.seconds / 60,
      words: [...x.words],
      affirmation: x.line,
      seed: p.seed + i,
    })),
  };
}
export type Phase = { name: string; stage: Stage; style: Style };
export function compile(
  p: Practice,
  c: Choices,
  visit: number | null = null,
): Phase[] {
  const profile = publicProfile(p);
  const v = visit === null ? null : visits[visit];
  const exercise = visit === null ? null : exercises[p.id]?.[visit];
  // A visit frames the same real situation with a different question and exercise.
  const chosen = chosenLine(p, c);
  return profile.steps.map((stage, i) => {
    let { name } = p.phases[i];
    if (v && exercise) {
      const original = stage.affirmation!;
      name = ["Arrive", v.name, "Try your words", "Explore", "Carry forward"][
        i
      ];
      stage.affirmation = [
        original,
        exercise[0],
        chosen,
        exercise[1],
        v.end ?? p.phases[4].line,
      ][i];
      if (i === 1 || i === 3 || i === 4) {
        stage.words = [...new Set([...v.words, ...stage.words.slice(0, 3)])];
      }
    }
    if (i === 1 && c.value) {
      stage.affirmation = c.value + " · " + stage.affirmation;
      stage.words = stage.words.filter((w) => w !== c.value);
    }
    if (i === 2) {
      stage.affirmation = chosen;
      if (!chosen) {
        stage.words = [];
        name = p.locale === "sr-Latn" ? "Tišina" : "Quiet pause";
      }
    }
    // The final phase clears the surrounding field, leaving the takeaway alone.
    const style = {
      ...profile.style,
      density: [18, 27, 21, 24, 0][i],
      motion: i === 4 ? "Minimal" : "Drift",
    };
    return { name, stage, style };
  });
}
// Rehearse the edited response in memory, without requiring a saved copy.
// Separate the cue from the response so even longer answers stay readable.
export function rehearse(p: Practice, plan: Plan): Phase[] {
  const prompts =
    p.locale === "sr-Latn"
      ? ["Moj znak", "Moj odgovor", "Manji korak"]
      : ["My cue", "My response", "A smaller option"];
  const phases = compile(p, startChoices);
  const steps = [plan.cue, plan.action, plan.smaller.trim() || plan.action];
  steps.forEach((text, i) => {
    const phase = phases[i + 2];
    phase.name = prompts[i === 2 && !plan.smaller.trim() ? 1 : i];
    phase.stage.affirmation = text.trim();
    phase.stage.words = [];
  });
  return phases;
}
export const quietPhase: Phase = {
  name: "A quiet minute",
  stage: {
    mode: "kineticField",
    duration: 1,
    words: [],
    affirmation: "There is nothing to finish here.",
  },
  style: {
    ...defaults,
    still: true,
    motion: "Minimal",
    theme: "Forest Mist",
    glow: 0,
  },
};
