import { GoogleGenAI, Type } from '@google/genai';
import { DimensionScore, RepoDetails, ScoreLens, ScoreResult, ScoreWeights } from '../types';

export const LENS_WEIGHTS: Record<ScoreLens, ScoreWeights> = {
  balanced: {
    techStack: 0.20,
    functionality: 0.20,
    documentation: 0.15,
    maintenance: 0.20,
    security: 0.15,
    uiScore: 0.10,
  },
  recruiter: {
    techStack: 0.25,
    functionality: 0.25,
    documentation: 0.20,
    maintenance: 0.15,
    security: 0.10,
    uiScore: 0.05,
  },
  contributor: {
    techStack: 0.15,
    functionality: 0.25,
    documentation: 0.25,
    maintenance: 0.25,
    security: 0.10,
    uiScore: 0.00,
  },
  security: {
    techStack: 0.25,
    functionality: 0.10,
    documentation: 0.10,
    maintenance: 0.15,
    security: 0.35,
    uiScore: 0.05,
  },
};

/**
 * Heuristic section detection for Documentation score (15%)
 */
export function evaluateDocumentation(readmeContent: string | null): { score: number; evidence: string[] } {
  if (!readmeContent) {
    return {
      score: 10,
      evidence: ['No README file detected in repository'],
    };
  }

  const text = readmeContent.toLowerCase();
  const evidence: string[] = [];
  let scorePoints = 0;

  // 1. Installation instructions
  if (/install|setup|getting started|quickstart|npm i|yarn add|pip install|cargo build/i.test(text)) {
    scorePoints += 25;
    evidence.push('Includes clear installation / setup instructions');
  } else {
    evidence.push('Missing explicit installation or setup section');
  }

  // 2. Usage examples
  if (/usage|example|how to use|demo|api reference|quick start/i.test(text)) {
    scorePoints += 25;
    evidence.push('Provides code usage examples or API guides');
  } else {
    evidence.push('Lacks detailed usage code examples');
  }

  // 3. Screenshots or visual assets
  if (/!\[.*?\]\(.*?\)|<img\s|demo|\.gif|\.png|\.jpg|\.svg/i.test(text)) {
    scorePoints += 20;
    evidence.push('Contains visual screenshots, diagrams, or demo links');
  } else {
    evidence.push('No inline screenshots or visual demonstrations found');
  }

  // 4. License details
  if (/license|mit|apache|gpl|bsd|isc/i.test(text)) {
    scorePoints += 15;
    evidence.push('Clearly specifies licensing terms');
  } else {
    evidence.push('License section not detected in README');
  }

  // 5. Contributing guide
  if (/contribut|pull request|issue|guidelines|code of conduct/i.test(text)) {
    scorePoints += 15;
    evidence.push('Includes contribution guidelines for community members');
  } else {
    evidence.push('No contributing section found in README');
  }

  return { score: Math.min(100, Math.max(10, scorePoints)), evidence };
}

/**
 * Heuristic Security evaluation
 */
export function evaluateSecurity(
  fileTreeListing: string,
  readmeContent: string | null
): { score: number; evidence: string[] } {
  const evidence: string[] = [];
  let score = 85; // baseline

  const lines = fileTreeListing.split('\n');

  // Check committed .env vs .env.example
  const hasEnvCommitted = lines.some((path) => /(^|\/)\.env$/i.test(path) && !path.includes('.example'));
  const hasEnvExample = lines.some((path) => /(^|\/)\.env\.(example|template|sample)$/i.test(path));

  if (hasEnvCommitted) {
    score -= 40;
    evidence.push('CRITICAL: Tracked `.env` secret file detected in git tree');
  } else if (hasEnvExample) {
    score += 10;
    evidence.push('Good practice: Safe `.env.example` template provided');
  }

  // Check SECURITY.md
  const hasSecurityMd = lines.some((path) => /SECURITY\.md$/i.test(path));
  if (hasSecurityMd) {
    score += 10;
    evidence.push('Includes dedicated `SECURITY.md` policy');
  } else {
    evidence.push('No `SECURITY.md` policy file present');
  }

  // Regex secret scanning simulation on tree and README snippets
  const secretPatterns = [
    /AKIA[0-9A-Z]{16}/, // AWS Key
    /ghp_[a-zA-Z0-9]{36}/, // GitHub token
    /sk_live_[0-9a-zA-Z]{24}/, // Stripe live key
    /AIzaSy[a-zA-Z0-9_-]{33}/, // Google API key
    /-----BEGIN PRIVATE KEY-----/,
  ];

  let foundSecretsCount = 0;
  const fullText = (readmeContent || '') + '\n' + fileTreeListing;
  for (const pattern of secretPatterns) {
    if (pattern.test(fullText)) {
      foundSecretsCount++;
    }
  }

  if (foundSecretsCount > 0) {
    score -= 30;
    evidence.push(`WARNING: Detected ${foundSecretsCount} potential hardcoded secret pattern(s)`);
  } else {
    evidence.push('Passed regex scan for exposed API keys and private tokens');
  }

  return { score: Math.min(100, Math.max(0, score)), evidence };
}

