import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useWindowSize } from '../../hooks/useWindowSize';
import { AnimatedWord } from '../AnimatedWord';
import type { Word, SessionSettings, AnimationType } from '../../types';
import { WORD_LIST } from '../../constants';

interface ThoughtReframingProps {
  negativeThought: string;
  animationSpeed: number;
  sessionSettings: SessionSettings;
  onComplete: () => void;
  onBack: () => void;
}

const EASING_FUNCTIONS = ['ease-in-out', 'ease-out', 'cubic-bezier(0.68, -0.55, 0.27, 1.55)'];

export const ThoughtReframing: React.FC<ThoughtReframingProps> = ({ negativeThought, animationSpeed, sessionSettings, onBack }) => {
  const { width, height } = useWindowSize();
  const [positiveWords, setPositiveWords] = useState<Word[]>([]);
  
  const negativeLetters = useMemo(() => 
    negativeThought.split('').map((char, index) => ({ char, id: index, visible: true })),
    [negativeThought]
  );
  const [visibleLetters, setVisibleLetters] = useState(negativeLetters);

  const createPositiveWord = useCallback((id: number): Word => {
    const ANIMATION_TYPES: AnimationType[] = ['fadeInUp', 'fadeInLeft', 'zoomIn'];
    const text = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
    return {
      id, text,
      top: Math.random() * height * 0.8 + height * 0.1,
      left: Math.random() * width * 0.8 + width * 0.1,
      size: 1.5 + Math.random() * 3,
      opacity: 0.6 + Math.random() * 0.4,
      rotation: Math.random() * 30 - 15,
      duration: (1000 + Math.random() * 800) / animationSpeed,
      easing: EASING_FUNCTIONS[Math.floor(Math.random() * EASING_FUNCTIONS.length)],
      animationType: ANIMATION_TYPES[Math.floor(Math.random() * ANIMATION_TYPES.length)],
      delay: Math.random() * 500,
    };
  }, [width, height, animationSpeed]);

  const handleWordComplete = useCallback((id: number) => {
    // When a positive word has faded out, replace it with a new one
    setPositiveWords(prev => prev.map(word => word.id === id ? createPositiveWord(id) : word));

    // And dissolve one of the negative letters
    setVisibleLetters(prevLetters => {
      const visibleIndices = prevLetters
        .map((letter, index) => (letter.visible ? index : -1))
        .filter(index => index !== -1);
      
      if (visibleIndices.length > 0) {
        const indexToHide = visibleIndices[Math.floor(Math.random() * visibleIndices.length)];
        const newLetters = [...prevLetters];
        newLetters[indexToHide] = { ...newLetters[indexToHide], visible: false };
        return newLetters;
      }
      return prevLetters;
    });
  }, [createPositiveWord]);
  
  useEffect(() => {
    // Initial population of positive words
    if (width > 0 && height > 0) {
      const initialWords = Array.from({ length: 25 }, (_, i) => createPositiveWord(i));
      setPositiveWords(initialWords);
    }
  }, [width, height, createPositiveWord]);

  return (
    <div className="w-full h-full flex items-center justify-center">
      <button
        onClick={onBack}
        className="absolute top-4 right-4 text-gray-600 hover:text-white transition-colors z-50"
        aria-label="Back to main menu"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <div className="absolute inset-0 z-0">
        {positiveWords.map(word => (
          <AnimatedWord key={word.id} word={word} onComplete={handleWordComplete} fontFamily={sessionSettings.fontFamily} />
        ))}
      </div>
      <h1 className={`text-4xl md:text-5xl text-center max-w-4xl z-10 px-4 font-${sessionSettings.fontFamily}`}>
        {visibleLetters.map(({ char, id, visible }) => (
          <span key={id} className={`transition-opacity duration-1000 ${visible ? 'text-gray-700' : 'text-transparent'}`}>
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </h1>
    </div>
  );
};