import React from 'react';
import { ToggleButton } from './ToggleButton';
import { ChevronDownIcon, TrashIcon } from './icons';

interface GeneratorControlProps {
  title: string;
  icon: React.ReactNode;
  isActive: boolean;
  onToggle: () => void;
  onRemove?: () => void;
  children: React.ReactNode;
  accentColor: string;
  visualizer?: React.ReactNode;
  advancedControls?: React.ReactNode;
  isAdvancedVisible?: boolean;
  onToggleAdvanced?: () => void;
}

export const GeneratorControl: React.FC<GeneratorControlProps> = ({
  title,
  icon,
  isActive,
  onToggle,
  onRemove,
  children,
  accentColor,
  visualizer,
  advancedControls,
  isAdvancedVisible,
  onToggleAdvanced,
}) => {
  const accentName = accentColor.split('-')[1];
  const borderColor = `border-${accentName}-500`;
  const shadowColor = `shadow-${accentName}-500/20`;

  return (
    <div className={`relative bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-transparent transition-all duration-300 ${isActive ? `${borderColor} ${shadowColor}` : 'border-gray-700'}`}>
      {onRemove && (
        <button 
          onClick={onRemove} 
          className="absolute top-2 right-2 p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
          aria-label="Remove layer"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      )}
      <div className="flex flex-col md:flex-row items-center gap-6">
        <div className="flex-shrink-0">
          <ToggleButton isActive={isActive} onClick={onToggle} activeColor={`bg-${accentName}-500 hover:bg-${accentName}-600`} />
        </div>
        <div className="w-full flex-grow">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className={`text-${accentName}-400`}>{icon}</div>
              <h3 className="text-xl font-bold text-white tracking-wider">{title}</h3>
            </div>
            {onToggleAdvanced && (
              <button onClick={onToggleAdvanced} className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors mb-4">
                <span>Advanced</span>
                <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${isAdvancedVisible ? 'rotate-180' : ''}`} />
              </button>
            )}
          </div>
          <div className="space-y-4">
            {children}
          </div>
          {visualizer}
        </div>
      </div>
      {isAdvancedVisible && (
        <div className="mt-4 pt-4 border-t border-gray-700/50 space-y-4">
            {advancedControls}
        </div>
      )}
    </div>
  );
};
