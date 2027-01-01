import React, { useState } from "react";
export function Prompt({ choose }) {
  const [serbian, translate] = useState(false);
  const [goal, edit] = useState("creative confidence"),
    [tone, setTone] = useState("Gentle"),
    [voice, setVoice] = useState("I can");
  const verbs = serbian
    ? {
        Želim: "da negujem",
        Mogu: "da istražim",
        Biram: "da razvijam",
        Hoću: "da vežbam",
      }
    : {
        "I am": "making space for",
        "I can": "explore",
        "I choose": "to nurture",
        "I will": "practice",
      };
  const endings = serbian
    ? {
        Gentle: ["svojim tempom", "s pažnjom", "korak po korak"],
        Grounded: ["pet minuta dnevno", "malim koracima", "svakog jutra"],
        Powerful: ["hrabro", "i kada je teško", "od danas"],
        Poetic: [
          "kao seme u proleće",
          "između dva daha",
          "sa svakim novim danom",
        ],
      }
    : {
        Gentle: ["at my own pace", "with kindness", "one step at a time"],
        Grounded: [
          "for five minutes today",
          "with one small action",
          "in my next decision",
        ],
        Powerful: [
          "with conviction",
          "even when it feels difficult",
          "starting today",
        ],
        Poetic: [
          "like a seed in spring",
          "in the space between breaths",
          "as a new day unfolds",
        ],
      };
  return (
    <details className="box">
      <summary>Build an affirmation</summary>
      <div className="stack">
        <label>
          Language{" "}
          <select
            value={serbian ? "Serbian" : "English"}
            onChange={() => {
              translate(!serbian);
              setVoice(serbian ? "I can" : "Mogu");
              if (["creative confidence", "kreativnost"].includes(goal))
                edit(serbian ? "creative confidence" : "kreativnost");
            }}
          >
            <option>English</option>
            <option>Serbian</option>
          </select>
        </label>
        <label>
          Intention{" "}
          <input
            value={goal}
            maxLength={100}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <div className="row">
          <select
            aria-label="Perspective"
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
          >
            {Object.keys(verbs).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            aria-label="Tone"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
          >
            {Object.keys(endings).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        {goal.trim() &&
          endings[tone].map((end) => {
            const phrase =
              [voice, verbs[voice], goal.trim(), end].join(" ") + ".";
            return (
              <button key={end} onClick={() => choose(phrase)}>
                {phrase}
              </button>
            );
          })}
      </div>
    </details>
  );
}
