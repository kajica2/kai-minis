// effects.js
// Filter profiles. Each filter owns 5 sliders (id, name, default,
// hint) and its own preset bank. Switching filters re-binds the
// 5 sliders to the new ids and updates the labels live. The
// underlying GLSL uniforms are all u0..u4 plus uTime, uRes, uMaster,
// and a per-filter `uMode` int so the same fragment program can
// dispatch into the right math.

/**
 * @typedef {Object} Effect
 * @property {string} id
 * @property {string} name
 * @property {number} default
 * @property {string} hint
 */

/**
 * @typedef {Object} Preset
 * @property {string} id
 * @property {string} name
 * @property {Object<string,number>} values  map of effect id -> value
 * @property {[string,string,string]} swatch
 * @property {string} description
 */

/**
 * @typedef {Object} Filter
 * @property {string} id
 * @property {string} name
 * @property {string} desc
 * @property {string} swatch     CSS gradient for the filter card
 * @property {Effect[]} effects  exactly 5 entries
 * @property {Preset[]} presets
 * @property {number} mode       integer dispatch for the fragment shader
 */

export const FILTERS = /** @type {Filter[]} */ ([
  {
    id: "liquid-glass",
    name: "Liquid Glass",
    desc: "Refraction, pearling, RGB drift, glitch. The original 5 club-style controls.",
    swatch: "linear-gradient(135deg,#7df9ff 0%,#b07bff 50%,#ff4dd2 100%)",
    mode: 0,
    effects: [
      { id: "liquid", name: "Liquid Glass Distortion", default: 35, hint: "Domain-warped refraction + chromatic split" },
      { id: "pearl",  name: "Pearling / Bubble",       default: 25, hint: "Voronoi cell pearls warp the frame" },
      { id: "grain",  name: "Noise Grain",             default: 18, hint: "Hash-based film grain" },
      { id: "rgbsplit", name: "RGB Split / Chromatic", default: 30, hint: "Per-channel UV offset, direction rotates" },
      { id: "glitch", name: "Glitch / Slice",          default: 20, hint: "Horizontal slice displacement" },
    ],
    presets: [
      { id: "lg-liquid",   name: "Liquid Glass",  values: { liquid:55, pearl:18, grain:8,  rgbsplit:14, glitch:4  }, swatch:["#7df9ff","#b07bff","#ff4dd2"], description:"Refractive glass, soft pearl haze, subtle grain" },
      { id: "lg-pearl",    name: "Pearl Haze",    values: { liquid:18, pearl:70, grain:14, rgbsplit:8,  glitch:0  }, swatch:["#ffd1f0","#c4a8ff","#7df9ff"], description:"Heavy bubble pearls with dreamy haze" },
      { id: "lg-strobe",   name: "Club Strobe",   values: { liquid:40, pearl:30, grain:26, rgbsplit:55, glitch:38 }, swatch:["#ff4dd2","#b07bff","#57e1a4"], description:"Punchy chromatic split + sliced glitch" },
      { id: "lg-vhs",      name: "VHS Vibe",      values: { liquid:22, pearl:10, grain:60, rgbsplit:50, glitch:28 }, swatch:["#ff5470","#ff4dd2","#7df9ff"], description:"Tape grain, RGB drift, occasional slice tear" },
      { id: "lg-neon",     name: "Neon Wash",     values: { liquid:60, pearl:22, grain:12, rgbsplit:36, glitch:10 }, swatch:["#7df9ff","#57e1a4","#b07bff"], description:"Wet neon refraction with light chromatic edges" },
    ],
  },

  {
    id: "vapor",
    name: "Vapor / Haze",
    desc: "Soft bloom, hue shift, blur, dust particles, scanlines. Slow, dreamy, 90s.",
    swatch: "linear-gradient(135deg,#ff9bd2 0%,#b07bff 50%,#7df9ff 100%)",
    mode: 1,
    effects: [
      { id: "bloom",   name: "Bloom",         default: 60, hint: "Soft Gaussian bloom radius" },
      { id: "hue",     name: "Hue Shift",     default: 22, hint: "Rotates hue over the frame" },
      { id: "blur",    name: "Blur",          default: 18, hint: "Directional smear / motion blur" },
      { id: "dust",    name: "Dust",          default: 35, hint: "Floating dust particles" },
      { id: "scan",    name: "Scanlines",     default: 30, hint: "Horizontal scanline density" },
    ],
    presets: [
      { id: "v-sunset",  name: "Sunset 95",  values: { bloom:75, hue:45, blur:22, dust:40, scan:38 }, swatch:["#ff9bd2","#ffb347","#7df9ff"], description:"Saturated sunset glow with slow drift" },
      { id: "v-dream",   name: "Dreamcast",  values: { bloom:85, hue:18, blur:35, dust:55, scan:18 }, swatch:["#c4a8ff","#7df9ff","#ff9bd2"], description:"Heavy bloom, lots of dust, soft scanlines" },
      { id: "v-soft",    name: "Soft Focus", values: { bloom:40, hue:10, blur:55, dust:20, scan:8  }, swatch:["#7df9ff","#b07bff","#ff9bd2"], description:"Almost out of focus, very gentle" },
      { id: "v-night",   name: "Night Bus",  values: { bloom:30, hue:60, blur:30, dust:65, scan:50 }, swatch:["#b07bff","#ff5470","#7df9ff"], description:"Deep magenta with strong scanlines" },
      { id: "v-warm",    name: "Warm Tape",  values: { bloom:50, hue:75, blur:15, dust:25, scan:42 }, swatch:["#ffb347","#ff9bd2","#b07bff"], description:"Warm orange-shifted haze" },
    ],
  },

  {
    id: "crt",
    name: "CRT / VHS",
    desc: "Screen curvature, scanlines, color bleed, vertical jitter, RGB mask.",
    swatch: "linear-gradient(135deg,#57e1a4 0%,#7df9ff 50%,#b07bff 100%)",
    mode: 2,
    effects: [
      { id: "curve",   name: "Curvature",    default: 45, hint: "Barrel distortion (bulge)" },
      { id: "scan",    name: "Scanlines",    default: 55, hint: "Scanline density / darken" },
      { id: "bleed",   name: "Color Bleed",  default: 35, hint: "Horizontal RGB bleed amount" },
      { id: "jitter",  name: "Vertical Jitter", default: 18, hint: "Sub-pixel vertical roll" },
      { id: "mask",    name: "RGB Mask",     default: 28, hint: "Aperture grille / shadow mask" },
    ],
    presets: [
      { id: "c-classic",  name: "CRT Classic", values: { curve:55, scan:65, bleed:30, jitter:8,  mask:40 }, swatch:["#7df9ff","#57e1a4","#ffffff"], description:"PVM monitor look, subtle curve + mask" },
      { id: "c-vhs",      name: "VHS Tape",    values: { curve:18, scan:50, bleed:55, jitter:30, mask:12 }, swatch:["#ff5470","#7df9ff","#b07bff"], description:"Tracking error, strong bleed, light scanlines" },
      { id: "c-trinitron",name: "Trinitron",   values: { curve:35, scan:35, bleed:18, jitter:4,  mask:70 }, swatch:["#7df9ff","#ffffff","#7df9ff"], description:"Aperture grille dominant, almost no curve" },
      { id: "c-broken",   name: "Broken TV",   values: { curve:80, scan:75, bleed:80, jitter:75, mask:25 }, swatch:["#ff5470","#57e1a4","#b07bff"], description:"Heavy distortion + jitter" },
      { id: "c-arcade",   name: "Arcade",      values: { curve:12, scan:80, bleed:10, jitter:2,  mask:55 }, swatch:["#ffb347","#7df9ff","#ff9bd2"], description:"Crisp scanlines, tight mask" },
    ],
  },

  {
    id: "neon",
    name: "Neon Glow",
    desc: "Bloom, edge glow, halftone, color shift, vignette. Cyberpunk, late night.",
    swatch: "linear-gradient(135deg,#ff4dd2 0%,#7df9ff 50%,#57e1a4 100%)",
    mode: 3,
    effects: [
      { id: "bloom",   name: "Bloom Strength", default: 65, hint: "Bright-pixel spread amount" },
      { id: "edge",    name: "Edge Glow",      default: 45, hint: "Sobel-edge neon outline" },
      { id: "halftone",name: "Halftone",       default: 18, hint: "Dot-pattern intensity" },
      { id: "shift",   name: "Color Shift",    default: 30, hint: "Dual-tone neon palette shift" },
      { id: "vignette",name: "Vignette",       default: 35, hint: "Edge falloff" },
    ],
    presets: [
      { id: "n-cyber",  name: "Cyberpunk",  values: { bloom:75, edge:60, halftone:12, shift:45, vignette:50 }, swatch:["#ff4dd2","#7df9ff","#000000"], description:"Magenta + cyan edges, strong bloom" },
      { id: "n-akira",  name: "Akira",      values: { bloom:55, edge:75, halftone:8,  shift:20, vignette:25 }, swatch:["#ff5470","#ffb347","#7df9ff"], description:"Hot orange edge glow" },
      { id: "n-tokyo",  name: "Tokyo Night",values: { bloom:60, edge:50, halftone:25, shift:55, vignette:60 }, swatch:["#7df9ff","#b07bff","#ff4dd2"], description:"Cool blues with strong halftone" },
      { id: "n-blade",  name: "Blade",      values: { bloom:40, edge:85, halftone:5,  shift:10, vignette:70 }, swatch:["#ff4dd2","#7df9ff","#000000"], description:"Sharp edges, dim bloom" },
      { id: "n-club",   name: "Club Neon",  values: { bloom:80, edge:35, halftone:40, shift:30, vignette:20 }, swatch:["#57e1a4","#ff4dd2","#7df9ff"], description:"Heavy bloom + halftone, party vibe" },
    ],
  },

  {
    id: "pixel",
    name: "Pixel / 8-bit",
    desc: "Pixelate, quantize palette, dither, color depth, mosaic block size.",
    swatch: "linear-gradient(135deg,#ffb347 0%,#ff4dd2 50%,#7df9ff 100%)",
    mode: 4,
    effects: [
      { id: "px",      name: "Pixel Size",   default: 35, hint: "Block size in pixels (1..64)" },
      { id: "depth",   name: "Color Depth",  default: 70, hint: "Bits per channel (1..8)" },
      { id: "dither",  name: "Dither",       default: 30, hint: "Bayer / ordered dither strength" },
      { id: "palette", name: "Palette",      default: 0,  hint: "0=RGB, 1=GameBoy, 2=C64, 3=Pink" },
      { id: "mosaic",  name: "Mosaic",       default: 0,  hint: "Random cell breakage" },
    ],
    presets: [
      { id: "p-gameboy", name: "Game Boy",   values: { px:60, depth:25, dither:20, palette:1, mosaic:10 }, swatch:["#9bbc0f","#8bac0f","#0f380f"], description:"4 shades of green, chunky pixels" },
      { id: "p-c64",     name: "Commodore",  values: { px:50, depth:35, dither:35, palette:2, mosaic:5  }, swatch:["#7df9ff","#ff4dd2","#ffb347"], description:"C64 palette with dither" },
      { id: "p-nes",     name: "NES",        values: { px:45, depth:45, dither:15, palette:0, mosaic:0  }, swatch:["#ff5470","#7df9ff","#ffb347"], description:"8-bit console look" },
      { id: "p-pink",    name: "Pink CRT",   values: { px:30, depth:60, dither:50, palette:3, mosaic:20 }, swatch:["#ff9bd2","#ffffff","#ff4dd2"], description:"Soft pink, low-fi dither" },
      { id: "p-mosaic",  name: "Broken",     values: { px:40, depth:50, dither:25, palette:0, mosaic:75 }, swatch:["#ffffff","#7df9ff","#ff4dd2"], description:"Random cell breakage on top of pixelate" },
    ],
  },
]);

/** Look up a filter by id. */
export function findFilter(id) {
  return FILTERS.find((f) => f.id === id) || FILTERS[0];
}

/** Returns the default slider value object for a filter. */
export function defaultValuesFor(filter) {
  const out = {};
  for (const e of filter.effects) out[e.id] = e.default;
  return out;
}

/** Look up a preset within a filter by id. */
export function findPreset(filter, id) {
  return filter.presets.find((p) => p.id === id) || null;
}
