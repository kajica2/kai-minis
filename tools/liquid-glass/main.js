// main.js  —  Orchestration for the native-invisible Liquid Glass cam filter.
// ES module, no build step. All state lives in this file; other modules
// export pure helpers.

import { LiquidGlassWebGL } from "./webgl.js";
import { FILTERS } from "./effects.js";
import { COMBOS, applyComboValues } from "./combos.js";
import { EFFECTS, BLENDS, effectsToFlags, blendToIndex } from "./mixer.js";
import { FX_PRESETS, presetCount, presetAt } from "./fx-presets.js";
import { OVERLAYS, buildOverlayCanvas, renderOverlays, requestGeo, tickFrame, drawScriptText } from "./overlays.js";
import { ICONS, icon as makeIcon } from "./icons.js";
// (Theme switching has been removed; the app uses the single
// default theme defined in themes.css.)
import { pickMime, extensionFor, createRecorder } from "./recorder.js";
import { AudioFX } from "./audio-fx.js";
import { saveRecording, loadRecordings, deleteRecording, clearRecordings, blobUrl, formatBytes } from "./recordings-store.js";
import { ASPECT_RATIOS, sizeForAspect, cameraConstraints, snapshotCanvas, shareOrDownload } from "./camera-utils.js";
import { extractPalette, rgbToHex, readableTextColor, paletteToAccentVars } from "./palette.js";
import { installDebugHUD, setActivityAlwaysOn } from "./debug-hud.js";

/* =========================================================
   DOM lookups
   ========================================================= */
const $ = (id) => document.getElementById(id);

const app          = $("app");
const topbar       = $("topbar");
const video        = $("cam");
const canvas       = $("gl");
const stageFrame   = $("stageFrame");

const aspectPill   = $("aspectPill");
const aspectPillLabel = $("aspectPillLabel");
const aspectPillSize = $("aspectPillSize");
const modeBar      = $("modeBar");
const settingsBtn  = $("settingsBtn");

const edgeRail     = $("edgeRail");

// Belt-and-braces: every edge-rail button blurs any focused
// input/textarea on mousedown so iOS never shows the
// selection toolbar (Clear / Paste / etc.) when the user taps
// a rail button. We also clear any text selection. This runs
// BEFORE the click event so it always wins.
if (edgeRail) {
  edgeRail.addEventListener("mousedown", (e) => {
    if (e.target.closest("button")) {
      if (document.activeElement && document.activeElement !== document.body &&
          typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount) sel.removeAllRanges();
    }
  }, true /* capture phase, runs before per-button handlers */);
}
const bottomFlipBtn = $("bottomFlipBtn");
const compareBtn   = $("compareBtn");
const mirrorBtn    = $("mirrorBtn");
const sparklesBtn  = $("sparklesBtn");
// (rotateBtn removed — DOM element was dropped from index, this
//  constant is dead. applyRotate() is still wired and reads the
//  state.rotDeg uniform path so manual state.rotDeg assignment
//  still flows through.)

const recTimer     = $("recTimer");
const recordFade   = $("recordFade");
const recordCountdown = $("recordCountdown");

// Recording cap: 27 seconds total, with the last 3 seconds
// slowly fading to black so the clip ends cleanly.
// No time cap — recording runs until the user stops it. The fade
// length is still controllable via RECORD_FADE_MS (the duration of
// the fade-out animation when the user stops the recording).
const RECORD_FADE_MS = 3000;
const stopOverlay  = $("stopOverlay");
const stopBtn      = $("stopBtn");
const shutterBtn   = $("shutterBtn");

const filterStrip  = $("filterStrip");
const effectsStrip = $("effectsStrip");
const blendsStrip  = $("blendsStrip");
const combosStrip  = $("combosStrip");
const crtVariantsStrip = $("crtVariantsStrip");
const bottomArea   = $("bottomArea");
const filterFlash  = $("filterFlash");

/** Flash the active filter/combo name briefly in the center of the stage. */
let _filterFlashTimer = null;
function flashFilterName(name) {
  if (!filterFlash) return;
  filterFlash.textContent = name;
  filterFlash.classList.add("is-on");
  if (_filterFlashTimer) clearTimeout(_filterFlashTimer);
  _filterFlashTimer = setTimeout(() => filterFlash.classList.remove("is-on"), 1100);
}
const galleryBtn   = $("galleryBtn");
const galleryThumb = $("galleryThumb");
const galleryCount = $("galleryCount");
const randomFxBtn  = $("randomFxBtn");

const sheet        = $("sheet");
const sheetPanel   = $("sheetPanel");
const sheetTabs    = $("sheetTabs");
const sheetBody    = $("sheetBody");
const sheetHandle  = $("sheetHandle");
const sheetClose   = $("sheetClose");
const drawer       = $("drawer");
const drawerPanel  = $("drawerPanel");
const drawerClose  = $("drawerClose");
const recordingsList = $("recordingsList");
const toast        = $("toast");

/* =========================================================
   Hydrate Lucide icons into all elements with `data-icon="name"`.
   Buttons get their inner content replaced by the SVG. The
   aspect-pill is the only element that uses prepend (it carries
   a text size label that should sit AFTER the icon).
   ========================================================= */
function hydrateIcons() {
  const els = document.querySelectorAll("[data-icon]");
  for (const el of els) {
    const name = el.getAttribute("data-icon");
    if (!name || !ICONS[name]) continue;
    const svg = makeIcon(name, 22);
    if (el.id === "aspectPill") {
      // Aspect pill carries the resolution text below the icon;
      // prepend the SVG so the existing label stays after it.
      el.insertAdjacentHTML("afterbegin", svg);
    } else {
      // Default: button-style containers. Replace the slot
      // placeholder with the icon SVG (preserve any non-icon
      // children by checking the marker before clearing).
      el.innerHTML = svg;
    }
  }
}

/* =========================================================
   State
   ========================================================= */
let gl = null;
let cameraStream = null;
let cameraAudioTrack = null;
let rafHandle = null;
let fpsTimer = 0;

let rotStep = 2;            // 0 or 2 only — 0° or 180° (selfie). 90/270 disabled.
let mirrored = false;
let cameraMode = "video";   // "video" | "photo"
// TikTok only uses two aspect ratios: full-screen 9:16 and square 1:1
let currentAspect = "9:16";
let facingMode = "user";

// Overlay state
let activeOverlays = { gps: false, security: false, film: false, gyro: false, evolve: false };
let gyroTilt = [0, 0];   // [gamma, beta] in radians, smoothed
let evolveStart = performance.now();

/* =========================================================
   signal() — a tiny pub/sub primitive for reactive state, no
   framework needed. 30 lines. Use it like:
     const s = signal(0);
     s.subscribe((v) => doSomething(v));
     s.set(42);  // subscribers fire
   The setter is no-op if the value hasn't changed (Object.is).
   ========================================================= */
function signal(initialValue) {
  let value = initialValue;
  const subs = new Set();
  return {
    get: () => value,
    set: (v) => {
      if (Object.is(value, v)) return;
      value = v;
      subs.forEach((fn) => fn(value));
    },
    update: (fn) => {
      const v = fn(value);
      if (!Object.is(value, v)) {
        value = v;
        subs.forEach((sub) => sub(value));
      }
    },
    subscribe: (fn) => {
      subs.add(fn);
      fn(value);
      return () => subs.delete(fn);
    },
  };
}

/**
 * Light haptic feedback for key actions. Falls back silently on
 * desktop / unsupported browsers.
 */
function haptic(ms = 8) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch (_) {}
}

// Filter state
let currentFilter = FILTERS[0];
let activeComboId = null;   // null = a regular filter, else combo id
let masterVal = 100;        // 0..200 (% intensity)
let sheetOpen = false;
let sheetTab = "effects";
let uiHideTimer = null;

/**
 * Default sample script pre-loaded into the textarea on first run.
 * Targets ~20 seconds, exercises every supported inline tag.
 * See SAMPLE_SCRIPTS.md for the full library.
 */
const SAMPLE_SCRIPT = "<b>Stop scrolling.</b> I built this in twenty minutes. <i>No code.</i> No team. Just one prompt and a weekend. Here's exactly <u>what I did</u> and the <b>only tool</b> you need. Free template in the comments. Save this post right now.";

const state = {
  master: 1,
  mode: 0,
  effects: 0,
  blend: 0,
  rotDeg: 0,
  mirrorSign: 1,
  // slider values for current filter (0..1)
  sliderValues: {},
  // Per-FX intensity (0..1). Each entry drives a single shader
  // uniform that controls how strong that effect looks:
  //   posterize -> postSoft   (0=original, 1=full bands)
  //   solarize  -> solarSoft  (0=no transition, 1=wide transition)
  //   invert    -> invertAmt  (0=original, 1=full invert)
  //   threshold -> threshSoft (0=hard cutoff, 1=fully dithered)
  // Channel Mix is categorical, so it has no intensity slider.
  // These values are scaled into the matching state.<param>
  // fields immediately on input so the live render reflects the
  // change without a shader-side wiring step.
  fxAmount: { posterize: 1, solarize: 1, invert: 1, threshold: 1 },
  // Master FX multiplier (≥0, default 1.0). Scales every active
  // effect's amplitude at render time. UI shows 0..200% so 200%
  // is a 2× boost and 0% mutes the chain entirely.
  fxMaster: 1.0,
  // FX evolving toggle — when true and a recording is active,
  // startFxEvolver fires (cycles each ON effect through its
  // 15-preset list at ~6s per shift). Default off; the user must
  // explicitly enable it via the FX tab toggle. No longer
  // auto-enabled when recording starts.
  fxEvolveEnabled: false,
  // Fade-out color for recording stop. User picks this in the
  // settings sheet. Default is black.
  fadeColor: "#000000",

  // ----- Kinetic typography / voice-gate teleprompter -----
  // Lines parsed from the user's pasted script. The voice-gate
  // advances the current index when the speaker pauses.
  scriptLines: [],
  currentScriptIndex: -1,
  // Real-time voice activity tracking. dBFS < dbThreshold is
  // considered silence; if silence lasts pauseDurationMs AND
  // the cooldown has elapsed, the script advances one line.
  voiceGate: {
    dbThreshold: -42,
    pauseDurationMs: 450,
    cooldownMs: 800,
    silenceStartedAt: null,
    lastAdvanceTime: 0,
  },
  // Aesthetic transforms: each tap on the canvas during recording
  // cycles to the next high-vis color and pops the text with a
  // decaying sine-wave spring.
  //
  // The 7% auto-evolver matrix: on every voice-gate line advance
  // we mutate baseScaleModifier (±7%, clamped 0.85..1.15),
  // driftAngleRad (±7% of a quadrant, i.e. ±0.07 * PI/4), and
  // glitchIntensity (±7% of full range). The drift angle is
  // applied to the overlay rotation; the glitch is piped into the
  // WebGL u4 uniform so the filter pipeline responds to it.
  textStyle: {
    colors: ["#FFFF00", "#FF007F", "#00F0FF", "#39FF14", "#FFFFFF"],
    currentColorIdx: 0,
    bounceStartTime: 0,
    bounceDurationMs: 400,    // slightly longer so the puppet lunge reads as weight
    // 7% auto-evolver matrix
    baseScaleModifier: 1.0,
    driftAngleRad: 0.0,
    glitchIntensity: 0.0,
    // 3D Puppet Pop-Out Vector Engine: on canvas tap we compute
    // the angle from the text anchor to the tap point, then run
    // a spring that pushes the text outward along that vector
    // and scales it (Z-axis) before snapping it back home.
    lungeAngle: 0.0,
    isPuppetAnimating: false,
  },
};

const DEFAULT_W = 720;
const DEFAULT_H = 1280;

/* =========================================================
   Camera
   ========================================================= */
async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;
  const size = sizeForAspect(currentAspect);
  // We defer the microphone permission to the first recording (or an
  // explicit user tap on the "tap to enable mic" pill in the status
  // bar). At boot we ask for video-only so the camera prompt doesn't
  // bundle a mic prompt that surprises the user. _audioWanted tracks
  // the user's opt-in for audio.
  const wantAudio = !!_audioWanted;
  const withAudio = [
    cameraConstraints(facingMode, size.width, size.height, true),
    cameraConstraints(facingMode, 0, 0, true),
    { video: { facingMode }, audio: { echoCancellation: true, noiseSuppression: true } },
  ];
  const videoOnly = [
    cameraConstraints(facingMode, size.width, size.height, false),
    cameraConstraints(facingMode, 0, 0, false),
    { video: { facingMode } },
    { video: true },
  ];
  const candidates = wantAudio ? withAudio : videoOnly;
  for (const c of candidates) {
    try {
      const s = await navigator.mediaDevices.getUserMedia(c);
      if (s) {
        if (wantAudio) {
          const a = s.getAudioTracks()[0] || null;
          if (a) cameraAudioTrack = a;
        }
        return s;
      }
    } catch (_) {}
  }
  // If we asked for audio and got nothing, fall back to video-only so
  // the camera at least works (recording will be silent).
  if (wantAudio) {
    for (const c of videoOnly) {
      try {
        const s = await navigator.mediaDevices.getUserMedia(c);
        if (s) return s;
      } catch (_) {}
    }
  }
  return null;
}

async function swapCamera() {
  facingMode = facingMode === "user" ? "environment" : "user";
  if (cameraStream) for (const t of cameraStream.getTracks()) t.stop();
  const stream = await startCamera();
  if (!stream) { setupFallbackTexture(); return; }
  cameraStream = stream;
  video.srcObject = stream;
  try {
    await new Promise((res) => {
      if (video.readyState >= 1) return res();
      video.addEventListener("loadedmetadata", () => res(), { once: true });
    });
    if (gl) {
      const size = sizeForAspect(currentAspect, video.videoWidth, video.videoHeight);
      gl.resize(size);
      setupOverlayCanvas(size.width, size.height);
    }
  } catch (_) {}
  updateEdgeBtnStates();
  showToast(facingMode === "user" ? "Front camera" : "Back camera", 1200);
}

function updateEdgeBtnStates() {
  if (swapCamBtn) swapCamBtn.classList.toggle("is-on", facingMode === "environment");
  if (mirrorBtn) mirrorBtn.classList.toggle("is-on", mirrored);
}

/* =========================================================
   WebGL init
   ========================================================= */
function initWebGL() {
  try {
    gl = new LiquidGlassWebGL(canvas, { width: DEFAULT_W, height: DEFAULT_H });
    return true;
  } catch (e) {
    console.error("WebGL init:", e);
    showToast("WebGL2 not available", 3000);
    return false;
  }
}

/* =========================================================
   Filter strip (bottom horizontal scroll)
   ========================================================= */
function buildFilterStrip() {
  if (!filterStrip) return;
  filterStrip.innerHTML = "";

  const mkChip = (id, label, swatch, onClick, onPreview) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filter-chip";
    b.dataset.filterId = id;
    b.title = label;
    b.setAttribute("aria-label", label);
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.style.background = swatch;
    b.appendChild(ico);
    const lab = document.createElement("span");
    lab.textContent = label;
    b.appendChild(lab);
    b.addEventListener("click", () => onClick());
    // Long-press preview: hold for 180ms to temporarily apply the
    // filter, release to keep it. Tap to commit normally.
    if (onPreview) {
      let pressTimer = null;
      let previewing = false;
      const onDown = (e) => {
        if (e.button && e.button !== 0) return;
        pressTimer = setTimeout(() => {
          previewing = true;
          onPreview();
        }, 180);
      };
      const onUp = () => {
        clearTimeout(pressTimer);
        if (previewing) {
          previewing = false;
          // already committed via click; nothing else to do
        }
      };
      b.addEventListener("pointerdown", onDown);
      b.addEventListener("pointerup", onUp);
      b.addEventListener("pointerleave", onUp);
      b.addEventListener("pointercancel", onUp);
    }
    return b;
  };

  // Short labels for the chip (1 line) vs full name for tooltip
  const shortName = (s) => s.replace(/\s*\(.*\)/, "").split(/[\s/]+/).filter(Boolean)[0] || s;

  for (let i = 0; i < FILTERS.length; i++) {
    const f = FILTERS[i];
    const chip = mkChip(
      "f:" + f.id, f.name, f.swatch,
      () => selectFilter(f.id, null),
      () => selectFilter(f.id, null)
    );
    chip.style.setProperty("--i", String(i));
    if (currentFilter.id === f.id && !activeComboId) chip.classList.add("is-on");
    // override the label span with a short version
    const lab = chip.querySelector("span:not(.ico)");
    if (lab) lab.textContent = shortName(f.name);
    filterStrip.appendChild(chip);
  }
  // (Combo line removed — combos still exist in COMBOS[] and the
  //  More-Rows 'COMBO' strip, but no longer mixed into the main
  //  filter strip for a cleaner one-tap-per-filter carousel.)
}

// ============================================================
// Secondary rows: Effects, Blends, Combos
// All built as horizontal toggle strips. Each is hidden by default
// and revealed via the "•••" button next to the gallery.
// ============================================================
let moreRowsOpen = false;

// Per-effect preset index (persists across taps so the user
// doesn't get reset to preset 0 every time they open the strip).
const fxPresetIdx = Object.create(null);

function getFxPresetIndex(effectId) {
  if (fxPresetIdx[effectId] == null) fxPresetIdx[effectId] = 0;
  return fxPresetIdx[effectId];
}

