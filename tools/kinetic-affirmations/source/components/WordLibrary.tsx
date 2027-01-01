import React, { useMemo, useState } from "react";
import type { CustomPreset, Preset, SavedText } from "../types";
import {
  LOCAL_STORAGE_KEY,
  LOCAL_STORAGE_CUSTOM_PRESETS_KEY,
  LOCAL_STORAGE_SAVED_TEXTS_KEY,
  PRESETS,
} from "../constants";
import { keywords, parseList, uniqueWords, wordKey } from "../wordSource";

function local<T>(key: string): T[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

type Props = {
  words: string[];
  change: (words: string[]) => void;
  choosePhrase?: (phrase: string) => void;
};
type Source = "Collections" | "My text" | "Edit list";
export function WordLibrary({ words, change, choosePhrase }: Props) {
  const [tab, show] = useState<Source>("Collections");
  const [blend, mix] = useState(false),
    [query, search] = useState("");
  const [input, write] = useState(""),
    [kind, setKind] = useState("List"),
    [limit, setLimit] = useState(40);
  const [status, tell] = useState(""),
    [draft, edit] = useState<string | null>(null);
  const [saved, store] = useState(() =>
    local<CustomPreset>(LOCAL_STORAGE_CUSTOM_PRESETS_KEY).filter(
      (p) => p && typeof p.name === "string" && Array.isArray(p.words),
    ),
  );
  const [texts] = useState(() =>
    local<SavedText>(LOCAL_STORAGE_SAVED_TEXTS_KEY).filter(
      (p) => p && typeof p.content === "string",
    ),
  );
  const [previous] = useState(() =>
    uniqueWords(local<string>(LOCAL_STORAGE_KEY)),
  );

  const matches = (p: CustomPreset) =>
    wordKey([p.name, ...p.words].join(" ")).includes(wordKey(query));
  const options = PRESETS.filter(matches);
  const mine = saved.filter(matches);
  const [extracted, preview] = useState<string[]>([]);
  const manual = useMemo(
    () => parseList(draft ?? words.join("\n")),
    [draft, words],
  );
  const dirty =
    tab === "Edit list" && draft !== null && draft !== words.join("\n");
  function apply(source: string[], label: string, phrase?: string) {
    const list = uniqueWords(blend ? [...words, ...source] : source, 501);
    if (!list.length) {
      tell("Add at least one word first.");
      return;
    }
    if (list.length > 500) {
      tell(
        "This mix exceeds 500 entries. Shorten the list or turn off mixing.",
      );
      return;
    }
    change(list);
    if (!blend && choosePhrase)
      choosePhrase(
        phrase ||
          ("My focus is on " + list.slice(0, 2).join(" and ") + ".").slice(
            0,
            300,
          ),
      );
    tell(
      blend
        ? "Added " +
            (list.length - words.length) +
            " new entries from " +
            label +
            "."
        : label + " selected.",
    );
  }
  function persist(next: CustomPreset[]) {
    try {
      localStorage.setItem(
        LOCAL_STORAGE_CUSTOM_PRESETS_KEY,
        JSON.stringify(next),
      );
      store(next);
      return true;
    } catch {
      tell(
        "Unable to save in this browser. Your current list is still available.",
      );
      return false;
    }
  }
  function save() {
    const name = prompt("Name this word list")?.trim();
    if (!name) return;
    if (saved.some((p) => wordKey(p.name) === wordKey(name))) {
      tell("This name is already in use. Choose another name.");
      return;
    }
    if (persist([{ name, words }, ...saved])) tell("Saved on this device.");
  }
  function switchTab(next: Source) {
    if (next === tab) return;
    if (dirty && !confirm("Discard unapplied list edits?")) return;
    edit(null);
    show(next);
    tell("");
  }
  function updateInput(value: string) {
    write(value);
    preview([]);
    tell("");
  }
  function extract() {
    const { list: found, error } =
      kind === "List"
        ? parseList(input)
        : { list: keywords(input, limit), error: "" };
    if (error) {
      preview([]);
      tell(error);
      return;
    }
    preview(found);
    tell(
      found.length
        ? "Review the entries, then apply them."
        : "No entries found. Try list mode or change the text.",
    );
  }
  return (
    <section className="word-library stack" aria-label="Word sources">
      <div className="top">
        <div>
          <strong>Word library</strong> <small>{words.length} selected</small>
        </div>
        <button type="button" onClick={save} disabled={dirty}>
          Save list
        </button>
      </div>
      <div className="source-tabs">
        {(["Collections", "My text", "Edit list"] as Source[]).map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => switchTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab !== "Edit list" && (
        <label className="blend">
          <input
            type="checkbox"
            checked={blend}
            onChange={() => {
              mix(!blend);
              tell("");
            }}
          />{" "}
          Mix with current words{" "}
          <small>
            {blend
              ? "Adds unique entries and keeps your phrase."
              : "Choosing a source replaces the list."}
          </small>
        </label>
      )}
      {tab === "Collections" && (
        <>
          <input
            type="search"
            aria-label="Find collections or words"
            placeholder={"Search " + PRESETS.length + " collections or a word…"}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {previous.length > 0 && !query && (
            <button onClick={() => apply(previous, "Last edited list")}>
              Last edited list
            </button>
          )}
          {mine.map((p, i) => (
            <div className="row" key={i}>
              <button onClick={() => apply(p.words, p.name)}>
                {p.name} · {p.words.length}
              </button>
              <button
                aria-label={"Delete list " + p.name}
                onClick={() => {
                  if (confirm("Delete " + p.name + " from this device?"))
                    persist(saved.filter((s) => s !== p));
                }}
              >
                Remove
              </button>
            </div>
          ))}
          <div className="collection-grid">
            {options.map((p: Preset) => (
              <button
                key={p.name}
                aria-label={p.name}
                aria-pressed={
                  words.length === p.words.length &&
                  p.words.every((item, i) => words[i] === item)
                }
                onClick={() => apply(p.words, p.name, p.affirmation)}
              >
                <span>{p.name}</span>
                <small>{p.words.slice(0, 3).join(" · ")}</small>
              </button>
            ))}
          </div>
          {!options.length && !mine.length && (
            <small>No matches. Try another word or paste your own text.</small>
          )}
        </>
      )}
      {tab === "My text" && (
        <>
          <div className="row">
            {["List", "Keywords"].map((k) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => {
                  setKind(k);
                  preview([]);
                  tell("");
                }}
              >
                {k}
              </button>
            ))}
          </div>
          <small>
            {kind === "List"
              ? "One word or phrase per line, comma, tab or semicolon. Keeps short phrases together. Up to 500 entries."
              : "Find connected words in prose. Review the results because individual words can lose context. The analysis uses the first 50,000 characters and up to 3,000 distinct words."}{" "}
            All processing stays in this browser.
          </small>
          {!!texts.length && (
            <label>
              Saved Text Focus reading{" "}
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value !== "") {
                    setKind("Keywords");
                    updateInput(texts[+e.target.value].content);
                  }
                }}
              >
                <option value="">Choose a saved text</option>
                {texts.map((p, i) => (
                  <option value={i} key={i}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Import plain text{" "}
            <input
              type="file"
              accept=".txt,.tsv,text/plain"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  if (file.size > 500000) throw Error();
                  const data = new TextDecoder("utf-8", { fatal: true }).decode(
                    await file.arrayBuffer(),
                  );
                  if (data.includes("\0")) throw Error();
                  updateInput(data);
                } catch {
                  tell("Use a UTF-8 text file up to 500 KB.");
                }
              }}
            />
          </label>
          <textarea
            aria-label="Source text"
            rows={4}
            placeholder={
              kind === "List"
                ? "Still water, open sky, a fresh start"
                : "Paste an article or your notes…"
            }
            value={input}
            onChange={(e) => updateInput(e.target.value)}
            maxLength={500000}
          />
          {kind === "Keywords" && (
            <label className="range">
              Maximum keywords <output>{limit}</output>
              <input
                type="range"
                min={5}
                max={150}
                step={5}
                value={limit}
                onChange={(e) => {
                  setLimit(+e.target.value);
                  preview([]);
                }}
              />
            </label>
          )}
          <button onClick={extract} disabled={!input.trim()}>
            {kind === "Keywords" ? "Find keywords" : "Preview list"}
          </button>
          {!!extracted.length && (
            <>
              <small>Select an entry to exclude it.</small>
              <div className="row tags">
                {extracted.map((word) => (
                  <button
                    key={word}
                    aria-label={"Exclude " + word}
                    onClick={() => preview(extracted.filter((v) => v !== word))}
                  >
                    {word} ×
                  </button>
                ))}
              </div>
              <button
                className="primary"
                onClick={() => apply(extracted, "My text")}
              >
                {blend ? "Add" : "Use"} {extracted.length} entries
              </button>
            </>
          )}
        </>
      )}
      {tab === "Edit list" && (
        <>
          <small>
            One entry per line. Up to 500 entries. Duplicates and empty lines
            are removed.
          </small>
          <textarea
            rows={6}
            aria-label="Edit words"
            value={draft ?? words.join("\n")}
            onChange={(e) => {
              edit(e.target.value);
              tell("");
            }}
          />
          {dirty && (
            <small role="status">
              {manual.error ||
                (!manual.list.length
                  ? "Enter at least one word."
                  : "Apply your edits to use them in this session.")}
            </small>
          )}
          <button
            disabled={!manual.list.length || !!manual.error}
            className="primary"
            onClick={() => {
              change(manual.list);
              edit(null);
              tell("List updated.");
            }}
          >
            Apply {manual.list.length} entries
          </button>
        </>
      )}
      <div className="selection">
        <small role="status">{status || "Current list"}</small>
        <p>
          {words.slice(0, 7).join(" · ")}
          {words.length > 7 ? " +" + (words.length - 7) : ""}
        </p>
      </div>
    </section>
  );
}
