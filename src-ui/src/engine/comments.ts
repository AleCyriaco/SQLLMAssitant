// ============================================================================
// Comment-based similarity scoring
//
// Analyses column and table comments to find semantic overlap.  Comments are
// tokenized, stopwords removed, and a weighted overlap ratio is computed with
// extra emphasis on domain-relevant terms.
// ============================================================================

import type { ColumnMeta } from './types';

// ---------------------------------------------------------------------------
// Stopwords (common English words that carry no domain meaning)
// ---------------------------------------------------------------------------

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall',
  'should', 'may', 'might', 'must', 'can', 'could', 'of', 'in', 'to',
  'for', 'with', 'on', 'at', 'from', 'by', 'about', 'as', 'into',
  'through', 'during', 'before', 'after', 'above', 'below', 'between',
  'and', 'but', 'or', 'nor', 'not', 'so', 'yet', 'both', 'either',
  'neither', 'each', 'every', 'all', 'any', 'few', 'more', 'most',
  'other', 'some', 'such', 'no', 'only', 'own', 'same', 'than', 'too',
  'very', 'just', 'because', 'if', 'when', 'where', 'how', 'what',
  'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'it', 'its',
  'also', 'then', 'there', 'here', 'up', 'out', 'off',
]);

// ---------------------------------------------------------------------------
// Domain terms that receive extra weight
// ---------------------------------------------------------------------------

const DOMAIN_TERMS = new Set([
  'id', 'key', 'reference', 'foreign', 'primary', 'link', 'fk', 'pk',
  'identifier', 'unique', 'index', 'code', 'number', 'sequence',
  'header', 'detail', 'line', 'parent', 'child', 'master', 'lookup',
  'type', 'category', 'status', 'flag',
]);

const DOMAIN_TERM_WEIGHT = 2.0;

// ---------------------------------------------------------------------------
// Tokenization
// ---------------------------------------------------------------------------

/**
 * Tokenize a comment string: lowercase, split on non-alphanumeric characters,
 * remove stopwords, and return the resulting tokens.
 */
function tokenizeComment(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Score the similarity of two columns based on their comments and their
 * parent table comments.
 *
 * @returns A value in [0, 1].
 */
export function scoreComments(
  colA: ColumnMeta,
  tableAComments: string | null,
  colB: ColumnMeta,
  tableBComments: string | null,
): number {
  // Combine column comments with table comments for richer signal
  const textA = [colA.comments ?? '', tableAComments ?? ''].join(' ').trim();
  const textB = [colB.comments ?? '', tableBComments ?? ''].join(' ').trim();

  // If either side has no comments at all, we cannot score
  if (textA.length === 0 || textB.length === 0) {
    return 0;
  }

  const tokensA = tokenizeComment(textA);
  const tokensB = tokenizeComment(textB);

  if (tokensA.length === 0 || tokensB.length === 0) {
    return 0;
  }

  // Build weighted frequency maps
  const freqA = buildWeightedFreq(tokensA);
  const freqB = buildWeightedFreq(tokensB);

  // Compute weighted intersection
  let intersectionWeight = 0;
  for (const [token, weightA] of freqA) {
    const weightB = freqB.get(token);
    if (weightB != null) {
      intersectionWeight += Math.min(weightA, weightB);
    }
  }

  // Denominator: minimum total weight (so high overlap in the smaller set
  // pushes the score towards 1)
  const totalA = sumValues(freqA);
  const totalB = sumValues(freqB);
  const denominator = Math.min(totalA, totalB);

  if (denominator === 0) return 0;

  const ratio = intersectionWeight / denominator;
  return Math.max(0, Math.min(1, ratio));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a frequency map where domain terms get extra weight.
 */
function buildWeightedFreq(tokens: string[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const t of tokens) {
    const w = DOMAIN_TERMS.has(t) ? DOMAIN_TERM_WEIGHT : 1.0;
    freq.set(t, (freq.get(t) ?? 0) + w);
  }
  return freq;
}

function sumValues(map: Map<string, number>): number {
  let total = 0;
  for (const v of map.values()) total += v;
  return total;
}
