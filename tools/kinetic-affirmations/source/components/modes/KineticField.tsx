import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useWindowSize } from '../../hooks/useWindowSize';
import type { Word, SessionSettings, AnimationType } from '../../types';
import { NUM_FLASHING_WORDS } from '../../constants';
import { AnimatedWord } from '../AnimatedWord';
import { FlashingWord } from '../FlashingWord';
import { CoreAffirmation } from '../CoreAffirmation';
import { TrueSubliminalWord } from '../TrueSubliminalWord';

interface KineticFieldProps {
  affirmation: string;
  words: string[];
  sessionSettings: SessionSettings;
  animationSpeed: number;
  wordDensity: number;
  onComplete: () => void;
  onBack: () => void;
}

// Constants
const ANIMATION_TYPES: AnimationType[] = ['fadeInUp', 'fadeInLeft', 'zoomIn', 'pulseIn'];

const EASING_FUNCTIONS = [
  'ease-in-out',
  'ease-out',
  'cubic-bezier(0.68, -0.55, 0.27, 1.55)',
  'cubic-bezier(0.25, 0.1, 0.25, 1)',
  'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  'cubic-bezier(0.755, 0.05, 0.855, 0.06)',
  'cubic-bezier(0.39, 0.575, 0.565, 1)',
  'cubic-bezier(0.95, 0.05, 0.795, 0.035)',
  'cubic-bezier(0.075, 0.82, 0.165, 1)',
] as const;

const PULSE_EASING = 'cubic-bezier(0.445, 0.05, 0.55, 0.95)';

// Configuration constants
const CONFIG = {
  SIZE_MIN: 1,
  SIZE_RANGE: 2.5,
  SIZE_RANGE_FLASHING: 1,
  OPACITY_MIN: 0.5,
  OPACITY_RANGE: 0.5,
  ROTATION_RANGE: 20,
  DURATION_BASE: 800,
  DURATION_RANGE: 700,
  DURATION_PULSE_BASE: 1500,
  DURATION_PULSE_RANGE: 1000,
  REM_IN_PX: 16,
  WIDTH_MULTIPLIER: 0.55,
  WIDTH_MULTIPLIER_FLASHING: 0.6,
  OVERLAP_MARGIN: 5,
  BOUNDS_MARGIN: 10,
  SPIRAL_RADIUS_INCREMENT: 3.5,
  SPIRAL_ANGLE_INCREMENT: (Math.PI / 2) * 0.35,
  MAX_PLACEMENT_ATTEMPTS: 1000,
  CENTRAL_RESERVE_X: 0.2,
  CENTRAL_RESERVE_Y: 0.35,
  CENTRAL_RESERVE_WIDTH: 0.6,
  CENTRAL_RESERVE_HEIGHT: 0.3,
  ANIMATION_DELAY_INCREMENT: 25,
  REANIMATION_DELAY_MAX: 500,
} as const;

// Types
interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface WordDimensions {
  unrotatedWidth: number;
  unrotatedHeight: number;
  rotatedWidth: number;
  rotatedHeight: number;
}

// Utility functions
const randomInRange = (min: number, range: number): number => min + Math.random() * range;

// FIX: Allow the function to accept readonly arrays.
const randomElement = <T,>(array: readonly T[]): T => array[Math.floor(Math.random() * array.length)];

const doesOverlap = (boxA: BoundingBox, boxB: BoundingBox, margin = CONFIG.OVERLAP_MARGIN): boolean => {
  return !(
    boxA.x + boxA.width + margin <= boxB.x ||
    boxB.x + boxB.width + margin <= boxA.x ||
    boxA.y + boxA.height + margin <= boxB.y ||
    boxB.y + boxB.height + margin <= boxA.y
  );
};

const isWithinBounds = (box: BoundingBox, width: number, height: number, margin = CONFIG.BOUNDS_MARGIN): boolean => {
  return (
    box.x >= margin &&
    box.x + box.width <= width - margin &&
    box.y >= margin &&
    box.y + box.height <= height - margin
  );
};

