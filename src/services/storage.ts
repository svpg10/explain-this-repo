import { AnalysisResult, BeginnerIssue, RepoDetails } from '../types';

export interface SavedResult {
  savedAt: string;
  details: RepoDetails;
  result: AnalysisResult;
  issues: BeginnerIssue[] | 'disabled' | null;
  readmeContent: string | null;
  treeListing: string;
}

const storageKey = (repo: string) => `explain_repo_v1_${repo.toLowerCase()}`;

const isStr = (v: unknown) => typeof v === 'string';
const isList = (v: unknown, ok: (item: any) => boolean) => Array.isArray(v) && v.every((i) => i && ok(i));

// Returns null for missing, corrupt or old-shaped entries, so the repo is simply analyzed again.
export function loadSaved(repo: string): SavedResult | null {
  try {
    const d = JSON.parse(localStorage.getItem(storageKey(repo)) || 'null');
    const valid =
      d &&
      isStr(d.savedAt) &&
      isStr(d.details?.owner) &&
      isStr(d.details.repo) &&
      isStr(d.details.defaultBranch) &&
      [d.details.stars, d.details.forks].every((n) => n === undefined || typeof n === 'number') &&
      [d.details.pushedAt, d.details.license].every((s) => s === undefined || isStr(s)) &&
      isStr(d.result?.explainer) &&
      isList(d.result.stack, isStr) &&
      isStr(d.result.first_pr?.suggestion) &&
      isStr(d.result.first_pr.reasoning) &&
      isList(d.result.run_commands, isStr) &&
      isList(d.result.key_files, (f) => isStr(f.path) && isStr(f.role)) &&
      (d.issues === null || d.issues === 'disabled' || isList(d.issues, (i) => isStr(i.title) && isStr(i.url))) &&
      (d.readmeContent === null || isStr(d.readmeContent)) &&
      isStr(d.treeListing);
    return valid ? d : null;
  } catch {
    return null;
  }
}

export function saveResult(repo: string, data: SavedResult): void {
  try {
    localStorage.setItem(storageKey(repo), JSON.stringify(data));
  } catch {
    // Storage full or blocked: the result still shows, it just is not saved
  }
}