function buildEffectsStrip() {
  if (!effectsStrip) return;
  effectsStrip.setAttribute("data-label", "FX");
  effectsStrip.innerHTML = "";
  for (let i = 0; i < EFFECTS.length; i++) {
    const fx = EFFECTS[i];
    const isOn = (state.effects & fxBit(fx.id)) !== 0;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filter-chip";
    b.dataset.effectId = fx.id;
    b.style.setProperty("--i", String(i));
    b.title = `${fx.title} — tap to cycle presets`;
    b.setAttribute("aria-label", fx.title);
    if (isOn) b.classList.add("is-on");
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.innerHTML = fx.svg;
    b.appendChild(ico);
    const lab = document.createElement("span");
    const total = presetCount(fx.id);
    const cur = getFxPresetIndex(fx.id);
    // Show "1/15" badge when ON, "•" when OFF
    lab.textContent = isOn
      ? `${fx.title.split(" ")[0]} ${(cur % total) + 1}/${total}`
      : `${fx.title.split(" ")[0]} \u00b7`;
    b.appendChild(lab);
    b.addEventListener("click", () => {
      // FX toggle behavior:
      //   1st tap: turn it ON with preset 0
      //   2nd..Nth tap: cycle to the next preset (still ON)
      //   After the LAST preset: turn it OFF (toggleable)
      //   1st tap again: back ON with preset 0
      // This way every FX chip is a real on/off switch.
      const wasOn = (state.effects & fxBit(fx.id)) !== 0;
      const total = presetCount(fx.id);
      if (!wasOn) {
        // First tap: turn it on
        state.effects |= fxBit(fx.id);
        fxPresetIdx[fx.id] = 0;
      } else {
        // Already on: cycle preset, OR turn off if past the last
        const next = (fxPresetIdx[fx.id] + 1) % (total + 1); // +1 for "off" slot
        if (next >= total) {
          // Wrap past the last preset → turn OFF
          state.effects &= ~fxBit(fx.id);
          fxPresetIdx[fx.id] = 0;
          b.classList.remove("is-on");
          showToast(`${fx.title} OFF`, 800);
          haptic(8);
          // Sync all the FX chip states so the bitfield rebuild runs
          if (typeof rebuildSecondaryRowsActiveStates === "function") {
            rebuildSecondaryRowsActiveStates();
          }
          // Reset the label back to "1/N"
          lab.textContent = `${fx.title.split(" ")[0]} 1/${total}`;
          return;
        }
        fxPresetIdx[fx.id] = next;
      }
      // Apply the preset's parameter values, animated
      const preset = presetAt(fx.id, fxPresetIdx[fx.id]);
      if (preset) {
        tweenStateParams(preset.params, 360);
        showToast(`${fx.title} · ${preset.name}`, 900);
      } else {
        showToast(fx.title, 900);
      }
      b.classList.add("is-on");
      // refresh label with new index
      const cur2 = getFxPresetIndex(fx.id);
      const total2 = presetCount(fx.id);
      lab.textContent = `${fx.title.split(" ")[0]} ${(cur2 % total2) + 1}/${total2}`;
      haptic(10);
    });
    effectsStrip.appendChild(b);
  }
}

/**
 * Animate state.foo uniform values to new targets over `ms`
 * milliseconds. Used for FX preset transitions.
 */
/**
 * Compact activity feed for the floating strip: normalized 0..1
 * intensities so the bars can light up in real time.
 *   - audio: derived from the post-EQ analyser (driven by the
 *     AGC loop) plus the AGC gain so the user sees BOTH the
 *     input level and the makeup-gain activity.
 *   - fx: pulses when an FX preset just cycled (i.e. when the
 *     FX evolver is running and within the last ~500ms of a shift)
 *     or simply matches the current FX bitfield intensity.
 */
let _lastFxShiftT = 0;
function activityForFeed() {
  // Audio: prefer the live recording AudioFX (post-EQ); fall back
  // to the passive meter so the bars are always alive.
  const db = audioFx?.getLevel?.() ?? readPassiveAudioMeter();
  const audio = Math.max(0, Math.min(1, (db + 60) / 60));
  // FX activity: pulse when recent shift
  const fx = state.effects ? 0.6 : 0.1;
  return { audio, fx };
}

/** Snapshot of live state for the debug HUD. */
function snapshotForHud() {
  // Build a complete snapshot of every live parameter the debug
  // HUD can display. The HUD re-renders every animation frame from
  // this object, so any field you add here shows up live in the
  // modal without any extra wiring.
  const sliderEntries = Object.entries(state.sliderValues || {})
    .sort(([a], [b]) => a.localeCompare(b));
  return {
    // --- Pipeline identity ---
    mode: state.mode,
    filterName: (typeof currentFilter !== "undefined" && currentFilter) ? currentFilter.name : "—",
    combo: activeComboId,
    comboName: (typeof currentCombo !== "undefined" && currentCombo) ? currentCombo.name : null,
    master: state.master,
    // --- WebGL uniforms ---
    u0: state.u0, u1: state.u1, u2: state.u2, u3: state.u3, u4: state.u4,
    // --- Effects bitfield + per-effect params ---
    effects: state.effects,
    postLevels: state.postLevels ?? 4,
    postSoft:   state.postSoft ?? 1,
    solarMid:   state.solarMid ?? 0.5,
    solarSoft:  state.solarSoft ?? 0.05,
    invertAmt:  state.invertAmt ?? 1,
    thresh:     state.thresh ?? 0.5,
    threshSoft: state.threshSoft ?? 0,
    channelMode:state.channelMode ?? 3,
    // --- Blend + orientation ---
    blend: state.blend,
    rotDeg: state.rotDeg,
    mirrorSign: state.mirrorSign,
    gyro: gyroTilt,
    // --- Output geometry ---
    aspect: currentAspect,
    size: gl ? `${gl.size.width}×${gl.size.height}` : "?",
    // --- Slider values for the current filter (live) ---
    sliders: sliderEntries,
    // --- Custom palette + text colors ---
    paletteCount: (typeof customPalette !== "undefined" && customPalette) ? customPalette.length : 0,
    textColors: state.textStyle.colors,
    currentTextColor: state.textStyle.colors[state.textStyle.currentColorIdx] || "—",
    // --- Recording state ---
    recState,
    fadeColor: state.fadeColor,
    fadeMs: (typeof RECORD_FADE_MS !== "undefined") ? RECORD_FADE_MS : 0,
    // --- FPS ---
    fps: gl ? gl.getFps() : 0,
    // --- Pipeline timing (new HUD fields — safe to ignore by old HUD) ---
    // Raster time is approximated from frame-budget: a perfect 60Hz
    // render spends ~16.67ms per frame; deviation = GPU pressure.
    // We don't depend on EXT_disjoint_timer_query_webgl2 because
    // it's not universally supported; surface the frame budget
    // estimate instead and label it as such in the HUD.
    rasterMs:  gl ? Math.max(0, 1000 / Math.max(1, gl.getFps())) : 0,
    // Draw call count isn't exposed by webgl.js today and `frameCounter`
    // isn't defined here. The HUD computes its own monotonic counter
    // and uses it as the live draw-call stand-in. We return null so
    // the HUD falls back gracefully.
    drawCalls: null,
    // --- Mic state (K2) ---
    micState: (typeof _audioWanted === "undefined" || !_audioWanted)
      ? "BLOCKED"
      : (_passiveAudio.enabled ? "GRANTED" : "PENDING"),
    // --- Power estimates (new) ---
    // Battery API is permission-gated on iOS Safari; we surface the
    // raw numeric when available and fall back to "n/a" otherwise.
    batteryPct:   (_batteryCache && _batteryCache.charging !== null) ? Math.round(_batteryCache.level * 100) : null,
    batteryDrain: (_batteryCache && _batteryCache.charging !== null)
      ? Math.round((gl ? gl.getFps() : 0) * 12)  // rough proxy: mW ≈ FPS × 12
      : null,
    // --- Voice gate / script engine ---
    script: state.scriptLines.length > 0 ? {
      total: state.scriptLines.length,
      index: Math.max(0, state.currentScriptIndex),
      gate: state.voiceGate.silenceStartedAt ? "PAUSING" : "SPEAKING",
      silencePct: state.voiceGate.silenceStartedAt
        ? Math.min(100, Math.round(((Date.now() - state.voiceGate.silenceStartedAt) / state.voiceGate.pauseDurationMs) * 100))
        : 0,
      // 7% auto-evolver matrix metrics
      scalePct:  Math.round(state.textStyle.baseScaleModifier * 100),
      angleDeg:  Math.round((state.textStyle.driftAngleRad * 180) / Math.PI),
      glitchPct: Math.round(state.textStyle.glitchIntensity   * 100),
      // 3D puppet pop-out metrics
      lungeDeg:   Math.round((state.textStyle.lungeAngle * 180) / Math.PI),
      puppetAnim: !!state.textStyle.isPuppetAnimating,
    } : null,
    // --- Audio chain ---
    // Prefer the live recording AudioFX (post-EQ); fall back to
    // the always-on passive meter so the HUD always shows a level.
    audio: audioFx ? {
      db:        audioFx.getLevel(),
      gain:      audioFx.getGainReduction(),
      reduction: audioFx.getCompressionReduction(),
      ...audioFx.getEQSettings(),
    } : (_passiveAudio.enabled ? {
      db:        readPassiveAudioMeter(),
      gain:      1,
      reduction: 0,
      lowGain:   0,
      midGain:   0,
      highGain:  0,
      deEssGain: 0,
      _passive:  true,
    } : null),
    // --- UI state ---
    cleanMode: typeof cleanMode !== "undefined" ? cleanMode : false,
    trayOpen:  typeof moreRowsOpen !== "undefined" ? moreRowsOpen : false,
  };
}

