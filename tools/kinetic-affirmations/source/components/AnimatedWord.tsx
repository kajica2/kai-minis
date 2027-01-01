import React, { useState, useEffect, useRef } from "react";
import type { Word, FontFamily } from "../types";

interface AnimatedWordProps {
  word: Word;
  paused?: boolean;
  onComplete: (id: number) => void;
  fontFamily: FontFamily;
}

// Helper to generate randomized drift animation styles once per component instance
const getDriftStyle = (): React.CSSProperties => {
  const duration = 15 + Math.random() * 15; // 15-30 seconds for a slow, organic drift
  const x1 = Math.random() * 12 - 6; // -6px to 6px
  const y1 = Math.random() * 12 - 6;
  const r1 = Math.random() * 2 - 1; // -1deg to 1deg
  const x2 = Math.random() * 12 - 6;
  const y2 = Math.random() * 12 - 6;
  const r2 = Math.random() * 2 - 1;

  // FIX: Cast to React.CSSProperties to allow for custom properties (CSS variables).
  return {
    "--drift-x1": `${x1}px`,
    "--drift-y1": `${y1}px`,
    "--drift-r1": `${r1}deg`,
    "--drift-x2": `${x2}px`,
    "--drift-y2": `${y2}px`,
    "--drift-r2": `${r2}deg`,
    animation: `drift ${duration}s ease-in-out infinite alternate`,
  } as React.CSSProperties;
};

const getInitialTransform = (word: Word): string => {
  switch (word.animationType) {
    case "fadeInUp":
      return `translate(0, 20px) scale(1) rotate(${word.rotation - 10}deg)`;
    case "fadeInLeft":
      return `translate(-20px, 0) scale(1) rotate(${word.rotation - 10}deg)`;
    case "zoomIn":
      return `translate(0, 0) scale(0.8) rotate(${word.rotation - 5}deg)`;
    case "pulseIn":
      return `translate(0, 0) scale(0.9) rotate(${word.rotation}deg)`;
    default:
      return `translate(0, 20px) scale(1) rotate(${word.rotation - 10}deg)`;
  }
};

const getVisibleTransform = (word: Word): string => {
  return `translate(0, 0) scale(1) rotate(${word.rotation}deg)`;
};

export const AnimatedWord: React.FC<AnimatedWordProps> = React.memo(
  ({ word, onComplete, fontFamily, paused }) => {
    const [isVisible, setIsVisible] = useState(false);
    const driftStyle = useRef(getDriftStyle());

    useEffect(() => {
      if (paused) return;
      let appearTimer: ReturnType<typeof setTimeout>;
      let disappearTimer: ReturnType<typeof setTimeout>;
      let completeTimer: ReturnType<typeof setTimeout>;

      appearTimer = setTimeout(() => {
        setIsVisible(true);

        // Keep text visible for 4–10 seconds.
        const visibleDuration = 4000 + Math.random() * 6000;
        disappearTimer = setTimeout(() => {
          setIsVisible(false);

          // After the disappear animation finishes (word.duration), call onComplete
          completeTimer = setTimeout(() => {
            onComplete(word.id);
          }, word.duration);
        }, visibleDuration);
      }, word.delay);

      return () => {
        clearTimeout(appearTimer);
        clearTimeout(disappearTimer);
        clearTimeout(completeTimer);
      };
    }, [word, onComplete, paused]);

    const wrapperStyle: React.CSSProperties = {
      position: "absolute",
      top: `${word.top}px`,
      left: `${word.left}px`,
      ...(isVisible ? driftStyle.current : {}),
    };

    const spanStyle: React.CSSProperties = {
      display: "inline-block",
      fontSize: `${word.size}rem`,
      lineHeight: `${word.size * 0.9}rem`,
      opacity: isVisible ? word.opacity : 0,
      transform: isVisible
        ? getVisibleTransform(word)
        : getInitialTransform(word),
      transitionProperty: "opacity, transform",
      transitionDuration: `${word.duration}ms`,
      transitionTimingFunction: word.easing,
      animation: isVisible
        ? `accent-glow ${word.duration * 2}ms ease-out forwards`
        : "none",
    };

    return (
      <div style={wrapperStyle} aria-hidden="true">
        <span
          className={`text-gray-200 whitespace-nowrap font-${fontFamily}`}
          style={spanStyle}
        >
          {word.text}
        </span>
      </div>
    );
  },
);
