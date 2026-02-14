import React, { useMemo } from 'react';
import {
  ChevronRight,
  Copy,
  Download,
  Link,
  Table2,
  Shield,
  AlertTriangle,
  X,
} from 'lucide-react';
import Button from '../ui/Button';
import Badge, { riskToVariant } from '../ui/Badge';
import { useGraphStore } from '../../stores/graphStore';
import { useMetadataStore } from '../../stores/metadataStore';
import { useJoinDetails } from '../../hooks/useJoinDetails';
import { cn, formatScore, truncate } from '../../lib/utils';

export interface DetailsPanelProps {
  collapsed: boolean;
  onToggle: () => void;
}

const DetailsPanel: React.FC<DetailsPanelProps> = ({ collapsed, onToggle }) => {
  const { selectedNode, selectedEdge, joinCandidates, clearSelection } = useGraphStore();
  const { tables } = useMetadataStore();

  // Find the selected table
  const selectedTable = useMemo(() => {
    if (!selectedNode) return null;
    return tables.find((t) => `${t.schema}.${t.tableName}` === selectedNode) ?? null;
  }, [selectedNode, tables]);

  // Find the selected join
  const selectedJoin = useMemo(() => {
    if (!selectedEdge) return null;
    return joinCandidates.find(
      (j) => `${j.schemaA}.${j.tableA}.${j.columnA}--${j.schemaB}.${j.tableB}.${j.columnB}` === selectedEdge,
    ) ?? null;
  }, [selectedEdge, joinCandidates]);

  // Top joins for a selected table
  const tableJoins = useMemo(() => {
    if (!selectedNode) return [];
    return joinCandidates
      .filter(
        (j) =>
          `${j.schemaA}.${j.tableA}` === selectedNode ||
          `${j.schemaB}.${j.tableB}` === selectedNode,
      )
      .sort((a, b) => b.overallScorePercent - a.overallScorePercent)
      .slice(0, 10);
  }, [selectedNode, joinCandidates]);

  const { sqlSnippet, markdownReport } = useJoinDetails(selectedJoin);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
  };

  if (collapsed) {
    return (
      <button
        onClick={onToggle}
        className="flex h-full w-10 shrink-0 items-center justify-center border-l border bg-surface-1 hover:bg-surface-2 transition-colors"
      >
        <ChevronRight className="h-4 w-4 text-muted rotate-180" />
      </button>
    );
  }

  const hasSelection = selectedTable || selectedJoin;

  return (
    <aside className="flex h-full w-[320px] shrink-0 flex-col border-l border bg-surface-1">
      {/* Header */}
      <div className="flex items-center justify-between border-b border px-4 py-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">Details</h3>
        <div className="flex items-center gap-1">
          {hasSelection && (
            <button
              onClick={clearSelection}
              className="rounded p-1 text-muted hover:bg-surface-2 hover:text-primary transition-colors"
              title="Clear selection"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={onToggle}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-primary transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {!hasSelection && (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="rounded-full bg-surface-2 p-4 mb-3">
              <Link className="h-6 w-6 text-muted" />
            </div>
            <p className="text-sm text-muted">Select a table or join edge to see details.</p>
          </div>
        )}

        {/* ---- TABLE DETAILS ---- */}
        {selectedTable && !selectedJoin && (
          <div className="p-4 space-y-4">
            {/* Table header */}
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-accent/15 p-2">
                <Table2 className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-xs text-muted">{selectedTable.schema}</p>
                <p className="text-sm font-semibold text-primary">{selectedTable.tableName}</p>
                {selectedTable.comments && (
                  <p className="mt-0.5 text-xs text-secondary">{selectedTable.comments}</p>
                )}
              </div>
            </div>

            {/* Columns */}
            <div>
              <h4 className="text-xs font-semibold text-secondary mb-2">
                Columns ({selectedTable.columns.length})
              </h4>
              <div className="space-y-1 max-h-[280px] overflow-y-auto">
                {selectedTable.columns.map((col) => (
                  <div
                    key={col.columnName}
                    className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-surface-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-primary truncate">{col.columnName}</p>
                      <p className="text-[10px] text-muted">
                        {col.dataType}
                        {col.dataPrecision != null && `(${col.dataPrecision}${col.dataScale != null ? `,${col.dataScale}` : ''})`}
                        {col.dataLength != null && col.dataPrecision == null && `(${col.dataLength})`}
                        {col.nullable ? '' : ' NOT NULL'}
                      </p>
                    </div>
                    {col.numDistinct != null && (
                      <span className="text-[10px] text-muted shrink-0 ml-2">
                        {col.numDistinct.toLocaleString()} dist
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Top join candidates */}
            {tableJoins.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-secondary mb-2">
                  Top Join Candidates ({tableJoins.length})
                </h4>
                <div className="space-y-1">
                  {tableJoins.map((j) => {
                    const otherTable =
                      `${j.schemaA}.${j.tableA}` === selectedNode
                        ? `${j.tableB}.${j.columnB}`
                        : `${j.tableA}.${j.columnA}`;
                    const edgeId = `${j.schemaA}.${j.tableA}.${j.columnA}--${j.schemaB}.${j.tableB}.${j.columnB}`;
                    return (
                      <button
                        key={edgeId}
                        onClick={() => useGraphStore.getState().selectEdge(edgeId)}
                        className="flex w-full items-center justify-between rounded px-2 py-1.5 hover:bg-surface-2 text-left transition-colors"
                      >
                        <span className="text-xs text-primary truncate">{otherTable}</span>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <Badge variant={riskToVariant(j.riskBadge)} className="text-[10px]">
                            {j.riskBadge}
                          </Badge>
                          <span className="text-[10px] font-mono text-secondary">
                            {formatScore(j.overallScorePercent)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---- JOIN DETAILS ---- */}
        {selectedJoin && (
          <div className="p-4 space-y-4">
            {/* Join header */}
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-accent/15 p-2">
                <Link className="h-5 w-5 text-accent" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-primary">
                  {selectedJoin.tableA}.{selectedJoin.columnA}
                </p>
                <p className="text-xs text-muted my-0.5">
                  {selectedJoin.direction === 'A_REFERENCES_B'
                    ? '\u2192'
                    : selectedJoin.direction === 'B_REFERENCES_A'
                      ? '\u2190'
                      : '\u2194'}{' '}
                  {selectedJoin.inferredCardinality}
                </p>
                <p className="text-sm font-semibold text-primary">
                  {selectedJoin.tableB}.{selectedJoin.columnB}
                </p>
              </div>
            </div>

            {/* Risk + score */}
            <div className="flex items-center gap-2">
              <Badge variant={riskToVariant(selectedJoin.riskBadge)}>
                {selectedJoin.riskBadge === 'SAFE' && <Shield className="mr-1 h-3 w-3" />}
                {selectedJoin.riskBadge === 'RISKY' && <AlertTriangle className="mr-1 h-3 w-3" />}
                {selectedJoin.riskBadge}
              </Badge>
              <Badge variant="score">{formatScore(selectedJoin.overallScorePercent)}</Badge>
              <Badge variant="neutral">{selectedJoin.inferredCardinality}</Badge>
            </div>

            {/* Score breakdown */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-secondary">Score Breakdown</h4>
              {([
                ['Structural', selectedJoin.structuralScore, '#6c63ff'],
                ['Semantic', selectedJoin.semanticScore, '#6c63ff'],
                ['Comments', selectedJoin.commentsScore, '#6c63ff'],
                ['Data Evidence', selectedJoin.dataEvidenceScore, '#6c63ff'],
                ['Match', selectedJoin.matchScorePercent, '#22c55e'],
                ['Safety', selectedJoin.safetyScorePercent, '#f59e0b'],
              ] as [string, number, string][]).map(([label, score, color]) => (
                <div key={label} className="space-y-0.5">
                  <div className="flex justify-between">
                    <span className="text-[10px] text-secondary">{label}</span>
                    <span className="text-[10px] font-mono text-primary">{formatScore(score)}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-surface-3">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${score}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Explanations */}
            <div>
              <h4 className="text-xs font-semibold text-secondary mb-2">Explanations</h4>
              <ul className="space-y-1">
                {selectedJoin.explanations.map((exp, i) => (
                  <li key={i} className="flex gap-2 text-xs text-primary">
                    <span className="shrink-0 text-muted">&bull;</span>
                    {exp}
                  </li>
                ))}
              </ul>
            </div>

            {/* SQL Snippet */}
            {sqlSnippet && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-xs font-semibold text-secondary">SQL Snippet</h4>
                  <button
                    onClick={() => copyToClipboard(sqlSnippet)}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-secondary hover:bg-surface-2 hover:text-primary transition-colors"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
                <pre className="rounded-md border border bg-surface-0 p-3 text-xs text-primary overflow-x-auto font-mono leading-relaxed">
                  {sqlSnippet}
                </pre>
              </div>
            )}

            {/* Export */}
            {markdownReport && (
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => copyToClipboard(markdownReport)}
              >
                <Download className="mr-2 h-3.5 w-3.5" />
                Export as Markdown
              </Button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

export default DetailsPanel;
