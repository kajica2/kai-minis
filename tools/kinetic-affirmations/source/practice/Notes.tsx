import React, { useState } from "react";
import type { Plan, Practice } from "./library";
import { download } from "../studio";
import { noteText, type Note, outcomes, type Outcome } from "./storage";

type EditorProps = {
  practice: Practice;
  plan: Plan;
  setPlan: (v: Plan) => void;
  note?: Note;
  onSave: (note: Note) => boolean;
  onReview: () => void;
  onRehearse: () => void;
  finish: () => void;
};
export function PlanEditor({
  practice,
  plan,
  setPlan,
  note,
  onSave,
  onReview,
  onRehearse,
  finish,
}: EditorProps) {
  const [form, show] = useState(false);
  const [name, rename] = useState(note?.name ?? practice.title);
  const [period, setPeriod] = useState(
    note?.expires === 0 ? "forever" : "month",
  );
  const [saved, mark] = useState(false);
  const valid = !!(plan.cue.trim() && plan.action.trim());
  function save() {
    if (!valid || !name.trim()) return;
    const ok = onSave({
      id: note?.id ?? globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
      name: name.trim(),
      plan: { ...plan },
      practice: practice.id,
      reviews: note?.reviews ?? [],
      expires: period === "month" ? Date.now() + 30 * 86400000 : 0,
    });
    if (ok) {
      show(false);
      mark(true);
    }
  }
  const fields = [
    ["cue", "When this happens", 120],
    ["action", "My response", 180],
    ["smaller", "A smaller option (optional)", 120],
  ] as const;
  return (
    <div className="gp-two">
      <section className="gp-copy">
        <p className="gp-kicker">Take it with you</p>
        <h1>What will you try?</h1>
        <p>
          Choose a moment you can recognize and a response that feels possible.
          The examples are yours to change.
        </p>
        {fields.map(([id, label, max]) => (
          <label key={id}>
            {label}
            <textarea
              lang={practice.locale}
              autoComplete="off"
              spellCheck={false}
              rows={id === "action" ? 2 : 1}
              value={plan[id]}
              maxLength={max}
              onChange={(e) => {
                setPlan({ ...plan, [id]: e.target.value });
                mark(false);
              }}
            />
          </label>
        ))}
      </section>
      <aside className="gp-panel stack">
        <div className="gp-note" lang={practice.locale}>
          <span>{practice.title}</span>
          <blockquote>
            {plan.cue.trim() || "…"}
            <br />
            {plan.action.trim() || "…"}
          </blockquote>
          {plan.smaller.trim() && <p>{plan.smaller}</p>}
        </div>
        <div className="row">
          <button
            disabled={!valid}
            onClick={() =>
              download(
                new Blob([noteText(plan) + "\n"], {
                  type: "text/plain;charset=utf-8",
                }),
                "my-practice.txt",
              )
            }
          >
            Download note
          </button>
          <button
            disabled={!valid}
            aria-expanded={form}
            onClick={() => show(!form)}
          >
            {note ? "Update saved plan" : "Save on device"}
          </button>
        </div>
        {form && (
          <div className="gp-save stack">
            <label>
              Plan name
              <input
                type="text"
                value={name}
                maxLength={60}
                autoComplete="off"
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <label>
              Keep on this browser
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option value="month">30 days from saving</option>
                <option value="forever">Until I delete it</option>
              </select>
            </label>
            <p>
              Save the title, practice, three fields above and any reviews
              you’ve chosen to record. Browser storage is unencrypted and shared
              with other pages on this site. Expired plans are removed the next
              time you open guided practice.
            </p>
            <div className="row">
              <button
                className="primary"
                disabled={!name.trim() || !valid}
                onClick={save}
              >
                Confirm save
              </button>
              <button onClick={() => show(false)}>Cancel</button>
            </div>
          </div>
        )}
        <small role="status">
          {saved ? "Plan saved on this device. " : ""}Downloads contain your
          text. Clearing this page won’t remove saved plans or downloaded files.
        </small>
        <div className="row">
          <button className="primary" onClick={finish}>
            Finish &amp; clear
          </button>
          <button disabled={!valid} onClick={onRehearse}>
            Rehearse plan
          </button>
          <button disabled={!valid} onClick={onReview}>
            Review an attempt
          </button>
        </div>
      </aside>
    </div>
  );
}

