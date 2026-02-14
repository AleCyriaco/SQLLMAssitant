// ============================================================================
// Engine types -- re-exports shared types and defines engine-internal types
// ============================================================================

export type {
  JoinCandidate,
  TableMeta,
  ColumnMeta,
  SampleMatchResult,
  ScoringConfig,
  RiskBadge,
  Cardinality,
} from '../../../shared/types';

export {
  DEFAULT_SCORING_CONFIG,
  NO_DATA_WEIGHTS,
} from '../../../shared/types';

import type { ColumnMeta, TableMeta } from '../../../shared/types';

// ---------------------------------------------------------------------------
// Internal: a raw candidate pair before scoring
// ---------------------------------------------------------------------------

export interface CandidatePair {
  schemaA: string;
  tableA: string;
  columnA: ColumnMeta;
  schemaB: string;
  tableB: string;
  columnB: ColumnMeta;
  tableAMeta: TableMeta;
  tableBMeta: TableMeta;
}

// ---------------------------------------------------------------------------
// Internal: inverted-index entry used during candidate generation
// ---------------------------------------------------------------------------

export interface TokenIndex {
  token: string;
  entries: Array<{
    schema: string;
    table: string;
    column: string;
    meta: ColumnMeta;
    tableMeta: TableMeta;
  }>;
}
