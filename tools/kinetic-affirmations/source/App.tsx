import React, { useCallback, useEffect, useRef, useState } from "react";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { Field } from "./components/Field";
import { Studio, ExportPanel } from "./components/Studio";
import { Mixer, silent, useSound, unlock } from "./components/Mixer";
import { BreathingPacemaker } from "./components/BreathingPacemaker";
import { ThoughtReframing } from "./components/modes/ThoughtReframing";
import { MindfulObservation } from "./components/modes/MindfulObservation";
import { WordStorm } from "./components/modes/WordStorm";
import { TextFocus } from "./components/modes/TextFocus";
import { MindfulJournaling } from "./components/modes/MindfulJournaling";
import {
  LOCAL_STORAGE_KEY,
  LOCAL_STORAGE_SETTINGS_KEY,
  PRESETS,
  WORD_LIST,
} from "./constants";
import {
  MODES_INFO,
  defaults,
  read,
  save,
  preset,
  type Stage,
  type Style,
} from "./studio";
import type { SessionSettings } from "./types";

const sample = preset();
function initialStyle() {
  let legacy;
  try {
    legacy = JSON.parse(
      localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY) || "null",
    );
  } catch {}
  return read<Style>("style", {
    ...defaults,
    fontFamily: legacy?.fontFamily || "serif",
    accent: !!legacy?.visualSubliminal,
  });
}
function Dialog({ close, children }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="shell"
      aria-label="Studio settings"
      onCancel={close}
    >
      <div className="stack">{children}</div>
    </dialog>
  );
}
function Words({ stage, apply }) {
  const [text, edit] = useState(stage.words.join(", ")),
    [phrase, write] = useState(stage.affirmation || "");
  const words = text
    .split(/[,\n]/)
    .map((x) => x.trim().slice(0, 500))
    .filter(Boolean)
    .slice(0, 500);
  return (
    <div className="stack">
      {stage.affirmation && (
        <label>
          Central phrase
          <input
            maxLength={300}
            value={phrase}
            onChange={(e) => write(e.target.value)}
          />
        </label>
      )}
      <label>
        Words separated by commas
        <textarea
          rows={6}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <button onClick={() => edit(WORD_LIST.join(", "))}>Reset words</button>
      <button
        className="primary"
        disabled={!words.length || (!!stage.affirmation && !phrase.trim())}
        onClick={() => {
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(words));
          } catch {
            alert("Words available for this session only.");
          }
          apply({ ...stage, words, affirmation: phrase.trim() });
        }}
      >
        Save list locally & apply
      </button>
    </div>
  );
}
export default function App() {
  const [steps, change] = useState<Stage[]>([]),
    [queue, queueSet] = useState<Stage[]>([]),
    [index, jump] = useState(0),
    [revision, restart] = useState(0);
  const [state, go] = useState<"home" | "intro" | "play" | "done">("home");
  const [paused, pause] = useState(false),
    [muted, mute] = useState(false),
    [mix, mixSet] = useState(silent);
  const [idle, setIdle] = useState(false);
  const [panel, open] = useState(""),
    [hidden, hide] = useState(false),
    [style, setStyle] = useState(initialStyle);
  const [recent, remember] = useState(() => read<number[]>("recent", [])),
    [favorites, favorite] = useState(() => read<Stage[]>("favorites", []));
  const [elapsed, tick] = useState(0),
    clock = useRef(0);
  const stage = queue[index] || sample,
    mode = stage.mode,
    field = ["kineticField", "subliminalField"].includes(mode),
    journal = mode === "mindfulJournaling";
  const remaining = Math.max(0, Math.ceil(stage.duration * 60 - elapsed)),
    expired = !!stage.duration && !remaining;
  const frozen = paused || !!panel || expired;
  const currentFavorite = favorites.some(
    (f) => f.affirmation === stage.affirmation,
  );
  const playing = state === "play";
  useSound(mix, stage, playing && !frozen && !muted);
  function reset(i: number) {
    clock.current = 0;
    tick(0);
    jump(i);
    restart((x) => x + 1);
    pause(false);
    hide(false);
    open("");
  }
  function run(items: Stage[], quick = false, intro = false) {
    if (!items.length) return;
    if (!quick && (mix.tone || mix.noise !== "Off")) unlock();
    const n = PRESETS.findIndex((p) => p.affirmation === items[0].affirmation);
    if (n >= 0) {
      const next = [n, ...recent.filter((i) => i !== n)].slice(0, 4);
      remember(next);
      save("recent", next);
    }
    queueSet(items);
    reset(0);
    mute(quick);
    go(intro ? "intro" : "play");
  }
  const begin = useCallback(() => go("play"), []);
  function safe() {
    return (
      !journal ||
      !document
        .querySelector<HTMLTextAreaElement>('[aria-label="Journal draft"]')
        ?.value.trim() ||
      confirm("Leave the journal and discard the open draft?")
    );
  }
  function exit() {
    if (!safe()) return;
    reset(0);
    queueSet([]);
    go("home");
    mixSet(silent);
    if (document.fullscreenElement) document.exitFullscreen();
  }
  function advance() {
    if (!safe()) return;
    if (index + 1 < queue.length) reset(index + 1);
    else {
      go("done");
      open("");
    }
  }
  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else
      document.documentElement
        .requestFullscreen?.()
        .catch(() => alert("Fullscreen unavailable."));
  }
  useEffect(() => {
    if (!playing || frozen) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      clock.current += (now - last) / 1000;
      last = now;
      tick(Math.floor(clock.current));
    }, 250);
    return () => clearInterval(timer);
  }, [playing, frozen, revision]);
  useEffect(() => {
    if (expired && playing && !journal) advance();
  }, [expired, playing, journal]);
  useEffect(() => {
    setIdle(false);
    if (!playing || frozen || hidden || journal || mode === "textFocus") return;
    let timeout: number;
    function wake() {
      setIdle(false);
      clearTimeout(timeout);
      timeout = window.setTimeout(() => setIdle(true), 4500);
    }
    const events = ["pointermove", "pointerdown", "keydown", "focusin"];
    events.forEach((name) => window.addEventListener(name, wake));
    wake();
    return () => {
      clearTimeout(timeout);
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, [playing, frozen, hidden, journal, mode, revision]);
  useEffect(() => {
    if (expired && journal) hide(false);
  }, [expired, journal]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !playing ||
        panel ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement).closest("input,textarea,select")
      )
        return;
      if (e.code === "Space" && !(e.target as HTMLElement).closest("button")) {
        e.preventDefault();
        pause((v) => !v);
      }
      if (e.key === "m") mute((v) => !v);
      if (e.key === "h") hide((v) => !v);
      if (e.key === "f") full();
      if (e.key === "Escape" && !document.fullscreenElement) exit();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const settings: SessionSettings = {
    fontFamily: style.fontFamily as SessionSettings["fontFamily"],
    ambient: "none",
    binaural: "none",
    subliminal: false,
    visualSubliminal: style.accent,
  };
  const props = {
    ...stage,
    paused: frozen,
    sessionSettings: settings,
    animationSpeed: 0.25 + style.speed / 60,
    onComplete: advance,
  };
  function content() {
    switch (mode) {
      case "mindfulJournaling":
        return <MindfulJournaling {...props} />;
      case "mindfulObservation":
        return <MindfulObservation {...props} />;
      case "wordStorm":
        return <WordStorm {...props} />;
      case "thoughtReframing":
        return (
          <ThoughtReframing
            {...props}
            negativeThought={stage.negativeThought!}
          />
        );
      case "textFocus":
        return <TextFocus {...props} text={stage.text!} wpm={stage.wpm!} />;
      case "somaticBreathing":
        return (
          <div className="breath">
            <div className="pacer">
              {elapsed % 10 < 4 ? "Inhale" : "Exhale"}
            </div>
            <small>Follow at your own pace or stop anytime.</small>
          </div>
        );
      default:
        return <Field stage={stage} style={style} paused={frozen} />;
    }
  }
  function replace(s: Stage) {
    queueSet(queue.map((item, i) => (i === index ? s : item)));
    open("");
  }
  function cycle(dir: number) {
    const n = PRESETS.findIndex((p) => p.affirmation === stage.affirmation);
    replace(
      preset(
        (Math.max(n, 0) + dir + PRESETS.length) % PRESETS.length,
        stage.duration,
        mode,
      ),
    );
  }
  const tabs =
    state === "home"
      ? ["Style", "Export"]
      : field
        ? ["Style", "Words", "Audio", "Export"]
        : mode === "wordStorm"
          ? ["Words", "Audio"]
          : ["Audio"];
  const preview =
    state === "home"
      ? steps.find(
          (s) => s.mode === "kineticField" || s.mode === "subliminalField",
        ) || sample
      : stage;
  return (
    <main className="relative w-full h-[100dvh] overflow-hidden">
      {state === "home" && (
        <WelcomeScreen
          onStart={run}
          steps={steps}
          change={change}
          style={style}
          setStyle={setStyle}
          open={() => open("Style")}
          favorites={favorites}
          recent={recent}
        />
      )}
      {state === "intro" && (
        <>
          <BreathingPacemaker onComplete={begin} />
          <button className="absolute top-4 right-4 z-50" onClick={exit}>
            Exit session
          </button>
        </>
      )}
      {state === "done" && (
        <div className="shell breath">
          <h1>Session complete</h1>
          <div className="row">
            <button onClick={() => run(queue, muted)}>Play again</button>
            <button onClick={exit}>Main menu</button>
          </div>
        </div>
      )}
      {playing && (
        <>
          <div
            key={revision}
            className={
              "scene " + (frozen ? "paused " : "") + (journal ? "journal" : "")
            }
          >
            {content()}
          </div>
          {hidden ? (
            <button className="reveal" onClick={() => hide(false)}>
              Show controls
            </button>
          ) : (
            <div className={"shell transport " + (idle ? "idle" : "")}>
              <div className="bar top">
                <button onClick={exit}>Exit</button>
                <span>
                  {queue.length > 1
                    ? index + 1 + " / " + queue.length + " · "
                    : ""}
                  {MODES_INFO[mode].title}
                </span>
                <time>
                  {stage.duration
                    ? Math.floor(remaining / 60) +
                      ":" +
                      String(remaining % 60).padStart(2, "0")
                    : "∞"}
                </time>
                {document.fullscreenEnabled && (
                  <button aria-label="Fullscreen" onClick={full}>
                    ⛶
                  </button>
                )}
                <button onClick={() => hide(true)}>Hide</button>
              </div>
              <div className="dock row">
                {expired && journal ? (
                  <span>Time’s up · Save before leaving</span>
                ) : (
                  <>
                    {field && (
                      <button
                        aria-label="Previous affirmation"
                        onClick={() => cycle(-1)}
                      >
                        ‹
                      </button>
                    )}
                    <button className="primary" onClick={() => pause(!paused)}>
                      {paused ? "Resume" : "Pause"}
                    </button>
                    {field && (
                      <>
                        <button
                          aria-label="Next affirmation"
                          onClick={() => cycle(1)}
                        >
                          ›
                        </button>
                        <button
                          aria-label="Favorite affirmation"
                          aria-pressed={currentFavorite}
                          onClick={() => {
                            const list = currentFavorite
                              ? favorites.filter(
                                  (f) => f.affirmation !== stage.affirmation,
                                )
                              : [stage, ...favorites];
                            if (save("favorites", list)) favorite(list);
                          }}
                        >
                          {currentFavorite ? "♥" : "♡"}
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => {
                        if (safe()) reset(index);
                      }}
                    >
                      Restart
                    </button>
                    <button
                      onClick={() => {
                        unlock();
                        mute(!muted);
                      }}
                    >
                      {muted ? "Unmute" : "Mute"}
                    </button>
                    <button onClick={() => open(tabs[0])}>Settings</button>
                  </>
                )}
                <button onClick={advance}>
                  {index + 1 < queue.length ? "Next stage" : "Finish"}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {panel && (
        <Dialog close={() => open("")}>
          <div className="top">
            <h2>{panel}</h2>
            <button className="primary" onClick={() => open("")}>
              Done
            </button>
          </div>
          <div className="row">
            {tabs.map((tab) => (
              <button
                key={tab}
                aria-pressed={panel === tab}
                onClick={() => open(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          {panel === "Style" && (
            <>
              <Studio style={style} stage={preview} set={setStyle} />
              <button
                onClick={() => {
                  if (save("style", style)) open("");
                }}
              >
                Save as default field style
              </button>
            </>
          )}
          {panel === "Audio" && (
            <Mixer
              mix={mix}
              set={(m) => {
                unlock();
                mute(false);
                mixSet(m);
              }}
            />
          )}
          {panel === "Words" && <Words stage={stage} apply={replace} />}
          {panel === "Export" && <ExportPanel style={style} stage={preview} />}
          <small>
            Space pauses · M mutes · H hides controls · F toggles fullscreen
          </small>
        </Dialog>
      )}
    </main>
  );
}
