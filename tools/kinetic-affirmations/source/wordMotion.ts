import type { SessionMode } from "./types";
import { uniqueWords } from "./wordSource.ts";

export const arrivals = ["Dissolve", "Rise", "Bloom", "Glide", "Mix"];
export const rhythm = { transition: "Rise", hold: 5, fade: 1.5 };
export type Rhythm = typeof rhythm;

export function smooth(x: number) {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
}

export function timingFor(mode: SessionMode, style: Rhythm): Rhythm {
  const gentle = mode === "subliminalField";
  return {
    transition: style.transition,
    hold: style.hold * (gentle ? 2 : mode === "mindfulObservation" ? 2.4 : 1),
    fade: style.fade * (gentle ? 1.5 : 1),
  };
}

export const cycleSeconds = ({ hold, fade }: Rhythm) => hold + 2 * fade + 0.2;

// Keep the central phrase steady. Surrounding words meet at zero opacity at the seam.
export function loopOpacity(t: number, duration: number) {
  return smooth(Math.min(t, duration - t) / 0.65);
}

// Reproducible for scrubbing and export, independent of the number of frames drawn.
function shuffle<T>(input: T[], seed: number) {
  const list = input.slice();
  for (let i = list.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function wordTimeline(
  source: string[],
  capacity: number,
  timing: Rhythm,
  seed = 17,
) {
  const words = shuffle(uniqueWords(source), seed);
  // A spare entry lets a slot receive a different word even for short lists.
  const count = Math.min(capacity, Math.max(1, words.length - 1), words.length);
  const ranks = shuffle(
    Array.from({ length: count }, (_, i) => i),
    seed + 8191,
  );
  const { hold, fade, transition } = timing;
  const cycle = cycleSeconds(timing);
  function sample(slot: number, time: number, still = false) {
    const fixed = still || words.length === 1;
    if (fixed) time = 0;
    const rank = ranks[slot];
    const turns = time / cycle + 1 - (rank + 0.5) / count;
    const round = Math.floor(turns);
    // The live indices are always a contiguous window in a circular deck.
    const index = rank + round * count;
    const text = words[index % words.length];
    const age = (turns - round) * cycle;
    const enter = fixed ? 1 : smooth(age / fade);
    const exit = fixed ? 1 : smooth((cycle - 0.2 - age) / fade);
    const progress = fixed ? 0.5 : age / cycle;
    const kind = transition === "Mix" ? arrivals[index % 4] : transition;
    // Let the type become visible before finishing its movement.
    const offset = exit ** 2 - enter ** 2;
    return {
      text,
      index,
      alpha: enter * exit,
      progress,
      lane: fixed ? 0 : Math.min(1, (age / (hold + fade * 2)) * 2 - 1),
      lift: kind === "Rise" ? offset : 0,
      slide: kind === "Glide" ? offset : 0,
      scale: kind === "Bloom" ? 0.62 + 0.38 * enter * exit : 1,
    };
  }
  return { count, cycle, sample };
}
