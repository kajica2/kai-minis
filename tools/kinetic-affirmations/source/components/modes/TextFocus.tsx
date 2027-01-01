import React, { useState, useEffect, useMemo, useRef } from "react";
import type { SessionSettings } from "../../types";

interface TextFocusProps {
  text: string;
  wpm: number;
  sessionSettings: SessionSettings;
  onComplete: () => void;
  paused: boolean;
}

export const TextFocus: React.FC<TextFocusProps> = ({
  text,
  wpm,
  sessionSettings,
  paused,
}) => {
  const chunks = useMemo(() => {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];

    const result: string[] = [];
    let currentChunk = "";
    // This character limit is a heuristic to approximate a single line of text,
    // balancing readability with the goal of filling horizontal space.
    const MAX_CHUNK_LENGTH = 50;

    for (const word of words) {
      if (currentChunk.length === 0) {
        currentChunk = word;
      } else if (currentChunk.length + word.length + 1 <= MAX_CHUNK_LENGTH) {
        currentChunk += " " + word;
      } else {
        result.push(currentChunk);
        currentChunk = word;
      }
    }
    if (currentChunk) {
      result.push(currentChunk);
    }
    return result;
  }, [text]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const currentChunk = chunks[currentIndex] || "";
  const duration = (60000 * currentChunk.split(/\s+/).length) / wpm;
  const total = Math.max(
    400,
    duration *
      (/[.!?]$/.test(currentChunk) ? 2 : /[,;:]$/.test(currentChunk) ? 1.5 : 1),
  );
  const position = useRef({ index: 0, elapsed: 0 });
  useEffect(() => {
    if (position.current.index !== currentIndex)
      position.current = { index: currentIndex, elapsed: 0 };
    if (paused || !currentChunk) return;
    const start = performance.now();
    const timer = window.setTimeout(
      () => setCurrentIndex((i) => i + 1),
      Math.max(0, total - position.current.elapsed),
    );
    return () => {
      clearTimeout(timer);
      position.current.elapsed += performance.now() - start;
    };
  }, [currentIndex, currentChunk, paused, total]);
  // Leave rapid lines fully visible, including after seeks and while paused.
  const fade = total >= 1000 ? Math.min(180, total * 0.1) : 0;
  const lineStyle = fade
    ? {
        animation:
          "read-in " +
          fade +
          "ms ease-out, read-out " +
          fade +
          "ms ease-in " +
          (total - fade) +
          "ms forwards",
      }
    : undefined;

  const handleRestart = () => setCurrentIndex(0);

  const handleSeek = (delta: number) => {
    setCurrentIndex((prev) =>
      Math.max(0, Math.min(chunks.length - 1, prev + delta)),
    );
  };

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center text-gray-200 font-${sessionSettings.fontFamily}`}
    >
      <div className="w-full text-center px-4" style={{ height: "8rem" }}>
        <span
          className="text-2xl sm:text-5xl break-words reading-line"
          style={lineStyle}
          key={currentIndex}
        >
          {currentChunk}
        </span>
      </div>

      <div className="absolute bottom-28 w-full px-10">
        <div className="w-full bg-gray-700 h-1 rounded-full">
          <div
            className="bg-blue-500 h-1 rounded-full"
            style={{
              width: `${Math.min(100, (currentIndex / (chunks.length - 1 || 1)) * 100)}%`,
              transition: "width 0.2s linear",
            }}
          ></div>
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-2">
          <span>
            Line {Math.min(currentIndex + 1, chunks.length)} / {chunks.length}
          </span>
          <span>{wpm} WPM</span>
        </div>
      </div>

      <div
        className="absolute bottom-40 flex space-x-6 text-gray-500"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={() => handleSeek(-5)} className="hover:text-white">
          « 5
        </button>
        <button onClick={() => handleSeek(5)} className="hover:text-white">
          5 »
        </button>
      </div>

      {currentIndex >= chunks.length && (
        <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-3xl mb-4">End of Text</h2>
            <button
              onClick={handleRestart}
              className="px-4 py-2 bg-blue-600 rounded-md text-white hover:bg-blue-500 transition-colors"
            >
              Read Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
