import React, { useMemo } from 'react';
import {
  Search,
  Database,
  Table2,
  Filter,
  RefreshCw,
  Loader2,
  ChevronRight,
  Shield,
} from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Slider from '../ui/Slider';
import Badge from '../ui/Badge';
import { useMetadataStore } from '../../stores/metadataStore';
import { useGraphStore } from '../../stores/graphStore';
import { useFilterStore } from '../../stores/filterStore';
import { useConnectionStore } from '../../stores/connectionStore';
import { useSearch } from '../../hooks/useSearch';
import { cn, formatScore } from '../../lib/utils';

export interface SidebarProps {
  onOpenConnections: () => void;
  onScanSchema: () => void;
}

const riskOptions = ['ALL', 'SAFE', 'WARNING'] as const;

const Sidebar: React.FC<SidebarProps> = ({ onOpenConnections, onScanSchema }) => {
  const { tables, isScanning, scanProgress } = useMetadataStore();
  const { selectNode, selectedNode, joinCandidates } = useGraphStore();
  const { activeConnection, isConnected, isSidecarRunning } = useConnectionStore();
  const {
    minScore,
    riskFilter,
    headerLinesBoost,
    searchQuery,
    setMinScore,
    setRiskFilter,
    setHeaderLinesBoost,
    setSearchQuery,
  } = useFilterStore();

  const filteredTables = useSearch(tables, searchQuery);

  // Count joins per table
  const joinCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const j of joinCandidates) {
      const keyA = `${j.schemaA}.${j.tableA}`;
      const keyB = `${j.schemaB}.${j.tableB}`;
      map[keyA] = (map[keyA] ?? 0) + 1;
      map[keyB] = (map[keyB] ?? 0) + 1;
    }
    return map;
  }, [joinCandidates]);

  return (
    <aside className="flex h-full w-[280px] shrink-0 flex-col border-r border bg-surface-1">
      {/* Search */}
      <div className="p-3 border-b border">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
          <input
            type="text"
            placeholder="Search tables, columns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border bg-surface-2 py-2 pl-8 pr-3 text-xs text-primary placeholder-muted focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3 border-b border p-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-secondary">
          <Filter className="h-3.5 w-3.5" />
          Filters
        </div>

        <Slider
          label="Min Score"
          min={0}
          max={100}
          value={minScore}
          onChange={setMinScore}
          formatValue={(v) => `${v}%`}
        />

        {/* Risk filter */}
        <div className="space-y-1">
          <span className="text-xs font-medium text-secondary">Risk Level</span>
          <div className="flex gap-1">
            {riskOptions.map((r) => (
              <button
                key={r}
                onClick={() => setRiskFilter(r)}
                className={cn(
                  'flex-1 rounded px-2 py-1 text-xs font-medium transition-colors',
                  riskFilter === r
                    ? 'bg-accent text-white'
                    : 'bg-surface-2 text-secondary hover:text-primary',
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Header/Lines boost */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={headerLinesBoost}
            onChange={(e) => setHeaderLinesBoost(e.target.checked)}
            className="rounded border bg-surface-2 text-accent focus:ring-accent/50"
          />
          <span className="text-xs text-secondary">Boost header/lines patterns</span>
        </label>
      </div>

      {/* Scan button */}
      <div className="p-3 border-b border">
        <Button
          variant="primary"
          size="sm"
          className="w-full"
          onClick={onScanSchema}
          loading={isScanning}
        >
          {isScanning ? (
            <>Scanning</>
          ) : (
            <>
              <RefreshCw className="mr-2 h-3.5 w-3.5" />
              Scan Schema
            </>
          )}
        </Button>
        {scanProgress && (
          <p className="mt-1.5 text-[10px] text-muted truncate">{scanProgress}</p>
        )}
      </div>

      {/* Table list */}
      <div className="flex-1 overflow-y-auto">
        {filteredTables.length === 0 && !isScanning && (
          <p className="p-4 text-center text-xs text-muted">
            {tables.length === 0 ? 'No tables loaded. Scan a schema to begin.' : 'No tables match your search.'}
          </p>
        )}

        {filteredTables.map((t) => {
          const key = `${t.schema}.${t.tableName}`;
          const isSelected = selectedNode === key;
          const joinCount = joinCountMap[key] ?? 0;

          return (
            <button
              key={key}
              onClick={() => selectNode(isSelected ? null : key)}
              className={cn(
                'flex w-full items-center gap-2 px-3 py-2 text-left transition-colors border-l-2',
                isSelected
                  ? 'border-l-accent bg-accent/10'
                  : 'border-l-transparent hover:bg-surface-2',
              )}
            >
              <Table2 className="h-3.5 w-3.5 shrink-0 text-muted" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-primary truncate">{t.tableName}</p>
                <p className="text-[10px] text-muted truncate">
                  {t.columns.length} columns
                  {joinCount > 0 && ` \u00b7 ${joinCount} joins`}
                </p>
              </div>
              <ChevronRight className="h-3 w-3 shrink-0 text-muted" />
            </button>
          );
        })}
      </div>

      {/* Connection status */}
      <div className="border-t border p-3">
        <button
          onClick={onOpenConnections}
          className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-surface-2 transition-colors"
        >
          <Database className="h-4 w-4 text-secondary" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-primary truncate">
              {activeConnection?.name ?? 'No connection'}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isConnected ? 'bg-safe' : 'bg-surface-3',
                )}
              />
              <span className="text-[10px] text-muted">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
              <span className="text-[10px] text-muted">|</span>
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isSidecarRunning ? 'bg-safe' : 'bg-surface-3',
                )}
              />
              <span className="text-[10px] text-muted">
                {isSidecarRunning ? 'Sidecar OK' : 'Sidecar off'}
              </span>
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
