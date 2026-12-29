
import React, { useState, useEffect, useRef } from 'react';
import type { Word, FontFamily } from '../types';

interface CalmWordProps {
  word: Word;
  fontFamily: FontFamily;
}

// Helper to generate randomized drift animation styles once per component instance
const getDriftStyle = (): React.CSSProperties => {
    const duration = 20 + Math.random() * 20; // 20-40 seconds for a very slow, organic drift
    const x1 = Math.random() * 10 - 5; // -5px to 5px
    const y1 = Math.random() * 10 - 5;
    const r1 = Math.random() * 1.5 - 0.75;   // -0.75deg to 0.75deg
    const x2 = Math.random() * 10 - 5;
    const y2 = Math.random() * 10 - 5;
    const r2 = Math.random() * 1.5 - 0.75;
    
    // FIX: Cast to React.CSSProperties to allow for custom properties (CSS variables).
    return {
        '--drift-x1': `${x1}px`,
        '--drift-y1': `${y1}px`,
        '--drift-r1': `${r1}deg`,
        '--drift-x2': `${x2}px`,
        '--drift-y2': `${y2}px`,
        '--drift-r2': `${r2}deg`,
        animation: `drift ${duration}s ease-in-out infinite alternate`,
    } as React.CSSProperties;
}

export const CalmWord: React.FC<CalmWordProps> = React.memo(({ word, fontFamily }) => {
  const [isVisible, setIsVisible] = useState(false);
  const driftStyle = useRef(getDriftStyle());

  useEffect(() => {
    const appearTimer = setTimeout(() => {
      setIsVisible(true);
    }, word.delay);

    return () => {
      clearTimeout(appearTimer);
    };
  }, [word.delay]);

  const wrapperStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${word.top}px`,
    left: `${word.left}px`,
    ...driftStyle.current,
  };

  const spanStyle: React.CSSProperties = {
    display: 'inline-block',
    fontSize: `${word.size}rem`,
    lineHeight: `${word.size * 0.9}rem`,
    opacity: isVisible ? word.opacity : 0,
    transform: `rotate(${word.rotation}deg) scale(${isVisible ? 1 : 0.95})`,
    transition: `opacity ${word.duration}ms ${word.easing}, transform ${word.duration}ms ${word.easing}`,
  };

  return (
    <div
      style={wrapperStyle}
      aria-hidden="true"
    >
        <span
          className={`text-gray-200 whitespace-nowrap font-${fontFamily}`}
          style={spanStyle}
        >
          {word.text}
        </span>
    </div>
  );
});