function tweenStateParams(targets, ms) {
  const start = {};
  const keys = Object.keys(targets);
  for (const k of keys) start[k] = state[k];
  const t0 = performance.now();
  function step() {
    const t = Math.min(1, (performance.now() - t0) / ms);
    // ease-out cubic
    const e = 1 - Math.pow(1 - t, 3);
    for (const k of keys) {
      state[k] = start[k] + (targets[k] - start[k]) * e;
    }
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/**
 * Per-FX intensity: returns the bit position (0..4) of an effect
 * id in the `state.effects` bitfield. EFFECTS in mixer.js doesn't
 * carry a `.bit` property, so we derive it from its array index
 * here. Returns -1 if the id isn't an effect.
 */
function fxBit(id) {
  const i = EFFECTS.findIndex((e) => e.id === id);
  return i < 0 ? 0 : (1 << i);
}
function isFxOn(id) {
  return (state.effects & fxBit(id)) !== 0;
}

// Map an effect id to the shader uniform that "intensity" controls.
// Each effect has exactly one intensity-like parameter in 0..1.
const FX_INTENSITY_PARAM = {
  posterize: "postSoft",
  solarize:  "solarSoft",
  invert:    "invertAmt",
  threshold: "threshSoft",
};
// Effects that have an intensity slider (Channel Mix is omitted —
// it's categorical, not continuous).
const FX_WITH_INTENSITY = ["posterize", "solarize", "invert", "threshold"];
// All five chips get a slider row underneath them. The four
// continuous ones read through `applyFxAmount`; Channel Mix
// drives the categorical `state.channelMode`.
const FX_WITH_INTENSITY_CONCAT = [
  "posterize", "solarize", "invert", "threshold", "channelmix",
];

/**
 * Apply an intensity value (0..1) for an effect. Writes to
 * state.fxAmount[id] (the user's intended per-effect amplitude)
 * AND immediately recomputes the rendered uniform as
 *     state[param] = state.fxAmount[id] * state.fxMaster
 * so the master FX slider stacks multiplicatively on top of the
 * per-effect intensity. Clamped to [0..1] per side; the product
 * is also clamped at 1.0 so neither slider can push the uniform
 * above its natural range.
 */
function applyFxAmount(id, amount) {
  const a = Math.max(0, Math.min(1, amount));
  if (!state.fxAmount) state.fxAmount = {};
  state.fxAmount[id] = a;
  const param = FX_INTENSITY_PARAM[id];
  if (param) {
    const m = (typeof state.fxMaster === "number") ? state.fxMaster : 1;
    const product = Math.max(0, Math.min(1, a * m));
    state[param] = product;
  }
}

/**
 * Apply the FX master multiplier (0..2, default 1.0). Recomputes
 * the rendered value for every continuous-intensity effect so
 * changing the master takes effect on the next rAF.
 */
function applyFxMaster(value) {
  const m = Math.max(0, Math.min(2, value));
  state.fxMaster = m;
  if (!state.fxAmount) return;
  for (const id of FX_WITH_INTENSITY) {
    const a = state.fxAmount[id];
    if (typeof a !== "number") continue;
    const param = FX_INTENSITY_PARAM[id];
    if (param) state[param] = Math.max(0, Math.min(1, a * m));
  }
}

function buildBlendsStrip() {
  if (!blendsStrip) return;
  blendsStrip.setAttribute("data-label", "BLEND");
  blendsStrip.innerHTML = "";
  for (let i = 0; i < BLENDS.length; i++) {
    const b = BLENDS[i];
    const isOn = state.blend === blendToIndex(b.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-chip";
    btn.dataset.blendId = b.id;
    btn.style.setProperty("--i", String(i));
    btn.title = b.title;
    btn.setAttribute("aria-label", b.title);
    if (isOn) btn.classList.add("is-on");
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.innerHTML = b.svg;
    btn.appendChild(ico);
    const lab = document.createElement("span");
    lab.textContent = b.title.split(" ")[0];
    btn.appendChild(lab);
    btn.addEventListener("click", () => {
      state.blend = blendToIndex(b.id);
      for (const sib of blendsStrip.querySelectorAll(".filter-chip")) sib.classList.remove("is-on");
      btn.classList.add("is-on");
      haptic(8);
      showToast(b.title, 900);
    });
    blendsStrip.appendChild(btn);
  }
}

function buildCombosStrip() {
  if (!combosStrip) return;
  combosStrip.setAttribute("data-label", "COMBO");
  combosStrip.innerHTML = "";
  for (let i = 0; i < COMBOS.length; i++) {
    const c = COMBOS[i];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-chip";
    btn.dataset.comboId2 = c.id;
    btn.style.setProperty("--i", String(i));
    btn.title = c.name;
    btn.setAttribute("aria-label", c.name);
    if (activeComboId === c.id) btn.classList.add("is-on");
    const arr = Array.isArray(c.swatch) ? c.swatch : ["#7df9ff", "#ff4dd2", "#b07bff"];
    const grad = `linear-gradient(135deg, ${arr[0]} 0%, ${arr[1]} 50%, ${arr[2] || arr[1]} 100%)`;
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.style.background = grad;
    btn.appendChild(ico);
    const lab = document.createElement("span");
    lab.textContent = c.name.split(" ")[0];  // first word only
    btn.appendChild(lab);
    btn.addEventListener("click", () => {
      activeComboId = c.id;
      applyComboValues(c, state, blendToIndex);
      const baseId = c.baseFilter || c.filterId;
      if (baseId) {
        const base = FILTERS.find((f) => f.id === baseId);
        if (base) {
          currentFilter = base;
          state.mode = FILTERS.indexOf(base);
        }
      }
      for (const sib of combosStrip.querySelectorAll(".filter-chip")) sib.classList.remove("is-on");
      btn.classList.add("is-on");
      for (const sib of filterStrip.querySelectorAll(".filter-chip")) sib.classList.remove("is-on");
      rebuildSecondaryRowsActiveStates();
      haptic(12);
      showToast(c.name, 1100);
    });
    combosStrip.appendChild(btn);
  }
}

// ============================================================
// CRT scan-line variants — only visible when CRT filter is active.
// Pulls the 5 presets from FILTERS[2].presets (c-classic, c-vhs,
// c-trinitron, c-broken, c-arcade).
// ============================================================
let activeCrtPreset = null;

function buildCrtVariants() {
  if (!crtVariantsStrip) return;
  crtVariantsStrip.setAttribute("data-label", "CRT");
  crtVariantsStrip.innerHTML = "";
  const crt = FILTERS.find((f) => f.id === "crt");
  if (!crt || !crt.presets) return;
  for (let i = 0; i < crt.presets.length; i++) {
    const p = crt.presets[i];
    const arr = Array.isArray(p.swatch) ? p.swatch : ["#7df9ff", "#ff4dd2", "#b07bff"];
    const grad = `linear-gradient(135deg, ${arr[0]} 0%, ${arr[1] || arr[0]} 50%, ${arr[2] || arr[1] || arr[0]} 100%)`;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "filter-chip crt-variant-chip";
    chip.dataset.presetId = p.id;
    chip.title = `${p.name} — ${p.description || ""}`;
    chip.setAttribute("aria-label", p.name);
    chip.style.setProperty("--i", String(i));
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.style.background = grad;
    chip.appendChild(ico);
    const lab = document.createElement("span");
    // Short label = first word (CRT, VHS, Trinitron, Broken, Arcade)
    lab.textContent = p.name.split(" ")[0];
    chip.appendChild(lab);
    chip.addEventListener("click", () => {
      haptic(10);
      // Apply the preset values to the slider state
      activeCrtPreset = p.id;
      for (const [k, v] of Object.entries(p.values || {})) {
        state.sliderValues[k] = v;
      }
      // Mark this chip on, others off
      for (const sib of crtVariantsStrip.querySelectorAll(".filter-chip")) {
        sib.classList.toggle("is-on", sib.dataset.presetId === p.id);
      }
      // If the user is currently on a filter other than CRT, switch to it
      if (currentFilter.id !== "crt") {
        selectFilter("crt", null);
      } else {
        // Just refresh the slider panel if it's open
        rebuildSlidersPanel();
      }
      showToast(p.name, 1100);
    });
    crtVariantsStrip.appendChild(chip);
  }
}

/**
 * Show or hide the CRT variants row + the CRT tray tab. Tied to
 * the current filter. The CRT tab only appears in the tray
 * when the CRT filter is active, and the strip is hidden by
 * default (it lives inside the closed tray now).
 */
function refreshCrtVariantsVisibility() {
  if (!crtVariantsStrip) return;
  const isCrt = currentFilter && currentFilter.id === "crt" && !activeComboId;
  // The strip itself stays in the DOM (it's inside the tray).
  // We just toggle the CRT tab's visibility.
  refreshTrayTabsVisibility();
  // If the strip is currently visible (tray open + CRT active),
  // and CRT is not active, hide it.
  if (!isCrt && crtVariantsStrip.classList.contains("is-on")) {
    activateTrayTab("effectsStrip");
  }
}

function rebuildSecondaryRowsActiveStates() {
  // mark effect chips on/off from state.effects bitfield
  for (const chip of (effectsStrip?.querySelectorAll(".filter-chip") || [])) {
    const fx = EFFECTS.find((f) => f.id === chip.dataset.effectId);
    if (fx) chip.classList.toggle("is-on", (state.effects & fxBit(fx.id)) !== 0);
  }
  // mark blend chip on
  for (const chip of (blendsStrip?.querySelectorAll(".filter-chip") || [])) {
    const b = BLENDS.find((x) => x.id === chip.dataset.blendId);
    if (b) chip.classList.toggle("is-on", state.blend === blendToIndex(b.id));
  }
}

function setMoreRowsOpen(open) {
  moreRowsOpen = open;
  // Toggle the unified tray
  const tray = document.getElementById("adjustmentTray");
  if (tray) tray.setAttribute("aria-hidden", open ? "false" : "true");
  // On open: default-activate the FX tab
  if (open) {
    refreshTrayTabsVisibility();
    // If the currently-active tab is hidden (e.g. CRT was active
    // before), fall back to FX
    const active = document.querySelector(".tab-btn.is-on");
    if (active && active.hidden) activateTrayTab("effectsStrip");
    else if (!active) activateTrayTab("effectsStrip");
  }
  // (More-button icon morphing removed — the moreBtn DOM element
  //  was dropped earlier and is no longer wired up. The tray
  //  itself still toggles via stage/canvas taps and the
  //  has-secondary-rows body class that shifts the right rail.)
  // The right-edge rail overlaps the rightmost grid items when the
  // tray is open. Toggle a body class that moves the rail upward.
  document.body.classList.toggle("has-secondary-rows", open);
  // Refresh which tabs are visible (CRT tab only when CRT is active)
  refreshTrayTabsVisibility();
}

/**
 * Show only the tabs that are meaningful for the current filter.
 * CRT tab is hidden unless the CRT filter (mode === 2) is active.
 */
function refreshTrayTabsVisibility() {
  const crtTab = document.getElementById("crtTabBtn");
  if (!crtTab) return;
  const isCrt = currentFilter && currentFilter.id === "crt" && !activeComboId;
  crtTab.hidden = !isCrt;
  // If the CRT tab was active and just got hidden, fall back to FX tab
  if (!isCrt && crtTab.classList.contains("is-on")) {
    crtTab.classList.remove("is-on");
    const fxTab = document.querySelector('.tab-btn[data-target="effectsStrip"]');
    if (fxTab) {
      fxTab.classList.add("is-on");
      activateTrayTab("effectsStrip");
    }
  }
}

/**
 * Switch the visible strip inside the tray.
 */
function activateTrayTab(targetId) {
  // Buttons
  for (const btn of document.querySelectorAll(".tab-btn")) {
    const on = btn.getAttribute("data-target") === targetId;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-selected", String(on));
  }
  // Strips
  for (const s of [effectsStrip, blendsStrip, combosStrip, crtVariantsStrip]) {
    if (!s) continue;
    s.classList.toggle("is-on", s.id === targetId);
  }
}

// Wire tray tab buttons
for (const btn of document.querySelectorAll(".tab-btn")) {
  btn.addEventListener("click", () => {
    const target = btn.getAttribute("data-target");
    if (target) activateTrayTab(target);
    haptic(6);
  });
}

// (moreBtn click handler was removed — the moreBtn DOM element
//  was dropped from the index. The tray still toggles via stage
//  and canvas taps below; the only entry point we lose is the
//  bottom-bar more-rows button, which no longer exists.)

// Tap the camera canvas (or the surrounding stage) to dismiss the
// tray. Only when NOT recording — during recording the canvas
// tap triggers the puppet-lunge, which we don't want to lose.
if (canvas) {
  canvas.addEventListener("click", (e) => {
    if (moreRowsOpen && recState !== "recording") {
      e.stopPropagation();
      setMoreRowsOpen(false);
      haptic(6);
      showToast("Hidden", 700);
      return;
    }
    // Kinetic-typography tap: while recording a script, each tap
    // on the canvas cycles the active accent color and triggers
    // a decaying-spring scale animation on the on-screen text.
    //
    // When a script is active, we also compute the 2D vector from
    // the text anchor to the tap point and store it as the
    // puppet-pop-out angle. The overlay then runs a 1.5-amplitude
    // Z scale + XY lunge along that angle before snapping home.
    if (recState === "recording" && state.scriptLines.length > 0) {
      const t = state.textStyle;
      // Map the tap to canvas-internal pixel coords
      const rect = canvas.getBoundingClientRect();
      const tapX = ((e.clientX - rect.left) / rect.width)  * canvas.width;
      const tapY = ((e.clientY - rect.top)  / rect.height) * canvas.height;
      // Text anchor matches the overlay position
      const targetX = canvas.width  / 2;
      const targetY = canvas.height * 0.35;
      const dx = tapX - targetX;
      const dy = tapY - targetY;
      t.lungeAngle = Math.atan2(dy, dx);
      t.bounceStartTime = Date.now();
      t.isPuppetAnimating = true;
      t.currentColorIdx = (t.currentColorIdx + 1) % t.colors.length;
      haptic(10);
    }
  });
  canvas.addEventListener("pointerdown", () => {
    // (Hook for future use — currently the click handler covers taps.)
  }, { passive: true });
}

/* The WebGL canvas is pointer-events:none (so the edge rail can be
   clicked even though it visually sits on top of it). The puppet
   tap-to-lunge trigger is therefore wired to the .stage element
   (parent of the stage-frame) so it still receives taps. */
const stageEl = document.getElementById("stage");
if (stageEl) {
  stageEl.addEventListener("pointerdown", (e) => {
    // Only run the puppet trigger on the actual stage area, not on
    // any buttons that may bubble from inside the frame.
    if (e.target.closest("button, input, textarea, select, a")) return;
    if (recState !== "recording") return;
    if (state.scriptLines.length === 0) return;
    const t = state.textStyle;
    const rect = canvas.getBoundingClientRect();
    const tapX = ((e.clientX - rect.left) / rect.width)  * canvas.width;
    const tapY = ((e.clientY - rect.top)  / rect.height) * canvas.height;
    const targetX = canvas.width  / 2;
    const targetY = canvas.height * 0.35;
    const dx = tapX - targetX;
    const dy = tapY - targetY;
    t.lungeAngle = Math.atan2(dy, dx);
    t.bounceStartTime = Date.now();
    t.isPuppetAnimating = true;
    t.currentColorIdx = (t.currentColorIdx + 1) % t.colors.length;
    haptic(10);
  }, { passive: true });
}
// Also dismiss on tap of the stage background
const stage = document.getElementById("stage");
if (stage) {
  stage.addEventListener("click", (e) => {
    if (moreRowsOpen && (e.target === stage || e.target === canvas)) {
      setMoreRowsOpen(false);
      haptic(6);
    }
  });
}
// Right-side sparkles: random preset on tap (now in the edge rail)
if (sparklesBtn) {
  sparklesBtn.addEventListener("click", () => {
    applyRandomPreset();
  });
}

// Random FX button (also in the edge rail, sits next to sparklesBtn).
// Re-uses the same applyRandomPreset machinery — randomizes filter
// state, slider values, and FX bits, then flashes + toasts.
if (randomFxBtn) {
  randomFxBtn.addEventListener("click", () => {
    applyRandomPreset({ silent: false });
  });
}

// Right-side Text: toggles the user-only teleprompter overlay
// (`#overlayText`). The recorder never sees this canvas, so the user
// can turn the on-screen script on/off without affecting the video.
const textBtn = $("textBtn");
const overlayText = $("overlayText");
let _textVisible = true; // start ON so the first line is visible immediately

function applyTextVisibility() {
  if (!overlayText) return;
  overlayText.style.opacity = _textVisible ? "1" : "0";
  overlayText.style.pointerEvents = "none"; // always
  if (textBtn) {
    textBtn.classList.toggle("is-on", _textVisible);
    textBtn.setAttribute("aria-pressed", String(_textVisible));
    textBtn.title = _textVisible ? "Hide teleprompter" : "Show teleprompter";
  }
}
let _railPinTimer = null;
let _railPinnedPersistent = false; // stays pinned until explicitly released

/**
 * Pin the right-edge rail visible. By default the pin decays after
 * `ms` (so a stray tap doesn't leave the rail stuck). Pass
 * `persistent: true` (or use the explicit stickyPin/unstickPin pair)
 * to keep the rail pinned until released — used while the
 * teleprompter is on so the user can always reach the Text button.
 */
function pinRail({ persistent = false, ms = 6000 } = {}) {
  if (!edgeRail) return;
  if (_railPinTimer) { clearTimeout(_railPinTimer); _railPinTimer = null; }
  edgeRail.classList.add("is-pinned");
  if (persistent) {
    _railPinnedPersistent = true;
  } else {
    _railPinnedPersistent = false;
    _railPinTimer = setTimeout(() => {
      edgeRail.classList.remove("is-pinned");
      _railPinTimer = null;
    }, ms);
  }
}
function stickyPin()   { pinRail({ persistent: true }); }
function unstickPin()  {
  _railPinnedPersistent = false;
  if (_railPinTimer) { clearTimeout(_railPinTimer); _railPinTimer = null; }
  if (edgeRail) edgeRail.classList.remove("is-pinned");
}
if (textBtn) {
  // Use mousedown so the blur fires BEFORE the click event can
  // trigger any iOS text-selection toolbar.
  textBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    pinRail();
    if (document.activeElement && document.activeElement !== document.body &&
        typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    // Also clear any text selection so iOS doesn't show the
    // selection toolbar (Clear / Paste) when the user taps the rail.
    const sel = window.getSelection && window.getSelection();
    if (sel && sel.rangeCount) sel.removeAllRanges();
  });
  textBtn.addEventListener("click", () => {
    _textVisible = !_textVisible;
    applyTextVisibility();
    // F2 fix: while the teleprompter is visible, keep the rail
    // pinned so the user can always reach the Text button to
    // turn it off. When the teleprompter is hidden, release the
    // pin so the rail can auto-hide on its normal schedule.
    if (_textVisible) stickyPin();
    else unstickPin();
  });
}
applyTextVisibility();
// F2: text starts visible, so pin the rail sticky at boot so the
// user always has a way to toggle the teleprompter off.
if (_textVisible) stickyPin();

/* =========================================================
   DEBUG TOGGLE (right-edge rail bottom button)
   Toggles the live debug overlay. Equivalent to pressing
   'D' or calling window.lgsDebug.toggle(). The button keeps
   the 'is-on' class in sync with the HUD visibility.
   ========================================================= */
const debugBtn = $("debugBtn");
function syncDebugBtn() {
  if (!debugBtn) return;
  const on = !!(window.lgsDebug && window.lgsDebug.on && window.lgsDebug.on());
  debugBtn.classList.toggle("is-on", on);
  debugBtn.setAttribute("aria-pressed", String(on));
  debugBtn.title = on ? "Hide debug overlay" : "Show debug overlay";
}
if (debugBtn) {
  debugBtn.addEventListener("click", () => {
    if (window.lgsDebug) {
      window.lgsDebug.toggle();
      syncDebugBtn();
      haptic(8);
    }
  });
}
// Keep the button's is-on in sync with the HUD's own state
// (the HUD listens to the D key / triple-tap too, so we
// poll once on load and again on each animation frame is
// overkill — instead, we poll on a 500ms interval while the
// page is open, which is cheap and never lags the UI).
setInterval(syncDebugBtn, 500);
syncDebugBtn();

/* =========================================================
   SCRIPT BOTTOM SHEET
   Quick-access script editor. Tap the Script button in the
   bottom bar to slide the sheet up. Inside: a textarea for
   pasting the script, a Clear button, and a Save & Done
   button. This is the canonical script editor (the duplicate
   that used to live in the Sliders tab has been removed).
   ========================================================= */
const scriptSheet        = $("scriptSheet");
const scriptSheetPanel   = $("scriptSheetPanel");
const scriptSheetBackdrop= $("scriptSheetBackdrop");
const scriptSheetClose   = $("scriptSheetClose");
const scriptToggleBtn    = $("scriptToggleBtn");
const scriptClearBtn     = $("scriptClearBtn");
const scriptDoneBtn      = $("scriptDoneBtn");
const scriptPasteArea    = $("scriptPasteArea");

let _scriptSheetOpen = false;

function openScriptSheet() {
  if (!scriptSheet || _scriptSheetOpen) return;
  _scriptSheetOpen = true;
  scriptSheet.classList.remove("hidden");
  scriptSheet.setAttribute("aria-hidden", "false");
  pinRail();
}
function closeScriptSheet() {
  if (!scriptSheet || !_scriptSheetOpen) return;
  _scriptSheetOpen = false;
  scriptSheet.classList.add("hidden");
  scriptSheet.setAttribute("aria-hidden", "true");
  // Drop focus from the textarea so iOS dismisses the keyboard
  if (scriptPasteArea && document.activeElement === scriptPasteArea) {
    scriptPasteArea.blur();
  }
}

// Pre-load the sample script into the bottom-sheet textarea the
// very first time the page is opened, so the creator can hit the
// Script button and immediately see a working example. Same
// gate as the old Sliders-tab path used.
if (scriptPasteArea) {
  if (state.scriptLines.length) {
    scriptPasteArea.value = state.scriptLines.join(" ");
  } else if (!localStorage.getItem("lgs-sample-loaded")) {
    scriptPasteArea.value = SAMPLE_SCRIPT;
    try { localStorage.setItem("lgs-sample-loaded", "1"); } catch (_) {}
  }
  // Load the saved fade-out color (default black)
  try {
    const saved = localStorage.getItem("lgs-fade-color");
    if (saved) state.fadeColor = saved;
  } catch (_) {}
}

// TRIGGER: bottom-bar Script button. Toggle the sheet.
if (scriptToggleBtn) {
  scriptToggleBtn.addEventListener("click", (e) => {
    // Blur any focused element so the system keyboard drops away
    if (document.activeElement && document.activeElement !== document.body &&
        typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    if (_scriptSheetOpen) closeScriptSheet();
    else openScriptSheet();
  });
}

// CLOSE: top-right X or backdrop tap
if (scriptSheetClose) {
  scriptSheetClose.addEventListener("click", closeScriptSheet);
}
if (scriptSheetBackdrop) {
  scriptSheetBackdrop.addEventListener("click", closeScriptSheet);
}

// CLEAR: just blank the textarea, don't commit
if (scriptClearBtn) {
  scriptClearBtn.addEventListener("click", () => {
    if (scriptPasteArea) scriptPasteArea.value = "";
    haptic(8);
  });
}

// SAVE & DONE: commit via the existing loadScript() then collapse
if (scriptDoneBtn) {
  scriptDoneBtn.addEventListener("click", () => {
    if (!scriptPasteArea) return;
    const raw = scriptPasteArea.value.trim();
    if (!raw) {
      showToast("Paste a script first", 1200);
      haptic(8);
      return;
    }
    loadScript(raw);
    haptic(15);
    showToast(`Loaded ${state.scriptLines.length} lines`, 1100);
    closeScriptSheet();
  });
}

// Close on Escape (keyboard) for desktop users
if (scriptSheet) {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && _scriptSheetOpen) closeScriptSheet();
  });
}

let _sliderTweenRaf = null;
/**
 * Animate the filter's slider values from their current values to a
 * new set over `duration` ms using an ease-out cubic. Cancel any
 * previous tween so rapid taps don't queue up. Also re-renders the
 * sliders panel if open.
 */
function tweenSliders(targets, duration = 320) {
  if (_sliderTweenRaf) cancelAnimationFrame(_sliderTweenRaf);
  const start = performance.now();
  // capture current values as the starting point
  const from = {};
  for (const id of Object.keys(targets)) {
    from[id] = state.sliderValues[id] ?? 50;
  }
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    // ease-out cubic
    const e = 1 - Math.pow(1 - t, 3);
    for (const [id, target] of Object.entries(targets)) {
      const f = from[id];
      state.sliderValues[id] = f + (target - f) * e;
    }
    if (t < 1) {
      _sliderTweenRaf = requestAnimationFrame(tick);
    } else {
      _sliderTweenRaf = null;
    }
  };
  _sliderTweenRaf = requestAnimationFrame(tick);
}

function selectFilter(filterId, comboId) {
  if (comboId) {
    activeComboId = comboId;
    const c = COMBOS.find((x) => x.id === comboId);
    if (c) {
      applyComboValues(c, state, blendToIndex);
      // pick a base filter matching combo's base, so sliders show
      const baseId = c?.baseFilter || c?.filterId;
      if (baseId) {
        const base = FILTERS.find((f) => f.id === baseId);
        if (base) {
          currentFilter = base;
          state.mode = FILTERS.indexOf(base);
        }
      }
      // Animate sliders from current values to the combo's values
      if (c.sliders) tweenSliders(c.sliders, 360);
    }
  } else {
    activeComboId = null;
    const f = FILTERS.find((x) => x.id === filterId);
    if (f) {
      currentFilter = f;
      state.mode = FILTERS.indexOf(f);
    }
    // animate sliders from current values to the new filter's defaults
    const targets = {};
    for (const fx of currentFilter.effects) {
      targets[fx.id] = fx.default ?? 50;
    }
    tweenSliders(targets, 320);
    // Do NOT reset effects/blend on filter change — the user
    // explicitly opted into these via the FX/BLEND chips and we
    // should respect that across filter changes.
  }
  // re-render
  for (const chip of filterStrip?.querySelectorAll(".filter-chip") || []) {
    const id = chip.dataset.filterId;
    if (comboId && id === "c:" + comboId) chip.classList.add("is-on");
    else if (!comboId && id === "f:" + filterId) chip.classList.add("is-on");
    else chip.classList.remove("is-on");
  }
  rebuildSlidersPanel();
  refreshCrtVariantsVisibility();
  showToast(comboId ? (COMBOS.find((c) => c.id === comboId)?.name || "Combo") : (FILTERS.find((f) => f.id === filterId)?.name || "Filter"), 1200);
}

/* =========================================================
   Sheet (settings) — tabs: effects · blends · overlays · sliders · theme
   ========================================================= */
function openSheet(tab = "effects") {
  sheetOpen = true;
  sheetTab = tab;
  sheet.classList.add("is-open");
  sheet.setAttribute("aria-hidden", "false");
  if (settingsBtn) settingsBtn.classList.add("is-on");
  for (const t of sheetTabs.querySelectorAll(".sheet-tab")) {
    t.classList.toggle("is-on", t.dataset.sheet === tab);
  }
  renderSheetBody();
  resetUiHideTimer();
  console.log("[lgs] openSheet()", tab);
}

function closeSheet() {
  sheetOpen = false;
  sheet.classList.remove("is-open");
  sheet.setAttribute("aria-hidden", "true");
  if (settingsBtn) settingsBtn.classList.remove("is-on");
  console.log("[lgs] closeSheet()");
}

function renderSheetBody() {
  if (!sheetBody) return;
  sheetBody.innerHTML = "";
  if (sheetTab === "effects")      renderEffectsPanel();
  else if (sheetTab === "blends")  renderBlendsPanel();
  else if (sheetTab === "overlays") renderOverlaysPanel();
  else if (sheetTab === "sliders") renderSlidersPanel();
}

function mkStripItem(id, title, svg, isOn, onClick, isCamera = false) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "icon-btn";
  btn.dataset.itemId = id;
  btn.title = title;
  btn.setAttribute("aria-label", title);
  if (isOn) btn.classList.add("is-on");
  const ico = document.createElement("span");
  ico.className = "ico";
  ico.innerHTML = svg;
  btn.appendChild(ico);
  const lab = document.createElement("span");
  lab.className = "label";
  lab.textContent = title;
  btn.appendChild(lab);
  btn.addEventListener("click", () => onClick());
  return btn;
}

