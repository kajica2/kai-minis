// overlays.js
// Three info-style overlays drawn on a 2D canvas and composited into
// the WebGL pass as a texture. Each overlay is a toggle.
//
//   GPS          — corner badge with lat/lon
//   SECURITY     — VCR/CCTV chrome: "CAM 01", date/time, REC dot
//   FILM         — 35mm film border with sprocket holes + frame counter
//
// Drawing happens on a 2D canvas; the resulting pixels are uploaded
// to a WebGL texture and composited at the end of the fragment
// shader. Text updates cheaply (every ~500ms) since the time/date
// changes slowly.

import { ICONS } from "./icons.js";

export const OVERLAYS = [
  {
    id: "gps",
    title: "GPS Tag",
    desc: "Stamp lat / lon in the corner",
    svg: ICONS.mapPin,
  },
  {
    id: "security",
    title: "Security Cam",
    desc: "VCR chrome: CAM 01, date/time, REC dot",
    svg: ICONS.video,
  },
  {
    id: "film",
    title: "Old Film",
    desc: "35mm border, sprocket holes, frame counter",
    svg: ICONS.film,
  },
  {
    id: "flip",
    kind: "camera",
    title: "Flip camera",
    desc: "Switch between front and back cameras",
    svg: ICONS.flip,
  },
  {
    id: "gyro",
    kind: "behavior",
    title: "Gyroscope",
    desc: "Tilt the phone for a subtle parallax shift",
    svg: ICONS.compass,
  },
  {
    id: "evolve",
    kind: "behavior",
    title: "Auto-Evolve",
    desc: "Filter parameters slowly drift over time",
    svg: ICONS.waves,
  },
];

/* ---------------- geolocation cache ---------------- */

let _geo = null;       // { lat, lon, accuracy } | null
let _geoTried = false; // don't keep prompting
let _frameNo = 1;      // 35mm-style frame counter (per app session)

/**
 * Request geolocation once. Returns a Promise<{lat,lon}|null>.
 * Silent on denial — we just don't show GPS coords.
 */
export function requestGeo() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) { resolve(null); return; }
    if (_geo) { resolve(_geo); return; }
    if (_geoTried) { resolve(_geo); return; }
    _geoTried = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        _geo = { lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy };
        resolve(_geo);
      },
      () => { resolve(null); },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 4000 }
    );
  });
}

export function getGeo() { return _geo; }
export function tickFrame() { _frameNo = (_frameNo % 9999) + 1; return _frameNo; }

/* ---------------- 2D-canvas renderer ---------------- */

/**
 * Build (or rebuild) the overlay canvas to match the WebGL output
 * size. Returns the 2D context.
 */
export function buildOverlayCanvas(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  return { canvas: c, ctx };
}

/**
 * Render the active overlays to the given 2D context.
 *  - active: { gps, security, film } booleans
 *  - nowMs:  current time in ms
 *  - frameNo: int 1..9999
 *  - theme: { accent, accent2 } CSS color strings (theme-aware)
 */
export function renderOverlays(ctx, width, height, active, nowMs, frameNo, theme /* textCtx unused now */) {
  // Clear to transparent — the WebGL pass beneath shows through
  ctx.clearRect(0, 0, width, height);
  const t = theme || { accent: "#7df9ff", accent2: "#ff4dd2" };
  if (active.gps)     drawGps(ctx, width, height, t);
  if (active.security) drawSecurity(ctx, width, height, nowMs, frameNo, t);
  if (active.film)    drawFilm(ctx, width, height, frameNo, t);
  // NOTE: script text is rendered on a SEPARATE canvas (overlayText)
  // so it's visible to the user but NEVER in the recorded video.
  // See drawScriptText() below.
}

/* =========================================================
   Kinetic-typography script overlay
   - Renders the current line in the upper-middle safe-zone
   - Decaying sine-wave scale animation triggered on line
     change or canvas tap

   This is exported because the teleprompter layer is rendered
   on a SEPARATE canvas (overlayText) that sits above the WebGL
   canvas but is NOT captured by the recorder. So GPS / security
   / film stay in the recording (they go on the texture via
   renderOverlays), but the script text is user-only.
   ========================================================= */
