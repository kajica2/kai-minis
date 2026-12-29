// fx-presets.js
// 15+ parameter presets per FX effect. Tapping an FX chip cycles
// through these — the chip stays "on" (bitfield stays set) and
// the *parameters* animate to a new combination. So instead of a
// plain on/off, the filter evolves through subtle variants every tap.
//
// Each preset is a {key, name, params} object where params are the
// uniform floats the WebGL shader reads.

export const FX_PRESETS = {
  // -------- POSTERIZE --------
  // uPostLevels (2..16), uPostSoft (0..1)
  posterize: [
    { key: "p2-soft",  name: "2 bands, soft",      params: { postLevels: 2,  postSoft: 0.5  } },
    { key: "p3",       name: "3 bands",            params: { postLevels: 3,  postSoft: 1.0  } },
    { key: "p4",       name: "4 bands",            params: { postLevels: 4,  postSoft: 1.0  } },
    { key: "p4-soft",  name: "4 bands, soft",      params: { postLevels: 4,  postSoft: 0.6  } },
    { key: "p5",       name: "5 bands",            params: { postLevels: 5,  postSoft: 1.0  } },
    { key: "p6-warm",  name: "6 bands, soft",      params: { postLevels: 6,  postSoft: 0.7  } },
    { key: "p8",       name: "8 bands",            params: { postLevels: 8,  postSoft: 1.0  } },
    { key: "p10",      name: "10 bands",           params: { postLevels: 10, postSoft: 1.0  } },
    { key: "p12-soft", name: "12 bands, soft",     params: { postLevels: 12, postSoft: 0.4  } },
    { key: "p16",      name: "16 bands (heavy)",   params: { postLevels: 16, postSoft: 1.0  } },
    { key: "p3-glow",  name: "3 bands, glow",      params: { postLevels: 3,  postSoft: 0.2  } },
    { key: "p5-neon",  name: "5 bands, neon",      params: { postLevels: 5,  postSoft: 0.85 } },
    { key: "p7-pastel",name: "7 bands, pastel",    params: { postLevels: 7,  postSoft: 0.55 } },
    { key: "p9-arcade",name: "9 bands, arcade",    params: { postLevels: 9,  postSoft: 0.95 } },
    { key: "p14-mild", name: "14 bands, mild",     params: { postLevels: 14, postSoft: 0.65 } },
  ],

  // -------- SOLARIZE --------
  // uSolarMid (0..1), uSolarSoft (0..1)
  solarize: [
    { key: "s-mid",    name: "Solarize 0.50",      params: { solarMid: 0.50, solarSoft: 0.05 } },
    { key: "s-low",    name: "Solarize 0.30",      params: { solarMid: 0.30, solarSoft: 0.05 } },
    { key: "s-high",   name: "Solarize 0.70",      params: { solarMid: 0.70, solarSoft: 0.05 } },
    { key: "s-soft",   name: "Solarize soft",      params: { solarMid: 0.50, solarSoft: 0.30 } },
    { key: "s-softHi", name: "Solarize soft 0.6",  params: { solarMid: 0.60, solarSoft: 0.30 } },
    { key: "s-bleach", name: "Bleach bypass",      params: { solarMid: 0.45, solarSoft: 0.45 } },
    { key: "s-amber",  name: "Amber solarize",     params: { solarMid: 0.55, solarSoft: 0.20 } },
    { key: "s-cinema", name: "Cinema bleach",      params: { solarMid: 0.40, solarSoft: 0.50 } },
    { key: "s-hazy",   name: "Hazy solarize",      params: { solarMid: 0.50, solarSoft: 0.15 } },
    { key: "s-vivid",  name: "Vivid solarize",     params: { solarMid: 0.50, solarSoft: 0.02 } },
    { key: "s-cool",   name: "Cool solarize",      params: { solarMid: 0.65, solarSoft: 0.25 } },
    { key: "s-warm",   name: "Warm solarize",      params: { solarMid: 0.35, solarSoft: 0.25 } },
    { key: "s-bright", name: "Bright solarize",    params: { solarMid: 0.80, solarSoft: 0.10 } },
    { key: "s-dark",   name: "Dark solarize",      params: { solarMid: 0.20, solarSoft: 0.10 } },
    { key: "s-wide",   name: "Wide solarize",      params: { solarMid: 0.50, solarSoft: 0.80 } },
  ],

  // -------- INVERT --------
  // uInvertAmt (0..1)
  invert: [
    { key: "i-full",   name: "Full invert",        params: { invertAmt: 1.0  } },
    { key: "i-soft",   name: "Soft invert 0.7",    params: { invertAmt: 0.70 } },
    { key: "i-mid",    name: "Mid invert 0.5",     params: { invertAmt: 0.50 } },
    { key: "i-25",     name: "Quarter invert",     params: { invertAmt: 0.25 } },
    { key: "i-10",     name: "Faint invert",       params: { invertAmt: 0.10 } },
    { key: "i-bias-r", name: "Invert R only",      params: { invertAmt: 1.0  } }, // mode hint, applied in shader via blend
    { key: "i-80",     name: "Invert 0.8",         params: { invertAmt: 0.80 } },
    { key: "i-60",     name: "Invert 0.6",         params: { invertAmt: 0.60 } },
    { key: "i-30",     name: "Invert 0.3",         params: { invertAmt: 0.30 } },
    { key: "i-15",     name: "Invert 0.15",        params: { invertAmt: 0.15 } },
    { key: "i-90",     name: "Invert 0.9",         params: { invertAmt: 0.90 } },
    { key: "i-40",     name: "Invert 0.4",         params: { invertAmt: 0.40 } },
    { key: "i-20",     name: "Invert 0.2",         params: { invertAmt: 0.20 } },
    { key: "i-05",     name: "Invert 0.05",        params: { invertAmt: 0.05 } },
    { key: "i-95",     name: "Invert 0.95",        params: { invertAmt: 0.95 } },
  ],

  // -------- THRESHOLD --------
  // uThresh (0..1), uThreshSoft (0..1)
  threshold: [
    { key: "t-50",     name: "Threshold 0.50",     params: { thresh: 0.50, threshSoft: 0.0  } },
    { key: "t-30",     name: "Threshold 0.30",     params: { thresh: 0.30, threshSoft: 0.0  } },
    { key: "t-70",     name: "Threshold 0.70",     params: { thresh: 0.70, threshSoft: 0.0  } },
    { key: "t-20",     name: "Threshold 0.20",     params: { thresh: 0.20, threshSoft: 0.0  } },
    { key: "t-80",     name: "Threshold 0.80",     params: { thresh: 0.80, threshSoft: 0.0  } },
    { key: "t-50-d1",  name: "Threshold dither 1", params: { thresh: 0.50, threshSoft: 0.5  } },
    { key: "t-50-d2",  name: "Threshold dither 2", params: { thresh: 0.50, threshSoft: 1.0  } },
    { key: "t-30-d",   name: "Threshold 0.30 d",   params: { thresh: 0.30, threshSoft: 0.7  } },
    { key: "t-70-d",   name: "Threshold 0.70 d",   params: { thresh: 0.70, threshSoft: 0.7  } },
    { key: "t-10",     name: "Threshold 0.10",     params: { thresh: 0.10, threshSoft: 0.0  } },
    { key: "t-90",     name: "Threshold 0.90",     params: { thresh: 0.90, threshSoft: 0.0  } },
    { key: "t-40-d",   name: "Threshold 0.40 d",   params: { thresh: 0.40, threshSoft: 0.5  } },
    { key: "t-60-d",   name: "Threshold 0.60 d",   params: { thresh: 0.60, threshSoft: 0.5  } },
    { key: "t-mid",    name: "Threshold mid",      params: { thresh: 0.50, threshSoft: 0.25 } },
    { key: "t-soft",   name: "Threshold soft 0.5", params: { thresh: 0.50, threshSoft: 0.85 } },
  ],

  // -------- CHANNEL MIX --------
  // uChannelMode 0..6
  channelmix: [
    { key: "c-rgb",    name: "Normal",             params: { channelMode: -1.0 } }, // -1 = noop
    { key: "c-red",    name: "Red channel",        params: { channelMode: 0.0  } },
    { key: "c-green",  name: "Green channel",      params: { channelMode: 1.0  } },
    { key: "c-blue",   name: "Blue channel",       params: { channelMode: 2.0  } },
    { key: "c-gbr",    name: "GBR shift",          params: { channelMode: 3.0  } },
    { key: "c-brg",    name: "BRG shift",          params: { channelMode: 4.0  } },
    { key: "c-bgr",    name: "BGR shift",          params: { channelMode: 5.0  } },
    { key: "c-lum",    name: "Luminance",          params: { channelMode: 6.0  } },
    { key: "c-rgb2",   name: "Normal #2",          params: { channelMode: -1.0 } },
    { key: "c-red2",   name: "Red 2",              params: { channelMode: 0.5  } },
    { key: "c-green2", name: "Green 2",            params: { channelMode: 1.5  } },
    { key: "c-blue2",  name: "Blue 2",             params: { channelMode: 2.5  } },
    { key: "c-gbr2",   name: "GBR 2",              params: { channelMode: 3.5  } },
    { key: "c-brg2",   name: "BRG 2",              params: { channelMode: 4.5  } },
    { key: "c-bgr2",   name: "BGR 2",              params: { channelMode: 5.5  } },
  ],
};

/** Number of presets per FX effect (for "3/15" label) */
export function presetCount(effectId) {
  return (FX_PRESETS[effectId] || []).length;
}

/** Get the preset at index, wrapping */
export function presetAt(effectId, i) {
  const list = FX_PRESETS[effectId] || [];
  if (!list.length) return null;
  return list[((i % list.length) + list.length) % list.length];
}
