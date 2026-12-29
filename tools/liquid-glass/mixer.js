// mixer.js
// Two icon-only rows that sit BETWEEN the filter picker and the sliders:
//
//   Row 1: Effects (multi-select)  — Posterize, Solarize, Invert, Threshold, Channel Mix
//   Row 2: Blends  (single-select) — Normal, Multiply, Additive, Subtract, Hard Light, Difference
//
// Each row is a horizontal strip of glass icon buttons. The Effects
// row is multi-select (toggle on/off, the bitfield is OR'd into a
// single int uniform). The Blends row is single-select (radio-style,
// one int uniform).
//
// Icons come from the centralized Lucide-style icons module.

import { ICONS } from "./icons.js";

const _ico = (name) => ICONS[name].replace('width="22" height="22"', 'width="18" height="18"');

// ---------------- ICON SETS ----------------

export const EFFECTS = [
  {
    id: "posterize",
    title: "Posterize",
    svg: _ico("posterize"),
  },
  {
    id: "solarize",
    title: "Solarize",
    svg: _ico("solarize"),
  },
  {
    id: "invert",
    title: "Invert",
    svg: _ico("invert"),
  },
  {
    id: "threshold",
    title: "Threshold",
    svg: _ico("threshold"),
  },
  {
    id: "channelmix",
    title: "Channel Mix",
    svg: _ico("channelMix"),
  },
];

export const BLENDS = [
  {
    id: "normal",
    title: "Normal",
    svg: _ico("blendNormal"),
  },
  {
    id: "multiply",
    title: "Multiply",
    svg: _ico("blendMultiply"),
  },
  {
    id: "additive",
    title: "Additive",
    svg: _ico("blendAdditive"),
  },
  {
    id: "subtract",
    title: "Subtract",
    svg: _ico("blendSubtract"),
  },
  {
    id: "hardlight",
    title: "Hard Light",
    svg: _ico("blendHard"),
  },
  {
    id: "difference",
    title: "Difference",
    svg: _ico("blendDiff"),
  },
];

// Map of effect/blend id -> bit position in the flags uniform.
// Effects get bits 0..4, blends are single-int so they live in uBlendMode.
export function effectsToFlags(ids) {
  let f = 0;
  for (const id of ids) {
    const idx = EFFECTS.findIndex((e) => e.id === id);
    if (idx >= 0) f |= (1 << idx);
  }
  return f;
}

export function blendToIndex(id) {
  const idx = BLENDS.findIndex((b) => b.id === id);
  return idx < 0 ? 0 : idx;
}
