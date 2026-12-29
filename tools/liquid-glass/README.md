# Liquid Glass · WebGL Cam Filter

Single-page web app that captures your webcam, runs every frame through a
WebGL2 fragment-shader pipeline, and lets you record the output as MP4
(avc1 baseline) with a WebM/VP9 fallback.

No build step, no framework, no dependencies — plain HTML + ES modules.

## Quick start

```bash
cd liquid-glass-app
python3 -m http.server 8000
# open http://localhost:8000
```

`getUserMedia` requires a **secure context** — `http://localhost:*` is
treated as secure, so the bundled `python3 -m http.server` works directly.
If you serve from another host you must use HTTPS (or `http://127.0.0.1`).

## Files

| File          | Role                                                                 |
|---------------|----------------------------------------------------------------------|
| `index.html`  | App shell, video + canvas, panel layout, controls container.         |
| `styles.css`  | Liquid-glass UI (frosted panels, gradient borders, club-lit bg).      |
| `webgl.js`    | WebGL2 context, shader compile/link, uniforms, FBO ping-pong, render. |
| `effects.js`  | The 5 effect definitions + preset banks (slider shape, formulas).    |
| `recorder.js` | `MediaRecorder` wrapper, MP4 → WebM fallback, iOS captureStream fix.  |
| `main.js`     | Orchestration: camera, sliders, presets, render loop, record button.  |
| `README.md`   | This file.                                                            |
| `deliverable.md` | Final summary written after the build is done.                     |

## The 5 effect sliders

All sliders are 0–100. The **Master** knob (top-right, 0–200 %) multiplies
every effect before it hits the shader so you can dial the whole look
up or down without losing your preset.

| Slider                       | Shader name     | What it does                                                                                  |
|------------------------------|-----------------|-----------------------------------------------------------------------------------------------|
| **Liquid Glass Distortion**  | `uLiquid`       | 2-scale fbm domain warp + per-channel chromatic offset proportional to the warp.             |
| **Pearling / Bubble**        | `uPearl`        | Voronoi cells produce round "pearls" that bend the frame inward and add bright edge highlights. |
| **Noise Grain**              | `uGrain`        | `hash21(uv*res + t)` mixed additively, 60 Hz time-jitter.                                     |
| **RGB Split / Chromatic Drift** | `uRgb`       | Per-channel UV offset along a time-rotating direction vector.                                |
| **Glitch / Slice Offset**    | `uGlitch`       | Hash-driven horizontal slice displacement at ~12 Hz, gated so only some slices shift.         |

All shader work happens in a single fragment program — slider changes
update uniforms in place, no recompile.

## Presets

These are just pre-baked slider values:

| Preset          | liquid | pearl | grain | rgbsplit | glitch | Vibe                              |
|-----------------|-------:|------:|------:|---------:|-------:|-----------------------------------|
| Liquid Glass    | 55     | 18    | 8     | 14       | 4      | Refractive glass, soft pearl haze |
| Pearl Haze      | 18     | 70    | 14    | 8        | 0      | Heavy bubble pearls, dreamy       |
| Club Strobe     | 40     | 30    | 26    | 55       | 38     | Punchy RGB split + glitch slices  |
| VHS Vibe        | 22     | 10    | 60    | 50       | 28     | Tape grain, RGB drift, slice tear |
| Neon Wash       | 60     | 22    | 12    | 36       | 10     | Wet neon refraction, soft edges   |

Click a preset to snap the sliders; tweak any slider to leave the
preset (the active state is cleared automatically).

## Sources

The pipeline supports four input sources. Tap the badge in the
bottom-left of the stage (it shows the current source name) to open
the picker, or click "Pick another source" in the error card:

- **Camera** — live webcam (default)
- **Pixel Wall** — tiled LED-style grid, FBM-warped cells
- **Geometry Noise** — voronoi tessellation with neon edges
- **Fractal Flow** — curl-noise plasma, liquid motion

Switching sources is a uniform change; no shader recompile. If the
camera is denied or unavailable, the app falls back to **Fractal
Flow** automatically and shows a friendly error card.

## Recording

* **Stream source:** `canvas.captureStream(60)` — captures the post-shader
  canvas so the recorded file contains the filtered output, never the
  raw camera feed.
* **MIME selection** (in order):
  1. `video/mp4;codecs=avc1.42E01E` (H.264 baseline 3.1)
  2. `video/mp4;codecs=avc1.42E01F`
  3. `video/mp4;codecs=avc1.4D401E`
  4. `video/mp4` (no codec spec)
  5. `video/webm;codecs=vp9`
  6. `video/webm;codecs=vp8`
  7. `video/webm`
* **File extension** matches what was actually chosen: `.mp4` when
  MP4 is supported, `.webm` otherwise. The download anchor's
  `download` attribute is set per recording.
* **iOS Safari fallback:** if the WebGL canvas refuses `captureStream`,
  we create a hidden 2D canvas, copy each rendered frame into it with
  `drawImage`, and capture *that* stream instead. The post-shader
  output is preserved.
* **State UI:** the top-right pill switches between "Idle" (grey) and
  "REC" (red, pulsing), with a millisecond timer next to the
  Start/Stop button.

## Limitations / browser caveats

* **WebGL2 is required.** The shaders use `#version 300 es` features
  (`texture()` not `texture2D`, `in/out` qualifiers). Recent Chrome,
  Firefox, and Safari support this. A WebGL1 fallback is intentionally
  not provided — the UI surfaces a clear error instead.
* **First frame race:** `gl.texImage2D(video)` can throw on the very
  first frame of the camera. We catch that and retry on the next
  animation frame; the canvas stays transparent for a few ms, then
  starts producing output.
* **Camera permission denied** is handled: a clear card appears over
  the stage with the browser's error text, and the rest of the UI
  remains usable.
* **Even pixel dimensions:** the canvas is rounded down to even width
  and height before being passed to the encoder — many H.264
  implementations require this.
* **Audio is intentionally not recorded.** Mixing mic audio with the
  filtered video stream is a much bigger project; only the visual is
  captured.

## Verifying it works

1. Open `http://localhost:8000` in a recent browser.
2. Grant camera permission. You should see the filtered view through
   the glass panel.
3. Drag any slider — the change is visible immediately.
4. Click "Club Strobe" — the sliders snap, the look changes.
5. Click "Start Recording" — the timer starts counting. Move the
   camera / drag sliders to capture a varied clip.
6. Click "Stop Recording" — a Download button appears, the file is
   `liquid-glass.mp4` (or `.webm` on Firefox/Linux without H.264).