export function drawScriptText(ctx, W, H, nowMs, textCtx) {
  if (!textCtx.lines || !textCtx.lines.length) return;
  if (textCtx.index < 0 || textCtx.index >= textCtx.lines.length) return;
  const line = textCtx.lines[textCtx.index];
  if (!line) return;

  ctx.save();
  // Upper-middle safe-zone (iOS Shorts / TikTok avoid the top
  // ~10% and bottom ~20% for UI overlays).
  ctx.translate(W / 2, H * 0.35);

  // 7% Auto-Evolver: rotate the text by the accumulated drift
  // angle (incremented by ±7% of a quadrant per voice-gate
  // advance). This is the "kinetic" axis the spec asks for.
  const driftRad = textCtx.driftAngleRad || 0;
  ctx.rotate(driftRad);

  // 3D Puppet Pop-Out: scale = S_evo + A * (1-p) * sin(p * f)
  // plus a vector-aligned XY offset that pushes the text outward
  // along the tap→text angle. Z-axis depth illusion comes from
  // the larger amplitude (1.5× vs 0.3× for a normal bounce).
  let scale = textCtx.baseScaleModifier || 1.0;
  let offsetX = 0;
  let offsetY = 0;
  const bounceStart = textCtx.bounceStartTime || 0;
  const bounceDur   = textCtx.bounceDurationMs || 400;
  if (bounceStart > 0) {
    const elapsed = nowMs - bounceStart;
    const p = elapsed / bounceDur;
    if (p < 1.0) {
      const A = 0.5 * (1.0 - p);
      const f = 2.5 * Math.PI;
      // Z-axis pop: the text grows past its resting scale then
      // wobbles back. Larger amplitude than a vanilla bounce so
      // it reads as a forward lunge.
      scale += A * Math.sin(p * f) * 1.5;
      // XY vector lunge: text flies outward from the tap point
      // (note the -ve sign — we push away from the tap, not into
      // it). cos with half the frequency gives a slow drift + snap.
      const disp = -80 * (1.0 - p) * Math.cos(p * (f / 2));
      const ang  = textCtx.lungeAngle || 0;
      offsetX = Math.cos(ang) * disp;
      offsetY = Math.sin(ang) * disp;
    } else {
      // Animation complete — reset the flag so the next tap can
      // re-trigger. The textCtx object is a live reference, so
      // mutating it propagates back to state.
      textCtx.isPuppetAnimating = false;
    }
  }
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  // High-impact vertical-friendly typography: italic + bold sans,
  // sized off the canvas width so 9:16 safe-zones stay clean.
  // We render the line segment-by-segment so inline <b>/<i>/<u>
  // tags can flip font-style, weight, and underline on the fly.
  const fontPx = Math.max(28, Math.round(W * 0.09));
  const baseItalic = true;
  const baseWeight = 700;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.miterLimit = 2;
  ctx.lineJoin = "round";

  // Split on inline tags and walk the segments. Each segment is
  // rendered with the current style state on a stack. We measure
  // each segment first so we can lay out the full line with
  // `textAlign=center` from a computed starting X offset.
  const palette = textCtx.colors && textCtx.colors.length
    ? textCtx.colors
    : ["#FFFF00", "#FF007F", "#00F0CF", "#39FF14", "#FFFFFF"];
  const idx = (textCtx.currentColorIdx || 0) % palette.length;
  const fillColor = palette[idx];

  // Tokenize into [{ text, italic, bold, underline }]
  const segments = parseInlineTags(line);
  // Apply the base style to every segment
  for (const s of segments) {
    if (s.italic == null)  s.italic  = baseItalic;
    if (s.bold == null)    s.bold    = baseWeight;
    if (s.underline == null) s.underline = false;
  }

  // Measure each segment with its own font, accumulate total width.
  let totalW = 0;
  for (const s of segments) {
    ctx.font = fontString(fontPx, s);
    totalW += ctx.measureText(s.text || " ").width;
  }

  // Lay out: each segment is drawn at its own X, starting from
  // -totalW/2 (so the whole line stays centered as required by
  // `textAlign = center` but with sub-segments that have
  // different widths we anchor the layout manually).
  let xCursor = -totalW / 2;

  // Soft drop-shadow so the text stays legible on any filter
  // background without a hard stroke outline ("just the ink").
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = Math.max(8, fontPx * 0.22);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  for (const s of segments) {
    const seg = s.text || " ";
    ctx.font = fontString(fontPx, s);
    const w = ctx.measureText(seg).width;
    // Each segment is centered on its own midpoint.
    const xCenter = xCursor + w / 2;

    // Active fill — no stroke, the shadow gives the depth.
    ctx.fillStyle = fillColor;
    ctx.fillText(seg, xCenter, 0);
    // Underline
    if (s.underline) {
      const uy = fontPx * 0.45;
      const uw = w;
      const ux = xCenter - uw / 2;
      // Slightly stronger shadow on the bar so it reads
      ctx.fillStyle = fillColor;
      ctx.fillRect(ux, uy, uw, Math.max(2, fontPx * 0.06));
      // Restore shadow settings (fillRect can reset them on some
      // browsers)
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur  = Math.max(8, fontPx * 0.22);
    }
    xCursor += w;
  }

  // Clear shadow for the next renderer call
  ctx.shadowColor = "transparent";
  ctx.shadowBlur  = 0;

  ctx.restore();
}

