
import React, { useState, useEffect } from 'react';

type BreathingPhase = 'Get Ready' | 'Inhale' | 'Exhale';

interface BreathingPacemakerProps {
  onComplete: () => void;
  onPhaseChange?: (phase: BreathingPhase) => void;
}

const INHALE_DURATION = 4000;
const EXHALE_DURATION = 6000;
const TOTAL_CYCLES = 4;
const CYCLE_DURATION = INHALE_DURATION + EXHALE_DURATION;

export const BreathingPacemaker: React.FC<BreathingPacemakerProps> = ({ onComplete, onPhaseChange }) => {
  const [phase, setPhase] = useState<BreathingPhase>('Get Ready');
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  useEffect(() => {
    const initialTimeout = setTimeout(() => {
      setPhase('Inhale');
      setCycle(1);
    }, 2000); // Initial delay to get ready

    return () => clearTimeout(initialTimeout);
  }, []);

  useEffect(() => {
    if (cycle === 0) return;

    if (cycle > TOTAL_CYCLES) {
      // Fade out and complete
      const completeTimeout = setTimeout(onComplete, 1500);
      return () => clearTimeout(completeTimeout);
    }

    const inhaleTimeout = setTimeout(() => {
      setPhase('Exhale');
    }, INHALE_DURATION);

    const exhaleTimeout = setTimeout(() => {
      setPhase('Inhale');
      setCycle(c => c + 1);
    }, CYCLE_DURATION);

    return () => {
      clearTimeout(inhaleTimeout);
      clearTimeout(exhaleTimeout);
    };
  }, [cycle, onComplete]);

  const getCircleStyle = (): React.CSSProperties => {
    switch (phase) {
      case 'Inhale':
        return { transform: 'scale(1.2)', transitionDuration: `${INHALE_DURATION}ms` };
      case 'Exhale':
        return { transform: 'scale(0.8)', transitionDuration: `${EXHALE_DURATION}ms` };
      default: // 'Get Ready'
        return { transform: 'scale(0.8)', transitionDuration: '1500ms' };
    }
  };
  
  const isFinished = cycle > TOTAL_CYCLES;

  return (
    <div className={`w-screen h-screen bg-black flex flex-col items-center justify-center font-mono text-gray-400 transition-opacity duration-1000 ${isFinished ? 'opacity-0' : 'opacity-100'}`}>
        <div 
            className="w-48 h-48 rounded-full border border-gray-700 bg-gray-900 bg-opacity-30 transition-transform ease-in-out"
            style={getCircleStyle()}
        ></div>
        <p className="absolute text-2xl text-white tracking-widest transition-opacity duration-1000"
           style={{ opacity: isFinished ? 0 : 1 }}
        >
            {phase}
        </p>
        <p className="absolute bottom-10 text-sm text-gray-600">
            {cycle > 0 && cycle <= TOTAL_CYCLES ? `Cycle ${cycle} of ${TOTAL_CYCLES}` : 'Follow comfortably, or skip.'}
        </p>

        <button 
            onClick={onComplete}
            className="absolute bottom-8 right-16 text-xs text-gray-300 hover:text-white transition-colors"
            aria-label="Skip breathing exercise"
        >
            Skip
        </button>

        <style>{`
            @keyframes fadeInDelayed {
                0% { opacity: 0; }
                60% { opacity: 0; } /* Start fading in after a delay */
                100% { opacity: 1; }
            }
            .animate-fade-in-delayed {
                animation: fadeInDelayed 3s ease-in forwards;
            }
        `}</style>
    </div>
  );
};
