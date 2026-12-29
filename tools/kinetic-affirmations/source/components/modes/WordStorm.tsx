import React, { useState, useEffect, useCallback } from 'react';
import { useWindowSize } from '../../hooks/useWindowSize';
import type { SessionSettings } from '../../types';

interface WordStormProps {
  words: string[];
  sessionSettings: SessionSettings;
  animationSpeed: number;
  onComplete: () => void;
  onBack: () => void;
}

interface FlyingWord {
  id: number;
  text: string;
  size: number;
  style: React.CSSProperties;
  // FIX: Added 'keyframes' property to the interface to match the object shape returned by createWord.
  keyframes: string;
}

export const WordStorm: React.FC<WordStormProps> = ({ words: wordList, sessionSettings, animationSpeed, onBack }) => {
  const { width, height } = useWindowSize();
  const [flyingWords, setFlyingWords] = useState<FlyingWord[]>([]);

  const createWord = useCallback((id: number): FlyingWord => {
    const text = wordList[Math.floor(Math.random() * wordList.length)];
    const size = 1.5 + Math.random() * 4; // font-size in rem
    const duration = (8 / animationSpeed) + Math.random() * 4;
    const delay = Math.random() * 5;
    const direction = Math.floor(Math.random() * 4); // 0: L-R, 1: R-L, 2: T-B, 3: B-T

    let startX, startY, endX, endY;

    switch (direction) {
        case 0: // Left to Right
            startX = -30; startY = Math.random() * 100;
            endX = 130; endY = Math.random() * 100;
            break;
        case 1: // Right to Left
            startX = 130; startY = Math.random() * 100;
            endX = -30; endY = Math.random() * 100;
            break;
        case 2: // Top to Bottom
            startX = Math.random() * 100; startY = -30;
            endX = Math.random() * 100; endY = 130;
            break;
        default: // Bottom to Top
            startX = Math.random() * 100; startY = 130;
            endX = Math.random() * 100; endY = -30;
            break;
    }
    
    const animationName = `fly-${id}`;
    const style: React.CSSProperties = {
      position: 'absolute',
      left: `${startX}vw`,
      top: `${startY}vh`,
      fontSize: `${size}rem`,
      color: `rgba(229, 231, 235, ${0.4 + Math.random() * 0.5})`,
      animation: `${animationName} ${duration}s linear ${delay}s forwards`,
      transform: `rotate(${Math.random() * 60 - 30}deg)`
    };

    const keyframes = `
      @keyframes ${animationName} {
        to {
          left: ${endX}vw;
          top: ${endY}vh;
          transform: rotate(${Math.random() * 180 - 90}deg);
        }
      }
    `;

    return { id, text, size, style, keyframes };
  }, [wordList, animationSpeed]);

  useEffect(() => {
    if (width <= 0 || height <= 0) return;

    // Use a temporary style element to inject dynamic keyframes
    const styleSheet = document.createElement("style");
    document.head.appendChild(styleSheet);
    
    const initialWords = Array.from({ length: 30 }, (_, i) => createWord(Date.now() + i));
    setFlyingWords(initialWords);
    styleSheet.innerHTML = initialWords.map(w => w.keyframes).join('\n');

    const interval = setInterval(() => {
      setFlyingWords(prevWords => {
        const newWord = createWord(Date.now());
        if (styleSheet) {
          styleSheet.innerHTML = [...prevWords.slice(1),newWord].map(w=>w.keyframes).join("\n");
        }
        return [...prevWords.slice(1), newWord];
      });
    }, 800 / animationSpeed); // Add new words faster with higher speed

    return () => {
        clearInterval(interval);
        document.head.removeChild(styleSheet);
    }
  }, [width, height, createWord, animationSpeed]);

  return (
    <div className="w-full h-full overflow-hidden">
      <button
        onClick={onBack}
        className="absolute top-4 right-4 text-gray-600 hover:text-white transition-colors z-50"
        aria-label="Back to main menu"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <div className="storm-static hidden flex-wrap gap-4 p-8 items-center justify-center h-full text-xl text-gray-300">{wordList.map((word,i)=><span key={i}>{word}</span>)}</div>
      {flyingWords.map(word => (
        <span key={word.id} className={`storm-word whitespace-nowrap font-${sessionSettings.fontFamily}`} style={word.style}>
          {word.text}
        </span>
      ))}
    </div>
  );
};