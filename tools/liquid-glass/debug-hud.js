// debug-hud.js
// Floating live readout of every WebGL uniform and pipeline state
// variable, updating from inside the requestAnimationFrame loop.
// Toggle by triple-tapping the settings gear, hitting the keyboard
// shortcut "D" / "F1" / "?", or calling window.lgsDebug().
//
// Rendering strategy (post-redesign):
//   • The HUD body holds PERSISTENT row nodes (text scalars, bars,
//     state tokens, counts). When the underlying non-tick values
//     change, those row nodes' text is updated in-place — no
//     innerHTML rewrites.
//   • Tick-driven visuals (FPS sparkline, input-dBFS sparkline,
//     active FX heat strip, countdown-to-next-shift) live on
//     dedicated <canvas> nodes redrawn every rAF from internal
//     ring buffers the tick loop keeps feeding.
//
// This kills the per-frame innerHTML parse that the old renderer
// did (60 parses/sec → battery + jank source on low-end devices).

import { FILTERS } from "./effects.js";
import { COMBOS } from "./combos.js";

// ============================================================
// Ring buffer for sparkline data. push() appends, getRecent()
// returns the last N values in chronological order.
// ============================================================
export class RingBuffer {
  constructor(capacity) {
    this.cap = capacity;
    this.buf = new Float32Array(capacity);
    this.head = 0;       // next write index
    this.len = 0;        // how many samples currently stored (≤ cap)
    this.min = Infinity; // running min over the window
    this.max = -Infinity;
  }
  push(v) {
    this.buf[this.head] = v;
    this.head = (this.head + 1) % this.cap;
    if (this.len < this.cap) this.len++;
    // refresh min/max lazily next time it's queried
    this.min = Infinity;
    this.max = -Infinity;
  }
  /** Fill `out` (a plain array of any size ≥ take) with the last n
   *  samples in chronological order. Returns the count written
   *  (the caller iterates that many entries; we don't resize `out`
   *  because TypedArrays have a read-only .length and would throw). */
  getRecent(n, out) {
    const take = Math.min(n, this.len, out.length);
    let start = this.head - take;
    if (start < 0) start += this.cap;
    for (let i = 0; i < take; i++) {
      out[i] = this.buf[(start + i) % this.cap];
    }
    return take;
  }
  range() {
    if (this.min === Infinity) {
      let mn = Infinity, mx = -Infinity;
      for (let i = 0; i < this.len; i++) {
        const v = this.buf[i];
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
      this.min = mn; this.max = mx;
      if (!isFinite(mn)) { mn = 0; mx = 1; }  // empty buffer fallback
    }
    return [this.min, this.max];
  }
  size() { return this.cap; }
  filled() { return this.len; }
}

// ============================================================
// Module state
// ============================================================
let hud = null;
let hudBody = null;          // container that holds persistent rows
let hudLog = null;           // bottom event-log section
let raf = 0;
let on = false;
let getSnapshot = null;
let getActivity = null;
let logSink = null;          // (msg, kind) => void  — set by installDebugHUD
// Sparkline buffers. Pre-allocated for the 30s-at-10Hz = 300 sample
// window so they cover ~3 seconds of recent history at HUD tick rate.
const sparkBuffers = {
  fps:    new RingBuffer(300),
  inputDb:new RingBuffer(300),
  rasterMs:new RingBuffer(300),
};
// Per-frame draw scratch arrays (avoid GC pressure on the rAF loop)
const _scratch = new Float32Array(300);

// FPS rolling state — independent of any "pass through" FPS value
// the snapshot provides, so the HUD always has a live FPS signal
// even when the snapshotter doesn't ship one.
let _fpsLastT = 0;
let _fpsFps = 0;
let _fpsFrames = 0;
let _frameCounter = 0;
let _recentFrameTimes = []; // timestamp window for "min FPS in last 10s"

// ============================================================
// Public API (unchanged from previous version)
// ============================================================
const TRIPLE_TAP_MS = 600;

export function installDebugHUD(snapshotFn, activityFn, stateRef) {
  getSnapshot = snapshotFn;
  getActivity = activityFn || null;
  if (stateRef) {
    window.lgsState = stateRef;
    // Event-log sink for the rest of the app. Calls window.lgsLog()
    // and we forward to our log list. Plain function — no events,
    // no dep loop, no risk of double-binding.
    window.lgsLog = (msg, kind = "info") => pushLog(msg, kind);
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "d" || e.key === "D" || e.key === "?" || e.key === "F1") {
      e.preventDefault();
      toggle();
    }
  });
  const gear = document.getElementById("settingsBtn");
  if (gear) {
    let taps = 0;
    let lastT = 0;
    gear.addEventListener("click", () => {
      const now = performance.now();
      if (now - lastT > TRIPLE_TAP_MS) taps = 0;
      lastT = now;
      taps++;
      if (taps >= 3) {
        taps = 0;
        toggle();
      }
    });
  }
  window.lgsDebug = {
    toggle, show, hide, isOn,
    push: (m, k) => pushLog(m, k || "info"), // forward helper for tests
  };
}

