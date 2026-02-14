// ============================================================================
// Candidate generation with inverted token index
//
// Builds an inverted index from column-name tokens to rapidly find columns
// that share naming patterns, then emits deduplicated CandidatePair objects
// for downstream scoring.
// ============================================================================

import type { TableMeta, ColumnMeta, ScoringConfig, CandidatePair } from './types';

// ---------------------------------------------------------------------------
// Key-like column detection
// ---------------------------------------------------------------------------

const KEY_SUFFIXES = [
  '_ID', '_KEY', '_CODE', '_NUM', '_REF', '_FK', '_PK', '_TYPE',
  '_NUMBER', '_SEQ', '_SEQUENCE',
];

const NUMERIC_KEY_TYPES = new Set([
  'NUMBER', 'INTEGER', 'INT', 'SMALLINT', 'DECIMAL', 'NUMERIC',
  'BINARY_INTEGER', 'PLS_INTEGER',
]);

/**
 * Determine whether a column looks like a join key based on its name and type.
 */
function isKeyLikeColumn(col: ColumnMeta): boolean {
  const upper = col.columnName.toUpperCase();

  // Suffix-based check
  if (KEY_SUFFIXES.some((s) => upper.endsWith(s))) return true;

  // Numeric type whose name hints at a key (contains ID, KEY, CODE, etc.)
  const baseType = col.dataType.toUpperCase().replace(/\(.*\)/, '').trim();
  if (NUMERIC_KEY_TYPES.has(baseType)) {
    if (/(?:^|_)(ID|KEY|CODE|NUM|REF|FK|PK|SEQ)(?:$|_)/.test(upper)) {
      return true;
    }
  }

  return false;
}

// ---------------------------------------------------------------------------
// Tokenization
// ---------------------------------------------------------------------------

function tokenize(name: string): string[] {
  return name
    .toUpperCase()
    .split('_')
    .filter((t) => t.length > 0);
}

// ---------------------------------------------------------------------------
// Inverted index types
// ---------------------------------------------------------------------------

interface IndexEntry {
  schema: string;
  table: string;
  column: string;
  meta: ColumnMeta;
  tableMeta: TableMeta;
}

// ---------------------------------------------------------------------------
// Public: build inverted token index
// ---------------------------------------------------------------------------

/**
 * Build an inverted index mapping each token to the set of columns that
 * contain that token in their name.  Only "key-like" columns are indexed.
 */
export function buildTokenIndex(
  tables: TableMeta[],
): Map<string, IndexEntry[]> {
  const index = new Map<string, IndexEntry[]>();

  for (const table of tables) {
    for (const col of table.columns) {
      if (!isKeyLikeColumn(col)) continue;

      const tokens = tokenize(col.columnName);
      const entry: IndexEntry = {
        schema: table.schema,
        table: table.tableName,
        column: col.columnName,
        meta: col,
        tableMeta: table,
      };

      for (const token of tokens) {
        let bucket = index.get(token);
        if (bucket == null) {
          bucket = [];
          index.set(token, bucket);
        }
        bucket.push(entry);
      }
    }
  }

  return index;
}

// ---------------------------------------------------------------------------
// Public: generate candidate pairs
// ---------------------------------------------------------------------------

/**
 * Generate candidate join pairs by finding columns that share at least one
 * name token.  Pairs are deduplicated and optionally capped per column.
 *
 * @param tables  - All table metadata.
 * @param config  - Scoring configuration (used for maxCandidatesPerColumn).
 * @param crossSchema - If true, allow pairs across different schemas.  Default: false.
 * @returns An array of unique CandidatePair objects.
 */
export function generateCandidates(
  tables: TableMeta[],
  config: ScoringConfig,
  crossSchema = false,
): CandidatePair[] {
  const index = buildTokenIndex(tables);

  // Track seen pairs to avoid duplicates (order-independent key)
  const seen = new Set<string>();

  // Track candidate count per column for capping
  const columnCandidateCount = new Map<string, number>();

  const candidates: CandidatePair[] = [];

  for (const [, entries] of index) {
    // Pair every combination within this token bucket
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i];
        const b = entries[j];

        // Skip same table
        if (a.schema === b.schema && a.table === b.table) continue;

        // Skip cross-schema unless explicitly allowed
        if (!crossSchema && a.schema !== b.schema) continue;

        // Deduplicate (order-independent key)
        const keyA = `${a.schema}.${a.table}.${a.column}`;
        const keyB = `${b.schema}.${b.table}.${b.column}`;
        const pairKey = keyA < keyB ? `${keyA}|${keyB}` : `${keyB}|${keyA}`;

        if (seen.has(pairKey)) continue;
        seen.add(pairKey);

        // Cap candidates per column
        const countA = columnCandidateCount.get(keyA) ?? 0;
        const countB = columnCandidateCount.get(keyB) ?? 0;
        if (countA >= config.maxCandidatesPerColumn || countB >= config.maxCandidatesPerColumn) {
          continue;
        }
        columnCandidateCount.set(keyA, countA + 1);
        columnCandidateCount.set(keyB, countB + 1);

        candidates.push({
          schemaA: a.schema,
          tableA: a.table,
          columnA: a.meta,
          schemaB: b.schema,
          tableB: b.table,
          columnB: b.meta,
          tableAMeta: a.tableMeta,
          tableBMeta: b.tableMeta,
        });
      }
    }
  }

  return candidates;
}
