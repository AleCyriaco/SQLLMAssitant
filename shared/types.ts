// ============================================================================
// Shared type definitions for SQL LM Assistant - Join Inference Engine
// ============================================================================

// ---------------------------------------------------------------------------
// Scoring configuration
// ---------------------------------------------------------------------------

export interface ScoringConfig {
  weights: {
    structural: number;
    semantic: number;
    comments: number;
    dataEvidence: number;
  };
  minScoreThreshold: number;
  sampleSize: number;
  queryTimeout: number;
  headerLinesBoost: boolean;
  maxCandidatesPerColumn: number;
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  weights: {
    structural: 0.35,
    semantic: 0.30,
    comments: 0.10,
    dataEvidence: 0.25,
  },
  minScoreThreshold: 20,
  sampleSize: 2000,
  queryTimeout: 5,
  headerLinesBoost: true,
  maxCandidatesPerColumn: 10,
};

export const NO_DATA_WEIGHTS = {
  structural: 0.47,
  semantic: 0.40,
  comments: 0.13,
  dataEvidence: 0,
};

// ---------------------------------------------------------------------------
// Enums / union types
// ---------------------------------------------------------------------------

export type RiskBadge = 'SAFE' | 'WARNING' | 'RISKY';
export type Cardinality = '1:1' | '1:N' | 'N:1' | 'N:N';

// ---------------------------------------------------------------------------
// Join candidate (final output)
// ---------------------------------------------------------------------------

export interface JoinCandidate {
  schemaA: string;
  tableA: string;
  columnA: string;
  schemaB: string;
  tableB: string;
  columnB: string;
  direction: 'A_REFERENCES_B' | 'B_REFERENCES_A' | 'UNKNOWN';
  matchScorePercent: number;
  safetyScorePercent: number;
  overallScorePercent: number;
  inferredCardinality: Cardinality;
  explanations: string[];
  riskBadge: RiskBadge;
  structuralScore: number;
  semanticScore: number;
  commentsScore: number;
  dataEvidenceScore: number;
}

// ---------------------------------------------------------------------------
// Table / column metadata
// ---------------------------------------------------------------------------

export interface TableMeta {
  schema: string;
  tableName: string;
  comments: string | null;
  columns: ColumnMeta[];
}

export interface ColumnMeta {
  columnName: string;
  dataType: string;
  dataLength: number | null;
  dataPrecision: number | null;
  dataScale: number | null;
  nullable: boolean;
  numDistinct: number | null;
  numNulls: number | null;
  density: number | null;
  comments: string | null;
}

// ---------------------------------------------------------------------------
// Sample match result (data-evidence layer)
// ---------------------------------------------------------------------------

export interface SampleMatchResult {
  sampleSize: number;
  coverageAtoB: number;
  coverageBtoA: number;
  orphanRateA: number;
  orphanRateB: number;
  estimatedFanOutAvg: number;
  estimatedFanOutMax: number;
  notes: string[];
}

// ---------------------------------------------------------------------------
// Connection profile
// ---------------------------------------------------------------------------

export interface ConnectionProfile {
  id: number;
  name: string;
  host: string;
  port: number;
  serviceName: string;
  username: string;
  schemasJson: string;
}