export function toggle() { on ? hide() : show(); }
export function isOn() { return on; }

let actAlwaysOn = false;
export function setActivityAlwaysOn(v) {
  actAlwaysOn = !!v;
  if (actAlwaysOn) {
    if (!raf) raf = requestAnimationFrame(tick);
  } else {
    if (actStrip) actStrip.classList.remove("is-on");
    if (!on) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  }
}

export function show() {
  on = true;
  if (!hud) buildHud();
  hud.classList.add("is-on");
  if (!raf) raf = requestAnimationFrame(tick);
}

export function hide() {
  on = false;
  if (hud) hud.classList.remove("is-on");
  if (!actAlwaysOn) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
}

// ============================================================
// HUD construction — runs once per session
// ============================================================
const HUD_POS_KEY = "lgs.hud.pos";
function loadHudPos() {
  try {
    const raw = localStorage.getItem(HUD_POS_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (o && typeof o.top === "number" && typeof o.left === "number") return o;
    return null;
  } catch (_) { return null; }
}
function saveHudPos(pos) {
  try { localStorage.setItem(HUD_POS_KEY, JSON.stringify(pos)); }
  catch (_) { /* private mode / quota — drop silently */ }
}
function clampHudPos(pos, w, h) {
  // Keep the HUD within the viewport so dragging never loses it
  // off-screen. 4px gutter is the minimum visual edge.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return {
    top:  Math.max(4, Math.min(vh - h - 4, pos.top)),
    left: Math.max(4, Math.min(vw - w - 4, pos.left)),
  };
}

