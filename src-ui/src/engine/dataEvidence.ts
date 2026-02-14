// ============================================================================
// Data-evidence scoring
//
// Uses sample-match results (coverage, orphan rates, fan-out) to produce a
// match score, safety score, risk badge, cardinality inference, and
// human-readable explanations.
// ============================================================================

import type { SampleMatchResult, RiskBadge, Cardinality } from './types';

// ---------------------------------------------------------------------------
// Result interface
// ---------------------------------------------------------------------------

export interface DataEvidenceResult {
  score: number;          // 0-1
  safetyScore: number;    // 0-100
  explanations: string[];
  riskBadge: RiskBadge;
  inferredCardinality: Cardinality;
}

// ---------------------------------------------------------------------------
// Fan-out penalty
// ---------------------------------------------------------------------------

function computeFanoutPenalty(avgFanOut: number): number {
  if (avgFanOut <= 1.5) return 1.0;
  if (avgFanOut <= 3) return 0.8;
  if (avgFanOut <= 5) return 0.5;
  return 0.2;
}

// ---------------------------------------------------------------------------
// Safety score (0-100)
// ---------------------------------------------------------------------------

function computeSafetyScore(sample: SampleMatchResult): number {
  const avg = sample.estimatedFanOutAvg;
  let base: number;

  if (avg < 2) {
    // Safe range: 90-100, linear interpolation on fan-out
    base = 100 - (avg / 2) * 10; // avg=0 -> 100, avg=2 -> 90
  } else if (avg < 5) {
    // Warning range: 50-70
    base = 70 - ((avg - 2) / 3) * 20; // avg=2 -> 70, avg=5 -> 50
  } else {
    // Risky range: 10-30
    base = 30 - Math.min((avg - 5) / 10, 1) * 20; // avg=5 -> 30, avg>=15 -> 10
  }

  // Adjust down for high orphan rates
  const avgOrphan = (sample.orphanRateA + sample.orphanRateB) / 2;
  base -= avgOrphan * 0.3;

  return Math.max(0, Math.min(100, Math.round(base)));
}

// ---------------------------------------------------------------------------
// Risk badge
// ---------------------------------------------------------------------------

function computeRiskBadge(safetyScore: number): RiskBadge {
  if (safetyScore >= 70) return 'SAFE';
  if (safetyScore >= 40) return 'WARNING';
  return 'RISKY';
}

// ---------------------------------------------------------------------------
// Cardinality inference
// ---------------------------------------------------------------------------

function inferCardinality(sample: SampleMatchResult): Cardinality {
  const avgA = sample.estimatedFanOutAvg;
  // Estimate reverse fan-out from coverage ratios
  // If coverageAtoB is high and coverageBtoA is high with low fan-out -> 1:1
  // Using fan-out and coverage together for the inference
  const covAtoB = sample.coverageAtoB;
  const covBtoA = sample.coverageBtoA;

  // Approximate reverse fan-out: if A has N rows matching B, and coverageBtoA
  // tells us how many B rows have matches, the reverse fan-out can be estimated
  const isLowFanOut = avgA <= 1.5;
  const isHighCovBoth = covAtoB >= 0.7 && covBtoA >= 0.7;

  if (isLowFanOut && isHighCovBoth) {
    return '1:1';
  }

  if (avgA > 1.5 && covBtoA >= 0.5) {
    // A fans out to many B -> N:1 (many A rows per B)
    // Actually: fanOutAvg > 1 means each A value matches multiple B rows -> 1:N
    return '1:N';
  }

  if (isLowFanOut && covAtoB >= 0.5 && covBtoA < 0.5) {
    // Low fan-out A->B but B doesn't cover A well -> N:1
    return 'N:1';
  }

  if (avgA > 3) {
    return 'N:N';
  }

  // Default
  return '1:N';
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Score the data evidence for a candidate join pair.
 *
 * @param sample - The sample match result from querying actual data, or null
 *                 if sampling was not performed.
 * @returns Score (0-1), safety score (0-100), explanations, risk badge, and
 *          inferred cardinality.
 */
export function scoreDataEvidence(
  sample: SampleMatchResult | null,
): DataEvidenceResult {
  if (sample == null) {
    return {
      score: 0,
      safetyScore: 50,
      explanations: ['No sampling data available'],
      riskBadge: 'WARNING',
      inferredCardinality: '1:N',
    };
  }

  const explanations: string[] = [];

  // --- Match score ---
  const fanoutPenalty = computeFanoutPenalty(sample.estimatedFanOutAvg);
  const orphanFactor = 1 - sample.orphanRateA / 100;
  const score = Math.max(0, Math.min(1, sample.coverageAtoB * orphanFactor * fanoutPenalty));

  // --- Safety score ---
  const safetyScore = computeSafetyScore(sample);

  // --- Risk badge ---
  const riskBadge = computeRiskBadge(safetyScore);

  // --- Cardinality ---
  const inferredCardinality = inferCardinality(sample);

  // --- Explanations ---
  explanations.push(`Coverage A->B: ${(sample.coverageAtoB * 100).toFixed(1)}%`);
  explanations.push(`Coverage B->A: ${(sample.coverageBtoA * 100).toFixed(1)}%`);

  const fanLabel =
    sample.estimatedFanOutAvg < 2 ? 'safe' :
    sample.estimatedFanOutAvg < 5 ? 'moderate' : 'high';
  explanations.push(
    `Fan-out avg: ${sample.estimatedFanOutAvg.toFixed(1)} (${fanLabel})`,
  );

  if (sample.estimatedFanOutMax > sample.estimatedFanOutAvg * 3) {
    explanations.push(
      `Fan-out max: ${sample.estimatedFanOutMax} (skewed distribution)`,
    );
  }

  explanations.push(`Orphan rate A: ${sample.orphanRateA.toFixed(1)}%`);
  explanations.push(`Orphan rate B: ${sample.orphanRateB.toFixed(1)}%`);

  if (sample.notes.length > 0) {
    explanations.push(...sample.notes);
  }

  return {
    score,
    safetyScore,
    explanations,
    riskBadge,
    inferredCardinality,
  };
}
