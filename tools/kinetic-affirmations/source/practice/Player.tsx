import React, { useEffect, useRef, useState } from "react";
import { Field } from "../components/Field";
import { useStageClock } from "../hooks/useStageClock";
import type { Phase } from "./sequence";

type Props = {
  title: string;
  locale: string;
  phases: Phase[];
  manual: boolean;
  still: boolean;
  reduced: boolean;
  quiet: boolean;
  rehearsing: boolean;
  onComplete: () => void;
  onChange: () => void;
  onQuiet: () => void;
  onExit: () => void;
};
export function Player({
  title,
  locale,
  phases,
  manual,
  still,
  reduced,
  quiet,
  rehearsing,
  onComplete,
  onChange,
  onQuiet,
  onExit,
}: Props) {
  const [{ index, revision }, position] = useState({ index: 0, revision: 0 });
  const [paused, pause] = useState(false);
  const [pace, setPace] = useState(manual);
  const [frozen, freeze] = useState(still);
  const [plain, read] = useState(false);
  const { stage, style, name } = phases[index];
  const { remaining, expired } = useStageClock(
    revision,
    stage.duration * 60,
    !paused && !pace,
  );
  const last = index === phases.length - 1;
  const lock = useRef(-Infinity);
  const done = useRef(false);
  function move(delta: number) {
    if (done.current) return;
    if (index + delta < 0) {
      onChange();
      return;
    }
    if (last && delta === 1) {
      done.current = true;
      onComplete();
      return;
    }
    position({ index: index + delta, revision: revision + 1 });
    pause(false);
  }
  function navigate(delta: number) {
    const now = performance.now();
    if (now - lock.current < 300) return;
    lock.current = now;
    move(delta);
  }
  useEffect(() => {
    if (expired && !paused && !pace) move(1);
  }, [expired, paused, pace]);
  useEffect(() => {
    function visibility() {
      if (document.hidden) pause(true);
    }
    function keys(e: KeyboardEvent) {
      if (
        e.code === "Space" &&
        !e.repeat &&
        !(e.target as HTMLElement).closest("button,select,input,textarea")
      ) {
        e.preventDefault();
        pause((v) => !v);
      }
    }
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  const line = stage.affirmation || "";
  const status = pace
    ? "Your pace"
    : Math.floor(remaining / 60) +
      ":" +
      String(remaining % 60).padStart(2, "0");
  return (
    <div className="gp-player">
      <div className="gp-transport">
        <button onClick={onExit}>Exit &amp; clear</button>
        <span className="gp-title">{title}</span>
        <time>{status}</time>
      </div>
      <div className="gp-steps" aria-hidden="true">
        {phases.map((p, i) => (
          <i
            key={i}
            className={i <= index ? "reached" : ""}
            style={{ flex: p.stage.duration }}
          />
        ))}
      </div>
      <div className="gp-phase" aria-live="polite" aria-atomic="true">
        {!quiet && (
          <span>
            {index + 1} / {phases.length}　
          </span>
        )}
        <span lang={locale}>
          {name}
          <span className="sr-only normal-case">. {line}</span>
        </span>
      </div>
      <section className="gp-scene" lang={locale} aria-hidden="true">
        {plain ? (
          <div className="gp-readable">{line}</div>
        ) : (
          <Field
            crossfade
            stage={stage}
            style={frozen ? { ...style, still: true } : style}
            paused={paused}
          />
        )}
      </section>
      <div className="gp-player-foot">
        <div className="row">
          {!quiet && (
            <button onClick={() => navigate(-1)}>
              {index ? "Back" : rehearsing ? "Edit plan" : "Change practice"}
            </button>
          )}
          <button onClick={() => pause(!paused)}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button className="primary" onClick={() => navigate(1)}>
            {last ? (quiet ? "Finish" : "Complete practice") : "Next step →"}
          </button>
        </div>
        {!quiet && (
          <div className="row gp-more">
            <button aria-pressed={pace} onClick={() => setPace(!pace)}>
              Self-paced
            </button>
            <button
              aria-pressed={reduced || frozen || style.still}
              disabled={reduced || style.still || plain}
              onClick={() => freeze(!frozen)}
            >
              Still
            </button>
            <button aria-pressed={plain} onClick={() => read(!plain)}>
              Text only
            </button>
            <button onClick={onQuiet}>Quiet minute</button>
          </div>
        )}
      </div>
    </div>
  );
}