function renderEffectsPanel() {
  // Track intensity-row DOM refs so the chip-toggle handler below
  // can update disabled states in place without rebuilding.
  const intensityRows = {};
  const lookupTitle = (id) => (EFFECTS.find((e) => e.id === id) || {}).title || id;
  // Per-chip group container — chip button on top, intensity slider
  // directly below. The whole group scrolls together as one unit.
  const fxGroupsContainer = document.createElement("div");
  fxGroupsContainer.className = "fx-groups";
  sheetBody.appendChild(fxGroupsContainer);

  for (const fx of EFFECTS) {
    const on = isFxOn(fx.id);
    // Chip
    const btn = mkStripItem(fx.id, fx.title, fx.svg, on, () => {
      // Single-select, blends-style. Tapping an active chip turns
      // it OFF (state.effects = 0). Tapping an inactive chip turns
      // it ON and clears every other effect's bit.
      const wasOn = isFxOn(fx.id);
      const newFx = wasOn ? 0 : fxBit(fx.id);
      if (wasOn !== !newFx) {
        // always true; explicit form so the intent reads clearly
        // and state.effects only flips when something actually
        // changes (e.g. a double-tap that's already in target state).
      }
      state.effects = newFx;

      // Refresh every chip in the FX tab to match the new
      // single-select state (one on, rest off, or all off).
      for (const sib of fxGroupsContainer.querySelectorAll(".icon-btn")) {
        sib.classList.remove("is-on");
      }
      if (!wasOn) btn.classList.add("is-on");

      // Mirror the change into the tray chip + Sliders tab rows.
      if (typeof rebuildSecondaryRowsActiveStates === "function") {
        rebuildSecondaryRowsActiveStates();
      }
      // Update every per-chip slider's disabled state so the user
      // sees immediate feedback on which slider is now live.
      for (const id of FX_WITH_INTENSITY_CONCAT) {
        const row = intensityRows[id];
        if (!row) continue;
        const onNow = isFxOn(id);
        row.classList.toggle("is-off", !onNow);
        const inp = row.querySelector("input");
        if (inp) inp.disabled = !onNow;
        _syncFxAssignRow(id);
      }

      // Sheet stays open on selection — user dismisses via the X.
      haptic(8);
      showToast(wasOn ? `${fx.title} OFF` : `${fx.title} ON`, 800);
    });

    // Per-chip group: chip on top, intensity slider directly below.
    const group = document.createElement("div");
    group.className = "fx-group";
    group.appendChild(btn);

    // Intensity slider / mode picker for THIS chip only. Channel
    // Mix is categorical so its slider exposes the 8 modes.
    const onNow = isFxOn(fx.id);
    let cur;
    if (fx.id === "channelmix") {
      cur = Math.round(((state.channelMode ?? 3) + 1) * (100 / 7));
    } else {
      cur = Math.round((state.fxAmount?.[fx.id] ?? 1) * 100);
    }
    const row = document.createElement("div");
    row.className = `slider-row fx-chip-slider${onNow ? "" : " is-off"}`;
    row.dataset.fxId = fx.id;
    intensityRows[fx.id] = row;

    const lab = document.createElement("label");
    lab.textContent = lookupTitle(fx.id);
    const inp = document.createElement("input");
    inp.type = "range";
    inp.value = String(cur);
    inp.disabled = !onNow;
    inp.setAttribute("aria-label", `${lookupTitle(fx.id)} ${fx.id === "channelmix" ? "mode" : "intensity"}`);
    const val = document.createElement("span");
    val.className = "slider-val";
    if (fx.id === "channelmix") {
      // Channel Mix is categorical — its 0..100 slider maps onto
      // the 8 modes directly: idx = round((cur / 100) * 7),
      // forward = idx * (100 / 7). No ±1 shift; earlier versions
      // had an off-by-one where mode 1 (Red) couldn't be picked
      // via the slider (always resolved to mode 2 / Blue).
      cur = Math.round((state.channelMode ?? 3) * (100 / 7));
      const modeNames = ["Normal","Red","Green","Blue","GBR","BRG","BGR","Luminance"];
      const renderModeLabel = () => {
        const idx = Math.max(0, Math.min(7, Math.round((cur / 100) * 7)));
        val.textContent = modeNames[idx];
      };
      renderModeLabel();
      inp.min = "0"; inp.max = "100"; inp.step = "1";
      inp.addEventListener("input", () => {
        cur = +inp.value;
        state.channelMode = Math.max(0, Math.min(7, Math.round((cur / 100) * 7)));
        renderModeLabel();
      });
    } else {
      inp.min = "0"; inp.max = "100"; inp.step = "1";
      val.textContent = cur + "%";
      inp.addEventListener("input", () => {
        const v = +inp.value;
        applyFxAmount(fx.id, v / 100);
        val.textContent = v + "%";
      });
    }
    row.append(lab, inp, val);
    group.appendChild(row);
    fxGroupsContainer.appendChild(group);
  }

  // === FX Master multiplier ===
  // One slider that scales every active effect's amplitude at render
  // time. UI shows 0..200% so 200% = 2× boost, 100% = neutral, 0%
  // mutes the chain. Sits below the chip group stack, above nothing.
  const masterSection = document.createElement("div");
  masterSection.className = "fx-intensity-section";
  const masterHead = document.createElement("div");
  masterHead.className = "fx-intensity-head";
  masterHead.textContent = "FX Master";
  masterSection.appendChild(masterHead);
  const masterHint = document.createElement("div");
  masterHint.className = "fx-intensity-hint";
  masterHint.textContent = "Multiplies every active effect. 100% = neutral.";
  masterSection.appendChild(masterHint);

  {
    const masterRow = document.createElement("div");
    masterRow.className = "slider-row fx-master-row";
    const mLab = document.createElement("label");
    mLab.textContent = "Master";
    const mInp = document.createElement("input");
    mInp.type = "range";
    mInp.min = "0"; mInp.max = "200"; mInp.step = "1";
    const startVal = Math.round((state.fxMaster ?? 1) * 100);
    mInp.value = String(startVal);
    mInp.setAttribute("aria-label", "FX Master intensity");
    const mVal = document.createElement("span");
    mVal.className = "slider-val";
    mVal.textContent = startVal + "%";
    mInp.addEventListener("input", () => {
      const pct = +mInp.value;
      applyFxMaster(pct / 100);
      mVal.textContent = pct + "%";
      // When master is 0, dim everything to make the muted state obvious
      // without removing the controls entirely.
      document.body.classList.toggle("is-fx-muted", pct === 0);
    });
    masterRow.append(mLab, mInp, mVal);
    masterSection.appendChild(masterRow);
  }
  sheetBody.appendChild(masterSection);
  // (Previous "Per-FX intensity sliders" flat section is gone —
  //  the same sliders now live directly under each chip in the
  //  fx-groups stack above.)

  // === FX Evolving toggle ===
  // User-controlled switch — when ON and a recording is active,
  // startFxEvolver fires (cycles each ON effect through its
  // 15-preset list at ~6s per shift). When OFF (the default), the
  // recording proceeds with the user's manual FX state, no auto
  // cycling. Toggling the switch during a live recording starts
  // or stops the evolver immediately.
  const evolveSection = document.createElement("div");
  evolveSection.className = "fx-evolve-section";
  const evRow = document.createElement("label");
  evRow.className = "fx-evolve-row";
  const evTitle = document.createElement("span");
  evTitle.className = "fx-evolve-title";
  evTitle.textContent = "FX evolving (cycle presets while recording)";
  // Toggle pill — small rounded switch, off = grey, on = accent.
  const evSwitch = document.createElement("button");
  evSwitch.type = "button";
  evSwitch.className = "fx-evolve-switch";
  evSwitch.setAttribute("role", "switch");
  evSwitch.setAttribute("aria-checked", state.fxEvolveEnabled ? "true" : "false");
  evSwitch.setAttribute("aria-label", "FX evolving");
  const evTrack = document.createElement("span");
  evTrack.className = "fx-evolve-track";
  const evKnob = document.createElement("span");
  evKnob.className = "fx-evolve-knob";
  evTrack.appendChild(evKnob);
  evSwitch.appendChild(evTrack);
  if (state.fxEvolveEnabled) evSwitch.classList.add("is-on");
  evSwitch.addEventListener("click", () => {
    state.fxEvolveEnabled = !state.fxEvolveEnabled;
    evSwitch.classList.toggle("is-on", state.fxEvolveEnabled);
    evSwitch.setAttribute("aria-checked", state.fxEvolveEnabled ? "true" : "false");
    // Live react: start/stop the evolver if a recording is in flight.
    if (recState === "recording") {
      if (state.fxEvolveEnabled) startFxEvolver(); else stopFxEvolver();
    }
    haptic(8);
  });
  evRow.append(evTitle, evSwitch);
  evolveSection.appendChild(evRow);
  sheetBody.appendChild(evolveSection);

  // Compact palette sub-section (extract + apply accent)
  const pal = document.createElement("div");
  pal.className = "palette-inline";
  const palBtn = document.createElement("button");
  palBtn.type = "button";
  palBtn.className = "palette-inline-btn";
  palBtn.innerHTML = `${makeIcon("eyedropper")}<span>Extract palette from frame</span>`;
  palBtn.addEventListener("click", () => {
    haptic(15);
    doExtractPalette();
  });
  pal.appendChild(palBtn);
  const sw = document.createElement("div");
  sw.className = "palette-inline-swatches";
  sw.id = "paletteInlineSwatches";
  pal.appendChild(sw);
  sheetBody.appendChild(pal);
  paintInlinePalette();
}

function renderBlendsPanel() {
  const wrap = document.createElement("div");
  wrap.className = "icon-strip";
  for (const b of BLENDS) {
    const isOn = state.blend === blendToIndex(b.id);
    const btn = mkStripItem(b.id, b.title, b.svg, isOn, () => {
      state.blend = blendToIndex(b.id);
      for (const sib of wrap.querySelectorAll(".icon-btn")) sib.classList.remove("is-on");
      btn.classList.add("is-on");
      // Sync tray chips so they reflect the new blend selection
      if (typeof rebuildSecondaryRowsActiveStates === "function") {
        rebuildSecondaryRowsActiveStates();
      }
      // Sheet stays open — user dismisses via the X.
    });
    wrap.appendChild(btn);
  }
  sheetBody.appendChild(wrap);
}

function renderOverlaysPanel() {
  const wrap = document.createElement("div");
  wrap.className = "icon-strip";
  for (const ov of OVERLAYS) {
    const isCam = ov.kind === "camera";
    const isBehavior = ov.kind === "behavior";
    const isOn = isCam ? facingMode === "environment" : !!activeOverlays[ov.id];
    const btn = mkStripItem(ov.id, ov.title, ov.svg, isOn, async () => {
      if (isCam) { await swapCamera(); /* sheet stays open */ return; }
      const next = !activeOverlays[ov.id];
      activeOverlays[ov.id] = next;
      // Sync the WebGL pipeline's bitfield so the overlay actually
      // composites onto the camera output.
      syncOverlayBitfield();
      btn.classList.toggle("is-on", next);
      // behavior toggles
      if (ov.id === "gyro" && next) {
        const ok = await armGyro();
        if (!ok) {
          activeOverlays[ov.id] = false;
          btn.classList.remove("is-on");
          syncOverlayBitfield();
          return;  // don't close the sheet — user might want to retry
        }
      }
      if (ov.id === "gps" && next) {
        const g = await requestGeo();
        if (!g) showToast("Location denied", 1800);
        else showToast("GPS locked", 1200);
      }
      if (ov.id === "evolve" && next) {
        evolveStart = performance.now();
        showToast("Evolve: sliders will drift over time", 1500);
      }
      redrawOverlayNow();
      // Sheet stays open — user dismisses via the X.
    }, isCam);
    wrap.appendChild(btn);
  }
  sheetBody.appendChild(wrap);
}

/* Mirror `activeOverlays` into `state.overlay` (the bitfield the
   WebGL pipeline reads). 0x1=gps, 0x2=security, 0x4=film. */
function syncOverlayBitfield() {
  let bits = 0;
  if (activeOverlays.gps)      bits |= 0x1;
  if (activeOverlays.security) bits |= 0x2;
  if (activeOverlays.film)     bits |= 0x4;
  state.overlay = bits;
}

// Map effect id → slider-row DOM node from the most recent
// renderSlidersPanel() call. Used by renderEffectsPanel's chip
// toggle handler so the Sliders tab rows stay in sync without
// a full rebuild of the panel.
let _fxAssignRowRefs = {};
function _syncFxAssignRow(fxId) {
  const row = _fxAssignRowRefs[fxId];
  if (!row) return;
  const on = isFxOn(fxId);
  row.classList.toggle("is-off", !on);
  const inp = row.querySelector("input");
  if (inp) inp.disabled = !on;
}

let slidersPanelBuilt = false;
function renderSlidersPanel() {
  const wrap = document.createElement("div");

  // === FX AUTO-ASSIGN ===
  // The Sliders tab dynamically populates with whichever FX effects
  // are currently enabled. Toggling a chip in the FX tab (or via
  // the tray shortcut) does NOT rebuild this panel — instead we
  // record each rendered row in a module-scope map so the chip
  // handler can flip its disabled state in place.
  const fxAssignSection = document.createElement("div");
  fxAssignSection.className = "fx-auto-section";
  const fxAssignTitle = document.createElement("div");
  fxAssignTitle.className = "sheet-section-title";
  fxAssignTitle.textContent = "Active FX parameters";
  fxAssignSection.appendChild(fxAssignTitle);

  // Map effect id → row DOM so the chip-toggle handler can sync
  // the disabled state without rebuilding the whole panel.
  const fxRowRefs = {};
  const lookupTitle = (id) => (EFFECTS.find((e) => e.id === id) || {}).title || id;
  let anyActive = false;
  for (const fx of EFFECTS) {
    const on = isFxOn(fx.id);
    if (on) anyActive = true;
    const row = document.createElement("div");
    row.className = `slider-row fx-auto-row${on ? "" : " is-off"}`;
    row.dataset.fxAssignId = fx.id;
    fxRowRefs[fx.id] = row;

    const lab = document.createElement("label");
    lab.textContent = lookupTitle(fx.id);
    const inp = document.createElement("input");
    inp.type = "range";
    let cur;
    if (fx.id === "channelmix") {
      // Channel Mix is categorical. Its 0..100 slider maps onto
      // the 8 modes directly: idx = round((cur / 100) * 7),
      // forward = idx * (100 / 7). No ±1 shift.
      cur = Math.round((state.channelMode ?? 3) * (100 / 7));
      // Map the slider value back to a channelMode index on input.
      inp.min = "0"; inp.max = "100"; inp.step = "1";
      inp.value = String(cur);
      inp.disabled = !on;
      inp.setAttribute("aria-label", `${lookupTitle(fx.id)} mode`);
      const val = document.createElement("span");
      const modeNames = ["Normal","Red","Green","Blue","GBR","BRG","BGR","Luminance"];
      const renderModeLabel = () => {
        const idx = Math.max(0, Math.min(7, Math.round((cur / 100) * 7)));
        val.textContent = modeNames[idx];
      };
      renderModeLabel();
      inp.addEventListener("input", () => {
        cur = +inp.value;
        state.channelMode = Math.max(0, Math.min(7, Math.round((cur / 100) * 7)));
        renderModeLabel();
      });
      row.append(lab, inp, val);
    } else {
      // Continuous-intensity effects use the per-effect amount × fx
      // master product, surfaced as 0..100%.
      cur = Math.round((state.fxAmount?.[fx.id] ?? 1) * 100);
      inp.min = "0"; inp.max = "100"; inp.step = "1";
      inp.value = String(cur);
      inp.disabled = !on;
      inp.setAttribute("aria-label", `${lookupTitle(fx.id)} intensity`);
      const val = document.createElement("span");
      val.textContent = cur + "%";
      inp.addEventListener("input", () => {
        const v = +inp.value;
        applyFxAmount(fx.id, v / 100);
        val.textContent = v + "%";
      });
      row.append(lab, inp, val);
    }
    fxAssignSection.appendChild(row);
  }
  if (!anyActive) {
    const empty = document.createElement("div");
    empty.className = "fx-auto-empty";
    empty.textContent = "No FX active — toggle a chip in the FX tab to start tweaking.";
    fxAssignSection.appendChild(empty);
  }
  // Publish the row refs to module scope so FX chip toggles
  // outside this panel can keep these rows in sync.
  _fxAssignRowRefs = fxRowRefs;
  wrap.appendChild(fxAssignSection);

  // === Master FX intensity (slider for the new master multiplier) ===
  // Surfaced here as well as in the FX tab so the user can grab it
  // from either surface — same value, same write path.
  {
    const sec = document.createElement("div");
    sec.className = "sheet-section-spacer";
    const t = document.createElement("div");
    t.className = "sheet-section-title";
    t.textContent = "FX Master";
    sec.appendChild(t);
    const row = document.createElement("div");
    row.className = "slider-row";
    const lab = document.createElement("label");
    lab.textContent = "Multiplier";
    const inp = document.createElement("input");
    inp.type = "range";
    inp.min = "0"; inp.max = "200"; inp.step = "1";
    const startVal = Math.round((state.fxMaster ?? 1) * 100);
    inp.value = String(startVal);
    const val = document.createElement("span");
    val.className = "slider-val";
    val.textContent = startVal + "%";
    inp.addEventListener("input", () => {
      const pct = +inp.value;
      applyFxMaster(pct / 100);
      val.textContent = pct + "%";
      document.body.classList.toggle("is-fx-muted", pct === 0);
    });
    row.append(lab, inp, val);
    sec.appendChild(row);
    wrap.appendChild(sec);
  }

  // master intensity
  const masterRow = document.createElement("div");
  masterRow.className = "slider-row";
  const ml = document.createElement("label");
  ml.textContent = "Intensity";
  const mi = document.createElement("input");
  mi.type = "range";
  mi.min = "0"; mi.max = "200"; mi.step = "1";
  mi.value = String(masterVal);
  const mv = document.createElement("span");
  mv.className = "slider-val";
  mv.textContent = masterVal + "%";
  mi.addEventListener("input", () => {
    masterVal = +mi.value;
    state.master = masterVal / 100;
    mv.textContent = masterVal + "%";
  });
  masterRow.append(ml, mi, mv);
  wrap.appendChild(masterRow);

  // per-slider rows
  for (const fx of currentFilter.effects) {
    const row = document.createElement("div");
    row.className = "slider-row";
    const lab = document.createElement("label");
    lab.textContent = fx.title;
    const inp = document.createElement("input");
    inp.type = "range";
    inp.min = "0"; inp.max = "100"; inp.step = "1";
    const cur = state.sliderValues[fx.id] ?? fx.default ?? 50;
    inp.value = String(cur);
    const val = document.createElement("span");
    val.className = "slider-val";
    val.textContent = cur + "%";
    inp.addEventListener("input", () => {
      const v = +inp.value;
      state.sliderValues[fx.id] = v;
      val.textContent = v + "%";
    });
    row.append(lab, inp, val);
    wrap.appendChild(row);
  }

  // === Voice-gate config (the script textarea itself lives in
  // the bottom-sheet now — see scriptSheet in index.html). ===
  const scriptWrap = document.createElement("div");
  scriptWrap.className = "text-engine-config";

  const scriptTitle = document.createElement("h3");
  scriptTitle.textContent = "Teleprompter";
  scriptWrap.appendChild(scriptTitle);

  // Shortcut: open the bottom-sheet editor
  const openHint = document.createElement("p");
  openHint.className = "text-engine-hint";
  openHint.textContent = "Use the Script button in the bottom bar to paste or edit your script.";
  scriptWrap.appendChild(openHint);

  // === Fade-out color picker ===
  // The recording fades to this color when the user stops. Default
  // is black; the user can pick any color via a native color input
  // or the quick swatch row.
  const fadeSection = document.createElement("div");
  fadeSection.className = "fade-color-section";
  const fadeTitle = document.createElement("h3");
  fadeTitle.textContent = "Fade out color";
  fadeSection.appendChild(fadeTitle);
  const fadeHint = document.createElement("p");
  fadeHint.className = "text-engine-hint";
  fadeHint.textContent = "Recording fades to this color when you tap stop.";
  fadeSection.appendChild(fadeHint);

  const fadeRow = document.createElement("div");
  fadeRow.className = "fade-color-row";
  // Quick swatches
  const swatches = ["#000000", "#ffffff", "#7df9ff", "#ff3b30", "#ff6b9d", "#5ce1a4", "#ff9500", "#1a1a2e"];
  for (const c of swatches) {
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = "fade-swatch";
    sw.style.background = c;
    sw.title = c;
    sw.dataset.color = c;
    if ((state.fadeColor || "#000000").toLowerCase() === c.toLowerCase()) sw.classList.add("is-on");
    sw.addEventListener("click", () => {
      state.fadeColor = c;
      try { localStorage.setItem("lgs-fade-color", c); } catch (_) {}
      fadeRow.querySelectorAll(".fade-swatch").forEach((s) => s.classList.remove("is-on"));
      sw.classList.add("is-on");
      if (colorInput) colorInput.value = c;
    });
    fadeRow.appendChild(sw);
  }
  // Custom color input
  const colorInput = document.createElement("input");
  colorInput.type = "color";
  colorInput.className = "fade-color-input";
  colorInput.value = state.fadeColor || "#000000";
  colorInput.title = "Pick a custom color";
  colorInput.addEventListener("input", () => {
    state.fadeColor = colorInput.value;
    try { localStorage.setItem("lgs-fade-color", colorInput.value); } catch (_) {}
    // Deselect swatches
    fadeRow.querySelectorAll(".fade-swatch").forEach((s) => s.classList.remove("is-on"));
  });
  fadeRow.appendChild(colorInput);
  fadeSection.appendChild(fadeRow);
  scriptWrap.appendChild(fadeSection);

  // Sensitivity slider
  const sensRow = document.createElement("div");
  sensRow.className = "slider-row";
  const sl = document.createElement("label");
  sl.htmlFor = "gateSensitivity";
  sl.textContent = "Mic threshold";
  const si = document.createElement("input");
  si.type = "range";
  si.id = "gateSensitivity";
  si.min = "-60";
  si.max = "-25";
  si.step = "1";
  si.value = String(state.voiceGate.dbThreshold);
  const sv = document.createElement("span");
  sv.className = "slider-val";
  sv.textContent = `${state.voiceGate.dbThreshold} dBFS`;
  si.addEventListener("input", () => {
    state.voiceGate.dbThreshold = +si.value;
    sv.textContent = `${state.voiceGate.dbThreshold} dBFS`;
  });
  sensRow.append(sl, si, sv);
  scriptWrap.appendChild(sensRow);

  // Status line (shows live voice-gate state when recording)
  const status = document.createElement("div");
  status.className = "text-engine-status";
  status.id = "textEngineStatus";
  status.textContent = state.scriptLines.length
    ? `Script: ${state.scriptLines.length} lines · line ${state.currentScriptIndex + 1}/${state.scriptLines.length}`
    : "No script loaded";
  scriptWrap.appendChild(status);

  wrap.appendChild(scriptWrap);
  sheetBody.appendChild(wrap);
}

