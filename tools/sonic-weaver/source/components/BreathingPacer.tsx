import React from 'react';
import { BreathingPhase } from '../types';

interface BreathingPacerProps {
  phase: BreathingPhase | null;
  duration: number;
  isPlaying: boolean;
}

const PHASE_CONFIG: Record<BreathingPhase, { label: string; scale: number; text: string; ringColor: string }> = {
    'inhale':   { label: 'Inhale',   scale: 1,    text: 'text-green-300',   ringColor: 'ring-green-500' },
    'hold-in':  { label: 'Hold',     scale: 1,    text: 'text-yellow-300',  ringColor: 'ring-yellow-500' },
    'exhale':   { label: 'Exhale',   scale: 0.5,  text: 'text-blue-300',    ringColor: 'ring-blue-500' },
    'hold-out': { label: 'Hold',     scale: 0.5,  text: 'text-gray-400',    ringColor: 'ring-gray-500' },
};

const holdTimerRadius = 38; // px
const holdTimerCircumference = 2 * Math.PI * holdTimerRadius;

// Statically define keyframes for the hold timer animation
const holdAnimationKeyframes = `
  @keyframes hold-progress {
    from { stroke-dashoffset: ${holdTimerCircumference}; }
    to { stroke-dashoffset: 0; }
  }
`;

export const BreathingPacer: React.FC<BreathingPacerProps> = ({ phase, duration, isPlaying }) => {
  const currentConfig = phase ? PHASE_CONFIG[phase] : PHASE_CONFIG['exhale']; // Default to exhale state for initial render
  const isHolding = isPlaying && (phase === 'hold-in' || phase === 'hold-out');

  // Use a smooth cubic bezier for breathing phases for a more natural feel
  const transitionTiming = 'cubic-bezier(0.65, 0, 0.35, 1)';

  const baseStyle: React.CSSProperties = {
    transition: `transform ${duration}s ${transitionTiming}`,
    transform: isPlaying ? `scale(${currentConfig.scale})` : 'scale(0.5)',
  };

  // Create a ripple effect with slightly different timings
  const ripple1Style: React.CSSProperties = { ...baseStyle };
  const ripple2Style: React.CSSProperties = {
    ...baseStyle,
    transitionDuration: `${duration * 0.9}s`,
    transitionDelay: `${duration * 0.05}s`,
  };

  const holdTimerStyle: React.CSSProperties = {
    strokeDasharray: holdTimerCircumference,
    strokeDashoffset: holdTimerCircumference,
    animation: isHolding ? `hold-progress ${duration}s linear forwards` : 'none',
    opacity: isHolding ? 1 : 0,
    transition: 'opacity 0.3s',
  };
  
  const ringColor = isPlaying ? currentConfig.ringColor : 'ring-gray-500';
  const textColor = isPlaying ? currentConfig.text : 'text-gray-400';

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-4">
      {/* Inject keyframes for hold animation */}
      <style>{holdAnimationKeyframes}</style>
      
      <div className="relative w-40 h-40 flex items-center justify-center">
        {/* Outer static ring that changes color with phase */}
        <div className={`absolute inset-0 rounded-full bg-gray-900/50 ring-2 ring-opacity-30 transition-all duration-500 ${ringColor}`}></div>

        {/* Animated ripples */}
        <div 
          className="absolute w-full h-full rounded-full bg-gray-700 opacity-50" 
          style={ripple1Style}
        />
        <div 
          className="absolute w-full h-full rounded-full bg-gray-700 opacity-75" 
          style={ripple2Style}
        />
        
        {/* Hold timer SVG */}
        <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 80 80">
            <circle
                className={`transition-colors duration-500 ${
                    phase === 'hold-in' ? 'stroke-yellow-400' : 'stroke-gray-500'
                }`}
                strokeWidth="2"
                fill="transparent"
                r={holdTimerRadius}
                cx="40"
                cy="40"
                style={holdTimerStyle}
            />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-xl font-bold transition-colors duration-500 ${textColor}`}>
                {isPlaying ? currentConfig.label : '...'}
            </span>
        </div>
      </div>
    </div>
  );
};
