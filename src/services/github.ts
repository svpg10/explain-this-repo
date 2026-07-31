import { RateLimitInfo, RepoDetails } from '../types';

export function parseRepoUrl(input: string): { owner: string; repo: string } | null {
  if (!input) return null;

  let cleaned = input.trim();
  // Remove protocol
  cleaned = cleaned.replace(/^https?:\/\//i, '');
  // Remove trailing slashes and .git
  cleaned = cleaned.replace(/\/+$/, '').replace(/\.git$/i, '');

  // Regex for github.com URLs e.g. github.com/owner/repo or github.com/owner/repo/tree/main...
  const githubMatch = cleaned.match(/github\.com\/([^\/]+)\/([^\/]+)/i);
  if (githubMatch) {
    return {
      owner: githubMatch[1],
      repo: githubMatch[2],
    };
  }

  // Regex for plain owner/repo shorthand
  const shorthandMatch = cleaned.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (shorthandMatch) {
    return {
      owner: shorthandMatch[1],
      repo: shorthandMatch[2],
    };
  }

  return null;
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
    const err: any = new Error("Repo not found or private — this only works with public repos");
    err.type = 'REPO_NOT_FOUND';
    err.rateLimit = rateLimit;
    throw err;
  }

  if (response.status === 403 || (rateLimit.remaining !== null && rateLimit.remaining <= 0)) {
    const err: any = new Error("GitHub rate limit hit — add a personal access token above to keep going");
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
  };

  return { details, rateLimit };
}

export async function fetchReadme(
  owner: string,
  repo: string,
  token?: string
): Promise<{ content: string | null; rateLimit: RateLimitInfo }> {
  const pathsToTry = [
    'README.md',
    'Readme.md',
    'README',
    'README.rst',
    'docs/README.md',
  ];

  let lastRateLimit: RateLimitInfo = { remaining: null, limit: null, resetTime: null };

  for (const path of pathsToTry) {
    try {
      const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
      const response = await fetch(url, {
        headers: {
          ...getAuthHeaders(token),
          'Accept': 'application/vnd.github.v3.raw',
        },
      });
      lastRateLimit = extractRateLimit(response.headers);

      if (response.status === 200) {
        const text = await response.text();
        // Return first max 4000 chars of README
        return {
          content: text.length > 4000 ? text.slice(0, 4000) + '\n...[truncated]' : text,
          rateLimit: lastRateLimit,
        };
      }
    } catch {
      // Continue trying next path
    }
  }

  return { content: null, rateLimit: lastRateLimit };
}

export async function fetchFileTree(
  owner: string,
  repo: string,
  defaultBranch: string,
  token?: string
): Promise<{ treeListing: string; rateLimit: RateLimitInfo }> {
  const url = `https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`;
  const response = await fetch(url, { headers: getAuthHeaders(token) });
  const rateLimit = extractRateLimit(response.headers);

  if (!response.ok) {
    return { treeListing: 'File tree unavailable', rateLimit };
  }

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
  const formattedTree = capped.map((item) => item.path).join('\n');

  // Truncate to ~3000 characters
  const finalListing =
    formattedTree.length > 3000 ? formattedTree.slice(0, 3000) + '\n...[tree truncated]' : formattedTree;

  return { treeListing: finalListing, rateLimit };
}