function buildHud() {
  hud = document.createElement("div");
  hud.id = "debugHud";
  hud.className = "debug-hud";

  // Apply saved drag-position (or fall back to CSS default top:8/right:8).
  // `right` is converted to `left` once we know the HUD's width.
  const saved = loadHudPos();
  if (saved) {
    hud.style.top = saved.top + "px";
    hud.style.left = saved.left + "px";
    hud.style.right = "auto";
    hud.classList.add("is-positioned");
  }

  // G3: visible close affordance. The title is also the drag
  // handle for the HUD — click-to-drag to reposition.
  const title = document.createElement("div");
  title.className = "dh-title";
  title.textContent = "DEBUG";
  hud.appendChild(title);

  // Drag wiring. Pointer events (not mouse) so it works on touch
  // and on mouse with one code path. The handle consumes
  // pointerdown and we track subsequent moves on the document
  // (or on the title when pointer capture is in effect).
  let dragState = null;
  const onPointerDown = (e) => {
    // Don't start a drag if the user actually clicked on the close
    // button — it's a sibling and we want its handler to fire.
    if (e.target && e.target.closest && e.target.closest(".dh-close")) return;
    if (e.button !== undefined && e.button !== 0) return; // primary only
    e.preventDefault();
    const rect = hud.getBoundingClientRect();
    // Convert the hud's current on-screen position to top/left
    // so we have a single coordinate system to update.
    dragState = {
      startX: e.clientX,
      startY: e.clientY,
      origTop: rect.top,
      origLeft: rect.left,
      hudW: rect.width,
      hudH: rect.height,
    };
    hud.classList.add("is-dragging");
    // setPointerCapture requires a real input pointer; on synthetic
    // events (and some browsers' test-mode behaviors) it throws.
    // Wrap so a failed capture doesn't abort the drag.
    try { title.setPointerCapture(e.pointerId); } catch (_) {}
    // Belt-and-braces: also listen for moves/ups at the document
    // level for the lifetime of the drag. setPointerCapture routes
    // these to the title when capture succeeds, but when it fails
    // (or on browsers that handle capture differently), the document
    // listeners catch them so the drag still completes.
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup",   onPointerUp);
    document.addEventListener("pointercancel", onPointerUp);
  };
  const onPointerMove = (e) => {
    if (!dragState) return;
    const next = {
      top:  dragState.origTop  + (e.clientY - dragState.startY),
      left: dragState.origLeft + (e.clientX - dragState.startX),
    };
    // Don't persist until pointer-up — clamps at the boundary.
    const clamped = clampHudPos(next, dragState.hudW, dragState.hudH);
    hud.style.top  = clamped.top  + "px";
    hud.style.left = clamped.left + "px";
    hud.style.right = "auto";
    hud.classList.add("is-positioned");
  };
  const onPointerUp = (e) => {
    if (!dragState) return;
    const final = clampHudPos({
      top:  dragState.origTop  + (e.clientY - dragState.startY),
      left: dragState.origLeft + (e.clientX - dragState.startX),
    }, dragState.hudW, dragState.hudH);
    saveHudPos({ top: Math.round(final.top), left: Math.round(final.left) });
    hud.classList.remove("is-dragging");
    try { title.releasePointerCapture(e.pointerId); } catch (_) {}
    document.removeEventListener("pointermove",   onPointerMove);
    document.removeEventListener("pointerup",     onPointerUp);
    document.removeEventListener("pointercancel", onPointerUp);
    dragState = null;
  };
  title.addEventListener("pointerdown", onPointerDown);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "dh-close";
  close.setAttribute("aria-label", "Hide debug overlay");
  close.title = "Hide debug overlay (D)";
  close.textContent = "×";
  close.addEventListener("click", (e) => { e.stopPropagation(); hide(); });
  hud.appendChild(close);

  // Persistent body — populated lazily by rebuildBody() when the
  // snapshot shape changes (e.g. filter switch, FX toggle).
  hudBody = document.createElement("div");
  hudBody.className = "dh-body";
  hud.appendChild(hudBody);

  // Sparkline canvases — live in this fixed block below the body,
  // redrawn every animation frame.
  const sparkWrap = document.createElement("div");
  sparkWrap.className = "dh-sparks";
  sparkWrap.appendChild(makeSparklineEl("inputDb", "INPUT dBFS", 300, 24, [-60, 0]));
  sparkWrap.appendChild(makeSparklineEl("fps",     "FPS",         300, 24));
  sparkWrap.appendChild(makeSparklineEl("rasterMs","RASTER ms",   300, 24, [0, 33]));
  hud.appendChild(sparkWrap);

  // Event log (last 12 entries, immutable). Above the fold of
  // future sections; visible at the bottom of the HUD.
  hudLog = document.createElement("div");
  hudLog.className = "dh-log";
  hud.appendChild(hudLog);

  document.body.appendChild(hud);

  rebuildBody();   // initial population
}

