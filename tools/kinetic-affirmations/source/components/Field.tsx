import { wordTimeline, smooth, timingFor } from "../wordMotion";
import React, { useEffect, useRef, useState } from "react";
import { themes, type Style, type Stage } from "../studio";

// Layout is computed once per size/style. All movement stays inside padded cells.
export function renderer(
  canvas: HTMLCanvasElement,
  stage: Stage,
  s: Style,
  transparent = false,
  live = false,
) {
  const c = canvas.getContext("2d")!,
    w = canvas.width,
    h = canvas.height;
  const [bg, haze, a, b, ink] = themes[s.theme];
  const gradient = c.createRadialGradient(
    w * 0.48,
    h * 0.48,
    0,
    w * 0.5,
    h * 0.5,
    Math.hypot(w, h) * 0.52,
  );
  gradient.addColorStop(0, haze);
  gradient.addColorStop(1, bg);
  const font = (n: number) =>
    n +
    "px " +
    { serif: "Georgia, serif", sans: "Arial, sans-serif", mono: "monospace" }[
      s.fontFamily
    ];
  const phrase =
      stage.mode === "thoughtReframing"
        ? stage.negativeThought || ""
        : stage.affirmation || "",
    gentle = stage.mode === "subliminalField";
  let size = Math.min(w * 0.084, h * 0.105, Math.sqrt(w * h) * 0.074),
    lines: string[] = [];
  do {
    c.font = font(size);
    lines = [""];
    for (const word of phrase.split(/\s+/)) {
      const i = lines.length - 1,
        str = (lines[i] + " " + word).trim();
      if (lines[i] && c.measureText(str).width > w * 0.82) lines.push(word);
      else lines[i] = str;
    }
    if (
      lines.length * size * 1.25 < h * 0.55 &&
      lines.every((l) => c.measureText(l).width < w * 0.84)
    )
      break;
    size *= 0.92;
  } while (size > 2);
  // Keep the top and bottom controls clear, even on a narrow two-row dock.
  const px = live ? h / canvas.clientHeight : 1;
  const inset = live
    ? Math.min(h * 0.21, px * (canvas.clientWidth < 620 ? 121 : 78))
    : 0;
  const band = (h - lines.length * size * 1.25) / 2 - h * 0.05 - inset;
  const fixed = s.still || s.speed === 0;
  const observation = stage.mode === "mindfulObservation",
    storm = stage.mode === "wordStorm";
  const lanes = observation || storm;
  // Leave open space around the core. During a storm, whole rows instead move across the scene.
  const cols = Math.max(
    1,
    Math.floor(Math.min(w / (110 * px), Math.sqrt(w / h) * 4.3)),
  );
  const rows = Math.max(1, Math.floor(band / Math.max(34 * px, h * 0.09)));
  const cw = w / cols,
    ch = band / rows,
    total = cols * rows * 2;
  const capacity = lanes
    ? storm
      ? 12
      : 8
    : s.motion === "Minimal" || band < h * 0.06
      ? 0
      : Math.ceil((total * s.density) / 100);
  const timeline = wordTimeline(
    stage.words,
    capacity,
    timingFor(stage.mode, s),
    stage.seed,
  );
  const { count } = timeline;
  const cells = Array.from({ length: count }, (_, i) => {
    const j = Math.floor(((i + 0.5) * total) / count);
    const row = Math.floor(j / cols);
    const col = j % cols;
    const x = ((row % 2 ? cols - 1 - col : col) + 0.5) * cw;
    const y =
      ((row % rows) + 0.5) * ch + (row >= rows ? h - band - inset : inset);
    const p = (i + 1) * 2.39996;
    const angle = Math.sin(p) * s.rotation * 0.004;
    return { x, y, p, angle };
  });
  const widths = new Map<string, number>();
  function widthOf(text: string) {
    if (!widths.has(text)) {
      c.font = font(100);
      widths.set(text, c.measureText(text).width / 100);
    }
    return widths.get(text)!;
  }
  const labels = new Map<string, { rows: string[]; width: number }>();
  function label(text: string) {
    if (!labels.has(text)) {
      let rows = [text],
        width = widthOf(text);
      if (!lanes && width > (cw / ch) * 2.4) {
        for (let i = 0; i < text.length; i++) {
          if (text[i] !== " ") continue;
          const pair = [text.slice(0, i), text.slice(i + 1)];
          const next = Math.max(...pair.map(widthOf));
          if (next < width) {
            rows = pair;
            width = next;
          }
        }
      }
      labels.set(text, { rows, width });
    }
    return labels.get(text)!;
  }
  const mix = (v: number) => 0.5 + 0.5 * Math.cos(v);
  // Select the accent among words in mid-hold. Both ends of a handoff are eased.
  function emphasis(progress: number) {
    return Math.pow(
      mix((progress - 0.5) * 2 * Math.PI),
      Math.max(2, count * 0.85),
    );
  }
  return (seconds: number, visibility = 1, coreVisibility = visibility) => {
    if (fixed) seconds = 0;
    const t = s.still ? 0 : ((seconds * s.speed) / 50) * (gentle ? 0.32 : 1);
    c.clearRect(0, 0, w, h);
    if (!transparent) {
      c.fillStyle = gradient;
      c.fillRect(0, 0, w, h);
    }
    c.globalAlpha = visibility;
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (!lanes && s.motion === "Constellation") {
      c.strokeStyle = a;
      c.globalAlpha = visibility * 0.15;
      c.beginPath();
      cells.forEach(({ x, y }, i) => {
        if (!i || (y > h / 2 && cells[i - 1].y < h / 2)) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
      c.stroke();
      c.globalAlpha = 1;
    }
    cells.forEach(({ x, y, p, angle }, i) => {
      const {
        text,
        alpha,
        progress,
        scale: entrance,
        lift,
        slide,
        lane,
      } = timeline.sample(i, seconds, fixed);
      if (!alpha) return;
      const { rows: parts, width } = label(text);
      const tint = (i * 37) % 100 < s.color ? (i % 2 ? a : b) : ink;
      if (lanes) {
        const margin = Math.max(inset, h * 0.12);
        const height = (h - 2 * margin) / count;
        const n = Math.min(
          height * (storm ? 0.67 : 0.53),
          (w * 0.78) / Math.max(width, 0.1),
          w * (storm ? 0.1 : 0.073),
        );
        const direction = i % 2 ? -1 : 1;
        // Gently slow near the center. Keep the whole label on screen through both fades.
        const edge = w * 0.455 - n * width * 0.5;
        const travel =
          edge *
          (storm
            ? 0.82 * lane + 0.18 * lane ** 3
            : 0.52 * lane + 0.48 * lane ** 3);
        c.save();
        c.translate(
          w * 0.5 + direction * travel + w * 0.035 * slide,
          margin + height * (i + 0.5 + lift * 0.12),
        );
        if (storm)
          c.rotate(
            Math.min(0.06, (0.21 * height) / (width * n)) * Math.sin(p + t),
          );
        c.fillStyle = tint;
        c.font = font(n * entrance);
        c.globalAlpha =
          visibility *
          alpha *
          (s.accent
            ? 0.69 + 0.29 * emphasis(progress)
            : 0.71 + 0.18 * Math.cos(p));
        c.fillText(text, 0, 0, w * 0.82);
        c.restore();
        return;
      }
      const n = Math.min(
        (cw * 0.71) / (width + Math.abs(angle) * 1.2 * parts.length),
        (ch * 0.64) / (1.15 * parts.length + Math.abs(angle) * width),
        Math.min(w * 0.075, h * 0.105) *
          (0.51 + (0.16 * Math.cos(p) * s.depth) / 100),
      );
      const u = t * 0.45 + p,
        v = Math.sin(u),
        q = Math.cos(u);
      let dx = v,
        dy = Math.sin(u * 0.7),
        scale = 1;
      switch (s.motion) {
        case "Orbit":
          dx = q;
          dy = v;
          break;
        case "Constellation":
          dx = dy = 0;
          break;
        case "Breath":
          dx = dy = 0;
          scale = 0.93 + 0.07 * Math.sin(t * 0.628);
          break;
        case "Rain":
          dx = 0;
          dy = 2 * progress - 1;
          break;
        case "Ripple":
          dx = 0;
          dy = Math.sin(t - 8 * Math.hypot(x / w - 0.5, y / h - 0.5));
          break;
        case "Galaxy":
          dx = Math.cos(u * 1.5);
          dy = v;
          scale = 0.9 + 0.1 * q;
          break;
        case "Bloom":
          dx = dy = 0;
          scale = 0.88 + 0.12 * v;
          break;
        case "Flow":
          dx = Math.sin(t - (y / h) * 5);
          dy = 0;
          break;
      }
      // Let short words travel farther. Taper the underlying drift near a cell edge.
      const reservedWidth = n * (width + Math.abs(angle) * 1.2 * parts.length);
      const reservedHeight =
        n * (1.15 * parts.length + Math.abs(angle) * width);
      const glideRoom = Math.min(0.29, 0.495 - reservedWidth / (2 * cw));
      const liftRoom = Math.min(0.3, 0.495 - reservedHeight / (2 * ch));
      c.save();
      c.translate(
        x + cw * (dx * 0.065 * (1 - Math.abs(slide)) + slide * glideRoom),
        y + ch * (dy * 0.086 * (1 - Math.abs(lift)) + lift * liftRoom),
      );
      c.rotate(angle);
      c.font = font(Math.max(1, n * scale * entrance));
      const accent =
        gentle || s.accent ? (fixed ? Number(i === 0) : emphasis(progress)) : 0;
      c.fillStyle = tint;
      const base = 0.64 + (0.18 * v * s.depth) / 100;
      c.globalAlpha = visibility * alpha * (base + (0.98 - base) * accent);
      parts.forEach((part, j) =>
        c.fillText(
          part,
          0,
          (j - (parts.length - 1) / 2) * n * scale * entrance * 1.1,
          cw * 0.71,
        ),
      );
      c.restore();
    });
    if (lanes) {
      c.globalAlpha = 1;
      return;
    }
    c.globalAlpha = coreVisibility;
    if (stage.mode === "thoughtReframing" && !fixed)
      c.globalAlpha *= 1 - 0.68 * smooth((seconds - 6) / 9);
    c.font = font(size);
    c.fillStyle = ink;
    c.shadowColor = a;
    c.shadowBlur = (size * s.glow) / 180;
    lines.forEach((line, i) =>
      c.fillText(
        line,
        w / 2,
        h / 2 + (i - (lines.length - 1) / 2) * size * 1.25,
        w * 0.86,
      ),
    );
    c.globalAlpha = 1;
    c.shadowBlur = 0;
  };
}
export function Field({
  stage,
  style,
  paused = false,
  live = false,
  crossfade = false,
}: {
  stage: Stage;
  style: Style;
  paused?: boolean;
  live?: boolean;
  crossfade?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    time = useRef(0);
  const lastStage = useRef(stage);
  const lastStyle = useRef(style);
  const outgoing = useRef<{ stage: Stage; style: Style; at: number } | null>(
    null,
  );
  useEffect(() => {
    const canvas = ref.current!,
      mq = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function start() {
      cancelAnimationFrame(frame);
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.max(1, canvas.clientWidth * ratio);
      canvas.height = Math.max(1, canvas.clientHeight * ratio);
      const settings = { ...style, still: style.still || mq.matches };
      const animated = !settings.still && !!style.speed;
      if (
        (live || crossfade) &&
        stage !== lastStage.current &&
        !paused &&
        animated &&
        stage.affirmation !== lastStage.current.affirmation
      ) {
        outgoing.current = {
          stage: lastStage.current,
          style: lastStyle.current,
          at: time.current,
        };
      } else if (!animated || stage !== lastStage.current)
        outgoing.current = null;
      lastStage.current = stage;
      lastStyle.current = style;
      const draw = renderer(canvas, stage, settings, false, live);
      let previous = outgoing.current
        ? renderer(
            canvas,
            outgoing.current.stage,
            outgoing.current.style,
            false,
            live,
          )
        : null;
      function paint() {
        const changed = outgoing.current;
        if (changed && previous) {
          // Give a guided phrase a gentler handoff than a Studio preset switch.
          const age = (time.current - changed.at) / (crossfade ? 2 : 1);
          if (age < 0.24) {
            previous(time.current, 1 - smooth(age / 0.24));
            return;
          }
          if (age < 0.62) {
            draw(time.current, smooth((age - 0.24) / 0.38));
            return;
          }
          previous = null;
          outgoing.current = null;
        }
        draw(time.current);
      }
      let last = performance.now();
      function tick(now: number) {
        if (now - last >= 32) {
          time.current += Math.min(100, now - last) / 1000;
          last = now;
          paint();
        }
        frame = requestAnimationFrame(tick);
      }
      paint();
      if (!paused && animated) frame = requestAnimationFrame(tick);
    }
    const observer = new ResizeObserver(start);
    observer.observe(canvas);
    mq.addEventListener("change", start);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      mq.removeEventListener("change", start);
    };
  }, [stage, style, paused, live, crossfade]);
  return (
    <canvas
      className="w-full h-full block"
      ref={ref}
      role="img"
      aria-label={
        stage.negativeThought ||
        stage.affirmation ||
        stage.words.slice(0, 12).join(", ")
      }
    />
  );
}

export function Preview({
  stage,
  style,
  frozen = false,
}: {
  stage: Stage;
  style: Style;
  frozen?: boolean;
}) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="preview-control">
      <Field stage={stage} style={style} paused={paused || frozen} />
      {!style.still && style.speed > 0 && (
        <button
          className="pause-preview"
          aria-label={paused ? "Resume preview" : "Pause preview"}
          onClick={() => setPaused(!paused)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="mx-auto"
            fill="currentColor"
          >
            <path
              d={paused ? "M4 2L14 8 4 14Z" : "M3 2H6V14H3ZM10 2H13V14H10Z"}
            />
          </svg>
        </button>
      )}
    </div>
  );
}
