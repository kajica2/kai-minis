import { arrivals, cycleSeconds, loopOpacity, timingFor } from "../wordMotion";
import React, { useState, useRef, useEffect } from "react";
import {
  themes,
  motions,
  defaults,
  download,
  type Style,
  type Stage,
} from "../studio";
import { Preview, renderer } from "./Field";
export function Range({ label, value, set, max = 100, min = 0, step = 1 }) {
  return (
    <label className="range">
      {label}
      <output>{value}</output>
      <input
        aria-label={label}
        type="range"
        step={step}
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
  const laneMode = ["mindfulObservation", "wordStorm"].includes(stage.mode);
  const options = {
    transition: arrivals,
    theme: Object.keys(themes),
    motion: motions,
    fontFamily: ["serif", "sans", "mono"],
  };
  function vary() {
    if (!amount) return;
    remember([...history.slice(-19), style]);
    const next = { ...style };
    for (const key of Object.keys(style)) {
      if (
        (laneMode &&
          !["theme", "fontFamily", "color", "transition"].includes(key)) ||
        ["hold", "fade"].includes(key) ||
        locks.includes(key) ||
        typeof style[key] === "boolean"
      )
        continue;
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
        <Preview stage={stage} style={style} />
      </div>
      <div className="timing stack">
        <div className="top">
          <strong>Word transitions</strong>
          <button
            aria-label="Lock transition"
            aria-pressed={locks.includes("transition")}
            onClick={() =>
              lock(
                locks.includes("transition")
                  ? locks.filter((v) => v !== "transition")
                  : [...locks, "transition"],
              )
            }
          >
            {locks.includes("transition") ? "Locked" : "Lock"}
          </button>
        </div>
        <div className="row">
          {arrivals.map((name) => (
            <button
              key={name}
              aria-pressed={style.transition === name}
              onClick={() => set({ ...style, transition: name })}
            >
              {name}
            </button>
          ))}
        </div>
        <Range
          label="Hold (seconds)"
          min={2}
          max={12}
          value={style.hold}
          set={(hold) => set({ ...style, hold })}
        />
        <Range
          label="Fade in and out (seconds each)"
          min={0.5}
          max={3}
          step={0.25}
          value={style.fade}
          set={(fade) => set({ ...style, fade })}
        />
        {!style.speed && (
          <button onClick={() => set({ ...style, speed: defaults.speed })}>
            Speed is zero · Restore motion
          </button>
        )}
        <small>
          {stage.mode === "subliminalField"
            ? "Gentle mode doubles the hold and lengthens both fades."
            : stage.mode === "mindfulObservation"
              ? "Observation extends the hold for a longer drift."
              : "Hold sets the time between fades."}{" "}
          Style Mutate preserves your timing.
        </small>
      </div>
      {Object.keys(defaults)
        .filter(
          (k) =>
            typeof style[k] !== "boolean" &&
            !["hold", "fade", "transition"].includes(k) &&
            (!laneMode || ["theme", "fontFamily", "color"].includes(k)),
        )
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
    [full, setFull] = useState(false),
    [loop, setLoop] = useState(true),
    [clear, toggle] = useState(false),
    [busy, status] = useState(""),
    [error, fail] = useState("");
  const [w, h] = format === "Custom" ? custom : formats[format];
  const cycle =
    Math.round(cycleSeconds(timingFor(stage.mode, style)) * 10) / 10;
  const gifSeconds = full ? cycle : 4,
    videoSeconds = full ? cycle : 6;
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
    const still =
      style.still ||
      !style.speed ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = renderer(
      canvas,
      stage,
      { ...style, still },
      clear && kind === "png",
    );
    function clip(t: number, end: number) {
      draw(t, loop && !still ? loopOpacity(t, end) : 1, 1);
    }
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
        const frames = Math.round(gifSeconds * 10);
        for (let i = 0; i < frames && active.current; i++) {
          clip(i / 10, (frames - 1) / 10);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          gif.writeFrame(
            applyPalette(data, palette),
            canvas.width,
            canvas.height,
            { palette, delay: 100 },
          );
          status("Frame " + (i + 1) + " / " + frames);
          await new Promise((r) => setTimeout(r, 0));
        }
        if (active.current) {
          gif.finish();
          download(new Blob([gif.bytes()], { type: "image/gif" }), "field.gif");
        }
        return;
      }
      clip(0, videoSeconds);
      const stream = canvas.captureStream(24);
      try {
        // Chromium's default VP8 encoder can drop the end of a busy clip.
        const mime = "video/" + kind,
          mimeType =
            kind === "webm" &&
            MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
              ? "video/webm;codecs=vp9"
              : mime,
          rec = new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 4500000,
          }),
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
          clip(t, videoSeconds - 0.1);
          status(
            "Recording " +
              Math.min(videoSeconds, Math.ceil(t)) +
              " / " +
              videoSeconds +
              " s",
          );
          if (!active.current || t >= videoSeconds) {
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
        <Preview stage={stage} style={style} frozen={!!busy} />
      </div>
      <small>
        {w} × {h} · Silent video runs for {videoSeconds} seconds. GIF runs for{" "}
        {gifSeconds} seconds at 480 px on the long side. Keep this tab visible.
      </small>
      <label>
        <input
          type="checkbox"
          checked={full}
          onChange={(e) => setFull(e.target.checked)}
        />{" "}
        Use one word cycle ({cycle} s)
      </label>
      <label>
        <input
          type="checkbox"
          checked={loop}
          onChange={(e) => setLoop(e.target.checked)}
        />{" "}
        Smooth loop · fade surrounding words at both ends
      </label>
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
