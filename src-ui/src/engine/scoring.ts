// ============================================================================
// Main scoring orchestrator
//
// Generates candidate pairs, scores each one across all dimensions
// (structural, semantic, comments, data evidence), combines weighted scores,
// and returns a ranked list of JoinCandidate objects.
// ============================================================================

import type {
  TableMeta,
  ScoringConfig,
  JoinCandidate,
  SampleMatchResult,
  CandidatePair,
  RiskBadge,
  Cardinality,
} from './types';
import { NO_DATA_WEIGHTS } from './types';
import { generateCandidates } from './candidateGen';
import { scoreStructural } from './structural';
import { scoreSemantic } from './semantic';
import { scoreComments } from './comments';
import { scoreDataEvidence } from './dataEvidence';

// ---------------------------------------------------------------------------
// Threshold for requesting data evidence (only top candidates get sampled
// to avoid excessive database queries)
// ---------------------------------------------------------------------------

const DATA_EVIDENCE_PRESCORE_THRESHOLD = 0.35; // minimum combined structural+semantic

// ---------------------------------------------------------------------------
// Helper: pick top N explanations
// ---------------------------------------------------------------------------

function topExplanations(explanations: string[], max: number): string[] {
  return explanations.slice(0, max);
}

// ---------------------------------------------------------------------------
// Helper: compute risk badge from safety score
// ---------------------------------------------------------------------------

function riskBadgeFromSafety(safety: number): RiskBadge {
  if (safety >= 70) return 'SAFE';
  if (safety >= 40) return 'WARNING';
  return 'RISKY';
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Infer likely join relationships between the provided tables.
 *
 * @param tables    - Metadata for all tables to consider.
 * @param config    - Scoring configuration (weights, thresholds, etc.).
 * @param sampleFn  - Optional async function that performs data sampling for a
 *                    candidate pair and returns a SampleMatchResult, or null
 *                    if sampling is unavailable / timed out.
 * @param crossSchema - Whether to consider cross-schema joins. Default: false.
 * @returns A promise resolving to a sorted array of JoinCandidate objects
 *          whose overallScorePercent >= config.minScoreThreshold.
 */
export async function inferJoins(
  tables: TableMeta[],
  config: ScoringConfig,
  sampleFn?: (pair: CandidatePair) => Promise<SampleMatchResult | null>,
  crossSchema = false,
): Promise<JoinCandidate[]> {
  // -----------------------------------------------------------------------
  // 1. Generate candidates
  // -----------------------------------------------------------------------
  const pairs = generateCandidates(tables, config, crossSchema);

  // -----------------------------------------------------------------------
  // 2. Score each candidate
  // -----------------------------------------------------------------------
  const results: JoinCandidate[] = [];

  for (const pair of pairs) {
    // --- Structural ---
    const structScore = scoreStructural(pair.columnA, pair.columnB);

    // --- Semantic ---
    const semResult = scoreSemantic(
      pair.columnA,
      pair.tableA,
      pair.columnB,
      pair.tableB,
      config.headerLinesBoost,
    );
    const semScore = semResult.score;

    // --- Comments ---
    const commScore = scoreComments(
      pair.columnA,
      pair.tableAMeta.comments,
      pair.columnB,
      pair.tableBMeta.comments,
    );

    // --- Data evidence (conditional) ---
    let sampleResult: SampleMatchResult | null = null;
    const preScore =
      config.weights.structural * structScore + config.weights.semantic * semScore;

    if (sampleFn != null && preScore >= DATA_EVIDENCE_PRESCORE_THRESHOLD) {
      try {
        sampleResult = await sampleFn(pair);
      } catch {
        // Sampling failed; proceed without data evidence
        sampleResult = null;
      }
    }

    const dataResult = scoreDataEvidence(sampleResult);
    const dataScore = dataResult.score;

    // --- Determine effective weights ---
    const hasDataEvidence = sampleResult != null;
    const w = hasDataEvidence ? config.weights : NO_DATA_WEIGHTS;

    // --- Combined match score (0-1) ---
    const matchScore =
      w.structural * structScore +
      w.semantic * semScore +
      w.comments * commScore +
      w.dataEvidence * dataScore;

    // --- Safety score ---
    const safetyScore = hasDataEvidence ? dataResult.safetyScore : 50;

    // --- Overall score: blend of match and safety ---
    // 80% match quality, 20% safety
    const overallScore = matchScore * 0.8 + (safetyScore / 100) * 0.2;

    // --- Risk badge ---
    const riskBadge: RiskBadge = hasDataEvidence
      ? dataResult.riskBadge
      : riskBadgeFromSafety(safetyScore);

    // --- Cardinality ---
    const inferredCardinality: Cardinality = hasDataEvidence
      ? dataResult.inferredCardinality
      : '1:N'; // default assumption when no data

    // --- Direction ---
    const direction = semResult.direction;

    // --- Explanations (collect top reasons) ---
    const allExplanations: string[] = [
      ...semResult.explanations,
      `Structural compatibility: ${(structScore * 100).toFixed(0)}%`,
    ];
    if (commScore > 0) {
      allExplanations.push(`Comment similarity: ${(commScore * 100).toFixed(0)}%`);
    }
    if (hasDataEvidence) {
      allExplanations.push(...dataResult.explanations);
    } else {
      allExplanations.push('No data sampling performed');
    }

    // Convert all 0-1 scores to 0-100 percentages
    const matchPercent = Math.round(matchScore * 100);
    const overallPercent = Math.round(overallScore * 100);

    // Apply threshold
    if (overallPercent < config.minScoreThreshold) continue;

    results.push({
      schemaA: pair.schemaA,
      tableA: pair.tableA,
      columnA: pair.columnA.columnName,
      schemaB: pair.schemaB,
      tableB: pair.tableB,
      columnB: pair.columnB.columnName,
      direction,
      matchScorePercent: matchPercent,
      safetyScorePercent: Math.round(safetyScore),
      overallScorePercent: overallPercent,
      inferredCardinality,
      explanations: topExplanations(allExplanations, 6),
      riskBadge,
      structuralScore: Math.round(structScore * 100),
      semanticScore: Math.round(semScore * 100),
      commentsScore: Math.round(commScore * 100),
      dataEvidenceScore: Math.round(dataScore * 100),
    });
  }

  // -----------------------------------------------------------------------
  // 3. Sort by overall score descending
  // -----------------------------------------------------------------------
  results.sort((a, b) => b.overallScorePercent - a.overallScorePercent);

  return results;
}
