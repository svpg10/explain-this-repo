import { GoogleGenAI, Type } from '@google/genai';
import { fetchFileTree, fetchReadme, fetchRepoMetadata, parseRepoUrl } from './github';
import { analyzeRepository } from './gemini';
import { calculateRepoScore } from './scoring';
import { ComparisonResult, RepoDetails, ScoreResult } from '../types';

export async function compareRepositories(
  repoUrls: string[],
  githubToken?: string,
  customApiKey?: string
): Promise<ComparisonResult> {
  // Validate and parse URLs
  const validInputs = repoUrls
    .map((url) => ({ raw: url, parsed: parseRepoUrl(url) }))
    .filter((item) => item.parsed !== null);

  if (validInputs.length < 2) {
    throw new Error('Please provide at least 2 valid GitHub repository URLs to compare.');
  }

  // Process all repos concurrently with Promise.all
  const results = await Promise.all(
    validInputs.slice(0, 4).map(async (item) => {
      const { owner, repo } = item.parsed!;
      try {
        const metadataRes = await fetchRepoMetadata(owner, repo, githubToken);
        const [readmeRes, treeRes] = await Promise.all([
          fetchReadme(owner, repo, githubToken),
          fetchFileTree(owner, repo, metadataRes.details.defaultBranch, githubToken),
        ]);

        const [analysis, score] = await Promise.all([
          analyzeRepository(owner, repo, readmeRes.content, treeRes.treeListing, customApiKey),
          calculateRepoScore(metadataRes.details, readmeRes.content, treeRes.treeListing, 'balanced', customApiKey),
        ]);

        return {
          url: item.raw,
          details: metadataRes.details,
          analysis,
          score,
          success: true,
          error: null,
        };
      } catch (err: any) {
        return {
          url: item.raw,
          details: { owner, repo, defaultBranch: 'main' } as RepoDetails,
          analysis: {
            explainer: `Failed to analyze repo: ${err.message || 'Unknown error'}`,
            stack: [],
            first_pr: { suggestion: 'N/A', reasoning: 'N/A' },
          },
          score: {
            compositeScore: 0,
            lens: 'balanced',
            dimensions: [],
            demoUrl: null,
          } as ScoreResult,
          success: false,
          error: err.message || 'Analysis failed',
        };
      }
    })
  );

  const successfulRepos = results.filter((r) => r.success);

  if (successfulRepos.length === 0) {
    throw new Error('All specified repositories failed to load or were not found.');
  }

  // Determine winner overall and per dimension
  let topOverallScore = -1;
  let overallWinner = '';
  const perDimensionWinner: Record<string, string> = {};

  successfulRepos.forEach((item) => {
    if (item.score.compositeScore > topOverallScore) {
      topOverallScore = item.score.compositeScore;
      overallWinner = `${item.details.owner}/${item.details.repo}`;
    }

    item.score.dimensions.forEach((dim) => {
      if (!perDimensionWinner[dim.name] || dim.score > (getDimScore(successfulRepos, perDimensionWinner[dim.name], dim.name))) {
        perDimensionWinner[dim.name] = `${item.details.owner}/${item.details.repo}`;
      }
    });
  });

  // Synthesize notable gaps using Gemini LLM if available
  let notableGaps: string[] = [];
  const apiKey = (customApiKey && customApiKey.trim()) || process.env.GEMINI_API_KEY || '';

  if (apiKey && successfulRepos.length >= 2) {
    try {
      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      const repoSummaries = successfulRepos.map((r) => ({
        repo: `${r.details.owner}/${r.details.repo}`,
        score: r.score.compositeScore,
        stars: r.details.stars,
        openIssues: r.details.openIssues,
        stack: r.analysis.stack,
        explainer: r.analysis.explainer,
      }));

      const prompt = `Compare these GitHub repositories:
${JSON.stringify(repoSummaries, null, 2)}

Provide 3 to 5 concise, high-value plain English "Notable Gaps and Tradeoffs" bullet points explaining the meaningful differences between them (e.g. maintenance activity, test suite maturity, community size, simplicity). Avoid trivial 1-point score differences.

Respond strictly as a JSON array of strings:
["Bullet point 1", "Bullet point 2", "Bullet point 3"]`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      });

      if (response.text) {
        notableGaps = JSON.parse(response.text);
      }
    } catch {
      // Fallback gaps generator
    }
  }

  if (!notableGaps || notableGaps.length === 0) {
    notableGaps = [
      `${overallWinner} achieves the highest overall composite quality score (${topOverallScore}/100).`,
      `Comparing ${successfulRepos.map((r) => `${r.details.owner}/${r.details.repo}`).join(' vs ')} across architecture, documentation, and maintenance metrics.`,
    ];
  }

  return {
    repos: results.map((r) => ({
      details: r.details,
      analysis: r.analysis,
      score: r.score,
    })),
    winner: {
      overall: overallWinner,
      perDimension: perDimensionWinner,
    },
    notableGaps,
  };
}

function getDimScore(repos: any[], repoName: string, dimName: string): number {
  const found = repos.find((r) => `${r.details.owner}/${r.details.repo}` === repoName);
  if (!found) return 0;
  const dim = found.score.dimensions.find((d: any) => d.name === dimName);
  return dim ? dim.score : 0;
}
