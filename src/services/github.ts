import { BeginnerIssue, RateLimitInfo, RepoDetails } from '../types';

export function parseRepoUrl(input: string): { owner: string; repo: string } | null {
  if (!input) return null;

  // Drop the query, fragment, protocol and trailing slashes of a pasted URL
  const cleaned = input.trim().replace(/[?#].*$/, '').replace(/^https?:\/\//i, '').replace(/\/+$/, '');

  // github.com/owner/repo[/tree/main...] or plain owner/repo
  const match =
    cleaned.match(/github\.com\/([^\/]+)\/([^\/]+)/i) || cleaned.match(/^([^\/]+)\/([^\/]+)$/);
  if (!match) return null;

  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, '');
  // "." and ".." would change which API endpoint the request reaches
  const valid = (name: string) => /^[a-zA-Z0-9_.-]+$/.test(name) && name !== '.' && name !== '..';
  return valid(owner) && valid(repo) ? { owner, repo } : null;
}

export function extractRateLimit(headers: Headers): RateLimitInfo {
  const remainingStr = headers.get('x-ratelimit-remaining');
  const limitStr = headers.get('x-ratelimit-limit');
  const resetStr = headers.get('x-ratelimit-reset');

  const remaining = remainingStr !== null ? parseInt(remainingStr, 10) : null;
  const limit = limitStr !== null ? parseInt(limitStr, 10) : null;
  const resetTime = resetStr !== null ? new Date(parseInt(resetStr, 10) * 1000) : null;

  return { remaining, limit, resetTime };
}

function getAuthHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'ExplainThisRepo-App',
  };
  if (token && token.trim()) {
    headers['Authorization'] = `Bearer ${token.trim()}`;
  }
  return headers;
}

export interface FetchRepoDataResponse {
  details: RepoDetails;
  readmeContent: string | null;
  treeListing: string;
  rateLimit: RateLimitInfo;
}

export async function fetchRepoMetadata(
  owner: string,
  repo: string,
  token?: string
): Promise<{ details: RepoDetails; rateLimit: RateLimitInfo }> {
  const url = `https://api.github.com/repos/${owner}/${repo}`;
  const response = await fetch(url, { headers: getAuthHeaders(token) });
  const rateLimit = extractRateLimit(response.headers);

  if (response.status === 404) {
    const err: any = new Error("Repo not found or private. This only works with public repos");
    err.type = 'REPO_NOT_FOUND';
    err.rateLimit = rateLimit;
    throw err;
  }

  if (response.status === 403 || (rateLimit.remaining !== null && rateLimit.remaining <= 0)) {
    const err: any = new Error("GitHub rate limit hit. Add a personal access token to keep going");
    err.type = 'RATE_LIMIT';
    err.rateLimit = rateLimit;
    throw err;
  }

  if (!response.ok) {
    const err: any = new Error(`GitHub API error (${response.status})`);
    err.type = 'UNKNOWN';
    err.rateLimit = rateLimit;
    throw err;
  }

  const data = await response.json();
  const details: RepoDetails = {
    owner: data.owner?.login || owner,
    repo: data.name || repo,
    description: data.description || undefined,
    defaultBranch: data.default_branch || 'main',
    stars: data.stargazers_count,
    forks: data.forks_count,
    openIssues: data.open_issues_count,
    language: data.language,
    pushedAt: data.pushed_at || undefined,
    archived: Boolean(data.archived),
    license: data.license?.spdx_id || undefined,
  };

  return { details, rateLimit };
}

export async function fetchReadme(
  owner: string,
  repo: string,
  token?: string
): Promise<{ content: string | null; rateLimit: RateLimitInfo }> {
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
    headers: { ...getAuthHeaders(token), 'Accept': 'application/vnd.github.v3.raw' },
  });
  const rateLimit = extractRateLimit(response.headers);

  if (response.status === 404) return { content: null, rateLimit };

  // Any other failure must not be saved as "this repo has no README".
  if (!response.ok) throw requestError(response.status, rateLimit);

  const text = (await response.text()).replace(/\r\n/g, '\n');
  // Return first max 4000 chars of README
  return {
    content: text.length > 4000 ? text.slice(0, 4000) + '\n...[truncated]' : text,
    rateLimit,
  };
}

