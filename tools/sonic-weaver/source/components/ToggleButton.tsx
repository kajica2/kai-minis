
import React from 'react';
import { PlayIcon, StopIcon } from './icons';

interface ToggleButtonProps {
  isActive: boolean;
  onClick: () => void;
  activeColor?: string;
  inactiveColor?: string;
}

export const ToggleButton: React.FC<ToggleButtonProps> = ({
  isActive,
  onClick,
  activeColor = 'bg-teal-500 hover:bg-teal-600',
  inactiveColor = 'bg-gray-600 hover:bg-gray-500',
}) => {
  const baseClasses = 'w-16 h-16 rounded-full flex items-center justify-center text-white transition-all duration-300 ease-in-out transform hover:scale-105 shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900';
  const colorClasses = isActive ? activeColor : inactiveColor;
  const ringColor = isActive ? 'focus:ring-teal-500' : 'focus:ring-gray-500';

  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${colorClasses} ${ringColor}`}
      aria-pressed={isActive}
    >
      {isActive ? <StopIcon className="w-8 h-8" /> : <PlayIcon className="w-8 h-8" />}
    </button>
  );
};
