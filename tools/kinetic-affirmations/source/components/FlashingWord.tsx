import React from 'react';
import type { Word, FontFamily } from '../types';
interface FlashingWordProps { word: Word; fontFamily: FontFamily }
export const FlashingWord: React.FC<FlashingWordProps> = ({ word, fontFamily }) => (
  <span className={`absolute text-white whitespace-nowrap slow-accent font-${fontFamily}`}
        style={{top:word.top,left:word.left,fontSize:`${word.size}rem`,animationDelay:`${-(word.id%7)}s`}}
        aria-hidden="true">{word.text}</span>
);
