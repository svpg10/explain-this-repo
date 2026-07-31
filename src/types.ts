export interface RepoDetails {
  owner: string;
  repo: string;
  description?: string;
  defaultBranch: string;
  stars?: number;
  forks?: number;
  openIssues?: number;
  language?: string;
}

export interface AnalysisResult {
  explainer: string;
  stack: string[];
  first_pr: {
    suggestion: string;
    reasoning: string;
  };
}

export interface RateLimitInfo {
  remaining: number | null;
  limit: number | null;
  resetTime: Date | null;
}

export type AnalysisErrorType = 
  | 'RATE_LIMIT'
  | 'REPO_NOT_FOUND'
  | 'INVALID_URL'
  | 'LLM_FAILED'
  | 'UNKNOWN';

export interface AppError {
  type: AnalysisErrorType;
  message: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface DimensionScore {
  name: string;
  key: 'techStack' | 'functionality' | 'documentation' | 'maintenance' | 'security' | 'uiScore';
  score: number; // 0 - 100
  weight: number; // e.g. 0.20
  evaluable: boolean;
  evidence: string[];
}

export interface ScoreWeights {
  techStack: number;
  functionality: number;
  documentation: number;
  maintenance: number;
  security: number;
  uiScore: number;
}

export type ScoreLens = 'balanced' | 'recruiter' | 'contributor' | 'security';

export interface ScoreResult {
  compositeScore: number;
  lens: ScoreLens;
  dimensions: DimensionScore[];
  claimedFeaturesCheck?: Array<{
    feature: string;
    verdict: 'confirmed' | 'partial' | 'not found';
    reasoning: string;
  }>;
  demoUrl?: string | null;
}

export interface ArchitectureDiagramResult {
  diagrammable: boolean;
  mermaidSyntax: string | null;
  moduleSummary: Array<{
    name: string;
    role: string;
    fileCount: number;
  }>;
  reason?: string;
}

export interface ScoreSnapshot {
  id: string;
  repoUrl: string;
  commitSha?: string;
  date: string;
  compositeScore: number;
  dimensions: Record<string, number>;
  summaryDelta?: string;
}

export interface ComparisonResult {
  repos: Array<{
    details: RepoDetails;
    analysis: AnalysisResult;
    score: ScoreResult;
  }>;
  winner: {
    overall: string;
    perDimension: Record<string, string>;
  };
  notableGaps: string[];
}