const branches = [
  [
    "I tried it",
    "What helped you remember? Keep the part that worked, or let this practice go.",
    "Revisit my plan",
  ],
  [
    "I tried part of it",
    "A smaller step can be enough. Would you like to make it the whole plan?",
    "Use smaller step",
  ],
  [
    "The moment never came",
    "There was no opportunity to try it. You can wait or choose a cue that comes up more often.",
    "Change the cue",
  ],
  [
    "It didn’t fit",
    "Let this one go, try a different practice or take a quiet minute.",
    "Choose a different practice",
  ],
];
export function Review({
  plan,
  note,
  practice,
  edit,
  choose,
  finish,
  log,
  quiet,
}: {
  plan: Plan;
  note?: Note;
  practice: Practice;
  edit: (v: Plan) => void;
  choose: () => void;
  finish: () => void;
  log: (v: Outcome) => boolean;
  quiet: () => void;
}) {
  const [choice, pick] = useState<number | null>(null),
    [logged, record] = useState(false);
  const matches = note && noteText(note.plan) === noteText(plan);
  return (
    <section className="gp-compact stack">
      <div className="gp-kicker">Optional review · {practice.title}</div>
      <h1>When the moment came, what happened?</h1>
      <div className="gp-note" lang={practice.locale}>
        <blockquote>
          {plan.cue}
          <br />
          {plan.action}
        </blockquote>
      </div>
      <div className="gp-options">
        {branches.map(([label], i) => (
          <button
            key={label}
            disabled={logged && choice !== i}
            onClick={() => pick(i)}
            aria-pressed={choice === i}
          >
            {label}
          </button>
        ))}
      </div>
      {choice !== null && (
        <div className="gp-panel stack" aria-live="polite">
          <p>{branches[choice][1]}</p>
          <div className="row">
            <button
              className="primary"
              onClick={() => {
                if (choice === 3) {
                  choose();
                  return;
                }
                edit(
                  choice === 1 && plan.smaller.trim()
                    ? { ...plan, action: plan.smaller, smaller: "" }
                    : plan,
                );
              }}
            >
              {choice === 1 && !plan.smaller.trim()
                ? "Edit my plan"
                : branches[choice][2]}
            </button>
            {matches && (
              <button
                disabled={logged}
                onClick={() => record(log(outcomes[choice]))}
              >
                {logged ? "Recorded" : "Record this review"}
              </button>
            )}
          </div>
          {matches && (
            <small>
              Recording saves the date and response on this plan only. The
              latest 30 reviews are kept.
            </small>
          )}
        </div>
      )}
      <div className="row">
        <button onClick={finish}>Finish &amp; clear</button>
        <button onClick={quiet}>Quiet minute</button>
      </div>
    </section>
  );
}
export function ReviewHistory({ note }: { note: Note }) {
  const [show, expand] = useState(false);
  if (!note.reviews.length) return null;
  return (
    <div className="gp-reviews">
      <button
        className="plain"
        aria-expanded={show}
        onClick={() => expand(!show)}
      >
        {note.reviews.length} recorded{" "}
        {note.reviews.length === 1 ? "review" : "reviews"} {show ? "−" : "+"}
      </button>
      {show && (
        <>
          <p>
            {outcomes
              .map(
                (o) =>
                  o +
                  " · " +
                  note.reviews.filter((x) => x.outcome === o).length,
              )
              .join("　")}
          </p>
          <ol>
            {note.reviews.map((r, i) => (
              <li key={i}>
                {new Date(r.date).toLocaleDateString()} · {r.outcome}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