/**
 * Build a font shorthand string from a per-segment style spec.
 */
function fontString(fontPx, s) {
  const italic = s.italic ? "italic " : "";
  const weight = s.bold ? 700 : 400;
  return `${italic}${weight} ${fontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`;
}

/**
 * Tokenize a string with simple inline <b>, <i>, <u> tags into
 * a flat list of segments. Unrecognized tags are stripped (their
 * content is preserved). Self-closing tags aren't supported
 * because none of the supported set needs them.
 *
 *   "Hello <b>bold</b> world" =>
 *     [
 *       { text: "Hello ", italic: true, bold: 700, underline: false },
 *       { text: "bold",    italic: true, bold: 900, underline: false },
 *       { text: " world",  italic: true, bold: 700, underline: false }
 *     ]
 */
function parseInlineTags(raw) {
  const out = [];
  if (!raw) return [{ text: "" }];
  // Token regex: capture either a tag or any run of non-tag chars.
  const re = /<\/?(b|i|u)>|([^<]+)/gi;
  let m;
  const stack = [];
  let buf = "";
  const flush = () => {
    if (!buf) return;
    const last = stack[stack.length - 1] || { italic: null, bold: null, underline: null };
    out.push({
      text: buf,
      italic: last.italic,
      bold:   last.bold,
      underline: last.underline,
    });
    buf = "";
  };
  while ((m = re.exec(raw)) !== null) {
    if (m[1] !== undefined) {
      // Tag
      flush();
      const isClose = m[1][0] === "/";
      const tag = m[1].toLowerCase();
      if (isClose) {
        // Pop matching open
        for (let i = stack.length - 1; i >= 0; i--) {
          if (stack[i].tag === tag) { stack.splice(i, 1); break; }
        }
      } else {
        const entry = { tag, italic: null, bold: null, underline: null };
        if (tag === "b") entry.bold   = 900;
        if (tag === "i") entry.italic = true;
        if (tag === "u") entry.underline = true;
        // Inherit from parent so nested <b><i> works
        const parent = stack[stack.length - 1];
        if (parent) {
          if (entry.bold   == null) entry.bold   = parent.bold;
          if (entry.italic == null) entry.italic = parent.italic;
          if (entry.underline == null) entry.underline = parent.underline;
        }
        stack.push(entry);
      }
    } else {
      // Plain text run
      buf += m[2];
    }
  }
  flush();
  return out.length ? out : [{ text: raw }];
}

/* ---------------- individual overlay drawers ---------------- */

function drawGps(ctx, W, H, t) {
  const geo = _geo;
  if (!geo) return;
  // Bottom-left corner badge
  const pad = Math.max(8, Math.round(W * 0.018));
  const fs = Math.max(11, Math.round(H * 0.024));
  const txt = `GPS  ${geo.lat.toFixed(4)}°  ${geo.lon.toFixed(4)}°`;
  ctx.font = `600 ${fs}px ui-monospace, Menlo, monospace`;
  const tw = ctx.measureText(txt).width;
  const th = fs * 1.2;
  const bw = tw + pad * 1.6;
  const bh = th + pad * 0.8;
  const x = pad, y = H - bh - pad;
  // Background
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(x, y, bw, bh);
  // Crosshair pin (theme accent)
  ctx.fillStyle = t.accent;
  ctx.beginPath();
  ctx.arc(x + pad * 0.7, y + bh / 2, fs * 0.18, 0, Math.PI * 2);
  ctx.fill();
  // Text
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "middle";
  ctx.fillText(txt, x + pad * 1.3, y + bh / 2);
}

