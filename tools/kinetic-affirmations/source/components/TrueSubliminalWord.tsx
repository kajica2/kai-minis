import React, { useState, useEffect, useMemo } from 'react';
import type { FontFamily } from '../types';

interface TrueSubliminalWordProps { affirmation: string; wordList: string[]; fontFamily: FontFamily }
export const TrueSubliminalWord: React.FC<TrueSubliminalWordProps> = ({ affirmation, wordList, fontFamily }) => {
  const choices = useMemo(() => [...new Set([...affirmation.split(/\s+/), ...wordList].map(w=>w.trim()).filter(w=>w.length>=3))], [affirmation, wordList]);
  const [index,setIndex] = useState(0);
  useEffect(()=>{setIndex(0); if(choices.length<2)return; const timer=setInterval(()=>setIndex(i=>(i+1)%choices.length),7000); return ()=>clearInterval(timer)},[choices]);
  if(!choices.length)return null;
  return <div className={`absolute left-1/2 top-[70%] -translate-x-1/2 z-20 text-center text-gray-300 text-2xl pointer-events-none font-${fontFamily}`} aria-hidden="true">{choices[index % choices.length]}</div>;
};
