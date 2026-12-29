
import React from 'react';
import { Tooltip } from './Tooltip';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  accentColor?: string;
  tooltipText?: string;
}

export const Slider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  accentColor = 'accent-teal-500',
  tooltipText,
}) => {
  return (
    <div className="w-full">
      <div className="flex justify-between items-baseline mb-1">
        <div className="flex items-center gap-1.5">
            <label className="text-sm font-medium text-gray-300">{label}</label>
            {tooltipText && <Tooltip text={tooltipText} />}
        </div>
        <span className="text-sm font-mono text-teal-400 bg-gray-700 px-2 py-0.5 rounded">
          {value.toFixed(1)} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        className={`w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer ${accentColor}`}
      />
    </div>
  );
};