function drawSecurity(ctx, W, H, nowMs, frameNo, t) {
  // Top-left "CAM 01" + bottom-right timestamp + REC dot
  const pad = Math.max(8, Math.round(W * 0.018));
  const fs = Math.max(11, Math.round(H * 0.024));
  const d = new Date(nowMs);
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  const dateStr = `${yy}-${mm}-${dd}`;
  const timeStr = `${hh}:${mi}:${ss}`;

  ctx.font = `700 ${fs}px ui-monospace, Menlo, monospace`;
  ctx.textBaseline = "top";

  // ---- top-left: CAM 01 + date ----
  {
    const cam = "CAM 01";
    const txt = `${cam}  ${dateStr}`;
    const w = ctx.measureText(txt).width;
    const h = fs * 1.3;
    const bx = pad, by = pad;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(bx, by, w + pad * 1.4, h);
    ctx.fillStyle = "#fff";
    ctx.fillText(txt, bx + pad * 0.7, by + h * 0.1);
  }

  // ---- top-right: REC dot + time ----
  {
    const w = W - pad;
    const txt = timeStr;
    const tw = ctx.measureText(txt).width;
    const h = fs * 1.3;
    const bw = tw + pad * 2.4;
    const bx = w - bw, by = pad;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(bx, by, bw, h);
    // REC dot
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath();
    ctx.arc(bx + pad * 0.85, by + h / 2, fs * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(txt, bx + pad * 1.7, by + h * 0.1);
  }

  // ---- bottom-center: frame counter (small) ----
  {
    const txt = `FRAME ${String(frameNo).padStart(4, "0")}`;
    ctx.font = `500 ${Math.max(9, Math.round(fs * 0.7))}px ui-monospace, Menlo, monospace`;
    const tw = ctx.measureText(txt).width;
    const bx = (W - tw) / 2 - pad * 0.5;
    const by = H - fs * 1.6 - pad;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(bx, by, tw + pad, fs * 1.2);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, bx + pad * 0.5, by + fs * 0.6);
  }
}

function drawFilm(ctx, W, H, frameNo, t) {
  // 35mm-style: dark border + sprocket holes on the sides + frame number
  ctx.save();
  // Dark outer border (like the unexposed film margin)
  const borderH = Math.max(18, Math.round(H * 0.06));
  ctx.fillStyle = "rgba(0,0,0,0.78)";
  ctx.fillRect(0, 0, W, borderH);                 // top
  ctx.fillRect(0, H - borderH, W, borderH);       // bottom
  // Sprocket holes — top and bottom
  const holeH = Math.max(8, Math.round(borderH * 0.45));
  const holeW = Math.max(10, Math.round(W * 0.04));
  const holeGap = Math.round(holeW * 1.6);
  const topY = Math.round((borderH - holeH) / 2);
  const botY = H - borderH + Math.round((borderH - holeH) / 2);
  for (let x = holeGap / 2; x < W - holeW; x += holeGap) {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(x, topY, holeW, holeH);
    ctx.fillRect(x, botY, holeW, holeH);
  }
  // Frame number top-left (theme accent)
  const fs = Math.max(10, Math.round(borderH * 0.42));
  ctx.font = `700 ${fs}px ui-monospace, Menlo, monospace`;
  ctx.fillStyle = t.accent;
  ctx.textBaseline = "middle";
  ctx.fillText(`▶ ${String(frameNo).padStart(4, "0")}`, 12, borderH / 2);
  // Brand / date right (white, slightly transparent)
  const d = new Date();
  const txt = `KODAK 400  ${d.getFullYear()}`;
  const tw = ctx.measureText(txt).width;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(txt, W - tw - 12, borderH / 2);
  // Faux light leak at the edges (uses theme accent2 for variety)
  // Parse accent2 to rgba for the gradient (works for hex like #7df9ff)
  const ac2 = hexToRgba(t.accent2, 0.35);
  const ac2End = hexToRgba(t.accent2, 0);
  const grad = ctx.createRadialGradient(W * 0.85, H * 0.1, 20, W * 0.85, H * 0.1, W * 0.6);
  grad.addColorStop(0, ac2);
  grad.addColorStop(1, ac2End);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Subtle scanline texture
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1);
  // Soft vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// Convert "#rrggbb" + alpha to "rgba(r,g,b,a)" — used for the film leak
function hexToRgba(hex, a) {
  if (!hex || hex[0] !== "#") return `rgba(255,150,80,${a})`;
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}