function rebuildSlidersPanel() {
  if (sheetTab === "sliders" && sheetOpen) renderSlidersPanel();
}

/* =========================================================
   Custom palette (color extraction)
   ========================================================= */
let customPalette = null;     // current extracted palette
let appliedSwatchHex = null;  // currently applied accent hex

async function renderPalettePanel() {
  if (!sheetBody) return;
  sheetBody.innerHTML = "";

  const wrap = document.createElement("div");
  wrap.className = "palette-panel";

  const head = document.createElement("div");
  head.className = "palette-head";
  head.innerHTML = `
    <div class="palette-title">Custom Palette</div>
    <div class="palette-sub">Extract dominant colors from a captured frame and apply as accent.</div>
  `;
  wrap.appendChild(head);

  // Capture / re-extract button
  const captureRow = document.createElement("div");
  captureRow.className = "palette-capture-row";
  const captureBtn = document.createElement("button");
  captureBtn.type = "button";
  captureBtn.className = "palette-capture-btn";
  captureBtn.innerHTML = `${makeIcon("eyedropper")}<span>Extract from current frame</span>`;
  captureBtn.addEventListener("click", () => {
    haptic(25);
    doExtractPalette();
  });
  captureRow.appendChild(captureBtn);
  wrap.appendChild(captureRow);

  // Status / swatch grid
  const grid = document.createElement("div");
  grid.className = "palette-grid";
  grid.id = "paletteGrid";
  wrap.appendChild(grid);

  // Actions row: clear / apply-default
  const actions = document.createElement("div");
  actions.className = "palette-actions";
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "palette-action-btn";
  clearBtn.textContent = "Clear accent";
  clearBtn.addEventListener("click", () => {
    appliedSwatchHex = null;
    document.documentElement.style.removeProperty("--accent");
    document.documentElement.style.removeProperty("--accent-fg");
    document.documentElement.style.removeProperty("--accent-soft");
    haptic(10);
    showToast("Accent cleared — back to system default", 1400);
  });
  actions.appendChild(clearBtn);
  wrap.appendChild(actions);

  sheetBody.appendChild(wrap);
  paintPaletteGrid();

  // If we already have a saved palette, show it
  try {
    const stored = localStorage.getItem("lgs-custom-palette");
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length) {
        customPalette = parsed;
        paintPaletteGrid();
        // Feed saved palette into the kinetic typography text colors
        // so the on-screen script text uses these as its pop-out
        // palette by default (no re-extract needed).
        const textColors = parsed.map((c) => c.hex).filter((h) => /^#[0-9a-f]{6}$/i.test(h));
        if (textColors.length >= 2) {
          state.textStyle.colors = textColors;
        }
      }
    }
    const applied = localStorage.getItem("lgs-applied-accent");
    if (applied) {
      appliedSwatchHex = applied;
      applyAccent(applied, false);
    }
  } catch {}
}

function paintInlinePalette() {
  const grid = document.getElementById("paletteInlineSwatches");
  if (!grid) return;
  grid.innerHTML = "";
  if (!customPalette || customPalette.length === 0) {
    const empty = document.createElement("div");
    empty.className = "palette-inline-empty";
    empty.textContent = "No palette yet — tap to extract";
    grid.appendChild(empty);
    return;
  }
  for (const c of customPalette) {
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = "palette-inline-swatch";
    sw.style.background = c.hex;
    sw.title = `${c.hex}  (${Math.round(c.weight * 100)}%)`;
    sw.setAttribute("aria-label", `Apply ${c.hex}`);
    if (appliedSwatchHex && appliedSwatchHex.toLowerCase() === c.hex.toLowerCase()) {
      sw.classList.add("is-applied");
    }
    sw.addEventListener("click", () => {
      appliedSwatchHex = c.hex;
      applyAccent(c.hex, true);
      try { localStorage.setItem("lgs-applied-accent", c.hex); } catch {}
      haptic(12);
      paintInlinePalette();
      paintPaletteGrid();
      showToast(`Accent → ${c.hex}`, 1100);
    });
    grid.appendChild(sw);
  }
}

function paintPaletteGrid() {
  const grid = document.getElementById("paletteGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (!customPalette || customPalette.length === 0) {
    const empty = document.createElement("div");
    empty.className = "palette-empty";
    empty.textContent = "No palette yet. Tap “Extract from current frame”.";
    grid.appendChild(empty);
    return;
  }

  for (const c of customPalette) {
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = "palette-swatch";
    sw.style.background = c.hex;
    sw.title = `${c.hex}  (${Math.round(c.weight * 100)}%)`;
    sw.setAttribute("aria-label", `Apply ${c.hex}`);
    if (appliedSwatchHex && appliedSwatchHex.toLowerCase() === c.hex.toLowerCase()) {
      sw.classList.add("is-applied");
    }
    sw.addEventListener("click", () => {
      appliedSwatchHex = c.hex;
      applyAccent(c.hex, true);
      try { localStorage.setItem("lgs-applied-accent", c.hex); } catch {}
      haptic(15);
      paintPaletteGrid();
      showToast(`Accent → ${c.hex}`, 1100);
    });
    grid.appendChild(sw);
  }
}

function doExtractPalette() {
  if (!canvas) return;
  showToast("Sampling frame…", 700);
  // Defer to next frame so the toast can paint first
  requestAnimationFrame(() => {
    try {
      const result = extractPalette(canvas, 5, 56);
      if (!result || result.length === 0) {
        showToast("Could not sample frame", 1400);
        return;
      }
      customPalette = result;
      try { localStorage.setItem("lgs-custom-palette", JSON.stringify(result)); } catch {}
      // Also feed the extracted colors into the kinetic typography
      // palette so the on-screen text "pops out" in the filter's
      // dominant colors. Falls back to the default palette if the
      // user hasn't extracted any colors yet.
      const textColors = result.map((c) => c.hex).filter((h) => /^#[0-9a-f]{6}$/i.test(h));
      if (textColors.length >= 2) {
        state.textStyle.colors = textColors;
        state.textStyle.currentColorIdx = 0;
        showToast(`Extracted ${result.length} colors \u2014 text palette updated`, 1400);
      } else {
        showToast(`Extracted ${result.length} colors`, 1100);
      }
      paintPaletteGrid();
      paintInlinePalette();
      haptic(20);
    } catch (e) {
      console.warn("[lgs] extract failed", e);
      showToast("Extract failed", 1400);
    }
  });
}

function applyAccent(hex, animated) {
  const fakeColor = hexToRgb(hex);
  if (!fakeColor) return;
  const vars = paletteToAccentVars([fakeColor]);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) {
    if (animated) {
      root.style.setProperty(k, v);
    } else {
      root.style.setProperty(k, v);
    }
  }
}

function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16), hex };
}

/* =========================================================
   Sheet tab switching
   ========================================================= */
if (sheetTabs) {
  sheetTabs.addEventListener("click", (e) => {
    const t = e.target.closest(".sheet-tab");
    if (!t) return;
    openSheet(t.dataset.sheet);
  });
}
// tap outside the panel does NOT close — the X button is the
// single dismissal affordance (per design).
if (sheet) {
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) { /* swallow: no longer closes */ }
  });
}
// Header drag-down to close (or to reposition the panel)
const sheetHeader = $("sheetHeader");
if (sheetHeader) {
  sheetHeader.addEventListener("pointerdown", onSheetHandlePointerDown);
}
// X close button (top-right) — the ONLY way to dismiss the sheet.
if (sheetClose) {
  sheetClose.addEventListener("click", (e) => {
    e.stopPropagation();
    closeSheet();
  });
}
// Backdrop click: previously closed the sheet. Removed per
// design — only the X dismisses. (Kept as a no-op so any
// future re-enable is a one-line change.)
const sheetBackdrop = $("sheetBackdrop");
if (sheetBackdrop) {
  sheetBackdrop.addEventListener("click", (e) => {
    e.stopPropagation();
    // intentionally no-op: sheet stays open until X
  });
}
// Legacy "tap outside panel" closer — removed. The previous
// implementation closed on any click that bubbled to the sheet
// and didn't land inside .sheet-panel, which was redundant with
// the backdrop handler and easy to mis-trigger. The X is now
// the single dismiss path.
const sheetEl = $("sheet");
if (sheetEl) {
  /* no-op: the X is the only dismiss affordance */
}
// pointer-based swipe-down to dismiss
let _sheetDragStartY = 0;
let _sheetDragging = false;
function onSheetHandlePointerDown(e) {
  _sheetDragging = true;
  _sheetDragStartY = e.clientY;
  sheetPanel.style.transition = "none";
  const onMove = (ev) => {
    if (!_sheetDragging) return;
    const dy = ev.clientY - _sheetDragStartY;
    if (dy > 0) sheetPanel.style.transform = `translateY(${dy}px)`;
  };
  const onUp = (ev) => {
    if (!_sheetDragging) return;
    _sheetDragging = false;
    sheetPanel.style.transition = "";
    sheetPanel.style.transform = "";
    const dy = ev.clientY - _sheetDragStartY;
    if (dy > 80) closeSheet();
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
  };
  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerup", onUp);
}

/* =========================================================
   Top bar / settings
   ========================================================= */
if (settingsBtn) {
  settingsBtn.addEventListener("click", () => {
    // The settings gear is OPEN-only now. Tapping it while the
    // sheet is open is a no-op so the X stays the single
    // dismiss affordance.
    if (!sheetOpen) openSheet("effects");
  });
}
// aspectPill is now a static label — no click handler needed.

/* =========================================================
   AUTO-DETECT ORIENTATION
   Watch the window for orientation/size changes and pick the
   best-fitting aspect ratio automatically. Portrait → 9:16
   (TikTok), Landscape → 16:9 (YouTube / desktop). No manual
   control; the user just rotates the device.
   ========================================================= */
function detectAspect() {
  // matchMedia is the modern, reliable way; fall back to innerWidth
  if (window.matchMedia) {
    try {
      if (window.matchMedia("(orientation: landscape)").matches) return "16:9";
      if (window.matchMedia("(orientation: portrait)").matches)  return "9:16";
    } catch (_) {}
  }
  return window.innerWidth >= window.innerHeight ? "16:9" : "9:16";
}

let _resizeDebounce = 0;
function applyAutoAspect() {
  const next = detectAspect();
  if (next === currentAspect) return; // no change
  currentAspect = next;
  applyAspect();
  if (gl && video) {
    const size = sizeForAspect(currentAspect, video.videoWidth || 0, video.videoHeight || 0);
    gl.resize(size);
    setupOverlayCanvas(size.width, size.height);
    if (aspectPillSize) aspectPillSize.textContent = `${size.width}×${size.height}`;
  }
  showToast(`Aspect ${currentAspect} (auto)`, 900);
  // Debounce a re-cam (the camera constraints don't always update
  // without a fresh getUserMedia call).
  clearTimeout(_resizeDebounce);
  _resizeDebounce = setTimeout(() => {
    if (typeof startCamera === "function") startCamera();
  }, 400);
}

// Initial aspect on boot
currentAspect = detectAspect();

// Listen for orientation changes
if (window.matchMedia) {
  try {
    const mql = window.matchMedia("(orientation: portrait)");
    if (mql.addEventListener) mql.addEventListener("change", applyAutoAspect);
    else if (mql.addListener) mql.addListener(applyAutoAspect);
    const mql2 = window.matchMedia("(orientation: landscape)");
    if (mql2.addEventListener) mql2.addEventListener("change", applyAutoAspect);
    else if (mql2.addListener) mql2.addListener(applyAutoAspect);
  } catch (_) {}
}
window.addEventListener("resize", applyAutoAspect);
window.addEventListener("orientationchange", applyAutoAspect);

/* =========================================================
   Mode (Video / Photo) + Aspect
   ========================================================= */
function applyMode() {
  if (shutterBtn) {
    shutterBtn.classList.toggle("is-photo", cameraMode === "photo");
    shutterBtn.setAttribute("aria-label", cameraMode === "photo" ? "Take photo" : "Record");
  }
  if (modeBar) {
    for (const b of modeBar.querySelectorAll("button")) {
      const on = b.dataset.mode === cameraMode;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    }
  }
}
if (modeBar) {
  modeBar.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    cameraMode = b.dataset.mode;
    applyMode();
  });
}

function applyAspect() {
  if (aspectPillLabel) aspectPillLabel.textContent = currentAspect;
  // also update the size label based on the current GL canvas size
  if (aspectPillSize && gl) {
    aspectPillSize.textContent = `${gl.size.width}\u00d7${gl.size.height}`;
  }
}
function applyRotate() {
  state.rotDeg = rotStep * 90;
  // (DOM-toggle on a now-missing #rotateBtn dropped — there is no
  //  visible button to add .is-on to. The state's rotDeg value
  //  still drives the uRotDeg uniform in webgl.js.)
}
// (rotateBtn click handler removed — the affordance is no longer
//  in the DOM. applyRotate() is kept so manual state.rotDeg
//  assignment still flows through if anyone calls it.)
function applyMirror() {
  state.mirrorSign = mirrored ? -1 : 1;
  if (mirrorBtn) mirrorBtn.classList.toggle("is-on", mirrored);
}
if (mirrorBtn) {
  mirrorBtn.addEventListener("click", () => {
    mirrored = !mirrored;
    applyMirror();
  });
}

/* =========================================================
   Camera flip (bottom-right, iOS-style)
   ========================================================= */
if (bottomFlipBtn) {
  bottomFlipBtn.addEventListener("click", () => {
    haptic(10);
    swapCamera().catch((e) => console.error("swap:", e));
  });
}
// keep backwards compat: if any old code references swapCamBtn
const swapCamBtn = bottomFlipBtn;

/* =========================================================
   A/B compare
   ========================================================= */
function setComparing(on) {
  if (!compareBtn) return;
  if (video) video.style.opacity = on ? "1" : "0";
  if (canvas) canvas.style.opacity = on ? "0" : "1";
  compareBtn.classList.toggle("is-on", on);
}
if (compareBtn) {
  const on = (e) => { e.preventDefault(); setComparing(true); };
  const off = () => setComparing(false);
  compareBtn.addEventListener("mousedown", on);
  compareBtn.addEventListener("mouseup", off);
  compareBtn.addEventListener("mouseleave", off);
  compareBtn.addEventListener("touchstart", on, { passive: false });
  compareBtn.addEventListener("touchend", off);
  compareBtn.addEventListener("touchcancel", off);
}

/* =========================================================
   (3D depth-3D face mode was removed — the user wanted to
   keep the app simple. The code is preserved in git history
   if you want to bring it back.)
   ========================================================= */

/* =========================================================
   Shutter button — record video OR take photo
   ========================================================= */
