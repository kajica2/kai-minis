import React, { useState, useEffect, useCallback } from 'react';
import { useWindowSize } from '../../hooks/useWindowSize';
import type { Word as WordType, SessionSettings } from '../../types';
import { DriftingWord } from '../DriftingWord';
import { WORD_LIST } from '../../constants';

interface MindfulObservationProps {
  sessionSettings: SessionSettings;
  onComplete: () => void;
  onBack: () => void;
}

const NEUTRAL_WORDS = ['Thinking', 'Feeling', 'Sensation', 'Sound', 'Breath', 'Observing', 'Awareness'];

export const MindfulObservation: React.FC<MindfulObservationProps> = ({ sessionSettings, onBack }) => {
  const { width, height } = useWindowSize();
  const [words, setWords] = useState<WordType[]>([]);
  const combinedWordList = [...WORD_LIST, ...NEUTRAL_WORDS];

  const createWord = useCallback((id: number): WordType => {
    const text = combinedWordList[Math.floor(Math.random() * combinedWordList.length)];
    const fromLeft = Math.random() > 0.5;
    return {
      id, text,
      top: height * 0.1 + Math.random() * height * 0.8,
      left: fromLeft ? -200 : width + 200, // Start off-screen
      size: 2 + Math.random() * 3,
      opacity: 0.5 + Math.random() * 0.4,
      duration: 25000 + Math.random() * 20000, // 25-45 seconds to cross
      rotation: 0, delay: 0, easing: 'linear', animationType: 'fadeInUp', // Not used
    };
  }, [width, height, combinedWordList]);
  
  useEffect(() => {
    if (width <= 0 || height <= 0) return;

    // Initial population
    const initialWords = Array.from({ length: 15 }, (_, i) => {
        const word = createWord(i);
        // Distribute them across the screen initially
        word.left = Math.random() * width;
        word.delay = Math.random() * 20000; // Staggered start times
        return word;
    });
    setWords(initialWords);

    const interval = setInterval(() => {
      setWords(prev => {
        const now = Date.now();
        const newWord = createWord(now);
        // Return a list with one old word replaced by a new one
        return [...prev.slice(1), newWord];
      });
    }, 3000); // Add a new word every 3 seconds

    return () => clearInterval(interval);
  }, [width, height, createWord]);

  return (
    <>
      <button
        onClick={onBack}
        className="absolute top-4 right-4 text-gray-600 hover:text-white transition-colors z-50"
        aria-label="Back to main menu"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="w-3 h-3 bg-gray-500 rounded-full animate-pulse" style={{ animationDuration: '4s' }}></div>
      </div>
      {words.map(word => (
        <DriftingWord key={word.id} word={word} fontFamily={sessionSettings.fontFamily} />
      ))}
    </>
  );
};