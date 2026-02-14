import React from 'react';
import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/react';
import { formatScore } from '../../lib/utils';
import { useThemeStore } from '../../stores/themeStore';

export interface JoinEdgeData {
  overallScore: number;
  riskBadge: 'SAFE' | 'WARNING' | 'RISKY';
  columnA: string;
  columnB: string;
  [key: string]: unknown;
}

const riskColor: Record<string, string> = {
  SAFE: '#22c55e',
  WARNING: '#f59e0b',
  RISKY: '#ef4444',
};

const JoinEdge: React.FC<EdgeProps> = (props) => {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, selected, data } = props;
  const d = data as JoinEdgeData;
  const color = riskColor[d.riskBadge] ?? '#6c63ff';
  const theme = useThemeStore((s) => s.theme);

  // Edge thickness proportional to score (1px at 0, 4px at 100)
  const strokeWidth = Math.max(1, Math.min(4, (d.overallScore / 100) * 4));

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const labelBg = theme === 'dark' ? '#161822' : '#f0f1f5';

  return (
    <>
      <BaseEdge
        id={props.id}
        path={edgePath}
        style={{
          stroke: color,
          strokeWidth,
          strokeDasharray: selected ? '6 3' : undefined,
          animation: selected ? 'dash 0.5s linear infinite' : undefined,
          filter: selected ? `drop-shadow(0 0 4px ${color})` : undefined,
        }}
      />

      {/* Score label */}
      <foreignObject
        x={labelX - 28}
        y={labelY - 12}
        width={56}
        height={24}
        requiredExtensions="http://www.w3.org/1999/xhtml"
      >
        <div
          className="flex items-center justify-center rounded-full text-[10px] font-semibold"
          style={{
            backgroundColor: labelBg,
            border: `1px solid ${color}`,
            color,
            width: '100%',
            height: '100%',
          }}
        >
          {formatScore(d.overallScore)}
        </div>
      </foreignObject>

      {/* CSS keyframes for dash animation */}
      {selected && (
        <style>{`
          @keyframes dash {
            to { stroke-dashoffset: -18; }
          }
        `}</style>
      )}
    </>
  );
};

export default JoinEdge;
