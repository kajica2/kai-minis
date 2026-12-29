import React from 'react';
import { ControlSlider } from './ControlSlider';
import { NoiseType } from '../types';

interface NoiseGeneratorControlProps {
  type: NoiseType;
  volume: number;
  onVolumeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  filter: number;
  onFilterChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  sweepActive?: boolean;
}

export const NoiseGeneratorControl: React.FC<NoiseGeneratorControlProps> = ({
  type,
  volume,
  onVolumeChange,
  filter,
  onFilterChange,
  disabled,
  sweepActive,
}) => {
  const color = type === NoiseType.White ? 'border-gray-400' : 'border-red-900';
  return (
    <div className={`p-4 bg-gray-800/50 rounded-lg border ${color} space-y-4`}>
      <h3 className="font-bold text-lg text-center">{type} Noise</h3>
      <ControlSlider
        label="Volume"
        value={volume}
        onChange={onVolumeChange}
        max={0.2}
        disabled={disabled}
      />
      <ControlSlider
        label="Filter (Hz)"
        value={filter}
        onChange={onFilterChange}
        min={20}
        max={20000}
        step={10}
        disabled={disabled || sweepActive}
      />
    </div>
  );
};