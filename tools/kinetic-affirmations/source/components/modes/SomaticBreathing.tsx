import React, { useState, useEffect } from 'react';
import { BreathingPacemaker } from '../BreathingPacemaker';

type BreathingPhase = 'Get Ready' | 'Inhale' | 'Exhale';

interface SomaticBreathingProps {
  onComplete: () => void;
  onBack: () => void;
}

export const SomaticBreathing: React.FC<SomaticBreathingProps> = ({ onComplete, onBack }) => {
  const [phase, setPhase] = useState<BreathingPhase>('Get Ready');
  const [bgColor, setBgColor] = useState('bg-black');

  useEffect(() => {
    switch (phase) {
      case 'Inhale':
        setBgColor('bg-blue-900');
        break;
      case 'Exhale':
        setBgColor('bg-gray-900');
        break;
      default:
        setBgColor('bg-black');
        break;
    }
  }, [phase]);

  return (
    <div className={`w-screen h-screen transition-colors duration-[3000ms] ease-in-out ${bgColor}`}>
      <button
        onClick={onBack}
        className="absolute top-4 right-4 text-gray-600 hover:text-white transition-colors z-50"
        aria-label="Back to main menu"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <BreathingPacemaker onComplete={onComplete} onPhaseChange={setPhase} />
    </div>
  );
};