let recorder = null;
let _sharedAudioCtx = null;  // shared AudioContext for the FX chain
let audioFx = null;          // active AudioFX instance while recording
let recState = "idle";  // "idle" | "recording"

/* =========================================================
   PASSIVE AUDIO METER (always-on, not just during recording)
   A lightweight AnalyserNode reads the raw mic stream and
   computes RMS dBFS on every animation frame. The HUD's
   "audio-in" row and the top status bar's AUDIO bars pull
   from this so the user always sees live input levels.
   ========================================================= */
let _passiveAudio = {
  enabled: false,
  stream: null,
  source: null,
  analyser: null,
  ctx: null,
  buf: null,
  levelDb: -120,
  levelNorm: 0, // 0..1
};

// Mic permission is deferred until the user opts in (taps the
// "tap to enable mic" pill, or hits Record for the first time).
// We never ask for the mic at boot — that's the K2 surprise fix.
let _audioWanted = false;
let _micPillEl = null;

// Battery API cache for the new HUD power section. The Battery
// API (`navigator.getBattery()`) is permission-gated on iOS Safari
// and absent in many browsers. We probe it once at boot and keep
// the last known value; when unavailable, the HUD shows "n/a" for
// both batteryPct and batteryDrain.
const _batteryCache = { level: null, charging: null, available: false };
if (typeof navigator !== "undefined" && typeof navigator.getBattery === "function") {
  navigator.getBattery().then((b) => {
    _batteryCache.available = true;
    _batteryCache.level = b.level;
    _batteryCache.charging = b.charging;
    b.addEventListener("levelchange",   () => { _batteryCache.level = b.level; });
    b.addEventListener("chargingchange",() => { _batteryCache.charging = b.charging; });
  }).catch(() => { /* not granted or unsupported */ });
}

function ensureMicPill() {
  if (_micPillEl) return _micPillEl;
  const rec = document.getElementById("recTimer");
  if (!rec) return null;
  const pill = document.createElement("button");
  pill.type = "button";
  pill.id = "micPill";
  pill.className = "mic-pill";
  pill.setAttribute("aria-label", "Enable microphone");
  pill.innerHTML = `<span class="mic-pill-dot" aria-hidden="true"></span><span class="mic-pill-text">TAP TO ENABLE MIC</span>`;
  pill.addEventListener("click", async () => {
    pill.classList.add("is-pending");
    pill.setAttribute("aria-busy", "true");
    const ok = await requestMicrophone();
    pill.classList.remove("is-pending");
    pill.setAttribute("aria-busy", "false");
    if (ok) hideMicPill(true);
    else showToast("Microphone permission denied", 1800);
  });
  rec.appendChild(pill);
  _micPillEl = pill;
  return pill;
}
function showMicPill() {
  const p = ensureMicPill();
  if (p) p.classList.add("is-on");
}
function hideMicPill(remove = false) {
  if (!_micPillEl) return;
  _micPillEl.classList.remove("is-on");
  if (remove && _micPillEl.parentNode) _micPillEl.parentNode.removeChild(_micPillEl);
  _micPillEl = null;
}

/**
 * Ask for the microphone permission, swap the active camera stream
 * for one that includes audio, and start the passive audio meter.
 * Returns true on success, false on denial / failure. Safe to call
 * multiple times; no-ops once the mic is already wired up.
 */
async function requestMicrophone() {
  if (_audioWanted && _passiveAudio.enabled) return true;
  _audioWanted = true;
  // Re-acquire the camera stream WITH audio. This is the single
  // moment we ask the OS for the mic permission.
  try {
    if (cameraStream) {
      for (const t of cameraStream.getTracks()) t.stop();
    }
    const fresh = await startCamera();
    if (fresh && typeof fresh.getAudioTracks === "function") {
      const a = fresh.getAudioTracks()[0] || null;
      if (a) cameraAudioTrack = a;
    }
    if (video) {
      video.srcObject = fresh;
      try { await video.play(); } catch (_) {}
    }
    cameraStream = fresh;
  } catch (e) {
    console.warn("[lgs] mic re-acquire failed:", e);
    _audioWanted = false;
    return false;
  }
  // Start the always-on meter now that we have permission.
  await startPassiveAudioMeter();
  return _passiveAudio.enabled;
}
async function startPassiveAudioMeter() {
  if (_passiveAudio.enabled) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    _passiveAudio.stream = stream;
    const ctx = _sharedAudioCtx || (_sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)());
    _passiveAudio.ctx = ctx;
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.5;
    src.connect(analyser);
    _passiveAudio.source = src;
    _passiveAudio.analyser = analyser;
    _passiveAudio.buf = new Float32Array(analyser.fftSize);
    _passiveAudio.enabled = true;
    console.log("[lgs] passive audio meter started");
  } catch (e) {
    console.warn("[lgs] passive audio meter failed:", e);
  }
}
function readPassiveAudioMeter() {
  if (!_passiveAudio.enabled || !_passiveAudio.analyser) return -120;
  _passiveAudio.analyser.getFloatTimeDomainData(_passiveAudio.buf);
  let sum = 0;
  for (let i = 0; i < _passiveAudio.buf.length; i++) sum += _passiveAudio.buf[i] * _passiveAudio.buf[i];
  const rms = Math.sqrt(sum / _passiveAudio.buf.length);
  const db = rms > 0 ? 20 * Math.log10(rms) : -120;
  _passiveAudio.levelDb = db;
  _passiveAudio.levelNorm = Math.max(0, Math.min(1, (db + 60) / 60));
  return db;
}


if (shutterBtn) {
  shutterBtn.addEventListener("click", async () => {
    haptic(cameraMode === "photo" ? 25 : 40);
    if (cameraMode === "photo") {
      await takePhoto();
    } else {
      await toggleRecording();
    }
    resetUiHideTimer();
  });
}

// Recording controls — both stay visible at all times (per user
// directive). The shutter is hidden (CSS) and the user starts
// recordings via these:
//
//   • STOP  — toggle. Idle tap = start a fresh recording.
//                  Recording tap = stop the current take.
//                  Visual: red square (#ff5b5b) when recording,
//                  green-ish play-start glyph when idle.
//   • RESTART — always scrap-and-start-fresh. Idle tap = begin a
//                  new recording. Recording tap = stop, then start.
//                  Visual: cyan circular-arrow.
const recStopBtn = $("recStopBtn");
if (recStopBtn) {
  recStopBtn.addEventListener("click", async () => {
    haptic(40);
    if (recState === "recording") {
      showToast("Stopped", 700);
      await stopRecording();
      // Update glyph back to "start"
      paintRecControlGlyphs();
    } else {
      // Idle tap = start a fresh recording
      await startRecording();
      paintRecControlGlyphs();
    }
  });
}
const recRestartBtn = $("recRestartBtn");
if (recRestartBtn) {
  recRestartBtn.addEventListener("click", async () => {
    haptic(40);
    showToast("Restarting…", 600);
    if (recState === "recording") {
      // Scrap the current take, begin a fresh one
      await stopRecording();
      await new Promise((res) => setTimeout(res, 60));
    }
    await startRecording();
    paintRecControlGlyphs();
  });
}

/* Update the stop button's SVG and color based on recState.
   Idle = play-start glyph (green-ish), Recording = red square.
   The restart button is always the cyan circular-arrow (its
   meaning is the same in both states — "scrap current take and
   begin fresh"). */
function paintRecControlGlyphs() {
  if (!recStopBtn) return;
  if (recState === "recording") {
    recStopBtn.innerHTML = stopSquareSVG();
    recStopBtn.classList.add("is-recording");
  } else {
    recStopBtn.innerHTML = startTriangleSVG();
    recStopBtn.classList.remove("is-recording");
  }
}

function stopSquareSVG() {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="none" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
}
function startTriangleSVG() {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13L19 12z"/></svg>';
}
if (stopBtn) {
  stopBtn.addEventListener("click", () => {
    if (recState === "recording") stopRecording();
  });
}
if (stopOverlay) {
  stopOverlay.addEventListener("click", (e) => {
    if (e.target === stopOverlay && recState === "recording") stopRecording();
  });
}

async function takePhoto() {
  if (!gl || !canvas) return;
  gl.render(buildRenderState());
  try {
    const blob = await snapshotCanvas(canvas, "image/png");
    const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const filename = `liquid-glass-photo-${ts}.png`;
    const res = await shareOrDownload(blob, filename, "Liquid Glass photo");
    if (res === "shared")      showToast("Photo shared", 1500);
    else if (res === "downloaded") showToast(`Saved ${filename}`, 1600);
    else if (res === "cancelled") return;
    else                       showToast("Save failed", 1500);
    // visual flash
    flashPhoto();
  } catch (e) {
    console.error(e);
    showToast("Photo capture failed", 1800);
  }
}

function flashPhoto() {
  const f = document.createElement("div");
  f.style.cssText = "position:fixed;inset:0;background:#fff;z-index:200;opacity:1;transition:opacity .35s ease;pointer-events:none;";
  document.body.appendChild(f);
  requestAnimationFrame(() => { f.style.opacity = "0"; });
  setTimeout(() => f.remove(), 400);
}

async function toggleRecording() {
  if (recState === "recording") {
    stopRecording();
    return;
  }
  // Fire-and-forget; the recording itself doesn't need to wait
  // for the audio chain to finish building.
  startRecording().catch((e) => console.error("startRecording:", e));
}

/* =========================================================
   FX auto-evolver (recording only)
   While recording, every ON effect cycles through its 15
   presets at ~6s per shift, so the captured video has
   continuous visual change. 27s = 4-5 shifts per active FX.
   Designed to make the recording feel "alive" so viewers
   keep watching.
   ========================================================= */
let _fxEvolveTimer = 0;
let _fxEvolveOnAir = false;  // shown next to the rec timer

function activeEffectIds() {
  const ids = [];
  for (const fx of EFFECTS) {
    if ((state.effects & fxBit(fx.id)) !== 0) ids.push(fx.id);
  }
  return ids;
}

function startFxEvolver() {
  stopFxEvolver();
  if (activeEffectIds().length === 0) {
    // No FX on — auto-enable a tasteful one (Posterize) so the
    // user still sees visual change during recording.
    const posterize = EFFECTS.find((f) => f.id === "posterize");
    if (posterize) {
      // Single-select semantics: clear every existing bit, then set
      // only posterize. With multi-select legacy the |= would
      // have stacked, but that's no longer the project invariant.
      state.effects = fxBit(posterize.id);
      fxPresetIdx.posterize = 0;
      const p = presetAt("posterize", 0);
      if (p) tweenStateParams(p.params, 320);
      refreshFxChipLabels();
    }
  }
  // Re-evaluate the set every 6s and cycle each ON effect
  _fxEvolveTimer = setInterval(() => {
    if (recState !== "recording") return;
    const on = activeEffectIds();
    if (!on.length) return;
    // Pick the next effect to cycle (round-robin so all evolve)
    const idx = _fxEvolveCycle % on.length;
    const id = on[idx];
    const total = presetCount(id);
    fxPresetIdx[id] = (fxPresetIdx[id] + 1) % total;
    const preset = presetAt(id, fxPresetIdx[id]);
    if (preset) {
      tweenStateParams(preset.params, 480);
      // Quiet, ephemeral toast so the user knows it's alive
      if (_fxEvolveOnAir) {
        showToast(`${id}: ${preset.name}`, 700);
      }
    }
    refreshFxChipLabels();
    _fxEvolveCycle++;
  }, 6000);
  _fxEvolveOnAir = true;
  _fxEvolveCycle = 0;
  // tiny badge under the rec timer that says "FX evolving"
  showEvolveBadge(true);
  showToast("FX auto-evolving on every 6s", 1400);
}

let _fxEvolveCycle = 0;

function stopFxEvolver() {
  if (_fxEvolveTimer) {
    clearInterval(_fxEvolveTimer);
    _fxEvolveTimer = 0;
  }
  _fxEvolveOnAir = false;
  showEvolveBadge(false);
}

function refreshFxChipLabels() {
  if (!effectsStrip) return;
  for (const chip of effectsStrip.querySelectorAll(".filter-chip")) {
    const id = chip.dataset.effectId;
    const fx = EFFECTS.find((f) => f.id === id);
    if (!fx) continue;
    const total = presetCount(id);
    const cur = getFxPresetIndex(id);
    const lab = chip.querySelector("span:not(.ico)");
    if (lab) lab.textContent = `${fx.title.split(" ")[0]} ${(cur % total) + 1}/${total}`;
    chip.classList.toggle("is-on", (state.effects & fxBit(fx.id)) !== 0);
  }
}

function showEvolveBadge(on) {
  let badge = document.getElementById("evolveBadge");
  if (!badge) {
    badge = document.createElement("div");
    badge.id = "evolveBadge";
    badge.className = "evolve-badge";
    badge.innerHTML = '<span class="evolve-dot"></span><span class="evolve-text">FX evolving</span>';
    const rec = document.getElementById("recTimer");
    if (rec && rec.parentNode) rec.parentNode.insertBefore(badge, rec.nextSibling);
  }
  if (on) badge.classList.add("is-on");
  else    badge.classList.remove("is-on");
}

/* =========================================================
   Kinetic typography / voice-gate teleprompter engine
   ========================================================= */

/**
 * Sanitize and split a pasted script into bite-sized chunks
 * (3-4 words each) sized for 9:16 safe-zones. The voice-gate
 * advances the current index on detected silence.
 */
export function loadScript(rawText) {
  const rawChunks = rawText.split(/[.\n!?\r]+/);
  state.scriptLines = [];

  rawChunks.forEach((chunk) => {
    const trimmed = chunk.trim();
    if (!trimmed) return;
    // Split long sentences into readable 4-word blocks
    const words = trimmed.split(/\s+/);
    for (let i = 0; i < words.length; i += 4) {
      const line = words.slice(i, i + 4).join(" ");
      state.scriptLines.push(line);
    }
  });

  state.currentScriptIndex = state.scriptLines.length > 0 ? 0 : -1;

  if (state.currentScriptIndex === 0) {
    setActiveText(state.scriptLines[0]);
    // Script loaded → keep the edge rail visible for 6 s so the
    // user can reach the text-toggle button right away.
    pinRail();
  }
}

/**
 * Push the active line into the overlay system. The overlay
 * pipeline reads from the global state and re-renders each
 * frame, so we just need to flag the index.
 */
function setActiveText(text) {
  // Triggers a redraw via the next frame's overlay upload.
  // The actual draw happens in overlays.js#renderOverlays which
  // reads state.scriptLines + state.currentScriptIndex.
  // We also bounce the text so each line "pops in" the same way
  // a tap-driven bounce does.
  state.textStyle.bounceStartTime = Date.now();
  haptic(8);
}

/**
 * Reset the script engine — used when the user clears the textarea.
 */
export function clearScript() {
  state.scriptLines = [];
  state.currentScriptIndex = -1;
  state.voiceGate.silenceStartedAt = null;
  state.voiceGate.lastAdvanceTime = 0;
}

async function startRecording() {
  // If the user hasn't granted mic yet, prompt now (one OS prompt,
  // no fallback chain). The recording proceeds either way — denied
  // means video-only, which is honest and avoids the silent-skip
  // trap where they wonder why their video has no sound.
  if (!_audioWanted || !_passiveAudio.enabled) {
    showToast("Enable microphone for audio", 1400);
    const ok = await requestMicrophone();
    if (!ok) {
      showToast("Recording without audio", 1600);
    }
  }
  recState = "recording";
  if (shutterBtn) shutterBtn.classList.add("is-recording");
  // Stop + restart buttons stay visible at all times (CSS). We
  // just paint the stop glyph to "recording" state (red square) so
  // the affordance reads as "tap to stop".
  paintRecControlGlyphs();
  // The rec-timer is ALWAYS visible; just toggle the .is-on class
  // to switch the red dot from idle (ring) to recording (filled + pulse).
  if (recTimer) recTimer.classList.add("is-on");
  if (recordFade) recordFade.classList.remove("is-on"); // reset fade state
  // Enter clean mode automatically so the recording starts with
  // zero chrome over the viewfinder. The user can tap anywhere
  // (except the shutter) to bring the UI back if they need it.
  setCleanMode(true);
  // The activity strip is now permanently visible (it shows the
  // real-time audio + FX levels in the top status bar) so we just
  // keep the rAF loop running. Nothing to do here.

  // FX auto-evolver is now user-controlled. If the user has
  // toggled it on AND there are active effects to cycle, fire
  // it on record-start. If toggled off, nothing happens — the
  // recording proceeds with the user's manual FX state.
  if (state.fxEvolveEnabled) {
    startFxEvolver();
  }
  startRecTime = performance.now();
  tickRecTime();

  // Build the audio processing chain (HPF + compressor + AGC +
  // soft clip) so the recorded audio sounds full and normalized.
  let processedAudioStream = null;
  if (cameraStream && cameraStream.getAudioTracks().length) {
    try {
      audioFx = new AudioFX(cameraStream, _sharedAudioCtx || (_sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)()));
      processedAudioStream = await audioFx.build();
      audioFx.start();
      showToast("Audio: EQ + AGC + soft-clip", 1200);
    } catch (e) {
      console.warn("[lgs] audio-fx build failed:", e);
    }
  }

  recorder = createRecorder(canvas, {
    onDiag: (m, x) => console.log("[rec]", m, x || ""),
    audioStream: processedAudioStream,
  });
  // Show provisional audio status (will be updated once start() resolves).
  if (recTimer) {
    recTimer.classList.toggle("has-audio", !!recorder.hasAudio);
    recTimer.classList.toggle("no-audio", !recorder.hasAudio);
  }
  recorder.start().then(() => {
    // start() resolved: audio acquisition is done, update the icon.
    if (recTimer && recorder) {
      recTimer.classList.toggle("has-audio", !!recorder.hasAudio);
      recTimer.classList.toggle("no-audio", !recorder.hasAudio);
    }
  }).catch((e) => {
    console.error("rec:", e);
    showToast("Recording failed", 1800);
    stopRecording();
  });
  if (recorder.hasAudio) {
    showToast("\ud83c\udfa4 Recording with audio", 1100);
  } else {
    showToast("Recording (video only — iOS limitation)", 1600);
  }
  resetUiHideTimer();
}