function makeSparklineEl(key, label, width, height, fixedRange) {
  const wrap = document.createElement("div");
  wrap.className = "dh-spark";
  wrap.dataset.sparkKey = key;
  const lab = document.createElement("div");
  lab.className = "dh-spark-label";
  lab.textContent = label;
  const cv = document.createElement("canvas");
  cv.width = width;
  cv.height = height;
  // device-pixel-ratio crispness
  const dpr = (window.devicePixelRatio || 1);
  if (dpr > 1) {
    cv.style.width = width + "px";
    cv.style.height = height + "px";
    cv.width = Math.round(width * dpr);
    cv.height = Math.round(height * dpr);
    cv.getContext("2d").scale(dpr, dpr);
  }
  wrap.append(lab, cv);
  return wrap;
}

// ============================================================
// Tick loop — the only place that touches the DOM for "live" data
// ============================================================
let _lastBodyRebuild = 0;
const BODY_REBUILD_MS = 150; // debounce slow-changing fields

function tick(now) {
  raf = requestAnimationFrame(tick);

  // Drive the passive audio meter every frame so the input-dBFS
  // sparkline has fresh samples.
  if (typeof readPassiveAudioMeter === "function") readPassiveAudioMeter();
  // Activity strip runs whenever the recording session is live
  // (controlled by setActivityAlwaysOn), independently of the HUD.
  if (actAlwaysOn && getActivity) updateActivity(getActivity());
  if (!on) return;

  // --- Update local rolling FPS from rAF cadence ---
  _frameCounter++;
  if (_fpsLastT === 0) {
    _fpsLastT = now;
  } else {
    _fpsFrames++;
    const dt = now - _fpsLastT;
    if (dt >= 500) {
      _fpsFps = (_fpsFrames * 1000) / dt;
      _fpsFrames = 0;
      _fpsLastT = now;
      _recentFrameTimes.push(_fpsFps);
      if (_recentFrameTimes.length > 20) _recentFrameTimes.shift(); // ~10s @ 500ms
    }
  }

  // --- Snapshot (cheap — runs at HUD tick rate, not every frame) ---
  // The snapshot returns numbers; the rest of the body only needs
  // updating when those numbers cross debounce thresholds. We always
  // feed sparkline buffers per-tick so canvases stay fresh.
  if (hud && getSnapshot) {
    const s = getSnapshot();

    // Per-tick sparkline feeds
    sparkBuffers.fps.push(_fpsFps || s.fps || 0);
    const db = s.audio?.db ?? (typeof readPassiveAudioMeter === "function" ? readPassiveAudioMeter() : -120);
    sparkBuffers.inputDb.push(db);
    sparkBuffers.rasterMs.push(s.rasterMs ?? (1000 / Math.max(1, _fpsFps || s.fps || 1)));

    // Debounced body rebuild
    if (now - _lastBodyRebuild > BODY_REBUILD_MS) {
      _lastBodyRebuild = now;
      updateBody(s);
    }

    // Per-frame canvas redraw
    drawSparklines();
  }
}

// ============================================================
// Body rebuild — debounced, replaces ONLY the text content of
// row nodes we created during rebuildBody(). Cheap.
// ============================================================
let _rowRefs = {};        // map of "section:rowId" -> node references

