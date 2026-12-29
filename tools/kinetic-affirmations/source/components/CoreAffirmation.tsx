
import React from 'react';
import type { FontFamily } from '../types';

interface CoreAffirmationProps {
  text: string;
  fontFamily: FontFamily;
}

export const CoreAffirmation: React.FC<CoreAffirmationProps> = ({ text, fontFamily }) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
      <h1 
        className={`text-5xl text-gray-200 text-center max-w-3xl animate-breathe px-4 font-${fontFamily}`}
        style={{ textShadow: '0 0 15px rgba(255, 255, 255, 0.3)' }}
      >
        {text}
      </h1>
    </div>
  );
};