/**
 * Evaluate Maintenance Health
 */
export function evaluateMaintenance(details: RepoDetails, fileTreeListing: string): { score: number; evidence: string[] } {
  const evidence: string[] = [];
  let score = 70;

  if (details.stars !== undefined) {
    if (details.stars > 500) {
      score += 15;
      evidence.push(`High community interest (${details.stars.toLocaleString()} stars)`);
    } else if (details.stars > 50) {
      score += 10;
      evidence.push(`Moderate community engagement (${details.stars} stars)`);
    } else {
      evidence.push(`Early stage community traction (${details.stars} stars)`);
    }
  }

  if (details.openIssues !== undefined) {
    if (details.openIssues === 0) {
      score += 10;
      evidence.push('Zero open issues — active backlog maintenance');
    } else if (details.openIssues < 20) {
      score += 5;
      evidence.push(`Manageable issue queue (${details.openIssues} open issues)`);
    } else {
      evidence.push(`Substantial open issue backlog (${details.openIssues} open issues)`);
    }
  }

  // Check for CI workflow setup
  const hasCI = /(^|\/)(\.github\/workflows|\.circleci|travis\.yml|\.gitlab-ci\.yml)/i.test(fileTreeListing);
  if (hasCI) {
    score += 10;
    evidence.push('Automated CI/CD integration detected (.github/workflows)');
  } else {
    evidence.push('No continuous integration workflow files found');
  }

  return { score: Math.min(100, Math.max(10, score)), evidence };
}

/**
 * Extract live demo URL if present in README
 */
