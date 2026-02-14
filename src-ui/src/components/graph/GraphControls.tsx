import React from 'react';
import { Zap, RefreshCw } from 'lucide-react';
import Button from '../ui/Button';

export type LayoutDirection = 'LR' | 'TB';

export interface GraphControlsProps {
  direction: LayoutDirection;
  onDirectionChange: (d: LayoutDirection) => void;
  topN: number;
  onTopNChange: (n: number) => void;
  onFitView: () => void;
}

const topNOptions = [10, 25, 50, 100];

const GraphControls: React.FC<GraphControlsProps> = ({
  direction,
  onDirectionChange,
  topN,
  onTopNChange,
  onFitView,
}) => {
  return (
    <div className="flex items-center gap-2 rounded-lg border border bg-surface-1/90 px-3 py-2 backdrop-blur-sm shadow-lg">
      {/* Layout direction */}
      <div className="flex rounded-md border border overflow-hidden">
        <button
          onClick={() => onDirectionChange('LR')}
          className={`px-2.5 py-1 text-xs font-medium transition-colors ${
            direction === 'LR'
              ? 'bg-accent text-white'
              : 'bg-surface-2 text-secondary hover:text-primary'
          }`}
        >
          Horizontal
        </button>
        <button
          onClick={() => onDirectionChange('TB')}
          className={`px-2.5 py-1 text-xs font-medium transition-colors ${
            direction === 'TB'
              ? 'bg-accent text-white'
              : 'bg-surface-2 text-secondary hover:text-primary'
          }`}
        >
          Vertical
        </button>
      </div>

      {/* Separator */}
      <div className="h-5 w-px bg-surface-3" />

      {/* Top N */}
      <div className="flex items-center gap-1.5">
        <Zap className="h-3.5 w-3.5 text-secondary" />
        <select
          value={topN}
          onChange={(e) => onTopNChange(Number(e.target.value))}
          className="rounded border border bg-surface-2 px-2 py-1 text-xs text-primary focus:outline-none focus:border-accent"
        >
          {topNOptions.map((n) => (
            <option key={n} value={n}>
              Top {n}
            </option>
          ))}
        </select>
      </div>

      {/* Separator */}
      <div className="h-5 w-px bg-surface-3" />

      {/* Fit view */}
      <Button variant="ghost" size="sm" onClick={onFitView}>
        <RefreshCw className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
};

export default GraphControls;
