// combos.js
// Curated "creative combos" — a saved combination of:
//   filter (mode) + 5 slider values + effect bitfield + blend mode
//
// Unlike the per-filter preset banks, combos are GLOBAL: they reach
// across the rows above and set the whole stack at once.

/**
 * @typedef {Object} Combo
 * @property {string} id
 * @property {string} name
 * @property {string} desc
 * @property {string} svg        small icon (24x24) shown in the row
 * @property {string} filterId   one of the FILTERS ids
 * @property {Object<string,number>} sliders  map of effect id -> 0..100
 * @property {number} effects    bitfield matching effects.js conventions
 * @property {string} blendId    one of the BLENDS ids
 * @property {[string,string,string]} swatch gradient stops
 */

export const COMBOS = [
  {
    id: "sunset-club",
    name: "Sunset Club",
    desc: "Vapor haze with magenta hue + additive blend",
    filterId: "vapor",
    sliders: { bloom: 80, hue: 60, blur: 22, dust: 45, scan: 38 },
    effects: 1 | 16, // posterize + channel mix
    blendId: "additive",
    swatch: ["#ff9bd2", "#ffb347", "#7df9ff"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <defs><linearGradient id="cs1" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ff9bd2"/><stop offset="1" stop-color="#ffb347"/>
      </linearGradient></defs>
      <circle cx="16" cy="20" r="9" fill="url(#cs1)"/>
      <rect x="0" y="22" width="32" height="10" fill="#7df9ff" opacity=".4"/>
    </svg>`,
  },
  {
    id: "glitch-riot",
    name: "Glitch Riot",
    desc: "Liquid Glass + invert + subtract blend",
    filterId: "liquid-glass",
    sliders: { liquid: 80, pearl: 50, grain: 30, rgbsplit: 70, glitch: 60 },
    effects: 4, // invert
    blendId: "subtract",
    swatch: ["#ff4dd2", "#7df9ff", "#000000"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="3" y="6"  width="26" height="3" fill="#ff4dd2"/>
      <rect x="3" y="11" width="20" height="3" fill="#7df9ff"/>
      <rect x="3" y="16" width="14" height="3" fill="#fff"/>
      <rect x="3" y="21" width="22" height="3" fill="#ff4dd2"/>
    </svg>`,
  },
  {
    id: "neon-noir",
    name: "Neon Noir",
    desc: "Neon glow + threshold + hard light",
    filterId: "neon",
    sliders: { bloom: 50, edge: 80, halftone: 8, shift: 30, vignette: 70 },
    effects: 8, // threshold
    blendId: "hardlight",
    swatch: ["#ff2bd6", "#00f0ff", "#000"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <circle cx="16" cy="16" r="4" fill="#fff"/>
      <circle cx="16" cy="16" r="9" fill="none" stroke="#ff2bd6" stroke-width="1.6"/>
      <circle cx="16" cy="16" r="13" fill="none" stroke="#00f0ff" stroke-width="1.2"/>
    </svg>`,
  },
  {
    id: "pixel-punk",
    name: "Pixel Punk",
    desc: "Pixel filter, dither, channel mix + difference",
    filterId: "pixel",
    sliders: { px: 50, depth: 35, dither: 60, palette: 2, mosaic: 25 },
    effects: 16, // channel mix
    blendId: "difference",
    swatch: ["#ffeb3b", "#ff5252", "#7df9ff"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="5"  y="5"  width="6" height="6" fill="#ffeb3b"/>
      <rect x="13" y="5"  width="6" height="6" fill="#ff5252"/>
      <rect x="21" y="5"  width="6" height="6" fill="#7df9ff"/>
      <rect x="5"  y="13" width="6" height="6" fill="#ff5252"/>
      <rect x="13" y="13" width="6" height="6" fill="#7df9ff"/>
      <rect x="21" y="13" width="6" height="6" fill="#ffeb3b"/>
      <rect x="5"  y="21" width="6" height="6" fill="#7df9ff"/>
      <rect x="13" y="21" width="6" height="6" fill="#ffeb3b"/>
      <rect x="21" y="21" width="6" height="6" fill="#ff5252"/>
    </svg>`,
  },
  {
    id: "crt-romance",
    name: "CRT Romance",
    desc: "CRT curvature + scanlines + multiply blend",
    filterId: "crt",
    sliders: { curve: 50, scan: 70, bleed: 45, jitter: 12, mask: 55 },
    effects: 0,
    blendId: "multiply",
    swatch: ["#7df9ff", "#ff4dd2", "#000"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="4" y="6" width="24" height="18" rx="3" fill="none" stroke="#7df9ff" stroke-width="1.6"/>
      <line x1="4" y1="11" x2="28" y2="11" stroke="#7df9ff" stroke-width="0.6" opacity=".5"/>
      <line x1="4" y1="15" x2="28" y2="15" stroke="#7df9ff" stroke-width="0.6" opacity=".5"/>
      <line x1="4" y1="19" x2="28" y2="19" stroke="#7df9ff" stroke-width="0.6" opacity=".5"/>
      <path d="M9 26 L13 30 L19 30 L23 26" fill="none" stroke="#7df9ff" stroke-width="1.4"/>
    </svg>`,
  },
  {
    id: "vapor-dream",
    name: "Vapor Dream",
    desc: "Vapor + solarize + difference blend",
    filterId: "vapor",
    sliders: { bloom: 70, hue: 30, blur: 40, dust: 55, scan: 25 },
    effects: 2, // solarize
    blendId: "difference",
    swatch: ["#c4a8ff", "#7df9ff", "#ff9bd2"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <path d="M4 18 Q11 12, 16 18 T28 18" fill="none" stroke="#c4a8ff" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M4 23 Q11 17, 16 23 T28 23" fill="none" stroke="#7df9ff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
      <path d="M4 13 Q11 7, 16 13 T28 13" fill="none" stroke="#ff9bd2" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>
    </svg>`,
  },
  {
    id: "neon-rave",
    name: "Neon Rave",
    desc: "Neon glow + posterize + normal blend",
    filterId: "neon",
    sliders: { bloom: 80, edge: 30, halftone: 40, shift: 70, vignette: 20 },
    effects: 1, // posterize
    blendId: "normal",
    swatch: ["#57e1a4", "#ff2bd6", "#00f0ff"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="3"  y="3"  width="13" height="13" fill="#57e1a4"/>
      <rect x="16" y="3"  width="13" height="13" fill="#ff2bd6"/>
      <rect x="3"  y="16" width="13" height="13" fill="#00f0ff"/>
      <rect x="16" y="16" width="13" height="13" fill="#ffeb3b"/>
    </svg>`,
  },
  {
    id: "vhs-lost",
    name: "VHS Lost Tape",
    desc: "Liquid Glass + bleed + invert + additive",
    filterId: "liquid-glass",
    sliders: { liquid: 30, pearl: 8, grain: 80, rgbsplit: 65, glitch: 35 },
    effects: 4 | 2, // invert + solarize
    blendId: "additive",
    swatch: ["#ff5470", "#7df9ff", "#ff4dd2"],
    svg: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="3" y="9"  width="26" height="14" rx="1" fill="none" stroke="#7df9ff" stroke-width="1.6"/>
      <circle cx="10" cy="16" r="3" fill="none" stroke="#7df9ff" stroke-width="1.2"/>
      <circle cx="10" cy="16" r="1" fill="#ff5470"/>
      <line x1="17" y1="13" x2="26" y2="13" stroke="#7df9ff" stroke-width="1.2"/>
      <line x1="17" y1="17" x2="26" y2="17" stroke="#7df9ff" stroke-width="1.2"/>
    </svg>`,
  },
];

export function findCombo(id) {
  return COMBOS.find((c) => c.id === id) || null;
}

/**
 * Apply a combo's slider values + effects + blend into the global
 * state shape. Caller still has to set the base filter via
 * `currentFilter` based on `combo.filterId`.
 */
export function applyComboValues(combo, state, blendToIndexFn) {
  if (!combo) return;
  if (combo.sliders) {
    for (const [k, v] of Object.entries(combo.sliders)) {
      state.sliderValues[k] = v;
    }
  }
  if (typeof combo.effects === "number") {
    state.effects = combo.effects;
  }
  if (combo.blendId && typeof blendToIndexFn === "function") {
    state.blend = blendToIndexFn(combo.blendId);
  }
}
