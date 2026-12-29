
import React from 'react';
import type { Word, FontFamily } from '../types';

interface DriftingWordProps {
  word: Word;
  fontFamily: FontFamily;
}

export const DriftingWord: React.FC<DriftingWordProps> = React.memo(({ word, fontFamily }) => {
  const fromLeft = word.left < 0;

  const wrapperStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${word.top}px`,
    left: `0px`, // Animation handles positioning
    transform: `translateX(${word.left}px)`,
    animationName: fromLeft ? 'drift-rtl' : 'drift-ltr',
    animationDuration: `${word.duration}ms`,
    animationTimingFunction: 'linear',
    animationDelay: `${word.delay || 0}ms`,
    animationIterationCount: 'infinite',
  };

  const spanStyle: React.CSSProperties = {
    fontSize: `${word.size}rem`,
    color: `rgba(229, 231, 235, ${word.opacity})`, // text-gray-200 with opacity
  };

  return (
    <>
      <style>{`
        @keyframes drift-rtl {
          from { transform: translateX(-20vw); }
          to { transform: translateX(120vw); }
        }
        @keyframes drift-ltr {
          from { transform: translateX(120vw); }
          to { transform: translateX(-20vw); }
        }
      `}</style>
      <div style={wrapperStyle} aria-hidden="true">
        <span className={`whitespace-nowrap font-${fontFamily}`} style={spanStyle}>
          {word.text}
        </span>
      </div>
    </>
  );
});