function requestError(status: number, rateLimit: RateLimitInfo) {
  const limited = status === 403 || status === 429;
  const err: any = new Error(
    limited ? 'GitHub rate limit hit. Add a personal access token to keep going' : `GitHub API error (${status})`
  );
  err.type = limited ? 'RATE_LIMIT' : 'UNKNOWN';
  err.rateLimit = rateLimit;
  return err;
}

// null means the request failed and 'disabled' means issues are off; neither is "no issues".
export async function fetchBeginnerIssues(
  owner: string,
  repo: string,
  token?: string
): Promise<BeginnerIssue[] | 'disabled' | null> {
  try {
    // more than 5 are requested because pull requests are filtered out afterwards
    const url = `https://api.github.com/repos/${owner}/${repo}/issues?state=open&labels=good%20first%20issue&per_page=20`;
    const response = await fetch(url, { headers: getAuthHeaders(token) });
    if (response.status === 410) return 'disabled';
    if (!response.ok) return null;
    const data: any[] = await response.json();
    return data
      .filter((item) => !item.pull_request)
      .slice(0, 5)
      .map((item) => ({ title: item.title, url: item.html_url }));
  } catch {
    return null;
  }
}

export async function fetchFileTree(
  owner: string,
  repo: string,
  defaultBranch: string,
  token?: string
): Promise<{ treeListing: string; rateLimit: RateLimitInfo }> {
  const url = `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`;
  const response = await fetch(url, { headers: getAuthHeaders(token) });
  const rateLimit = extractRateLimit(response.headers);

  // 404 and 409 (empty repo) are real answers; anything else must not be saved as the result
  if (response.status === 404 || response.status === 409) {
    return { treeListing: 'File tree unavailable', rateLimit };
  }
  if (!response.ok) throw requestError(response.status, rateLimit);

  const data = await response.json();
  const tree: Array<{ path: string; type: string }> = data.tree || [];

  // Client-side filter
  const ignoredDirPatterns = [
    /^(node_modules|\.git|dist|build|\.next|vendor|out|\.cache|coverage|\.turbo)(\/|$)/i,
    /\/node_modules\/|\/\.git\/|\/dist\/|\/build\/|\/\.next\//i,
  ];

  const ignoredFiles = [
    'package-lock.json',
    'yarn.lock',
    'pnpm-lock.yaml',
    'bun.lockb',
    'Cargo.lock',
    'Gemfile.lock',
    'poetry.lock',
    'composer.lock',
  ];

  const filtered = tree.filter((item) => {
    if (!item.path) return false;
    // Check ignored dir patterns
    if (ignoredDirPatterns.some((pattern) => pattern.test(item.path))) return false;
    // Check ignored lockfile names
    const fileName = item.path.split('/').pop() || '';
    if (ignoredFiles.includes(fileName)) return false;
    return true;
  });

  // Sort by path depth (shallow first)
  filtered.sort((a, b) => {
    const depthA = a.path.split('/').length;
    const depthB = b.path.split('/').length;
    if (depthA !== depthB) return depthA - depthB;
    return a.path.localeCompare(b.path);
  });

  // Cap to first 150 entries
  const capped = filtered.slice(0, 150);
  // folders end with "/" so they are never mistaken for files
  const formattedTree = capped.map((item) => (item.type === 'tree' ? `${item.path}/` : item.path)).join('\n');

  // Truncate to ~3000 characters
  const finalListing =
    formattedTree.length > 3000 ? formattedTree.slice(0, formattedTree.lastIndexOf('\n', 3000)) + '\n...[tree truncated]' : formattedTree;

  return { treeListing: finalListing, rateLimit };
}