function rebuildBody() {
  if (!hudBody) return;
  hudBody.innerHTML = "";
  _rowRefs = {};

  // Build skeleton. Section by section, each row gets a stable id so
  // updateBody() can patch the value text in-place.
  const sections = [
    { key: "header",   title: "PIPELINE",    rows: [
      { id: "filter",    label: "Filter"     },
      { id: "combo",     label: "Combo"      },
      { id: "mode",      label: "Mode"       },
      { id: "master",    label: "Master"     },
    ]},
    { key: "frames",   title: "TIMING",      rows: [
      { id: "fps",       label: "FPS",         kind: "number",   digits: 1, suffix: "" },
      { id: "fpsMin",    label: "min / 10s",   kind: "number",   digits: 1 },
      { id: "fpsMax",    label: "max / 10s",   kind: "number",   digits: 1 },
      { id: "frame",     label: "Frame",       kind: "count"   },
      { id: "raster",    label: "Raster ms",   kind: "number",   digits: 2 },
      { id: "drawcalls", label: "Draw calls",  kind: "number",   digits: 0 },
    ]},
    { key: "audio",    title: "AUDIO (INPUT)",   rows: [
      { id: "indb",      label: "Input dBFS",     kind: "number",   digits: 1,  suffix: " dB" },
      { id: "peak",      label: "Peak hold",      kind: "number",   digits: 1,  suffix: " dB" },
      { id: "crest",     label: "Crest factor",   kind: "number",   digits: 1,  suffix: " dB" },
      { id: "agc",       label: "AGC gain",       kind: "number",   digits: 2,  suffix: "×"   },
      { id: "comp",      label: "Compressor",     kind: "number",   digits: 1,  suffix: " dB" },
      { id: "mic",       label: "Mic state",      kind: "state"                      },
    ]},
    { key: "battery",  title: "POWER",       rows: [
      { id: "battery",   label: "Battery",       kind: "number",   digits: 0,  suffix: "%"  },
      { id: "drain",     label: "Drain estimate",kind: "number",   digits: 0,  suffix: " mW" },
    ]},
  ];

  for (const sec of sections) {
    const secEl = document.createElement("div");
    secEl.className = "dh-section";
    const head = document.createElement("div");
    head.className = "dh-section-head";
    head.textContent = sec.title;
    secEl.appendChild(head);
    for (const r of sec.rows) {
      const row = document.createElement("div");
      row.className = `dh-row dh-kind-${r.kind || "scalar"}`;
      const k = document.createElement("span");
      k.className = "dh-k";
      k.textContent = r.label;
      const v = document.createElement("span");
      v.className = "dh-v";
      v.textContent = "—";
      row.append(k, v);
      secEl.appendChild(row);
      _rowRefs[`${sec.key}:${r.id}`] = v;   // remember the value node
    }
    hudBody.appendChild(secEl);
  }
}

function updateBody(s) {
  if (!_rowRefs || !Object.keys(_rowRefs).length) rebuildBody();

  const set = (ref, text) => { if (ref) ref.textContent = text; };
  const num = (v, d, suf = "") => {
    if (v == null || isNaN(v)) return "—";
    return v.toFixed(d) + (suf || "");
  };

  // HEADER
  set(_rowRefs["header:filter"], s.filterName || "—");
  set(_rowRefs["header:combo"],  s.comboName || s.combo || "—");
  set(_rowRefs["header:mode"],   String(s.mode ?? 0));
  set(_rowRefs["header:master"], num(s.master, 3));

  // TIMING
  const liveFps = s.fps || _fpsFps || 0;
  let mn = liveFps, mx = liveFps;
  for (const v of _recentFrameTimes) { if (v < mn) mn = v; if (v > mx) mx = v; }
  set(_rowRefs["frames:fps"],       num(liveFps, 1));
  set(_rowRefs["frames:fpsMin"],    num(mn, 1));
  set(_rowRefs["frames:fpsMax"],    num(mx, 1));
  set(_rowRefs["frames:frame"],     String(_frameCounter));
  set(_rowRefs["frames:raster"],    num(s.rasterMs, 2));
  set(_rowRefs["frames:drawcalls"], s.drawCalls != null ? Math.round(s.drawCalls) : "—");

  // AUDIO
  const a = s.audio || {};
  set(_rowRefs["audio:indb"],  num(a.db, 1, " dB"));
  set(_rowRefs["audio:peak"],  num(a.peakHold, 1, " dB"));
  set(_rowRefs["audio:crest"], num(a.crest, 1, " dB"));
  set(_rowRefs["audio:agc"],   num(a.gain, 2, "×"));
  set(_rowRefs["audio:comp"],  num(a.reduction, 1, " dB"));
  set(_rowRefs["audio:mic"],   s.micState || "PENDING");

  // BATTERY
  set(_rowRefs["battery:battery"], s.batteryPct != null ? `${s.batteryPct}%` : "—");
  set(_rowRefs["battery:drain"],   s.batteryDrain != null ? `${s.batteryDrain} mW` : "—");
}

