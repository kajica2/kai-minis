import { PRESETS } from "./constants.ts";
import { arrivals, rhythm } from "./wordMotion.ts";
import type { SessionMode } from "./types";
export const themes = {
  "Midnight Aurora": ["#090c20", "#26315d", "#80e6cf", "#c5a7ff", "#f6f7ff"],
  "Ocean Depths": ["#021627", "#06495a", "#4ed2fa", "#72ffbf", "#eeffff"],
  "Golden Hour": ["#23111c", "#623030", "#ffc782", "#fa9990", "#fff8ef"],
  "Japanese Ink": ["#efece4", "#dad6cc", "#943933", "#354d49", "#161619"],
  "Cosmic Dust": ["#0e0424", "#3a166a", "#ee92fd", "#7bbfff", "#ffffff"],
  "Forest Mist": ["#051a15", "#1f443b", "#b5e090", "#8bd6ca", "#f0fff8"],
  "Liquid Glass": ["#142131", "#32455e", "#b9f5ff", "#c9c3ff", "#ffffff"],
  "Neon Dreams": ["#120c22", "#27124c", "#fe78cb", "#45fffe", "#ffffff"],
  "Warm Paper": ["#fff4dc", "#eddac5", "#803e35", "#674a24", "#251d16"],
  "Pure Monochrome": ["#000000", "#000000", "#eeeeee", "#cccccc", "#ffffff"],
};
export const motions = [
  "Drift",
  "Orbit",
  "Constellation",
  "Breath",
  "Rain",
  "Ripple",
  "Galaxy",
  "Bloom",
  "Minimal",
  "Flow",
];
export const defaults = {
  ...rhythm,
  theme: Object.keys(themes)[0],
  motion: "Drift",
  fontFamily: "serif",
  density: 50,
  speed: 45,
  depth: 55,
  glow: 20,
  rotation: 0,
  color: 70,
  accent: false,
  still: false,
};
export type Style = typeof defaults;
export type Stage = {
  mode: SessionMode;
  duration: number;
  seed?: number;
  words: string[];
  affirmation?: string;
  text?: string;
  wpm?: number;
  negativeThought?: string;
};
export type Profile = { name: string; steps: Stage[]; style: Style };
export function preset(
  i = 2,
  duration = 3,
  mode: SessionMode = "kineticField",
): Stage {
  const { words, affirmation } = PRESETS[i];
  return { mode, duration, words, affirmation };
}
export function read<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("kai-kinetic-" + key) ?? "null") ??
      fallback
    );
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem("kai-kinetic-" + key, JSON.stringify(value));
    return true;
  } catch {
    alert("Storage unavailable. Download a copy before leaving.");
    return false;
  }
}
export function validate(data: Profile, modes: string[]) {
  const { steps, name } = data;
  const style = { ...rhythm, ...data.style };
  const valid = (s: unknown, n = 300) =>
    typeof s === "string" && !!s.trim() && s.length <= n;
  if (
    !valid(name) ||
    !Array.isArray(steps) ||
    !steps.length ||
    steps.length > 50 ||
    steps.some(
      (s) =>
        !modes.includes(s.mode) ||
        (s.seed !== undefined && !Number.isInteger(s.seed)) ||
        !Number.isFinite(s.duration) ||
        s.duration < 0 ||
        s.duration > 180 ||
        !Array.isArray(s.words) ||
        !s.words.length ||
        s.words.length > 500 ||
        s.words.some((w) => !valid(w, 500)) ||
        (["kineticField", "subliminalField"].includes(s.mode) &&
          !valid(s.affirmation)) ||
        (s.mode === "thoughtReframing" && !valid(s.negativeThought)) ||
        (s.mode === "textFocus" &&
          (!valid(s.text, 200000) ||
            !Number.isFinite(s.wpm) ||
            s.wpm < 10 ||
            s.wpm > 1500)),
    )
  )
    throw Error();
  if (
    !Object.keys(themes).includes(style.theme) ||
    !motions.includes(style.motion) ||
    !arrivals.includes(style.transition) ||
    style.hold < 2 ||
    style.hold > 12 ||
    style.fade < 0.5 ||
    style.fade > 3 ||
    !["serif", "sans", "mono"].includes(style.fontFamily) ||
    Object.entries(defaults).some(([k, v]) =>
      typeof v === "number"
        ? !(Number.isFinite(style[k]) && style[k] >= 0 && style[k] <= 100)
        : typeof style[k] !== typeof v,
    )
  )
    throw Error();
  return { ...data, style };
}
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "kai-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export const MODES_INFO: Record<
  SessionMode,
  { title: string; description: string }
> = {
  kineticField: {
    title: "Kinetic Field",
    description:
      "Immerse yourself in a field of affirmations. The classic, full-screen kinetic typography experience.",
  },
  subliminalField: {
    title: "Gentle Word Field",
    description:
      "Build a persistent field of words with slowly changing, visible accent words.",
  },
  thoughtReframing: {
    title: "Thought Reframing",
    description:
      "Explore a thought alongside alternative words and perspectives.",
  },
  mindfulObservation: {
    title: "Mindful Observation",
    description:
      "Observe words drifting like clouds. Observe the changing typography at your own pace.",
  },
  somaticBreathing: {
    title: "Somatic Breathing",
    description:
      "Sync your breath with a visual pacemaker that influences the entire environment. Follow at a comfortable pace, or skip.",
  },
  wordStorm: {
    title: "Word Storm",
    description:
      "A high-energy session where words fly across the screen. An energetic typography experiment for brainstorming.",
  },
  textFocus: {
    title: "Text Focus",
    description:
      "Read your own text in paced short lines at a selectable reading speed.",
  },
  mindfulJournaling: {
    title: "Mindful Journaling",
    description:
      "A quiet space to write your thoughts. Entries are saved in browser storage on this site, not encrypted or synced.",
  },
};
