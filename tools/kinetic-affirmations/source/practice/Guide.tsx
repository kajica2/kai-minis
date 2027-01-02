import React, { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Preview } from "../components/Field";
import { download } from "../studio";
import { practices, type Practice, type Plan } from "./library";
import {
  compile,
  journeys,
  rehearse,
  chosenLine,
  duration,
  publicProfile,
  quietPhase,
  startChoices,
  visits,
  type Choices,
} from "./sequence";
import {
  emptyHistory,
  loadHistory,
  writeHistory,
  STORAGE,
  type History,
  type Note,
} from "./storage";
import { Player } from "./Player";
import { PlanEditor, Review, ReviewHistory } from "./Notes";
import "./guide.css";

type Screen =
  | "Practices"
  | "Seven visits"
  | "Saved plans"
  | "play"
  | "rehearse"
  | "quiet"
  | "complete"
  | "plan"
  | "review";
type Flow = {
  screen: Screen;
  practice: Practice;
  visit: number | null;
  choices: Choices;
  plan: Plan;
  noteId?: string;
};
type Change =
  | { page: Screen }
  | { start: Practice; page: Screen; visit?: number; note?: Note }
  | { options: Partial<Choices> }
  | { plan: Plan; page?: Screen }
  | { saved: string };
function initial(
  practice: Practice,
  page: Screen = "Practices",
  visit: number | null = null,
  note?: Note,
): Flow {
  return {
    screen: page,
    practice,
    visit,
    choices: startChoices,
    plan: note?.plan ?? practice.plan ?? { cue: "", action: "", smaller: "" },
    noteId: note?.id,
  };
}
function reducer(state: Flow, event: Change): Flow {
  if ("start" in event)
    return initial(event.start, event.page, event.visit ?? null, event.note);
  if ("options" in event)
    return { ...state, choices: { ...state.choices, ...event.options } };
  if ("plan" in event)
    return { ...state, screen: event.page ?? state.screen, plan: event.plan };
  if ("saved" in event) return { ...state, noteId: event.saved };
  return { ...state, screen: event.page };
}

const sections = ["Practices", "Seven visits", "Saved plans"] as const;
const icons = [
  "M3 12h4l3-8 4 16 3-8h4",
  "M6 18l1-4L17 4l3 3L10 17zM5 21h14",
  "M6 5v14M18 5v14M3 12h8m-3-3 3 3-3 3",
  "M4 11a8 7 0 1 1 5 6.5L4 20l1.7-5A7 7 0 0 1 4 11M9 11h6",
  "M3 16h18M5 20h14M6 13a6 6 0 0 1 12 0M12 2v2m-8 1 2 2m14-2-2 2",
  "M9 17V6l11-2v12M9 17a3 3 0 1 1-3-3h3M20 16a3 3 0 1 1-3-3h3",
  "M16 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M20 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0",
  "M3 12q9-13 18 0-9 13-18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
];
function SymbolMark({ index }: { index: number }) {
  return (
    <svg
      width="24"
      height="24"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d={icons[index]} />
    </svg>
  );
}
function Menu({
  selected,
  pick,
}: {
  selected: Practice;
  pick: (p: Practice) => void;
}) {
  return (
    <div className="gp-menu">
      <div className="gp-kicker">Guided practice</div>
      <h1>Where would you like to begin?</h1>
      <div className="gp-list">
        {practices.map((p, i) => (
          <button
            key={p.id}
            aria-pressed={p === selected}
            onClick={() => pick(p)}
          >
            <SymbolMark index={i} />
            <span>{p.title}</span>
            <small>{duration(p)} min</small>
          </button>
        ))}
      </div>
      <select
        aria-label="Practice"
        className="gp-picker"
        value={selected.id}
        onChange={(e) => pick(practices.find((p) => p.id === e.target.value)!)}
      >
        {practices.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} · {duration(p)} min
          </option>
        ))}
      </select>
    </div>
  );
}

