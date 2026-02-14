import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Table2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface TableNodeData {
  schema: string;
  tableName: string;
  columnCount: number;
  hasJoins: boolean;
  comments: string | null;
  [key: string]: unknown;
}

const TableNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as TableNodeData;

  return (
    <div
      className={cn(
        'rounded-lg border-2 bg-surface-2 px-4 py-3 shadow-lg transition-all duration-150 min-w-[160px]',
        selected
          ? 'border-accent shadow-accent/20'
          : d.hasJoins
            ? 'border-surface-3 hover:border-accent/50'
            : 'border-surface-3 hover:border-secondary',
      )}
    >
      {/* Source handle (right) */}
      <Handle
        type="source"
        position={Position.Right}
        className="!bg-accent !border-surface-2 !w-2.5 !h-2.5"
      />
      {/* Target handle (left) */}
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-accent !border-surface-2 !w-2.5 !h-2.5"
      />

      <div className="flex items-center gap-2">
        <Table2 className="h-4 w-4 shrink-0 text-accent" />
        <div className="min-w-0">
          <p className="text-[10px] text-muted leading-none">{d.schema}</p>
          <p className="text-sm font-semibold text-primary truncate">{d.tableName}</p>
        </div>
      </div>

      {/* Column count badge */}
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[10px] text-muted truncate max-w-[120px]">
          {d.comments || 'No description'}
        </span>
        <span className="ml-2 shrink-0 rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-primary">
          {d.columnCount} cols
        </span>
      </div>
    </div>
  );
};

export default memo(TableNode);