// ============================================================
// Sparkline drawing — runs every rAF when HUD is visible
// ============================================================
function drawSparklines() {
  if (!hud) return;
  const sparks = hud.querySelectorAll(".dh-spark");
  for (const el of sparks) {
    const key = el.dataset.sparkKey;
    const buf = sparkBuffers[key];
    if (!buf) continue;
    const cv = el.querySelector("canvas");
    if (!cv) continue;
    const ctx = cv.getContext("2d");
    if (!ctx) continue;
    const w = cv.clientWidth || cv.width;
    const h = cv.clientHeight || cv.height;
    ctx.clearRect(0, 0, w, h);
    const out = buf.getRecent(cv.width, _scratch);
    const filled = (typeof out === "number") ? out : 0;
    if (filled < 2) continue;

    const [mn, mx] = buf.range();
    let lo = mn, hi = mx;
    if (hi - lo < 1e-6) { lo -= 0.5; hi += 0.5; }
    // Auto-center dB around 0 with [-60, 0] range, clamped
    if (key === "inputDb") { lo = Math.min(lo, -60); hi = Math.max(hi, 0); }

    // Background rule
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    // Sparkline stroke
    ctx.strokeStyle = "rgba(125,249,255,0.95)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < filled; i++) {
      const v = out[i];
      const norm = (v - lo) / (hi - lo);
      const x = (i / (cv.width - 1)) * w;
      const y = h - norm * h;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// ============================================================
// Activity strip (unchanged behavior)
// ============================================================
let actStrip = null;
function ensureActivityStrip() {
  if (actStrip) return actStrip;
  actStrip = document.getElementById("recStrip");
  if (actStrip) return actStrip;
  actStrip = document.createElement("div");
  actStrip.id = "activityStrip";
  actStrip.className = "activity-strip";
  actStrip.innerHTML = `
    <div class="act-row" data-id="audio">
      <span class="act-label">AUDIO</span>
      <div class="act-bars"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
    </div>
    <div class="act-row" data-id="fx">
      <span class="act-label">FX</span>
      <div class="act-bars"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
    </div>
  `;
  document.body.appendChild(actStrip);
  return actStrip;
}
function updateActivity(act) {
  const strip = ensureActivityStrip();
  strip.classList.add("is-on");
  const audioBars = strip.querySelector('.act-row[data-id="audio"] .act-bars').children;
  const fxBars    = strip.querySelector('.act-row[data-id="fx"]    .act-bars').children;
  const lit = (bars, v) => {
    const n = Math.round((v || 0) * bars.length);
    for (let i = 0; i < bars.length; i++) {
      bars[i].classList.toggle("is-on", i < n);
    }
  };
  lit(audioBars, act.audio);
  lit(fxBars, act.fx);
}

// ============================================================
// Event log — last 12 entries, scroll-in
// ============================================================
const _logList = [];
const LOG_MAX = 12;

export function pushLog(msg, kind = "info") {
  const t = new Date();
  const ts = `${String(t.getSeconds()).padStart(2, "0")}.${String(Math.floor(t.getMilliseconds() / 100)).padStart(2, "0")}s`;
  _logList.unshift({ msg: String(msg), kind, ts });
  while (_logList.length > LOG_MAX) _logList.pop();
  renderLog();
}

function renderLog() {
  if (!hudLog) return;
  hudLog.innerHTML = "";
  for (const e of _logList) {
    const row = document.createElement("div");
    row.className = `dh-log-row dh-log-${e.kind}`;
    const ts = document.createElement("span");
    ts.className = "dh-log-ts";
    ts.textContent = e.ts;
    const msg = document.createElement("span");
    msg.className = "dh-log-msg";
    msg.textContent = e.msg;
    row.append(ts, msg);
    hudLog.appendChild(row);
  }
}

// ============================================================
// HTML escaping (kept for any future string rendering)
// ============================================================
export function escape(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
}