async function stopRecording() {
  // Trigger the fade-out (color is set by the user in settings).
  // The fade overlay is added, then removed after the fade
  // completes, so the recorded video ends on the user's chosen
  // color (black by default).
  if (recordFade) {
    if (state.fadeColor) recordFade.style.background = state.fadeColor;
    recordFade.style.transition = `opacity ${RECORD_FADE_MS}ms ease-out`;
    recordFade.style.opacity = "1";
    recordFade.classList.add("is-on");
  }
  // Wait for the fade to complete before tearing down the recorder,
  // so the saved clip ends on the fade color, not a hard cut.
  await new Promise((res) => setTimeout(res, RECORD_FADE_MS));

  recState = "idle";
  if (shutterBtn) shutterBtn.classList.remove("is-recording");
  // Stop + restart buttons stay visible at all times. Repaint
  // the stop glyph back to "start" (idle = green play-triangle)
  // so the user can tap to begin recording again.
  paintRecControlGlyphs();
  if (recTimer) recTimer.classList.remove("is-on");
  if (recordFade) {
    recordFade.classList.remove("is-on");
    // Reset the inline opacity for the next recording
    setTimeout(() => { if (recordFade) recordFade.style.opacity = ""; }, 320);
  }
  if (recordCountdown) {
    recordCountdown.classList.remove("is-on");
    recordCountdown.classList.remove("is-pulse");
  }
  // Exit clean mode when recording stops so the user can review
  // their clip with the chrome back.
  setCleanMode(false);
  // The activity strip is always visible — nothing to do here.
  // Stop the activity strip. (The full debug HUD, if it was on,
  // stays on \u2014 the user pinned it deliberately.)
  // Stop the FX auto-evolver
  stopFxEvolver();
  // Stop the audio AGC so the user doesn't hear the audio engine
  // adapting in their headphones after the recording is done.
  if (audioFx) { try { audioFx.stop(); } catch (_) {} }
  if (!recorder) return;
  let result = null;
  try { result = await recorder.stop(); } catch (_) {}
  recorder = null;
  if (audioFx) { try { audioFx.dispose(); } catch (_) {} audioFx = null; }
  if (result) {
    // The recorder hands us { url, size, mime, ext, audio, hash, blob? }.
    // The downstream consumer wants a Blob; build one from the URL if needed.
    let blob = result.blob;
    if (!blob && result.url) {
      try { blob = await (await fetch(result.url)).blob(); } catch (_) {}
    }
    if (blob) {
      await handleRecordingStopped({ blob, mime: result.mime, ext: result.ext, audio: result.audio });
    }
  }
}

let startRecTime = 0;
function tickRecTime() {
  if (recState !== "recording") return;
  const ms = performance.now() - startRecTime;
  if (recTimeText) recTimeText.textContent = formatMs(ms);

  // No more countdown — recording runs until the user stops it.
  if (recordCountdown) recordCountdown.classList.remove("is-on");

  requestAnimationFrame(tickRecTime);
}

