import React from "react";
import { WORD_LIST } from "../../constants";
import type { SessionSettings } from "../../types";

const vocabulary = [
  "Thinking",
  "Feeling",
  "Sensation",
  "Sound",
  "Breath",
  "Observing",
  "Awareness",
  ...WORD_LIST,
];
export function MindfulObservation({
  sessionSettings,
}: {
  sessionSettings: SessionSettings;
}) {
  return (
    <div className={"lanes font-" + sessionSettings.fontFamily}>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i}>
          <span
            style={{
              animationDuration: 29 + (i % 4) * 6 + "s",
              animationDelay: -(i * 13 + 8) + "s",
              animationDirection: i % 2 ? "reverse" : "normal",
              opacity: 0.48 + 0.38 * Math.sin(1 + i) ** 2,
            }}
          >
            {vocabulary[i * 5]}
          </span>
        </div>
      ))}
    </div>
  );
}
