// ============================================================================
// Semantic (name / pattern) similarity scoring
//
// Compares column and table names using token-level Jaccard similarity,
// suffix-pattern bonuses, exact-match detection, and header/lines heuristics.
// ============================================================================

import type { ColumnMeta } from './types';

// ---------------------------------------------------------------------------
// Tokenization helpers
// ---------------------------------------------------------------------------

/**
 * Split a name on underscores and return uppercased tokens.
 *
 *   "ORDER_HEADER_ID" -> ["ORDER", "HEADER", "ID"]
 */
export function tokenize(name: string): string[] {
  return name
    .toUpperCase()
    .split('_')
    .filter((t) => t.length > 0);
}

/**
 * Jaccard similarity: |intersection| / |union|
 */
function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

// ---------------------------------------------------------------------------
// Suffix patterns and their bonuses
// ---------------------------------------------------------------------------

interface SuffixRule {
  suffixes: string[];
  bonus: number;
}

const SUFFIX_RULES: SuffixRule[] = [
  { suffixes: ['_ID'], bonus: 0.3 },
  { suffixes: ['_KEY'], bonus: 0.2 },
  { suffixes: ['_CODE'], bonus: 0.15 },
  { suffixes: ['_NUM', '_NUMBER'], bonus: 0.1 },
  { suffixes: ['_DATE'], bonus: 0.1 },
];

function matchesSuffix(name: string, suffixes: string[]): boolean {
  const upper = name.toUpperCase();
  return suffixes.some((s) => upper.endsWith(s));
}

// ---------------------------------------------------------------------------
// Header / Lines detection
// ---------------------------------------------------------------------------

const HEADER_PATTERNS = [/_HEADER$/i, /_HDR$/i, /_HEAD$/i];
const LINES_PATTERNS = [/_LINES$/i, /_LINE$/i, /_DTL$/i, /_LIN$/i, /_DETAIL$/i, /_DETAILS$/i];

function isHeaderTable(tableName: string): boolean {
  return HEADER_PATTERNS.some((p) => p.test(tableName));
}

function isLinesTable(tableName: string): boolean {
  return LINES_PATTERNS.some((p) => p.test(tableName));
}

/**
 * Check if a header/lines pair exists (in either direction).
 */
function isHeaderLinesPair(tableA: string, tableB: string): boolean {
  return (
    (isHeaderTable(tableA) && isLinesTable(tableB)) ||
    (isLinesTable(tableA) && isHeaderTable(tableB))
  );
}

/**
 * Check whether the column names look like the linking column between
 * a header and its lines table (e.g. HEADER_ID, DOCUMENT_ID, or exact match).
 */
function isLinkingColumn(colA: string, colB: string): boolean {
  const upper_a = colA.toUpperCase();
  const upper_b = colB.toUpperCase();

  // Exact column name match
  if (upper_a === upper_b) return true;

  // Both end with _ID and share at least one meaningful token
  if (upper_a.endsWith('_ID') && upper_b.endsWith('_ID')) {
    const tokensA = tokenize(colA).filter((t) => t !== 'ID');
    const tokensB = tokenize(colB).filter((t) => t !== 'ID');
    return tokensA.some((t) => tokensB.includes(t));
  }

  return false;
}

// ---------------------------------------------------------------------------
// Direction inference
// ---------------------------------------------------------------------------

function inferDirection(
  colAName: string,
  tableAName: string,
  colBName: string,
  tableBName: string,
): 'A_REFERENCES_B' | 'B_REFERENCES_A' | 'UNKNOWN' {
  const colATokens = new Set(tokenize(colAName));
  const colBTokens = new Set(tokenize(colBName));
  const tableBTokens = new Set(tokenize(tableBName));
  const tableATokens = new Set(tokenize(tableAName));

  // If column A's name contains tokens from table B's name -> A references B
  let aRefB = 0;
  for (const t of colATokens) {
    if (tableBTokens.has(t) && t !== 'ID' && t !== 'KEY' && t !== 'CODE') aRefB++;
  }

  let bRefA = 0;
  for (const t of colBTokens) {
    if (tableATokens.has(t) && t !== 'ID' && t !== 'KEY' && t !== 'CODE') bRefA++;
  }

  if (aRefB > bRefA) return 'A_REFERENCES_B';
  if (bRefA > aRefB) return 'B_REFERENCES_A';
  return 'UNKNOWN';
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface SemanticResult {
  score: number;
  explanations: string[];
  direction: 'A_REFERENCES_B' | 'B_REFERENCES_A' | 'UNKNOWN';
}

/**
 * Score the semantic (name-based) similarity of two columns.
 *
 * @returns An object with a score in [0, 1], explanations, and inferred direction.
 */
export function scoreSemantic(
  colA: ColumnMeta,
  tableA: string,
  colB: ColumnMeta,
  tableB: string,
  headerLinesBoost: boolean,
): SemanticResult {
  const explanations: string[] = [];
  const nameA = colA.columnName;
  const nameB = colB.columnName;

  // --- Exact column name match ---
  if (nameA.toUpperCase() === nameB.toUpperCase()) {
    let score = 1.0;
    explanations.push(`Exact column name match: ${nameA}`);

    // Still check header/lines for additional boost info
    if (headerLinesBoost && isHeaderLinesPair(tableA, tableB)) {
      explanations.push(`Header/Lines table pair detected: ${tableA} <-> ${tableB}`);
    }

    const direction = inferDirection(nameA, tableA, nameB, tableB);
    return { score: Math.min(1, score), explanations, direction };
  }

  // --- Token-based Jaccard similarity ---
  const tokensA = tokenize(nameA);
  const tokensB = tokenize(nameB);
  let score = jaccardSimilarity(tokensA, tokensB);

  if (score > 0) {
    explanations.push(
      `Token overlap (Jaccard=${score.toFixed(2)}): [${tokensA.join(',')}] vs [${tokensB.join(',')}]`,
    );
  }

  // --- Suffix pattern bonuses ---
  for (const rule of SUFFIX_RULES) {
    if (matchesSuffix(nameA, rule.suffixes) && matchesSuffix(nameB, rule.suffixes)) {
      score += rule.bonus;
      const matched = rule.suffixes.find(
        (s) => nameA.toUpperCase().endsWith(s) || nameB.toUpperCase().endsWith(s),
      );
      explanations.push(`Both columns match suffix pattern ${matched} (+${rule.bonus})`);
      break; // Only apply the first (highest priority) matching suffix
    }
  }

  // --- Header / Lines boost ---
  if (headerLinesBoost && isHeaderLinesPair(tableA, tableB)) {
    if (isLinkingColumn(nameA, nameB)) {
      score += 0.4;
      explanations.push(
        `Header/Lines linking pattern: ${tableA}.${nameA} <-> ${tableB}.${nameB} (+0.4)`,
      );
    }
  }

  // --- Direction inference ---
  const direction = inferDirection(nameA, tableA, nameB, tableB);

  // Clamp
  score = Math.max(0, Math.min(1, score));

  return { score, explanations, direction };
}
