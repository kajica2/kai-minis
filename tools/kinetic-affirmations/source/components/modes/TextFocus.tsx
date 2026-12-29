import React, { useState, useEffect, useMemo } from 'react';
import type { SessionSettings } from '../../types';

interface TextFocusProps {
  text: string;
  wpm: number;
  sessionSettings: SessionSettings;
  onComplete: () => void;
  onBack: () => void;
}

export const TextFocus: React.FC<TextFocusProps> = ({ text, wpm, sessionSettings, onBack }) => {
  const chunks = useMemo(() => {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];

    const result: string[] = [];
    let currentChunk = '';
    // This character limit is a heuristic to approximate a single line of text,
    // balancing readability with the goal of filling horizontal space.
    const MAX_CHUNK_LENGTH = 50; 

    for (const word of words) {
        if (currentChunk.length === 0) {
            currentChunk = word;
        } else if (currentChunk.length + word.length + 1 <= MAX_CHUNK_LENGTH) {
            currentChunk += ' ' + word;
        } else {
            result.push(currentChunk);
            currentChunk = word;
        }
    }
    if (currentChunk) {
        result.push(currentChunk);
    }
    return result;
  }, [text]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || currentIndex >= chunks.length) return;

    const currentChunk = chunks[currentIndex];
    const wordCount = currentChunk.split(/\s+/).length;
    
    // Calculate how long this chunk should be displayed based on its word count and the target WPM
    const delay = (wordCount / wpm) * 60 * 1000;
    
    // Add extra delay for punctuation at the end of a line to create a more natural reading rhythm
    const lastChar = currentChunk.slice(-1);
    const punctuationDelay = (lastChar === ',' || lastChar === ';' || lastChar === ':') 
        ? delay * 0.5 
        : (lastChar === '.' || lastChar === '!' || lastChar === '?') 
            ? delay * 1.0 
            : 0;
    
    const totalDelay = Math.max(400, delay + punctuationDelay); // Ensure a minimum display time

    const timer = setTimeout(() => {
      setCurrentIndex(prev => prev + 1);
    }, totalDelay);

    return () => clearTimeout(timer);
  }, [currentIndex, chunks, wpm, isPaused]);
  
  const handleRestart = () => setCurrentIndex(0);
  const handleTogglePause = () => setIsPaused(prev => !prev);
  const handleSeek = (delta: number) => {
    setCurrentIndex(prev => Math.max(0, Math.min(chunks.length -1, prev + delta)));
  }

  const currentChunk = chunks[currentIndex] || '';

  return (
    <div className={`w-full h-full flex flex-col items-center justify-center text-gray-200 font-${sessionSettings.fontFamily}`} onClick={handleTogglePause}>
      <button
        onClick={(e) => { e.stopPropagation(); onBack(); }}
        className="absolute top-4 right-4 text-gray-600 hover:text-white transition-colors z-50"
        aria-label="Back to main menu"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <div className="w-full text-center px-4" style={{height: '8rem'}}>
        <span className="text-3xl sm:text-6xl transition-opacity duration-300 break-words" key={currentIndex}>
            {currentChunk}
        </span>
      </div>

      <div className="absolute bottom-10 w-full px-10">
        <div className="w-full bg-gray-700 h-1 rounded-full">
            <div 
                className="bg-blue-500 h-1 rounded-full"
                style={{ width: `${Math.min(100, (currentIndex / (chunks.length -1 || 1)) * 100)}%`, transition: 'width 0.2s linear' }}
            ></div>
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>Line {Math.min(currentIndex + 1, chunks.length)} / {chunks.length}</span>
            <span>{wpm} WPM</span>
        </div>
      </div>
      
      <div className="absolute bottom-20 flex space-x-6 text-gray-500" onClick={e => e.stopPropagation()}>
         <button onClick={() => handleSeek(-5)} className="hover:text-white">« 5</button>
         <button onClick={handleRestart} className="hover:text-white">Restart</button>
         <button onClick={handleTogglePause} className="hover:text-white">{isPaused ? 'Play' : 'Pause'}</button>
         <button onClick={() => handleSeek(5)} className="hover:text-white">5 »</button>
      </div>

      {currentIndex >= chunks.length && (
        <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center">
            <div className="text-center">
                <h2 className="text-3xl mb-4">End of Text</h2>
                <button onClick={handleRestart} className="px-4 py-2 bg-blue-600 rounded-md text-white hover:bg-blue-500 transition-colors">Read Again</button>
            </div>
        </div>
      )}
    </div>
  );
};