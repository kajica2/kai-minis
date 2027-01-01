import React, { useEffect, useRef } from "react";
import { themes, type Style, type Stage } from "../studio";

// Layout is computed once per size/style. All movement stays inside padded cells.
export function renderer(
  canvas: HTMLCanvasElement,
  stage: Stage,
  s: Style,
  transparent = false,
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
  const phrase = stage.affirmation || "",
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
  const band = (h - lines.length * size * 1.25) / 2 - h * 0.055;
  const words = [...new Set(stage.words)],
    cols = Math.max(1, Math.floor(Math.sqrt(w / h) * 5)),
    rows = Math.max(1, Math.floor(band / (h * 0.085)));
  const cw = w / cols,
    ch = band / rows,
    total = cols * rows * 2;
  const count =
    s.motion === "Minimal" || band < h * 0.06
      ? 0
      : Math.min(
          total,
          Math.ceil(words.length * 2.2),
          Math.ceil((total * s.density) / 100),
        );
  const cells = Array.from({ length: count }, (_, i) => {
    const j = Math.floor(((i + 0.5) * total) / count),
      row = Math.floor(j / cols),
      x = ((j % cols) + 0.5) * cw,
      y = ((row % rows) + 0.5) * ch + (row >= rows ? h - band : 0);
    const text = words[i % words.length],
      p = i * 2.39996;
    c.font = font(100);
    const angle = Math.sin(p) * s.rotation * 0.004;
    const width = c.measureText(text).width / 100;
    const n = Math.min(
      (cw * 0.72) / (width + Math.abs(angle) * 1.2),
      (ch * 0.64) / (1.3 + Math.abs(angle) * width),
      size * (0.45 + (0.18 * Math.cos(p) * s.depth) / 100),
    );
    return { x, y, text, p, n, angle };
  });
  return (seconds: number) => {
    const t = s.still ? 0 : ((seconds * s.speed) / 50) * (gentle ? 0.32 : 1);
    c.clearRect(0, 0, w, h);
    if (!transparent) {
      c.fillStyle = gradient;
      c.fillRect(0, 0, w, h);
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (s.motion === "Constellation") {
      c.strokeStyle = a;
      c.globalAlpha = 0.15;
      c.beginPath();
      cells.forEach(({ x, y }, i) => {
        if (!i || (y > h / 2 && cells[i - 1].y < h / 2)) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
      c.stroke();
      c.globalAlpha = 1;
    }
    cells.forEach(({ x, y, text, p, n, angle }, i) => {
      const u = t * 0.6 + p,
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
          scale = 0.9 + 0.1 * Math.sin(t * 0.628);
          break;
        case "Rain":
          dx = 0;
          dy = (u % 2) - 1;
          break;
        case "Ripple":
          dx = 0;
          dy = Math.sin(t - 8 * Math.hypot(x / w - 0.5, y / h - 0.5));
          break;
        case "Galaxy":
          dx = Math.cos(u * 1.5);
          dy = v;
          scale = 0.82 + 0.18 * q;
          break;
        case "Bloom":
          dx = dy = 0;
          scale = 0.78 + 0.22 * v;
          break;
        case "Flow":
          dx = Math.sin(t - (y / h) * 5);
          dy = 0;
          break;
      }
      c.save();
      c.translate(x + dx * cw * 0.11, y + dy * ch * 0.13);
      c.rotate(angle);
      c.font = font(Math.max(1, n * scale));
      c.fillStyle = (i * 37) % 100 < s.color ? (i % 2 ? a : b) : ink;
      c.globalAlpha =
        (0.48 + (0.22 * v * s.depth) / 100) *
        (s.motion === "Rain" ? 1 - Math.abs(dy) ** 4 : 1);
      if ((gentle || s.accent) && i === Math.floor(t / 4) % count)
        c.globalAlpha = 0.95;
      c.fillText(text, 0, 0, cw * 0.72);
      c.restore();
    });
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
    c.shadowBlur = 0;
  };
}
export function Field({
  stage,
  style,
  paused = false,
}: {
  stage: Stage;
  style: Style;
  paused?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    time = useRef(0);
  useEffect(() => {
    const canvas = ref.current!,
      mq = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function start() {
      cancelAnimationFrame(frame);
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.max(1, canvas.clientWidth * ratio);
      canvas.height = Math.max(1, canvas.clientHeight * ratio);
      const draw = renderer(canvas, stage, style);
      let last = performance.now();
      function tick(now: number) {
        if (now - last >= 32) {
          time.current += Math.min(100, now - last) / 1000;
          last = now;
          draw(time.current);
        }
        frame = requestAnimationFrame(tick);
      }
      draw(time.current);
      if (!paused && !style.still && !mq.matches && style.speed)
        frame = requestAnimationFrame(tick);
    }
    const observer = new ResizeObserver(start);
    observer.observe(canvas);
    mq.addEventListener("change", start);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      mq.removeEventListener("change", start);
    };
  }, [stage, style, paused]);
  return (
    <canvas
      className="w-full h-full block"
      ref={ref}
      role="img"
      aria-label={stage.affirmation}
    />
  );
}
