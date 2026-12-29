import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useWindowSize } from '../../hooks/useWindowSize';
import type { Word, SessionSettings } from '../../types';
import { CalmWord } from '../CalmWord';
import { CoreAffirmation } from '../CoreAffirmation';
import { TrueSubliminalWord } from '../TrueSubliminalWord';

interface SubliminalFieldProps {
  affirmation: string;
  words: string[];
  sessionSettings: SessionSettings;
  animationSpeed: number;
  wordDensity: number;
  onComplete: () => void;
  onBack: () => void;
}

type PlacedBox = { x: number; y: number; width: number; height: number; };

const doesOverlap = (boxA: PlacedBox, boxB: PlacedBox) => {
    const margin = 10; // Increased margin for better spacing
    return !(
        boxA.x + boxA.width + margin <= boxB.x || boxB.x + boxB.width + margin <= boxA.x ||
        boxA.y + boxA.height + margin <= boxB.y || boxB.y + boxB.height + margin <= boxA.y
    );
};

export const SubliminalField: React.FC<SubliminalFieldProps> = ({ affirmation, words: activeWordList, sessionSettings, animationSpeed, wordDensity, onBack }) => {
  const [words, setWords] = useState<Word[]>([]);
  const { width, height } = useWindowSize();
  const placedBoxesRef = useRef<PlacedBox[]>([]);
  const wordIdCounterRef = useRef(0);

  const attemptToPlaceWord = useCallback((): Word | null => {
    if (!width || !height || activeWordList.length === 0) return null;

    const randomWordText = activeWordList[Math.floor(Math.random() * activeWordList.length)];
    const size = 1.2 + Math.random() * 3; // Font size in rem
    const rotation = Math.random() * 12 - 6; // -6 to 6 degrees

    const remInPx = 16;
    const unrotatedHeight = size * remInPx * 0.9;
    const unrotatedWidth = randomWordText.length * unrotatedHeight * 0.5;
    
    const rotationRad = rotation * (Math.PI / 180);
    const cosTheta = Math.abs(Math.cos(rotationRad));
    const sinTheta = Math.abs(Math.sin(rotationRad));
    const rotatedWidth = unrotatedWidth * cosTheta + unrotatedHeight * sinTheta;
    const rotatedHeight = unrotatedWidth * sinTheta + unrotatedHeight * cosTheta;

    const MAX_ATTEMPTS = 50;
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
        const left = Math.random() * (width - rotatedWidth);
        const top = Math.random() * (height - rotatedHeight);
        
        const currentBox: PlacedBox = { x: left, y: top, width: rotatedWidth, height: rotatedHeight };

        if (!placedBoxesRef.current.some(box => doesOverlap(currentBox, box))) {
            placedBoxesRef.current.push(currentBox);
            return {
                id: wordIdCounterRef.current++,
                text: randomWordText,
                top, left, size, rotation,
                opacity: 0.4 + Math.random() * 0.4,
                delay: Math.random() * 500,
                duration: (1500 + Math.random() * 1000) / animationSpeed,
                easing: 'ease-out',
                animationType: 'fadeInUp', // Placeholder
            };
        }
    }
    return null; // Failed to place word
  }, [width, height, activeWordList, animationSpeed]);

  useEffect(() => {
    if (width > 0 && height > 0) {
      // Reset for responsiveness
      placedBoxesRef.current = [];
      wordIdCounterRef.current = 0;

      // Reserve space for the core affirmation so words don't overlap it
      const centralBox = { x: width * 0.2, y: height * 0.4, width: width * 0.6, height: height * 0.2 };
      placedBoxesRef.current.push(centralBox);

      const addWord = () => {
        if (placedBoxesRef.current.length >= wordDensity + 1) {
            return; // Stop adding words if density is reached
        }
        const newWord = attemptToPlaceWord();
        if (newWord) {
            setWords(prev => [...prev, newWord]);
        }
      }
      
      const wordsPerSecond = 5 * animationSpeed;
      const interval = setInterval(addWord, 1000 / wordsPerSecond);

      return () => clearInterval(interval);

    } else {
        setWords([]);
        placedBoxesRef.current = [];
    }
  }, [width, height, wordDensity, animationSpeed, attemptToPlaceWord]);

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
      <CoreAffirmation text={affirmation} fontFamily={sessionSettings.fontFamily} />
      {words.map((word) => <CalmWord key={word.id} word={word} fontFamily={sessionSettings.fontFamily} />)}
      {sessionSettings.visualSubliminal && <TrueSubliminalWord affirmation={affirmation} wordList={activeWordList} fontFamily={sessionSettings.fontFamily} />}
    </>
  );
};