function formatMs(ms) {
  const total = Math.floor(ms / 100) | 0;
  const tenths = total % 10;
  const s = Math.floor(total / 10) % 60;
  const m = Math.floor(total / 600);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${tenths}`;
}

/**
 * Auto-save a recorded video to the user's device. On Android Chrome
 * this triggers a silent download to the Downloads folder. On iOS
 * Safari the Web Share API is the ONLY way to get a file into the
 * Photos library, so we show the share sheet — the user can pick
 * "Save to Photos" or "Save to Files" in one tap. We also keep an
 * in-app copy in IndexedDB so the recording shows up in the drawer.
 */
async function handleRecordingStopped(result) {
  try {
    if (!result || !result.blob) return;
    const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const hash = (Math.random().toString(36).slice(2, 8));
    const ext = extensionFor(result.mime);
    const filename = `liquid-glass-${ts}-${hash}.${ext}`;
    const rec = {
      id: `${Date.now()}-${hash}`,
      name: filename,
      blob: result.blob,
      mime: result.mime,
      size: result.blob.size,
      audio: !!result.audio,
      createdAt: Date.now(),
    };
    // 1. Save to in-app IDB so the user can re-download / re-share later
    await saveRecording({
      hash: rec.id,
      filename: rec.name,
      mime: rec.mime,
      size: rec.size,
      audio: rec.audio,
      blob: rec.blob,
      createdAt: rec.createdAt,
    });
    await refreshRecordingsList();
    haptic(20);
    // 2. ALWAYS trigger a download link — works on Android Chrome
    //    (file lands in Downloads folder) and on iOS Safari it triggers
    //    a "Save to Files" prompt.
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    triggerDownload(rec.blob, filename);
    // 3. Tell the user exactly what was saved (codec, audio, where it
    //    went, and what to do on iOS to get it into Photos).
    const codec = (rec.mime || "").split(";")[0].split("/")[1] || ext;
    const hasAudio = !!result.audio;
    const audioLabel = hasAudio ? "+ processed audio" : "video only";
    if (isIOS) {
      showToast(`Saved .${codec} ${audioLabel} — tap Share to save to Photos`, 2800);
    } else {
      showToast(`Saved .${codec} ${audioLabel} to Downloads`, 1800);
    }
    // 3. On iOS (where <a download> doesn't auto-save to Photos), also
    //    offer the Web Share sheet so the user can tap "Save to Photos"
    //    in one go. We do this AFTER the download so the file is
    //    definitely on the device, and the user can dismiss the share
    //    sheet if they don't want to share.
    if (isIOS) {
      setTimeout(async () => {
        try {
          const r = await shareOrDownload(rec.blob, filename, "Liquid Glass video");
          if (r === "shared") showToast("Share sheet opened", 1500);
        } catch (_) {}
      }, 1100);
    }
  } catch (e) {
    console.error(e);
    showToast("Save failed", 1500);
  }
}

/** Trigger a silent download of a blob to the device. */
function triggerDownload(blob, filename) {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch (e) {
    console.error("triggerDownload:", e);
    return false;
  }
}

/**
 * Share a single saved recording. Triggered from the recordings drawer.
 * Uses Web Share API when available (iOS Safari + Android Chrome show
 * the system share sheet with TikTok, Instagram, Photos, etc.).
 * Falls back to a plain download on desktop or unsupported browsers.
 */
async function shareSavedRecording(r) {
  try {
    const res = await shareOrDownload(r.blob, r.name, "Liquid Glass video");
    if (res === "shared")         showToast("Share sheet opened", 1500);
    else if (res === "downloaded") showToast("Downloaded " + r.name, 1500);
    else if (res === "cancelled")  showToast("Cancelled", 800);
    else                          showToast("Share failed", 1500);
  } catch (e) {
    console.error(e);
    showToast("Share failed", 1500);
  }
}

/* =========================================================
   Recordings drawer
   ========================================================= */
let _allRecordings = [];

async function refreshRecordingsList() {
  _allRecordings = await loadRecordings();
  // reverse so newest is first
  _allRecordings.sort((a, b) => b.createdAt - a.createdAt);
  galleryCount.textContent = String(_allRecordings.length);
  galleryCount.classList.toggle("is-zero", _allRecordings.length === 0);
  // latest thumb
  if (_allRecordings.length) {
    const latest = _allRecordings[0];
    const url = blobUrl(latest.blob);
    galleryThumb.style.backgroundImage = `url("${url}")`;
  } else {
    galleryThumb.style.backgroundImage = "";
  }
  renderRecordingsList();
}

function renderRecordingsList() {
  recordingsList.innerHTML = "";
  if (_allRecordings.length === 0) {
    const empty = document.createElement("div");
    empty.style.cssText = "padding: 40px 16px; text-align: center; color: var(--ink-dim); font-size: 14px;";
    empty.textContent = "No recordings yet. Tap the shutter to start.";
    recordingsList.appendChild(empty);
    return;
  }
  for (const r of _allRecordings) {
    const item = document.createElement("div");
    item.className = "rec-item";
    const url = blobUrl(r.blob);
    const thumb = document.createElement("div");
    thumb.className = "rec-thumb";
    thumb.style.backgroundImage = `url("${url}")`;
    const info = document.createElement("div");
    info.className = "rec-info";
    const name = document.createElement("div");
    name.className = "rec-name";
    name.textContent = r.name;
    const meta = document.createElement("div");
    meta.className = "rec-meta";
    meta.textContent = `${formatBytes(r.size)} · ${r.mime.split(";")[0]}`;
    info.append(name, meta);
    const actions = document.createElement("div");
    actions.className = "rec-actions";
    // share (Web Share API → system share sheet for TikTok/IG/etc)
    const share = document.createElement("button");
    share.type = "button";
    share.className = "icon-btn";
    share.title = "Share to TikTok / Instagram";
    share.setAttribute("aria-label", "Share");
    share.innerHTML = '<span class="ico">' + makeIcon("share", 20) + '</span>';
    share.addEventListener("click", (e) => {
      e.stopPropagation();
      shareSavedRecording(r);
    });
    // download
    const dl = document.createElement("a");
    dl.href = url;
    dl.download = r.name;
    dl.className = "icon-btn";
    dl.title = "Download";
    dl.setAttribute("aria-label", "Download");
    dl.innerHTML = '<span class="ico">' + makeIcon("download", 20) + '</span>';
    dl.addEventListener("click", (e) => e.stopPropagation());
    // play
    const play = document.createElement("button");
    play.type = "button";
    play.className = "icon-btn";
    play.title = "Play";
    play.innerHTML = '<span class="ico">' + makeIcon("play", 20) + '</span>';
    play.addEventListener("click", () => {
      const w = window.open();
      if (w) w.document.write(`<video src="${url}" controls autoplay style="width:100%;height:100%;background:#000"></video>`);
    });
    // delete
    const del = document.createElement("button");
    del.type = "button";
    del.className = "icon-btn";
    del.title = "Delete";
    del.innerHTML = '<span class="ico">' + makeIcon("trash", 20) + '</span>';
    del.addEventListener("click", async () => {
      if (!confirm("Delete this recording?")) return;
      await deleteRecording(r.id);
      await refreshRecordingsList();
      showToast("Deleted", 1000);
    });
    actions.append(share, dl, play, del);
    item.append(thumb, info, actions);
    recordingsList.appendChild(item);
  }
}

if (galleryBtn) {
  galleryBtn.addEventListener("click", () => openDrawer());
}
if (drawerClose) {
  drawerClose.addEventListener("click", (e) => {
    e.stopPropagation();
    closeDrawer();
  });
}
if (drawer) {
  // backdrop click: only the drawer itself (the rgba area) is the
  // backdrop; the panel is a separate child.
  drawer.addEventListener("click", (e) => {
    if (e.target === drawer) closeDrawer();
  });
}
function openDrawer() {
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  refreshRecordingsList();
  resetUiHideTimer();
}
function closeDrawer() {
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
}

// drag-to-dismiss on the drawer panel header area
if (drawerPanel) {
  let dragStartY = 0, dragging = false;
  drawerPanel.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".rec-item")) return; // don't start drag from list items
    dragging = true;
    dragStartY = e.clientY;
    drawerPanel.style.transition = "none";
    const onMove = (ev) => {
      if (!dragging) return;
      const dy = ev.clientY - dragStartY;
      if (dy > 0) drawerPanel.style.transform = `translateY(${dy}px)`;
    };
    const onUp = (ev) => {
      if (!dragging) return;
      dragging = false;
      drawerPanel.style.transition = "";
      drawerPanel.style.transform = "";
      const dy = ev.clientY - dragStartY;
      if (dy > 100) closeDrawer();
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  });
}

/* =========================================================
   Toast
   ========================================================= */
let toastTimer = null;
function showToast(text, ms = 1500) {
  toast.textContent = text;
  toast.classList.add("is-on");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-on"), ms);
}

/* =========================================================
   Gyroscope integration
   ========================================================= */
let _gyroArmed = false;
let _gyroListener = null;
let _gyroSmoothed = { x: 0, y: 0 };

async function armGyro() {
  if (_gyroArmed) return true;
  if (typeof DeviceOrientationEvent === "undefined") {
    showToast("Gyro not supported", 1500);
    return false;
  }
  // iOS 13+ requires explicit permission
  if (typeof DeviceOrientationEvent.requestPermission === "function") {
    try {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== "granted") {
        showToast("Motion permission denied", 1500);
        return false;
      }
    } catch (e) {
      showToast("Motion: " + (e.message || "error"), 1500);
      return false;
    }
  }
  _gyroListener = (e) => {
    if (e.beta == null || e.gamma == null) return;
    // gamma = left/right tilt (-90..90 deg), beta = front/back (-180..180)
    // Map to a small UV offset (subtle parallax)
    const targetX = (e.gamma || 0) / 90;   // -1..1
    const targetY = (e.beta  || 0) / 90;   // -1..1
    // smooth (low-pass)
    _gyroSmoothed.x += (targetX - _gyroSmoothed.x) * 0.15;
    _gyroSmoothed.y += (targetY - _gyroSmoothed.y) * 0.15;
    gyroTilt[0] = _gyroSmoothed.x;
    gyroTilt[1] = _gyroSmoothed.y;
  };
  window.addEventListener("deviceorientation", _gyroListener);
  _gyroArmed = true;
  showToast("Gyro armed — tilt your phone", 1500);
  return true;
}

/* =========================================================
   Auto filter evolution
   Drift sliders sinusoidally around the user's set values
   and slowly cycle effect bits. Identity is preserved — the
   filter still looks like the filter, but it's "alive".
   ========================================================= */
function evolveValues(now) {
  if (!activeOverlays.evolve) return null;
  const t = (now - evolveStart) / 1000;
  // Per-slot wave parameters (Hz, phase, amplitude as fraction)
  const waves = [
    { f: 0.18, p: 0.0,  a: 0.18 },
    { f: 0.23, p: 1.1,  a: 0.15 },
    { f: 0.13, p: 2.3,  a: 0.20 },
    { f: 0.31, p: 0.7,  a: 0.12 },
    { f: 0.09, p: 1.6,  a: 0.22 },
  ];
  const out = {};
  for (let i = 0; i < currentFilter.effects.length && i < 5; i++) {
    const fx = currentFilter.effects[i];
    const base = state.sliderValues[fx.id] ?? fx.default ?? 50;
    const w = waves[i];
    const drift = Math.sin(t * w.f * 2 * Math.PI + w.p) * w.a * 100;
    out[fx.id] = Math.max(0, Math.min(100, base + drift));
  }
  return out;
}

function evolveEffects(now) {
  if (!activeOverlays.evolve) return state.effects;
  const t = (now - evolveStart) / 1000;
  // every ~5s, flip a single effect bit with 50% chance
  const cycle = Math.floor(t / 5) % 5;
  const phase = Math.sin(t * 0.4) > 0 ? 1 : 0;
  // pick which bit to test based on cycle index
  const bits = [1, 2, 4, 8, 16];
  const base = state.effects & ~bits[cycle];
  return base | (phase ? bits[cycle] : 0);
}
let _shakeArmed = false;
let _lastShake = 0;
let _shakeListener = null;

async function armShake() {
  if (_shakeArmed) return;
  if (typeof DeviceMotionEvent === "undefined") {
    showToast("Shake: not supported", 1500);
    return;
  }
  // iOS 13+ requires explicit permission
  if (typeof DeviceMotionEvent.requestPermission === "function") {
    try {
      const res = await DeviceMotionEvent.requestPermission();
      if (res !== "granted") {
        showToast("Motion permission denied", 1500);
        return;
      }
    } catch (e) {
      showToast("Motion: " + (e.message || "error"), 1500);
      return;
    }
  }
  _shakeListener = (e) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    if (mag > 28) {  // sharp shake
      const now = Date.now();
      if (now - _lastShake < 800) return;  // debounce
      _lastShake = now;
      applyRandomPreset();
    }
  };
  window.addEventListener("devicemotion", _shakeListener);
  _shakeArmed = true;
  showToast("Shake armed — try it", 1500);
}

/* =========================================================
   Shake-to-random preset
   ========================================================= */
function applyRandomPreset(opts = {}) {
  const silent = !!opts.silent;
  // MUTATE the current state by up to ±20% on each tap. Every tap
  // nudges the look in a new direction, never identical, always
  // within a coherent range. Works for both plain filters and
  // combos — they both share the same `state.sliderValues` +
  // `state.effects` map.
  const mutateAmt = 0.20;
  const sign = () => (Math.random() < 0.5 ? -1 : 1);
  const shift = (v) => Math.max(0, Math.min(100, v + sign() * mutateAmt * 100 * Math.random()));

  // Mutate the slider values for the current filter's effects
  const f = currentFilter;
  if (f && f.effects) {
    for (const fx of f.effects) {
      if (state.sliderValues[fx.id] == null) state.sliderValues[fx.id] = 50;
      state.sliderValues[fx.id] = shift(state.sliderValues[fx.id]);
    }
  }
  // Also mutate any OTHER slider values that exist in state (covers
  // combo sliders that don't belong to the current filter's effects).
  for (const k of Object.keys(state.sliderValues)) {
    if (!f || !f.effects.find((fx) => fx.id === k)) {
      state.sliderValues[k] = shift(state.sliderValues[k]);
    }
  }
  // 60% chance of one random effect
  if (Math.random() < 0.6) {
    const fx = EFFECTS[Math.floor(Math.random() * EFFECTS.length)];
    // Single-select: pick a single effect's bit (was multi-select
    // stack-able before; project invariant is now single bit set
    // at a time, so an OR-assignment isn't needed — direct assignment).
    state.effects = fxBit(fx.id);
  } else {
    state.effects = 0;
  }
  // Always start with the "normal" blend so the camera output is never
  // black-on-load. User can still pick a non-normal blend manually.
  state.blend = 0;
  // Sync the UI
  for (const chip of filterStrip?.querySelectorAll(".filter-chip") || []) chip.classList.remove("is-on");
  const fchip = filterStrip?.querySelector(`[data-filter-id="f:${currentFilter?.id}"]`);
  if (fchip) fchip.classList.add("is-on");
  for (const chip of combosStrip?.querySelectorAll(".filter-chip") || []) chip.classList.remove("is-on");
  if (activeComboId) {
    const cchip = combosStrip?.querySelector(`[data-filter-id="c:${activeComboId}"]`);
    if (cchip) cchip.classList.add("is-on");
  }
  rebuildSecondaryRowsActiveStates();
  // The state is already picked up on the next rAF render via
  // buildRenderState(), so no explicit push is needed.
  if (silent) {
    // Boot: keep the secondary rows hidden so the user isn't
    // bombarded with UI on first load. Just apply the random state.
    return;
  }
  // (Removed: setMoreRowsOpen(true). The #adjustmentTray DOM is gone
  //  as of the P2b cleanup, so this call now does nothing except
  //  flip body.has-secondary-rows — which only existed to shift the
  //  edge-rail up. The shift caused the right-rail to jump every
  //  time the user tapped Random Preset / Random FX. Keeping the
  //  toast + flash below so the user still gets feedback.)
  const label = activeComboId ? (currentCombo?.name || "Combo") : (currentFilter?.name || "Filter");
  showToast("\ud83c\udfb2 \u00b120% \u2014 " + label, 1100);
  flashFilterName(label);
}

/* =========================================================
   Auto-hide UI
   ========================================================= */
let uiHidden = false;
let cleanMode = false;        // explicit "strip all chrome" mode
let _cleanModeTimer = null;
function resetUiHideTimer() {
  if (recState === "recording") {
    showUi();
    return;
  }
  showUi();
  if (uiHideTimer) clearTimeout(uiHideTimer);
  // F1: bumped 4s → 6s so users have more time to find the rail
  // and the bottom bar before they fade. Combined with the
  // existing show-ui-hint dot at top-center, this gives a clearer
  // "tap anywhere to bring UI back" affordance.
  uiHideTimer = setTimeout(() => {
    if (!sheetOpen && !drawer.classList.contains("is-open") && recState !== "recording") {
      hideUi();
    }
  }, 6000);
}
function showUi() {
  if (uiHidden) {
    uiHidden = false;
    topbar.classList.remove("is-hidden");
    edgeRail.classList.remove("is-hidden");
    if (app) app.classList.remove("ui-hidden");
  }
}
function hideUi() {
  if (uiHidden) return;
  // Never hide the rail if the user has explicitly pinned it (via
  // the text-button tap, which keeps the teleprompter reachable).
  if (edgeRail && edgeRail.classList.contains("is-pinned")) return;
  // F2 follow-up: also skip if a sticky pin is active even if the
  // class was somehow cleared.
  if (_railPinnedPersistent) return;
  uiHidden = true;
  // The topbar (settings pill) is a critical control — never auto-hide.
  // Only the rail and the app's general UI-hidden class get toggled.
  edgeRail.classList.add("is-hidden");
  if (app) app.classList.add("ui-hidden");
  console.log("[lgs] UI auto-hidden");
}

/* =========================================================
   CLEAN MODE
   Explicit "viewfinder only" mode. Tap the stage background
   once and every UI element exits one by one with the spring
   curve (topbar → rail → bottombar → filter strip → tray).
   Teleprompter overlay stays visible because it's the user's
   script, not chrome. Tap the shutter to record + leave clean
   mode, or tap the small "exit" pill to return to chrome.
   ========================================================= */
const filterStripEl = document.getElementById("filterStrip");
const bottomAreaEl  = document.getElementById("bottomArea");

function setCleanMode(on) {
  if (cleanMode === on) return;
  cleanMode = on;
  document.body.classList.toggle("clean-mode", on);
  // Cancel any pending auto-hide when entering clean mode
  if (on && _cleanModeTimer) {
    clearTimeout(_cleanModeTimer);
    _cleanModeTimer = null;
  }
  if (on) {
    // Hide the tray if it was open
    if (typeof setMoreRowsOpen === "function" && moreRowsOpen) {
      setMoreRowsOpen(false);
    }
  }
  haptic(on ? 12 : 6);
}

// Tap the stage background (anywhere not on a button) to toggle clean mode
if (stageEl) {
  stageEl.addEventListener("click", (e) => {
    // Skip if the tap was on a button / input / link (those have
    // their own handlers and may have side-effects).
    if (e.target.closest("button, input, textarea, select, a")) return;
    // Don't enter clean mode during a recording (we already hide UI then)
    if (recState === "recording") return;
    setCleanMode(!cleanMode);
  });
}

// Wire the exit-clean-mode pill — REMOVED 2026-07-12
// (The affordance has been deprecated per user direction. The
//  pill DOM element, its CSS rules, and its click handler are all
//  gone. The #exitCleanPill reference below is defensive — if the
//  element doesn't exist, we just skip wiring.)
const exitCleanPill = document.getElementById("exitCleanPill");
if (exitCleanPill) {
  exitCleanPill.addEventListener("click", () => setCleanMode(false));
}
// Show UI on any interaction
document.addEventListener("pointerdown", () => {
  resetUiHideTimer();
}, { passive: true });
document.addEventListener("touchstart", () => {
  resetUiHideTimer();
}, { passive: true });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (drawer.classList.contains("is-open")) closeDrawer();
    else if (sheetOpen) closeSheet();
  }
});

/* =========================================================
   Procedural fallback (no camera)
   ========================================================= */
function setupFallbackTexture() {
  if (!gl) return;
  const gl2 = gl.gl;
  // Bind any pixels — we'll just render a gradient from a small canvas
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const ctx = c.getContext("2d");
  const grd = ctx.createLinearGradient(0, 0, 64, 64);
  grd.addColorStop(0, "#5b2b83");
  grd.addColorStop(1, "#1d3a6b");
  ctx.fillStyle = grd; ctx.fillRect(0, 0, 64, 64);
  gl2.bindTexture(gl2.TEXTURE_2D, gl.tex);
  gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.RGBA, gl2.RGBA, gl2.UNSIGNED_BYTE, c);
}

/* =========================================================
   Render loop
   ========================================================= */
function buildRenderState() {
  const now = performance.now();
  // Auto-evolve slider values if the toggle is on
  const ev = evolveValues(now);
  // compute u0..u4 from current filter's sliderValues
  const u = [0, 0, 0, 0, 0];
  for (let i = 0; i < currentFilter.effects.length && i < 5; i++) {
    const fx = currentFilter.effects[i];
    const v = ev ? ev[fx.id] : (state.sliderValues[fx.id] ?? fx.default ?? 50);
    u[i] = v / 100;
  }
  // Mirror into the live state for the debug HUD
  state.u0 = u[0]; state.u1 = u[1]; state.u2 = u[2]; state.u3 = u[3]; state.u4 = u[4];
  return {
    master: state.master,
    mode: state.mode,
    u0: u[0], u1: u[1], u2: u[2], u3: u[3], u4: u[4],
    effects: evolveEffects(now) | 0,
    blend: state.blend | 0,
    rotDeg: state.rotDeg | 0,
    mirrorSign: state.mirrorSign,
    gyro: activeOverlays.gyro ? gyroTilt : [0, 0],
    overlay: (activeOverlays.gps ? 1 : 0) | (activeOverlays.security ? 2 : 0) | (activeOverlays.film ? 4 : 0),
  };
}

function loop(now) {
  rafHandle = requestAnimationFrame(loop);
  if (gl && video && video.videoWidth > 0 && video.videoHeight > 0) {
    gl.uploadFrame(video);
  }

  // Voice-gate: advance the script line when the speaker pauses.
  // Only runs while recording AND there's a script loaded.
  if (recState === "recording" && state.scriptLines.length > 0 && state.currentScriptIndex >= 0) {
    const currentDb = audioFx?.getLevel?.() ?? -120;
    const nowMs = Date.now();
    const gate = state.voiceGate;
    const evo = state.textStyle;
    if (currentDb < gate.dbThreshold) {
      if (!gate.silenceStartedAt) {
        gate.silenceStartedAt = nowMs;
      } else {
        const dur = nowMs - gate.silenceStartedAt;
        if (dur >= gate.pauseDurationMs && (nowMs - gate.lastAdvanceTime) > gate.cooldownMs) {
          if (state.currentScriptIndex < state.scriptLines.length - 1) {
            state.currentScriptIndex++;
            gate.lastAdvanceTime = nowMs;
            // Bounce the new line in
            evo.bounceStartTime = nowMs;
            haptic(6);

            // 7% Auto-Evolver Matrix: mutate structural parameters
            // by exactly 7% on each line advance. Each modifier
            // takes a random sign so the evolution looks organic.
            const scaleDir  = Math.random() > 0.5 ?  1 : -1;
            const angleDir  = Math.random() > 0.5 ?  1 : -1;
            const glitchDir = Math.random() > 0.5 ?  1 : -1;
            evo.baseScaleModifier = Math.max(0.85, Math.min(1.15, evo.baseScaleModifier + scaleDir  * 0.07));
            evo.driftAngleRad     = evo.driftAngleRad + angleDir  * (0.07 * (Math.PI / 4));
            evo.glitchIntensity   = Math.max(0.0,  Math.min(1.0,  evo.glitchIntensity   + glitchDir * 0.07));
            // Pipe the glitch into a WebGL uniform so the live
            // filter pipeline responds to the auto-evolver.
            state.u4 = evo.glitchIntensity;
          }
          gate.silenceStartedAt = nowMs;
        }
      }
    } else {
      gate.silenceStartedAt = null;
    }
  }

  if (gl) gl.render(buildRenderState());
  if (recorder && recorder.isRecording && recorder.copyFrame) recorder.copyFrame();
  if (gl && gl.getFps) {
    if (now - fpsTimer > 500) {
      fpsTimer = now;
    }
  }
}

/* =========================================================
   Overlay canvas + WebGL texture bridge
   ========================================================= */
let overlayTexObj = null;
let overlayRedrawTimer = null;
let overlayFrameNo = 1;

// Teleprompter (script text) overlay — drawn on a SEPARATE canvas
// that sits above the WebGL canvas but is NOT captured by the
// recorder. This keeps the on-screen text in the user's view only.
let teleprompterCanvas = null;
let teleprompterCtx = null;
let teleprompterRaf = 0;

function setupOverlayCanvas(width, height) {
  if (!gl) return;
  const { canvas: c, ctx } = buildOverlayCanvas(width, height);
  if (overlayTexObj) {
    overlayTexObj.canvas.width = width;
    overlayTexObj.canvas.height = height;
    overlayTexObj.ctx = ctx;
    if (gl.updateOverlayTexture) gl.updateOverlayTexture(overlayTexObj.canvas);
  } else {
    if (gl.createOverlayTexture) {
      const glTex = gl.createOverlayTexture(c);
      overlayTexObj = { canvas: c, ctx, glTex };
    }
  }
  redrawOverlayNow();
}

function redrawOverlayNow() {
  if (!overlayTexObj) return;
  const { ctx, canvas: c } = overlayTexObj;
  const anyOn = activeOverlays.gps || activeOverlays.security || activeOverlays.film;
  // Pull the live theme colors from CSS vars so the overlays
  // follow the user's selected theme (cyber/soft/terminal/...).
  const style = getComputedStyle(document.documentElement);
  const theme = {
    accent:  (style.getPropertyValue("--accent")  || "#7df9ff").trim(),
    accent2: (style.getPropertyValue("--accent-2") || "#ff4dd2").trim(),
  };
  renderOverlays(
    ctx, c.width, c.height,
    anyOn ? activeOverlays : { gps: false, security: false, film: false },
    Date.now(), overlayFrameNo, theme,
    // Text-engine context for kinetic typography / voice-gate /
    // 7% auto-evolver matrix
    {
      lines: state.scriptLines,
      index: state.currentScriptIndex,
      colors: state.textStyle.colors,
      currentColorIdx: state.textStyle.currentColorIdx,
      bounceStartTime: state.textStyle.bounceStartTime,
      bounceDurationMs: state.textStyle.bounceDurationMs,
      baseScaleModifier: state.textStyle.baseScaleModifier,
      driftAngleRad:     state.textStyle.driftAngleRad,
      glitchIntensity:   state.textStyle.glitchIntensity,
    }
  );
  if (gl && gl.updateOverlayTexture) gl.updateOverlayTexture(c);
}

function startOverlayTicker() {
  if (overlayRedrawTimer) clearInterval(overlayRedrawTimer);
  overlayRedrawTimer = setInterval(() => {
    if (!activeOverlays.security && !activeOverlays.film) return;
    overlayFrameNo = tickFrame();
    redrawOverlayNow();
  }, 500);
}

/* =========================================================
   Teleprompter overlay (user-only, NOT in recording)
   ========================================================= */

function setupTeleprompterCanvas() {
  teleprompterCanvas = document.getElementById("overlayText");
  if (!teleprompterCanvas) return;
  // Match the WebGL canvas size (1:1 pixel mapping for crisp text)
  const targetW = gl ? gl.size.width  : 720;
  const targetH = gl ? gl.size.height : 1280;
  teleprompterCanvas.width  = targetW;
  teleprompterCanvas.height = targetH;
  teleprompterCtx = teleprompterCanvas.getContext("2d");
  startTeleprompterLoop();
}

function startTeleprompterLoop() {
  if (teleprompterRaf) return;
  const tick = () => {
    if (teleprompterCtx && teleprompterCanvas) {
      drawTeleprompter();
    }
    teleprompterRaf = requestAnimationFrame(tick);
  };
  teleprompterRaf = requestAnimationFrame(tick);
}

/**
 * Draw the script text on the user-only overlayText canvas.
 * The first line is shown the moment a script is loaded — no
 * recording required, no delay, no waiting.
 */
function drawTeleprompter() {
  if (!teleprompterCtx) return;
  const W = teleprompterCanvas.width;
  const H = teleprompterCanvas.height;
  // Clear to transparent so the WebGL beneath shows through
  teleprompterCtx.clearRect(0, 0, W, H);
  if (state.scriptLines.length === 0) return;
  if (state.currentScriptIndex < 0) return;
  drawScriptText(
    teleprompterCtx, W, H, Date.now(),
    {
      lines: state.scriptLines,
      index: state.currentScriptIndex,
      colors: state.textStyle.colors,
      currentColorIdx: state.textStyle.currentColorIdx,
      bounceStartTime: state.textStyle.bounceStartTime,
      bounceDurationMs: state.textStyle.bounceDurationMs,
      baseScaleModifier: state.textStyle.baseScaleModifier,
      driftAngleRad:     state.textStyle.driftAngleRad,
      glitchIntensity:   state.textStyle.glitchIntensity,
      lungeAngle:        state.textStyle.lungeAngle,
      isPuppetAnimating: state.textStyle.isPuppetAnimating,
    }
  );
}

/* =========================================================
   Boot
   ========================================================= */
let bootedOnce = false;
async function boot() {
  if (!bootedOnce) {
    hydrateIcons();
    // (Theme switching removed — defaults from themes.css apply.)
    buildFilterStrip();
    buildEffectsStrip();
    buildBlendsStrip();
    buildCombosStrip();
    buildCrtVariants();
    refreshCrtVariantsVisibility();
    // Paint the recording-controls glyphs to their idle state
    // (green play-triangle on the stop btn, cyan circular-arrow on
    // the restart btn) — paintRecControlGlyphs swaps the stop btn
    // to a red square when the user is recording.
    paintRecControlGlyphs();
    // Restore saved palette + applied accent from previous sessions
    try {
      const stored = localStorage.getItem("lgs-custom-palette");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length) customPalette = parsed;
      }
      const applied = localStorage.getItem("lgs-applied-accent");
      if (applied) {
        appliedSwatchHex = applied;
        applyAccent(applied, false);
      }
    } catch (_) {}
    applyMode();
    applyAspect();
    applyRotate();
    applyMirror();
    updateEdgeBtnStates();
    // initialize default slider values for the first filter
    for (const fx of currentFilter.effects) {
      state.sliderValues[fx.id] = fx.default ?? 50;
    }
    state.master = masterVal / 100;
    state.mode = FILTERS.indexOf(currentFilter);
    // Surprise the user with a random combo on every fresh load
    applyRandomPreset({ silent: true });
    bootedOnce = true;
    // Install the debug HUD (toggle with 'D' key or triple-tap on
    // the settings gear). Reads live state every frame, plus a
    // compact activity feed for the small floating strip.
    installDebugHUD(snapshotForHud, activityForFeed, state);
    // The live status bar (AUDIO + FX meters) is always on —
    // start the rAF loop at boot so the meters run from page load.
    setActivityAlwaysOn(true);
    // Kick off the always-on passive audio meter so the HUD's
    // audio-in row and the AUDIO bars are live even before the
    // first recording starts.
    // The live status bar's AUDIO bars start dim/empty because we
    // deferred the mic permission — show the "tap to enable mic"
    // pill until the user opts in. The pill disappears for good
    // once granted.
    showMicPill();
    // The debug overlay is OFF by default. The user can summon it
    // any time via the bug button in the right-edge rail, the 'D'
    // / F1 / '?' keyboard shortcuts, a triple-tap on the settings
    // gear, or by calling window.lgsDebug.show() from devtools.
    // one-time hint about the post-ready format
    setTimeout(() => {
      showToast("9:16 · 720×1280 · ready to post", 2200);
    }, 1200);
    refreshRecordingsList().catch((e) => console.warn("loadRecordings:", e));
  }
  if (!gl && !initWebGL()) return;
  let W = DEFAULT_W, H = DEFAULT_H;
  try {
    const stream = await startCamera();
    if (stream) {
      cameraStream = stream;
      video.srcObject = stream;
      // Some browsers (esp. iOS Safari) need an explicit play() call
      try { await video.play(); } catch (_) {}
      try {
        await new Promise((res, rej) => {
          if (video.readyState >= 1) return res();
          const onLoad = () => { cleanup(); res(); };
          const onErr  = () => { cleanup(); rej(new Error("video metadata error")); };
          const cleanup = () => {
            video.removeEventListener("loadedmetadata", onLoad);
            video.removeEventListener("error", onErr);
          };
          video.addEventListener("loadedmetadata", onLoad, { once: true });
          video.addEventListener("error", onErr, { once: true });
          // safety timeout
          setTimeout(() => { cleanup(); res(); }, 3000);
        });
        // Default to TikTok-spec 1080×1920 (9:16) or 1080×1080 (1:1).
        // We still respect the camera's actual aspect ratio so the
        // preview doesn't get stretched, but the LONG side is always
        // 1080 unless the native camera is higher.
        const vw = video.videoWidth || DEFAULT_W;
        const vh = video.videoHeight || DEFAULT_H;
        const TARGET_LONG = 1080;
        if (vw > vh) {
          W = Math.min(1920, Math.max(TARGET_LONG, vw));
          H = Math.round((W * vh) / vw);
        } else {
          H = Math.min(1920, Math.max(TARGET_LONG, vh));
          W = Math.round((H * vw) / vh);
        }
        W = W % 2 === 0 ? W : W - 1;
        H = H % 2 === 0 ? H : H - 1;
        console.log("[lgs] camera ready", vw, "x", vh, "->", W, "x", H);
      } catch (e) {
        console.warn("[lgs] metadata wait failed:", e);
      }
    } else {
      console.warn("[lgs] no camera stream — using fallback");
      showToast("Camera unavailable", 2400);
      setupFallbackTexture();
    }
  } catch (e) {
    console.error("[lgs] getUserMedia failed:", e);
    const msg = (e && (e.message || e.name)) || "Camera denied";
    showToast("Camera: " + msg, 3000);
    setupFallbackTexture();
  }
  if (gl) {
    gl.resize({ width: W, height: H });
    setupOverlayCanvas(W, H);
    setupTeleprompterCanvas();
    startOverlayTicker();
    if (aspectPillSize) aspectPillSize.textContent = `${W}\u00d7${H}`;
  }
  if (!rafHandle) rafHandle = requestAnimationFrame(loop);
  resetUiHideTimer();
}

boot().catch((e) => console.error("boot:", e));
