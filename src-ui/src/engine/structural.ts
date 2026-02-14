// ============================================================================
// Structural compatibility scoring
//
// Compares two columns on their Oracle data-type metadata (type family,
// length, precision, scale, nullability) and returns a 0-1 score.
// ============================================================================

import type { ColumnMeta } from './types';

// ---------------------------------------------------------------------------
// Type family mapping (Oracle-centric)
// ---------------------------------------------------------------------------

const TYPE_FAMILIES: Record<string, string> = {
  // Numeric
  NUMBER: 'numeric',
  INTEGER: 'numeric',
  INT: 'numeric',
  SMALLINT: 'numeric',
  DECIMAL: 'numeric',
  NUMERIC: 'numeric',
  FLOAT: 'numeric',
  DOUBLE: 'numeric',
  'DOUBLE PRECISION': 'numeric',
  REAL: 'numeric',
  BINARY_FLOAT: 'numeric',
  BINARY_DOUBLE: 'numeric',
  PLS_INTEGER: 'numeric',
  BINARY_INTEGER: 'numeric',

  // String
  VARCHAR2: 'string',
  VARCHAR: 'string',
  CHAR: 'string',
  NCHAR: 'string',
  NVARCHAR2: 'string',
  CLOB: 'string',
  NCLOB: 'string',
  LONG: 'string',

  // Temporal
  DATE: 'temporal',
  TIMESTAMP: 'temporal',
  'TIMESTAMP WITH TIME ZONE': 'temporal',
  'TIMESTAMP WITH LOCAL TIME ZONE': 'temporal',
  INTERVAL: 'temporal',

  // Raw / binary
  RAW: 'binary',
  'LONG RAW': 'binary',
  BLOB: 'binary',
  BFILE: 'binary',

  // Row ID
  ROWID: 'rowid',
  UROWID: 'rowid',
};

/**
 * Map an Oracle data type string to its family name.
 * Handles types that include parenthesized length (e.g. "VARCHAR2(100)").
 */
export function getTypeFamily(dataType: string): string {
  const upper = dataType.toUpperCase().replace(/\(.*\)/, '').trim();

  // Direct lookup
  if (TYPE_FAMILIES[upper]) return TYPE_FAMILIES[upper];

  // Prefix-based fallback (e.g. "TIMESTAMP(6) WITH TIME ZONE")
  if (upper.startsWith('TIMESTAMP')) return 'temporal';
  if (upper.startsWith('INTERVAL')) return 'temporal';
  if (upper.startsWith('NVARCHAR')) return 'string';

  return 'unknown';
}

// ---------------------------------------------------------------------------
// Compatible-family pairs (score 0.4 for these cross-family combinations)
// ---------------------------------------------------------------------------

const COMPATIBLE_PAIRS = new Set<string>([
  'numeric|string',
  'string|numeric',
  'rowid|string',
  'string|rowid',
]);

function areCompatible(familyA: string, familyB: string): boolean {
  return COMPATIBLE_PAIRS.has(`${familyA}|${familyB}`);
}

// ---------------------------------------------------------------------------
// Length proximity check: within +/- 10%
// ---------------------------------------------------------------------------

function lengthsWithinTolerance(a: number, b: number): boolean {
  if (a === 0 && b === 0) return true;
  const ratio = Math.min(a, b) / Math.max(a, b);
  return ratio >= 0.9;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Score the structural compatibility of two columns.
 *
 * @returns A value in [0, 1] where 1 means structurally identical types.
 */
export function scoreStructural(colA: ColumnMeta, colB: ColumnMeta): number {
  const typeA = colA.dataType.toUpperCase().replace(/\(.*\)/, '').trim();
  const typeB = colB.dataType.toUpperCase().replace(/\(.*\)/, '').trim();

  const familyA = getTypeFamily(colA.dataType);
  const familyB = getTypeFamily(colB.dataType);

  // --- Base score from type matching ---
  let score: number;

  if (typeA === typeB) {
    score = 1.0;
  } else if (familyA === familyB && familyA !== 'unknown') {
    score = 0.7;
  } else if (areCompatible(familyA, familyB)) {
    score = 0.4;
  } else {
    score = 0.0;
  }

  // --- Modifiers (only meaningful when base score > 0) ---
  if (score > 0) {
    // Length comparison
    const lenA = colA.dataLength ?? 0;
    const lenB = colB.dataLength ?? 0;
    if (lenA > 0 && lenB > 0) {
      if (!lengthsWithinTolerance(lenA, lenB)) {
        score -= 0.1;
      }
      // Same length within tolerance: no change (+0.0)
    }

    // Precision comparison
    if (colA.dataPrecision != null && colB.dataPrecision != null) {
      if (colA.dataPrecision === colB.dataPrecision) {
        score += 0.05;
      }
    }

    // Nullable comparison
    if (colA.nullable === colB.nullable) {
      score += 0.05;
    }
  }

  // Clamp to [0, 1]
  return Math.max(0, Math.min(1, score));
}