function Guide({
  quiet,
  onExit,
  defaultStill,
}: {
  quiet: boolean;
  onExit: () => void;
  defaultStill: boolean;
}) {
  const [state, send] = useReducer(
    reducer,
    initial(practices[0], quiet ? "quiet" : "Practices"),
  );
  const { screen, practice: p, choices, visit, plan, noteId } = state;
  const [manual, setManual] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [still, setStill] = useState(defaultStill);
  const [reduced, reduce] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => reduce(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const [storage, setStorage] = useState(() =>
    quiet ? { value: emptyHistory(), error: "" } : loadHistory(),
  );
  const [message, tell] = useState("");
  const [temporary, keep] = useState<Record<string, number[]>>({});
  const [focus, setFocus] = useState(journeys[0]);
  const root = useRef<HTMLDivElement>(null);
  const history = storage.value;
  const note = history.notes.find((n) => n.id === noteId);
  const phases = useMemo(
    () =>
      screen === "rehearse" ? rehearse(p, plan) : compile(p, choices, visit),
    [p, choices, visit, plan, screen],
  );
  const mark =
    visit !== null &&
    (history.visits[p.id] ?? temporary[p.id] ?? []).includes(visit);
  const onJourney = visit !== null;
  const page = (page: Screen) => send({ page });
  const start = (
    start: Practice,
    page: Screen = "Practices",
    visit?: number,
    note?: Note,
  ) => send({ start, page, visit, note });
  const saved = () => start(practices[0], "Saved plans");
  const home = () => start(practices[0]);
  const brief = () => start(practices[0], "quiet");
  function store(value: History) {
    if (storage.error || !writeHistory(value)) {
      tell("Couldn’t save changes. Browser data is unchanged.");
      return false;
    }
    setStorage({ value, error: "" });
    tell("");
    return true;
  }
  function saveNote(item: Note) {
    const ok = store({
      ...history,
      notes: [item, ...history.notes.filter((n) => n.id !== item.id)],
    });
    if (ok) send({ saved: item.id });
    return ok;
  }
  function toggleVisit() {
    if (visit === null) return;
    const prior = history.visits[p.id] ?? temporary[p.id] ?? [];
    const next = mark ? prior.filter((v) => v !== visit) : [...prior, visit];
    if (
      history.visits[p.id] &&
      !store({ ...history, visits: { ...history.visits, [p.id]: next } })
    )
      return;
    keep({ ...temporary, [p.id]: next });
  }
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.scrollTop = 0;
    el.focus({ preventScroll: true });
    tell("");
  }, [screen, visit]);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented) onExit();
    }
    function sync(e: StorageEvent) {
      if (!e.key || e.key === STORAGE) setStorage(loadHistory());
    }
    window.addEventListener("keydown", escape);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("storage", sync);
    };
  }, [onExit]);

  const menu =
    screen === "Practices" ||
    screen === "Seven visits" ||
    screen === "Saved plans";
  const active =
    screen === "quiet" || screen === "play" || screen === "rehearse";
  function prepare() {
    const preview = phases[2];
    const selected = chosenLine(p, choices);
    const options: Choices["phrase"][] = [
      "Original",
      "Softer",
      "Question",
      "My words",
      "Silence",
    ];
    return (
      <div className="gp-layout">
        {onJourney ? (
          <div className="gp-menu">
            <button
              className="gp-link"
              onClick={() => start(p, "Seven visits")}
            >
              ← All seven visits
            </button>
            <div className="gp-kicker">
              {p.title} · Visit {visit + 1}
            </div>
            <h1>{visits[visit].name}</h1>
            <p>{visits[visit].intro}</p>
            <ol className="gp-outline">
              {phases.map((x) => (
                <li key={x.name}>{x.name}</li>
              ))}
            </ol>
          </div>
        ) : (
          <Menu selected={p} pick={(x) => start(x)} />
        )}
        <section className="gp-panel gp-config">
          <div className="top">
            <div className="gp-kicker">
              {p.category} · {duration(p)} min
            </div>
            <button
              className="gp-link"
              onClick={() =>
                download(
                  new Blob([JSON.stringify(publicProfile(p), null, 2)], {
                    type: "application/json",
                  }),
                  p.id + ".json",
                )
              }
              title="Original practice only, without your edits"
            >
              Original JSON ↓
            </button>
          </div>
          <p lang={p.locale}>{p.description}</p>
          <div className="gp-preview" lang={p.locale}>
            {selected ? (
              <Preview
                stage={preview.stage}
                style={{
                  ...preview.style,
                  still: still || preview.style.still,
                }}
              />
            ) : (
              <span>
                {choices.phrase === "Silence"
                  ? "A quiet pause replaces the middle phrase."
                  : "Type a phrase below."}
              </span>
            )}
          </div>
          <fieldset>
            <legend>
              {p.still ? "Middle prompt" : "Does this wording feel right?"}
            </legend>
            <div className="gp-chips">
              {options.map((label) => (
                <button
                  key={label}
                  aria-pressed={choices.phrase === label}
                  onClick={() => send({ options: { phrase: label } })}
                >
                  {label}
                </button>
              ))}
            </div>
            {choices.phrase === "My words" && (
              <input
                type="text"
                aria-label="My phrase"
                placeholder="A phrase I can believe…"
                autoComplete="off"
                spellCheck={false}
                value={choices.own}
                maxLength={100}
                onChange={(e) => send({ options: { own: e.target.value } })}
              />
            )}
          </fieldset>
          {!p.still && (
            <fieldset>
              <legend>
                What matters today? <small>Optional</small>
              </legend>
              <div className="gp-chips">
                {p.values.map((v) => (
                  <button
                    key={v}
                    lang={p.locale}
                    aria-pressed={choices.value === v}
                    onClick={() =>
                      send({ options: { value: choices.value === v ? "" : v } })
                    }
                  >
                    {v}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="gp-checks">
            <label>
              <input
                type="checkbox"
                checked={manual}
                onChange={(e) => setManual(e.target.checked)}
              />{" "}
              Self-paced
            </label>
            <label>
              <input
                type="checkbox"
                checked={reduced || still || p.still}
                disabled={reduced || p.still}
                onChange={(e) => setStill(e.target.checked)}
              />{" "}
              Still words
            </label>
          </div>
          <div className="row">
            <button
              className="primary"
              disabled={choices.phrase === "My words" && !choices.own.trim()}
              onClick={() => page("play")}
            >
              Begin practice →
            </button>
            {p.plan && (
              <button className="plain" onClick={() => page("plan")}>
                Go straight to a plan
              </button>
            )}
          </div>
          <small>
            Sound off · Nothing saved automatically. Original JSON excludes your
            edits.
          </small>
          <small>
            Choose a safe time to focus. You can pause or leave at any point.
          </small>
        </section>
      </div>
    );
  }
  function journey() {
    const done = history.visits[focus.id] ?? temporary[focus.id] ?? [];
    const remembered = !!history.visits[focus.id];
    return (
      <div className="gp-layout">
        <section className="gp-menu">
          <div className="gp-kicker">Your own pace</div>
          <h1>Seven visits, one intention.</h1>
          <p>
            Return to the same moment from a different angle. Begin anywhere,
            repeat or skip a visit. No streaks or deadlines.
          </p>
          <label>
            Choose a focus
            <select
              value={focus.id}
              onChange={(e) =>
                setFocus(journeys.find((p) => p.id === e.target.value)!)
              }
            >
              {journeys.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <div className="gp-journey-status">
            <div className="gp-kicker">{done.length} of 7 visits marked</div>
            <div className="gp-steps" aria-hidden="true">
              {visits.map((v, i) => (
                <i key={v.name} className={done.includes(i) ? "reached" : ""} />
              ))}
            </div>
            <label className="gp-remember">
              <input
                type="checkbox"
                disabled={!!storage.error}
                checked={remembered}
                onChange={() => {
                  const next = { ...history.visits };
                  if (remembered) delete next[focus.id];
                  else next[focus.id] = done;
                  if (store({ ...history, visits: next }))
                    keep({ ...temporary, [focus.id]: done });
                }}
              />{" "}
              Remember visits for this focus
            </label>
            <small>
              Saves the focus and marked visit numbers in unencrypted browser
              storage. Uncheck to remove that record. Otherwise marks clear on
              exit.
            </small>
            {done.length > 0 && (
              <button
                className="gp-link"
                onClick={() => {
                  if (!confirm("Clear all marks for this focus?")) return;
                  if (
                    remembered &&
                    !store({
                      ...history,
                      visits: { ...history.visits, [focus.id]: [] },
                    })
                  )
                    return;
                  keep({ ...temporary, [focus.id]: [] });
                }}
              >
                Clear marks
              </button>
            )}
          </div>
        </section>
        <section className="gp-list gp-visits">
          {visits.map((v, i) => (
            <button key={v.name} onClick={() => start(focus, "Practices", i)}>
              <b>{done.includes(i) ? "✓" : i + 1}</b>
              <span>
                <strong>{v.name}</strong>
                <small>{v.intro}</small>
              </span>
              <span aria-hidden="true">→</span>
              {done.includes(i) && (
                <span className="sr-only">Marked complete</span>
              )}
            </button>
          ))}
        </section>
      </div>
    );
  }
  function library() {
    const recorded = journeys.filter((j) => history.visits[j.id]);
    return (
      <section className="gp-compact stack">
        <div className="gp-kicker">This browser only</div>
        <h1>Saved plans</h1>
        <p>
          Return to a plan after you’ve had a chance to try it. You decide
          whether to record a review. Saved text is unencrypted.
        </p>
        {!history.notes.length && (
          <div className="gp-panel stack">
            <h2>No saved plans yet</h2>
            <p>
              You can use every practice without saving. To keep a plan, choose
              Save on device when editing it.
            </p>
            <div>
              <button onClick={home}>Browse practices</button>
            </div>
          </div>
        )}
        {history.notes.map((n) => {
          const practice = practices.find((v) => v.id === n.practice)!;
          return (
            <div className="gp-panel" key={n.id}>
              <h2>{n.name}</h2>
              <small>
                {practice.title} ·{" "}
                {n.expires
                  ? "Expires " + new Date(n.expires).toLocaleDateString()
                  : "Kept until deleted"}
              </small>
              <div className="row">
                <button onClick={() => start(practice, "review", undefined, n)}>
                  Review
                </button>
                <button
                  onClick={() => start(practice, "rehearse", undefined, n)}
                >
                  Rehearse plan
                </button>
                <button onClick={() => start(practice, "plan", undefined, n)}>
                  View or edit
                </button>
                <button
                  className="gp-link"
                  onClick={() => {
                    if (confirm("Delete this plan and its reviews?"))
                      store({
                        ...history,
                        notes: history.notes.filter((x) => x.id !== n.id),
                      });
                  }}
                >
                  Delete
                </button>
              </div>
              <ReviewHistory note={n} />
            </div>
          );
        })}
        {recorded.length > 0 && (
          <>
            <h2>Remembered visits</h2>
            {recorded.map((x) => (
              <div key={x.id} className="top">
                <span>
                  {x.title} · {history.visits[x.id].length} of 7
                </span>
                <button
                  onClick={() => {
                    setFocus(x);
                    start(x, "Seven visits");
                  }}
                >
                  Continue visits
                </button>
              </div>
            ))}
          </>
        )}
        {(recorded.length > 0 || history.notes.length > 0 || storage.error) && (
          <button
            onClick={() => {
              if (
                !confirm(
                  "Remove all guided plans, reviews and visit marks on this device? Studio profiles and journals are kept.",
                )
              )
                return;
              try {
                localStorage.removeItem(STORAGE);
                setStorage({ value: emptyHistory(), error: "" });
                keep({});
                tell("Guided data removed.");
              } catch {
                tell("Could not clear this browser’s storage.");
              }
            }}
          >
            Clear guided data
          </button>
        )}
      </section>
    );
  }
  function complete() {
    return (
      <section className="gp-compact stack">
        <p className="gp-kicker">{p.title} · Practice complete</p>
        <h1>
          {p.plan
            ? "What would you like to take with you?"
            : "Take the time you need."}
        </h1>
        <div className="gp-note" lang={p.locale}>
          <blockquote>{phases.at(-1)!.stage.affirmation}</blockquote>
        </div>
        {onJourney && (
          <>
            <button aria-pressed={mark} onClick={toggleVisit}>
              {mark
                ? "✓ Visit marked · Undo"
                : "Mark visit " + (visit + 1) + " complete"}
            </button>
            <small>
              {history.visits[p.id]
                ? "Marks for this focus are remembered on this browser."
                : "Marks are temporary. You can opt in to remembering them under Seven visits."}
            </small>
          </>
        )}
        <div className="row">
          {p.plan && (
            <button className="primary" onClick={() => page("plan")}>
              Make my plan
            </button>
          )}
          {onJourney && (
            <button onClick={() => start(p, "Seven visits")}>
              All seven visits
            </button>
          )}
          <button onClick={onExit}>Finish &amp; clear</button>
        </div>
        <small>
          Finish clears unsaved entries. Saved plans, recorded reviews and
          remembered visits remain on this device.
        </small>
      </section>
    );
  }
  return (
    <div
      ref={root}
      tabIndex={-1}
      className={"shell gp" + (active ? " gp-active" : "")}
      aria-label="Guided practice"
      role="region"
    >
      {active ? (
        <Player
          key={screen}
          title={screen === "quiet" ? "Quiet minute" : p.title}
          locale={screen === "quiet" ? "en" : p.locale}
          phases={screen === "quiet" ? [quietPhase] : phases}
          manual={screen === "quiet" ? false : manual}
          still={still}
          reduced={reduced}
          quiet={screen === "quiet"}
          rehearsing={screen === "rehearse"}
          onComplete={() =>
            screen === "quiet"
              ? onExit()
              : page(screen === "rehearse" ? "plan" : "complete")
          }
          onQuiet={brief}
          onExit={onExit}
          onChange={() => page(screen === "rehearse" ? "plan" : "Practices")}
        />
      ) : (
        <div className="gp-wrap">
          <header className="gp-head">
            <button onClick={onExit} className="gp-link">
              {menu ? "← Kinetic Affirmations" : "Exit & clear"}
            </button>
            {menu && (
              <nav>
                {sections.map((x) => (
                  <button
                    key={x}
                    aria-pressed={
                      onJourney ? "Seven visits" === x : screen === x
                    }
                    onClick={() => {
                      if (x === "Saved plans") saved();
                      else if (x === "Seven visits") {
                        if (journeys.includes(p)) setFocus(p);
                        start(p, x);
                      } else home();
                    }}
                  >
                    {x}
                  </button>
                ))}
              </nav>
            )}
            {screen !== "review" && (
              <button onClick={brief} className="gp-quiet">
                Quiet minute
              </button>
            )}
          </header>
          {(storage.error || message) && (
            <p className="gp-alert" role="status">
              {message || storage.error}
            </p>
          )}
          {screen === "Practices" && prepare()}
          {screen === "Seven visits" && journey()}
          {screen === "Saved plans" && library()}
          {screen === "complete" && complete()}
          {screen === "plan" && (
            <PlanEditor
              practice={p}
              plan={plan}
              setPlan={(plan) => send({ plan })}
              note={note}
              onSave={saveNote}
              onRehearse={() => page("rehearse")}
              finish={onExit}
              onReview={() => page("review")}
            />
          )}
          {screen === "review" && (
            <Review
              practice={p}
              plan={plan}
              note={note}
              choose={home}
              quiet={brief}
              edit={(plan) => send({ plan, page: "plan" })}
              finish={onExit}
              log={(outcome) =>
                !!note &&
                saveNote({
                  ...note,
                  reviews: [
                    { outcome, date: Date.now() },
                    ...note.reviews,
                  ].slice(0, 30),
                })
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
export default Guide;
