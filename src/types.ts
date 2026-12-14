export interface RepoDetails {
  owner: string;
  repo: string;
  description?: string;
  defaultBranch: string;
  stars?: number;
  forks?: number;
  openIssues?: number;
  language?: string;
  pushedAt?: string;
  archived?: boolean;
  license?: string;
}

export interface AnalysisResult {
  explainer: string;
  stack: string[];
  first_pr: {
    suggestion: string;
    reasoning: string;
  };
  run_commands: string[];
  key_files: { path: string; role: string }[];
}

export interface BeginnerIssue {
  title: string;
  url: string;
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