const calculateRotatedDimensions = (
  width: number,
  height: number,
  rotationDegrees: number
): { rotatedWidth: number; rotatedHeight: number } => {
  const rotationRad = rotationDegrees * (Math.PI / 180);
  const cosTheta = Math.abs(Math.cos(rotationRad));
  const sinTheta = Math.abs(Math.sin(rotationRad));

  return {
    rotatedWidth: width * cosTheta + height * sinTheta,
    rotatedHeight: width * sinTheta + height * cosTheta,
  };
};

const estimateWordDimensions = (
  text: string,
  size: number,
  rotation: number,
  widthMultiplier: number = CONFIG.WIDTH_MULTIPLIER
): WordDimensions => {
  const unrotatedHeight = size * CONFIG.REM_IN_PX;
  const unrotatedWidth = text.length * unrotatedHeight * widthMultiplier + CONFIG.REM_IN_PX;

  const { rotatedWidth, rotatedHeight } = calculateRotatedDimensions(
    unrotatedWidth,
    unrotatedHeight,
    rotation
  );

  return { unrotatedWidth, unrotatedHeight, rotatedWidth, rotatedHeight };
};

// Word creation functions
const createWordBoilerplate = (activeWordList: string[], animationSpeed: number) => {
  const text = randomElement(activeWordList);
  const size = randomInRange(CONFIG.SIZE_MIN, CONFIG.SIZE_RANGE);
  const opacity = randomInRange(CONFIG.OPACITY_MIN, CONFIG.OPACITY_RANGE);
  const rotation = randomInRange(-CONFIG.ROTATION_RANGE, CONFIG.ROTATION_RANGE * 2);
  const animationType = randomElement(ANIMATION_TYPES);

  const durationBase = animationType === 'pulseIn' 
    ? CONFIG.DURATION_PULSE_BASE 
    : CONFIG.DURATION_BASE;
  const durationRange = animationType === 'pulseIn' 
    ? CONFIG.DURATION_PULSE_RANGE 
    : CONFIG.DURATION_RANGE;
  const duration = randomInRange(durationBase, durationRange) / animationSpeed;

  const easing = animationType === 'pulseIn' 
    ? PULSE_EASING 
    : randomElement(EASING_FUNCTIONS);

  return { text, size, opacity, rotation, duration, easing, animationType };
};

const createFlashingWord = (
  id: number,
  activeWordList: string[],
  width: number,
  height: number
): Word => {
  const text = randomElement(activeWordList);
  const size = randomInRange(CONFIG.SIZE_MIN, CONFIG.SIZE_RANGE_FLASHING);
  const estHeight = size * CONFIG.REM_IN_PX;
  const estWidth = text.length * estHeight * CONFIG.WIDTH_MULTIPLIER_FLASHING;

  return {
    id,
    text,
    top: Math.random() * Math.max(0, height - estHeight),
    left: Math.random() * Math.max(0, width - estWidth),
    size,
    opacity: 1,
    delay: 0,
    rotation: 0,
    duration: 0,
    easing: '',
    animationType: 'fadeInUp',
  };
};

// Placement algorithm
const findWordPlacement = (
  boilerplate: ReturnType<typeof createWordBoilerplate>,
  dimensions: WordDimensions,
  placedBoxes: BoundingBox[],
  width: number,
  height: number
): { top: number; left: number } | null => {
  let angle = Math.random() * 2 * Math.PI;
  let radius = 0;

  for (let attempt = 0; attempt < CONFIG.MAX_PLACEMENT_ATTEMPTS; attempt++) {
    const centerX = width / 2 + radius * Math.cos(angle);
    const centerY = height / 2 + radius * Math.sin(angle);

    const candidateBox: BoundingBox = {
      x: centerX - dimensions.rotatedWidth / 2,
      y: centerY - dimensions.rotatedHeight / 2,
      width: dimensions.rotatedWidth,
      height: dimensions.rotatedHeight,
    };

    // Check bounds first (faster than overlap check)
    if (!isWithinBounds(candidateBox, width, height)) {
      radius += CONFIG.SPIRAL_RADIUS_INCREMENT;
      angle += CONFIG.SPIRAL_ANGLE_INCREMENT;
      continue;
    }

    // Check overlaps
    const hasOverlap = placedBoxes.some(box => doesOverlap(candidateBox, box));

    if (!hasOverlap) {
      placedBoxes.push(candidateBox);
      return {
        top: centerY - dimensions.unrotatedHeight / 2,
        left: centerX - dimensions.unrotatedWidth / 2,
      };
    }

    // Update spiral parameters
    radius += CONFIG.SPIRAL_RADIUS_INCREMENT;
    angle += CONFIG.SPIRAL_ANGLE_INCREMENT;
  }

  return null;
};

