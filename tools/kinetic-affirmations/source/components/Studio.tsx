import React, { useState, useRef, useEffect } from "react";
import {
  themes,
  motions,
  defaults,
  download,
  type Style,
  type Stage,
} from "../studio";
import { Field, renderer } from "./Field";
export function Range({ label, value, set, max = 100, min = 0 }) {
  return (
    <label className="range">
      {label}
      <output>{value}</output>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Studio({
  style,
  set,
  stage,
}: {
  style: Style;
  set: (s: Style) => void;
  stage: Stage;
}) {
  const [amount, mutate] = useState(50),
    [locks, lock] = useState<string[]>([]),
    [history, remember] = useState<Style[]>([]);
  const options = {
    theme: Object.keys(themes),
    motion: motions,
    fontFamily: ["serif", "sans", "mono"],
  };
  function vary() {
    if (!amount) return;
    remember([...history.slice(-19), style]);
    const next = { ...style };
    for (const key of Object.keys(style)) {
      if (locks.includes(key) || typeof style[key] === "boolean") continue;
      if (options[key]) {
        const choices = options[key].filter((v) => v !== style[key]);
        if (Math.random() < amount / 100)
          next[key] = choices[Math.floor(Math.random() * choices.length)];
      } else
        next[key] = Math.round(
          style[key] * (1 - amount / 100) + Math.random() * amount,
        );
    }
    set(next);
  }
  return (
    <div className="stack">
      <div className="sample">
        <Field stage={stage} style={style} />
      </div>
      {Object.keys(defaults)
        .filter((k) => typeof style[k] !== "boolean")
        .map((k) => (
          <div className="row" key={k}>
            {options[k] ? (
              <label>
                {k === "fontFamily" ? "Font" : k}{" "}
                <select
                  value={style[k]}
                  onChange={(e) => set({ ...style, [k]: e.target.value })}
                >
                  {options[k].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ) : (
              <Range
                label={k}
                value={style[k]}
                set={(v) => set({ ...style, [k]: v })}
              />
            )}
            <button
              aria-label={"Lock " + k}
              aria-pressed={locks.includes(k)}
              onClick={() =>
                lock(
                  locks.includes(k)
                    ? locks.filter((x) => x !== k)
                    : [...locks, k],
                )
              }
            >
              {locks.includes(k) ? "Locked" : "Lock"}
            </button>
          </div>
        ))}
      <label>
        <input
          type="checkbox"
          checked={style.still}
          onChange={() => set({ ...style, still: !style.still })}
        />{" "}
        Still field
      </label>
      <label>
        <input
          type="checkbox"
          checked={style.accent}
          onChange={() => set({ ...style, accent: !style.accent })}
        />{" "}
        Highlight a word
      </label>
      <Range label="Style Mutate (%)" value={amount} set={mutate} />
      <small>0% preserves the style · 50% varies it · 100% transforms it</small>
      <div className="row">
        <button className="primary" disabled={!amount} onClick={vary}>
          Mutate
        </button>
        <button
          disabled={!history.length}
          onClick={() => {
            set({ ...history.at(-1)!, still: style.still });
            remember(history.slice(0, -1));
          }}
        >
          Undo mutation
        </button>
        <button onClick={() => set({ ...defaults, still: style.still })}>
          Reset style
        </button>
      </div>
    </div>
  );
}
const formats = {
  "Square 1:1": [1080, 1080],
  "Story 9:16": [1080, 1920],
  "Landscape 16:9": [1920, 1080],
  "Portrait 4:5": [1080, 1350],
  Custom: [1200, 900],
};
export function ExportPanel({ stage, style }: { stage: Stage; style: Style }) {
  const [format, choose] = useState(Object.keys(formats)[0]),
    [custom, resize] = useState([1200, 900]),
    [clear, toggle] = useState(false),
    [busy, status] = useState(""),
    [error, fail] = useState("");
  const [w, h] = format === "Custom" ? custom : formats[format];
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function render(kind: string) {
    status("Preparing…");
    fail("");
    const canvas = document.createElement("canvas"),
      ratio = kind === "gif" ? 480 / Math.max(w, h) : 1;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const draw = renderer(
      canvas,
      stage,
      {
        ...style,
        still:
          style.still || matchMedia("(prefers-reduced-motion: reduce)").matches,
      },
      clear && kind === "png",
    );
    draw(0);
    try {
      if (kind === "png") {
        canvas.toBlob((blob) => blob && download(blob, "field.png"));
        return;
      }
      if (kind === "gif") {
        const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
        const gif = GIFEncoder(),
          ctx = canvas.getContext("2d")!;
        const palette = quantize(
          ctx.getImageData(0, 0, canvas.width, canvas.height).data,
          128,
        );
        for (let i = 0; i < 40 && active.current; i++) {
          draw(i / 10);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          gif.writeFrame(
            applyPalette(data, palette),
            canvas.width,
            canvas.height,
            { palette, delay: 100 },
          );
          status("Frame " + (i + 1) + " / 40");
          await new Promise((r) => setTimeout(r, 0));
        }
        if (active.current) {
          gif.finish();
          download(new Blob([gif.bytes()], { type: "image/gif" }), "field.gif");
        }
        return;
      }
      const stream = canvas.captureStream(24);
      try {
        const mime = "video/" + kind,
          rec = new MediaRecorder(stream, { mimeType: mime }),
          chunks: Blob[] = [];
        rec.ondataavailable = (e) => chunks.push(e.data);
        const done = new Promise<void>((resolve, reject) => {
          rec.onstop = () => resolve();
          rec.onerror = reject;
        });
        rec.start();
        const start = performance.now();
        const timer = setInterval(() => {
          const t = (performance.now() - start) / 1000;
          draw(t);
          status("Recording " + Math.ceil(t) + " / 6 s");
          if (!active.current || t >= 6) {
            clearInterval(timer);
            if (rec.state === "recording") rec.stop();
          }
        }, 42);
        try {
          await done;
        } finally {
          clearInterval(timer);
        }
        if (active.current && chunks.length)
          download(new Blob(chunks, { type: mime }), "field." + kind);
      } finally {
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch {
      fail("Export failed. Try a smaller size or PNG.");
    } finally {
      status("");
    }
  }
  return (
    <fieldset disabled={!!busy} className="stack">
      <label>
        Canvas{" "}
        <select value={format} onChange={(e) => choose(e.target.value)}>
          {Object.keys(formats).map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      {format === "Custom" &&
        ["Width", "Height"].map((label, i) => (
          <Range
            key={label}
            label={label}
            min={320}
            max={1920}
            value={custom[i]}
            set={(v) =>
              resize(custom.map((n, j) => (i === j ? v - (v % 2) : n)))
            }
          />
        ))}
      <div
        className="proof"
        style={{
          aspectRatio: w + "/" + h,
          width: "min(100%, " + (40 * w) / h + "vh)",
        }}
      >
        <Field stage={stage} style={style} />
      </div>
      <small>
        {w} × {h} · Silent video runs for 6 seconds. GIF runs for 4 seconds at
        480 px on the long side. Keep this tab visible.
      </small>
      <label>
        <input
          type="checkbox"
          checked={clear}
          onChange={() => toggle(!clear)}
        />{" "}
        Transparent background for PNG
      </label>
      <div className="row">
        {[
          "png",
          "gif",
          ...["webm", "mp4"].filter((x) =>
            window.MediaRecorder?.isTypeSupported("video/" + x),
          ),
        ].map((k) => (
          <button key={k} onClick={() => render(k)}>
            {k.toUpperCase()}
          </button>
        ))}
        <button onClick={() => window.print()}>Print card</button>
        <button
          onClick={() =>
            download(new Blob([stage.words.join("\n")]), "words.txt")
          }
        >
          Words
        </button>
      </div>
      <p role="status">{busy || error}</p>
    </fieldset>
  );
}