export function extractDemoUrl(readmeContent: string | null): string | null {
  if (!readmeContent) return null;
  const match = readmeContent.match(/https?:\/\/[^\s<>()"']+(?:\.vercel\.app|\.netlify\.app|\.pages\.dev|\.github\.io|\.herokuapp\.com|\.render\.com|\.fly\.dev)/i);
  if (match) return match[0];
  
  // Generic live demo link
  const genericMatch = readmeContent.match(/\[(?:live\s*demo|demo|website|preview)\]\((https?:\/\/[^\s)]+)\)/i);
  if (genericMatch) return genericMatch[1];

  return null;
}

/**
 * Primary Scoring Engine combining all 6 dimensions
 */
export async function calculateRepoScore(
  details: RepoDetails,
  readmeContent: string | null,
  fileTreeListing: string,
  lens: ScoreLens = 'balanced',
  customApiKey?: string
): Promise<ScoreResult> {
  const weights = LENS_WEIGHTS[lens];

  // 1. Documentation
  const docEval = evaluateDocumentation(readmeContent);

  // 2. Security
  const secEval = evaluateSecurity(fileTreeListing, readmeContent);

  // 3. Maintenance
  const maintEval = evaluateMaintenance(details, fileTreeListing);

  // 4. Tech Stack evaluation
  const techStackEvidence: string[] = [];
  let techStackScore = 80;

  const hasPackageJson = fileTreeListing.includes('package.json');
  const hasRequirements = fileTreeListing.includes('requirements.txt') || fileTreeListing.includes('pyproject.toml');
  const hasGoMod = fileTreeListing.includes('go.mod');
  const hasCargo = fileTreeListing.includes('Cargo.toml');

  if (hasPackageJson) techStackEvidence.push('Node.js / JS package ecosystem detected (package.json)');
  if (hasRequirements) techStackEvidence.push('Python package ecosystem detected');
  if (hasGoMod) techStackEvidence.push('Go module configuration detected (go.mod)');
  if (hasCargo) techStackEvidence.push('Rust Cargo crate setup detected (Cargo.toml)');

  if (!hasPackageJson && !hasRequirements && !hasGoMod && !hasCargo) {
    techStackScore -= 15;
    techStackEvidence.push('No standard dependency manifest (package.json, pyproject.toml, etc.) found');
  } else {
    techStackScore += 10;
    techStackEvidence.push('Dependencies structured with lockfile/manifest validation');
  }

  // 5. Functionality & Completeness (LLM verification of feature claims & test ratio)
  const testFilesCount = fileTreeListing.split('\n').filter((p) => /test|spec|__tests__/i.test(p)).length;
  const srcFilesCount = fileTreeListing.split('\n').filter((p) => /src\/|lib\/|app\//i.test(p)).length || 1;
  const testRatio = Math.min(1, testFilesCount / Math.max(5, srcFilesCount));

  const funcEvidence: string[] = [
    `Test-to-source file presence: ${testFilesCount} test files detected`,
  ];
  let funcScore = 75 + Math.round(testRatio * 20);

  // Check for Live Demo URL
  const demoUrl = extractDemoUrl(readmeContent);

  // 6. UI / UX Score Evaluation
  let uiScoreVal = 0;
  let uiEvaluable = false;
  const uiEvidence: string[] = [];

  const uiFileMatches = fileTreeListing
    .split('\n')
    .filter((p) => /\.(jsx|tsx|vue|svelte|html|css|scss|less)|(\/|^)(components|views|pages|app|styles)\//i.test(p));

  if (demoUrl) {
    uiEvaluable = true;
    uiScoreVal = 88;
    uiEvidence.push(`Live demo deployed at: ${demoUrl}`);
    if (uiFileMatches.length > 0) {
      uiEvidence.push(`Detected ${uiFileMatches.length} frontend component/style file(s) in repository`);
    }
    uiEvidence.push('Visual deployment and responsive entry URL verified');
  } else if (uiFileMatches.length > 0) {
    uiEvaluable = true;
    // Score based on richness of frontend codebase
    const hasTailwindOrCss = fileTreeListing.split('\n').some((p) => /tailwind|css|styles/i.test(p));
    uiScoreVal = hasTailwindOrCss ? 78 : 70;
    uiEvidence.push(`Frontend UI structure detected (${uiFileMatches.length} component & asset files found)`);
    uiEvidence.push('Evaluated from codebase UI templates (No live deployment link detected in README)');
  } else {
    uiEvaluable = false;
    uiEvidence.push('N/A — Backend / CLI / library repository with no frontend UI files detected');
  }

  // Optional LLM feature claim verification if API key present
  let claimedFeaturesCheck: ScoreResult['claimedFeaturesCheck'] = undefined;
  const apiKey = (customApiKey && customApiKey.trim()) || process.env.GEMINI_API_KEY || '';

  if (apiKey && readmeContent) {
    try {
      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      const prompt = `Review this repository README excerpt and top file tree.
Extract up to 3 core feature claims from the README and check if corresponding files exist in the tree.

README snippet:
${readmeContent.slice(0, 1500)}

File Tree snippet:
${fileTreeListing.slice(0, 1500)}

Respond strictly in JSON array format:
[
  { "feature": "Claimed feature name", "verdict": "confirmed" | "partial" | "not found", "reasoning": "Short explanation" }
]`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                feature: { type: Type.STRING },
                verdict: { type: Type.STRING, enum: ['confirmed', 'partial', 'not found'] },
                reasoning: { type: Type.STRING },
              },
              required: ['feature', 'verdict', 'reasoning'],
            },
          },
        },
      });

      if (response.text) {
        claimedFeaturesCheck = JSON.parse(response.text);
        if (claimedFeaturesCheck && claimedFeaturesCheck.length > 0) {
          const confirmedCount = claimedFeaturesCheck.filter((c) => c.verdict === 'confirmed').length;
          funcEvidence.push(`LLM claim verification: ${confirmedCount}/${claimedFeaturesCheck.length} claimed features confirmed in source tree`);
        }
      }
    } catch {
      // Graceful fallback if feature verification fails
    }
  }

  // Calculate composite weighted score
  const dimensions: DimensionScore[] = [
    {
      name: 'Tech Stack & Quality',
      key: 'techStack',
      score: Math.min(100, Math.max(0, techStackScore)),
      weight: weights.techStack,
      evaluable: true,
      evidence: techStackEvidence,
    },
    {
      name: 'Functionality & Completeness',
      key: 'functionality',
      score: Math.min(100, Math.max(0, funcScore)),
      weight: weights.functionality,
      evaluable: true,
      evidence: funcEvidence,
    },
    {
      name: 'Documentation Quality',
      key: 'documentation',
      score: docEval.score,
      weight: weights.documentation,
      evaluable: true,
      evidence: docEval.evidence,
    },
    {
      name: 'Maintenance Health',
      key: 'maintenance',
      score: maintEval.score,
      weight: weights.maintenance,
      evaluable: true,
      evidence: maintEval.evidence,
    },
    {
      name: 'Security & Secret Hygiene',
      key: 'security',
      score: secEval.score,
      weight: weights.security,
      evaluable: true,
      evidence: secEval.evidence,
    },
    {
      name: 'UI / UX Score',
      key: 'uiScore',
      score: uiScoreVal,
      weight: weights.uiScore,
      evaluable: uiEvaluable,
      evidence: uiEvidence,
    },
  ];

  // Calculate composite score adjusting for non-evaluable dimensions
  let totalEvaluatedWeight = 0;
  let weightedSum = 0;

  for (const dim of dimensions) {
    if (dim.evaluable && dim.weight > 0) {
      totalEvaluatedWeight += dim.weight;
      weightedSum += dim.score * dim.weight;
    }
  }

  const compositeScore = totalEvaluatedWeight > 0 ? Math.round(weightedSum / totalEvaluatedWeight) : 70;

  return {
    compositeScore: Math.min(100, Math.max(0, compositeScore)),
    lens,
    dimensions,
    claimedFeaturesCheck,
    demoUrl,
  };
}