const generateWords = (
  wordDensity: number,
  activeWordList: string[],
  animationSpeed: number,
  width: number,
  height: number
): Word[] => {
  const generatedWords: Word[] = [];
  const placedBoxes: BoundingBox[] = [];

  // Reserve central area for affirmation
  const centralBox: BoundingBox = {
    x: width * CONFIG.CENTRAL_RESERVE_X,
    y: height * CONFIG.CENTRAL_RESERVE_Y,
    width: width * CONFIG.CENTRAL_RESERVE_WIDTH,
    height: height * CONFIG.CENTRAL_RESERVE_HEIGHT,
  };
  placedBoxes.push(centralBox);

  for (let i = 0; i < wordDensity; i++) {
    const boilerplate = createWordBoilerplate(activeWordList, animationSpeed);
    const dimensions = estimateWordDimensions(
      boilerplate.text,
      boilerplate.size,
      boilerplate.rotation
    );

    const placement = findWordPlacement(boilerplate, dimensions, placedBoxes, width, height);

    if (placement) {
      generatedWords.push({
        ...boilerplate,
        id: i,
        top: placement.top,
        left: placement.left,
        delay: i * CONFIG.ANIMATION_DELAY_INCREMENT,
      });
    }
  }

  return generatedWords;
};

// Main component
export const KineticField: React.FC<KineticFieldProps> = ({
  affirmation,
  words: activeWordList,
  sessionSettings,
  animationSpeed,
  wordDensity,
  onBack,
}) => {
  const [words, setWords] = useState<Word[]>([]);
  const [flashingWords, setFlashingWords] = useState<Word[]>([]);
  const { width, height } = useWindowSize();

  // Memoize the word creation function to prevent unnecessary recreations
  const createWord = useCallback(
    () => createWordBoilerplate(activeWordList, animationSpeed),
    [activeWordList, animationSpeed]
  );

  const createFlashing = useCallback(
    (id: number) => createFlashingWord(id, activeWordList, width, height),
    [activeWordList, width, height]
  );

  // Generate initial words layout
  useEffect(() => {
    if (width <= 0 || height <= 0) {
      setWords([]);
      setFlashingWords([]);
      return;
    }

    const generatedWords = generateWords(
      wordDensity,
      activeWordList,
      animationSpeed,
      width,
      height
    );

    const generatedFlashing = Array.from(
      { length: NUM_FLASHING_WORDS },
      (_, i) => createFlashing(wordDensity + i)
    );

    setWords(generatedWords);
    setFlashingWords(generatedFlashing);
  }, [width, height, wordDensity, animationSpeed, activeWordList, createFlashing]);

  // Handle word animation completion
  const handleAnimationComplete = useCallback(
    (id: number) => {
      setWords(prevWords =>
        prevWords.map(word => {
          if (word.id !== id) return word;

          const boilerplate = createWord();
          return {
            ...boilerplate,
            id,
            top: word.top,
            left: word.left,
            delay: Math.random() * CONFIG.REANIMATION_DELAY_MAX,
          };
        })
      );
    },
    [createWord]
  );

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
      {words.map(word => (
        <AnimatedWord key={word.id} word={word} onComplete={handleAnimationComplete} fontFamily={sessionSettings.fontFamily} />
      ))}
      {flashingWords.map(word => (
        <FlashingWord key={word.id} word={word} fontFamily={sessionSettings.fontFamily}/>
      ))}
      {sessionSettings.visualSubliminal && (
        <TrueSubliminalWord affirmation={affirmation} wordList={activeWordList} fontFamily={sessionSettings.fontFamily} />
      )}
    </>
  );
};