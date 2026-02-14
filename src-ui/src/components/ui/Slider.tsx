import React from 'react';
import { cn } from '../../lib/utils';

export interface SliderProps {
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  className?: string;
  formatValue?: (v: number) => string;
}

const Slider: React.FC<SliderProps> = ({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  onChange,
  className,
  formatValue,
}) => {
  const displayValue = formatValue ? formatValue(value) : String(value);

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-secondary">{label}</span>
          <span className="text-xs font-mono text-primary">{displayValue}</span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn(
          'w-full h-1.5 rounded-full appearance-none cursor-pointer',
          'bg-surface-3',
          '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4',
          '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent',
          '[&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:shadow-accent/30',
          '[&::-webkit-slider-thumb]:hover:bg-accent-dark',
          '[&::-webkit-slider-thumb]:transition-colors [&::-webkit-slider-thumb]:duration-150',
        )}
      />
    </div>
  );
};

export default Slider;
