import Guide from "../practice/Guide";
import React, { useState } from "react";
import {
  defaults,
  preset,
  save,
  read,
  validate,
  download,
  type Profile,
  type Stage,
  type Style,
} from "../studio";
import type { SessionMode } from "../types";
import { PRESETS } from "../constants";
import { MODES_INFO } from "../studio";

const modes = Object.keys(MODES_INFO) as SessionMode[];
const descriptions = [
  "Surround one phrase with drifting words.",
  "Rest your attention on a slowly changing field.",
  "View a thought alongside new perspectives.",
  "Watch words pass like clouds.",
  "Follow a gentle breathing rhythm at your own pace.",
  "Spark ideas with fast-moving typography.",
  "Read your own text in paced lines.",
  "Write privately in this browser.",
];
const colors = [
  "#99f2d4",
  "#c3afff",
  "#ffc798",
  "#9acbff",
  "#9cdfe8",
  "#ffacaa",
  "#eed493",
  "#dbb6ff",
];
function Mark({ index: i }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 60"
      width="88"
      height="54"
      fill="none"
      stroke={colors[i]}
    >
      {Array.from({ length: 12 }, (_, j) => (
        <g key={j} opacity={0.26 + j * 0.065}>
          {i === 0 || i === 4 ? (
            <ellipse
              cx="50"
              cy="30"
              rx={i ? 4 + j * 2 : 29}
              ry={i ? 4 + j * 2 : 11}
              transform={"rotate(" + j * 15 + " 50 30)"}
            />
          ) : i === 5 ? (
            <path
              d="M50 5 L54 27 L46 33"
              transform={"rotate(" + j * 30 + " 50 30)"}
            />
          ) : i === 6 ? (
            <path d={"M20 " + (8 + 4 * j) + "h" + (j % 3 ? 60 : 38)} />
          ) : (
            <path
              d={
                "M8 " +
                (30 + Math.sin(i) * j * 2) +
                " Q30 " +
                (i === 2 ? j * 5 : 5 + j * 2) +
                " 50 30 T92 " +
                (i === 7 ? 7 + j * 4 : 48 - j * 3)
              }
            />
          )}
        </g>
      ))}
    </svg>
  );
}
export function Home({
  pick,
  run,
  steps,
  change,
  style,
  setStyle,
  open,
  favorites,
  recent,
}: {
  pick: (m: SessionMode) => void;
  run: (s: Stage[], quick?: boolean) => void;
  steps: Stage[];
  change: (s: Stage[]) => void;
  style: Style;
  setStyle: (s: Style) => void;
  open: () => void;
  favorites: Stage[];
  recent: number[];
}) {
  const [profiles, store] = useState(() => read<Profile[]>("profiles", [])),
    [quiet, toggle] = useState(() => read("quiet", false));
  const [library, show] = useState(steps.length > 0);
  function persist(arr: Profile[]) {
    if (save("profiles", arr)) store(arr);
  }
  function load(p: Profile) {
    if (steps.length && !confirm("Replace the current sequence?")) return;
    change(p.steps);
    setStyle({ ...defaults, ...p.style });
    show(true);
  }
  function move(i: number, j: number) {
    const next = steps.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    change(next);
  }
  const [guide, showGuide] = useState<"guide" | "quiet" | null>(null);
  const guideTrigger = React.useRef<HTMLButtonElement>(null);
  const quietTrigger = React.useRef<HTMLButtonElement>(null);
  const libraryView = library;
  if (guide)
    return (
      <Guide
        defaultStill={style.still || !style.speed}
        quiet={guide === "quiet"}
        onExit={() => {
          const trigger = guide === "quiet" ? quietTrigger : guideTrigger;
          showGuide(null);
          requestAnimationFrame(() => trigger.current?.focus());
        }}
      />
    );
  return (
    <div className="home stack">
      <div className="top">
        <a href="../../">← KAI Minis</a>
        <div className="row">
          <button onClick={open}>Style studio</button>
          <button onClick={() => show(!library)} aria-expanded={libraryView}>
            Library ({profiles.length + favorites.length})
          </button>
        </div>
      </div>
      {!libraryView && (
        <header className={"hero " + (quiet ? "quiet" : "")}>
          <div className="halo" aria-hidden="true">
            {Array.from({ length: 38 }, (_, i) => (
              <i
                key={i}
                style={{
                  transform:
                    "rotate(" +
                    i * 4.73 +
                    "deg) scaleY(" +
                    (0.32 + 0.38 * Math.sin(i * 0.063)) +
                    ")",
                }}
              />
            ))}
            <em>Breathe</em>
          </div>
          <div className="intro">
            <small>KAI / REFLECTION STUDIO</small>
            <h1>
              Kinetic
              <br />
              <em>Affirmations</em>
            </h1>
            <p>Words in motion. Space to reflect.</p>
            <div className="hero-paths">
              <button
                ref={guideTrigger}
                className="primary"
                onClick={() => showGuide("guide")}
              >
                Guided practice →
              </button>
              <button
                className="gp-quick"
                aria-label="Start 3 minutes"
                onClick={() => run([preset()], true)}
              >
                ▶　Start 3 minutes
              </button>
            </div>
            <div className="row hero-extras">
              <button
                ref={quietTrigger}
                className="plain"
                onClick={() => showGuide("quiet")}
              >
                Quiet minute
              </button>
              <button className="plain" onClick={() => pick("kineticField")}>
                Customize →
              </button>
              <small>Sound off</small>
            </div>
          </div>
          <button
            className="motion"
            onClick={() => {
              save("quiet", !quiet);
              toggle(!quiet);
            }}
          >
            {quiet ? "Play preview" : "Pause preview"}
          </button>
        </header>
      )}
      {libraryView && (
        <section className="box stack">
          <div className="top">
            <h2>Session builder</h2>
            <button onClick={() => show(false)}>Close builder</button>
          </div>
          {!!steps.length && (
            <button
              onClick={() => {
                if (confirm("Clear all stages in this draft?")) change([]);
              }}
            >
              Clear draft
            </button>
          )}
          <p>
            Choose a mode below, then select Add stage. Continuous stages wait
            for you to advance.
          </p>
          {!steps.length && (
            <div className="row">
              <button
                onClick={() =>
                  change([
                    preset(2, 2, "somaticBreathing"),
                    preset(0, 3, "subliminalField"),
                    preset(0, 3),
                    preset(2, 1, "mindfulObservation"),
                    preset(2, 1, "mindfulJournaling"),
                  ])
                }
              >
                Morning clarity · 10 min
              </button>
              <button
                onClick={() =>
                  change([
                    preset(1, 1, "wordStorm"),
                    preset(1, 3),
                    preset(1, 2, "mindfulJournaling"),
                  ])
                }
              >
                Creative warm-up · 6 min
              </button>
            </div>
          )}
          {steps.map((s, i) => (
            <div
              className="row stage"
              key={i}
              draggable
              onDragStart={(e) =>
                e.dataTransfer.setData("text/plain", String(i))
              }
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const n = Number(e.dataTransfer.getData("text/plain"));
                if (Number.isInteger(n) && steps[n]) move(n, i);
              }}
            >
              <span>
                {i + 1}. {MODES_INFO[s.mode].title} ·{" "}
                {s.duration ? s.duration + " min" : "∞"}
              </span>
              <button
                aria-label="Move up"
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                ↑
              </button>
              <button
                aria-label="Move down"
                disabled={i === steps.length - 1}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </button>
              <button
                disabled={steps.length >= 50}
                onClick={() =>
                  change([...steps.slice(0, i), s, ...steps.slice(i)])
                }
              >
                Duplicate
              </button>
              <button onClick={() => change(steps.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          ))}
          <small>
            Profiles include entered text, word lists and field style. Storage
            is local and unencrypted. Audio and journal entries stay out of
            profiles.
          </small>
          <div className="row">
            {!!steps.length && (
              <>
                <button className="primary" onClick={() => run(steps)}>
                  Play sequence
                </button>
                <button
                  onClick={() => {
                    const name = prompt(
                      "Save this session on this device as…",
                    )?.trim();
                    if (name)
                      persist([
                        { name: name.slice(0, 100), steps, style },
                        ...profiles,
                      ]);
                  }}
                >
                  Save profile
                </button>
                <button
                  onClick={() =>
                    download(
                      new Blob(
                        [
                          JSON.stringify({
                            name: "Imported session",
                            steps,
                            style,
                          }),
                        ],
                        { type: "application/json" },
                      ),
                      "session.json",
                    )
                  }
                >
                  Export JSON
                </button>
              </>
            )}
            <label>
              Import JSON{" "}
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    if (f.size > 2000000) throw Error();
                    load(validate(JSON.parse(await f.text()), modes));
                  } catch {
                    alert("Invalid session file or larger than 2 MB.");
                  }
                }}
              />
            </label>
          </div>
          {profiles.map((p, i) => (
            <div key={i} className="row">
              <button onClick={() => load(p)}>Load · {p.name}</button>
              <button
                onClick={() => {
                  if (confirm("Delete this saved profile?"))
                    persist(profiles.filter((_, j) => j !== i));
                }}
              >
                Delete
              </button>
            </div>
          ))}
          {favorites.map((s, i) => (
            <button key={i} onClick={() => run([s])}>
              ♥ {s.affirmation}
            </button>
          ))}
        </section>
      )}
      <div className="top">
        <h2>{libraryView ? "Add a stage" : "Explore experiences"}</h2>
        {!libraryView && (
          <button aria-label="Build a sequence" onClick={() => show(true)}>
            ＋ Build a sequence
          </button>
        )}
      </div>
      <div className="row">
        {["Focus", "Create", "Relax", "Confidence"].map((v, i) => (
          <button key={v} onClick={() => run([preset(i)], true)}>
            {v} · 3 min
          </button>
        ))}
      </div>
      <div className="cards">
        {modes.map((m, i) => (
          <button key={m} onClick={() => pick(m)}>
            <Mark index={i} />
            <strong>{MODES_INFO[m].title}</strong>
            <span>{descriptions[i]}</span>
          </button>
        ))}
      </div>
      {!!recent.length && (
        <div className="row">
          Recent presets{" "}
          {recent.map((i) => (
            <button key={i} onClick={() => run([preset(i)], true)}>
              {PRESETS[i].name}
            </button>
          ))}
        </div>
      )}
      <small>
        Animated text with optional sound. Choose Gentle Word Field for slower
        motion. Creative reflection only. No treatment or guaranteed health
        benefit. Saved text and journals remain in unencrypted browser storage.
      </small>
    </div>
  );
}
