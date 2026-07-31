import React, { useState } from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts';
import {
  GitCompare,
  Plus,
  Trash2,
  Sparkles,
  Trophy,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { compareRepositories } from '../services/comparison';
import { ComparisonResult } from '../types';

interface CompareViewProps {
  customApiKey?: string;
  githubToken?: string;
}

const PRESET_COMPARISONS = [
  { label: 'React vs Vue', urls: ['https://github.com/facebook/react', 'https://github.com/vuejs/core'] },
  { label: 'Express vs Fastify', urls: ['https://github.com/expressjs/express', 'https://github.com/fastify/fastify'] },
  { label: 'Next.js vs Remix', urls: ['https://github.com/vercel/next.js', 'https://github.com/remix-run/remix'] },
];

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899'];

export const CompareView: React.FC<CompareViewProps> = ({ customApiKey, githubToken }) => {
  const [urls, setUrls] = useState<string[]>([
    'https://github.com/facebook/react',
    'https://github.com/vuejs/core',
  ]);
  const [isComparing, setIsComparing] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUrlChange = (index: number, val: string) => {
    const updated = [...urls];
    updated[index] = val;
    setUrls(updated);
  };

  const handleAddUrl = () => {
    if (urls.length < 4) {
      setUrls([...urls, '']);
    }
  };

  const handleRemoveUrl = (index: number) => {
    if (urls.length > 2) {
      setUrls(urls.filter((_, i) => i !== index));
    }
  };

  const handlePresetClick = (presetUrls: string[]) => {
    setUrls(presetUrls);
    handleCompare(presetUrls);
  };

  const handleCompare = async (targetUrls = urls) => {
    const valid = targetUrls.filter((u) => u.trim().length > 0);
    if (valid.length < 2) {
      setError('Please provide at least 2 valid GitHub repository URLs.');
      return;
    }

    setIsComparing(true);
    setError(null);

    try {
      const compResult = await compareRepositories(valid, githubToken, customApiKey);
      setResult(compResult);
    } catch (err: any) {
      setError(err.message || 'Failed to compare repositories.');
    } finally {
      setIsComparing(false);
    }
  };

  // Transform radar chart data across dimensions
  const getRadarData = () => {
    if (!result) return [];
    const dimensionNames = [
      'Tech Stack & Quality',
      'Functionality & Completeness',
      'Documentation Quality',
      'Maintenance Health',
      'Security & Secret Hygiene',
    ];

    return dimensionNames.map((dimName) => {
      const row: Record<string, any> = { dimension: dimName.split('&')[0].trim() };
      result.repos.forEach((r) => {
        const repoKey = `${r.details.owner}/${r.details.repo}`;
        const foundDim = r.score.dimensions.find((d) => d.name === dimName);
        row[repoKey] = foundDim ? foundDim.score : 0;
      });
      return row;
    });
  };

  return (
    <div className="w-full space-y-6">
      {/* Search / URL Setup Box */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
              <GitCompare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Multi-Repository Comparison Tool
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Side-by-side architectural quality matrix & radar profile (up to 4 repos)
              </p>
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-zinc-400 font-medium">Presets:</span>
            {PRESET_COMPARISONS.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => handlePresetClick(preset.urls)}
                disabled={isComparing}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs list */}
        <div className="space-y-3">
          {urls.map((urlVal, index) => (
            <div key={index} className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-bold flex items-center justify-center shrink-0">
                {index + 1}
              </div>
              <input
                type="text"
                value={urlVal}
                onChange={(e) => handleUrlChange(index, e.target.value)}
                placeholder="https://github.com/owner/repository"
                className="flex-1 px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-xl text-sm focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100 dark:text-zinc-100"
              />
              {urls.length > 2 && (
                <button
                  onClick={() => handleRemoveUrl(index)}
                  className="p-2.5 text-zinc-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title="Remove repo input"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}

          <div className="flex items-center justify-between pt-2">
            {urls.length < 4 ? (
              <button
                onClick={handleAddUrl}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add another repo (max 4)</span>
              </button>
            ) : (
              <div />
            )}

            <button
              onClick={() => handleCompare()}
              disabled={isComparing}
              className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 font-semibold text-sm rounded-xl transition-all shadow-xs flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isComparing ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Comparing Repositories...</span>
                </>
              ) : (
                <>
                  <GitCompare className="w-4 h-4" />
                  <span>Run Comparison</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Comparison Results Section */}
      {result && (
        <div className="space-y-6">
          {/* Winner & LLM Synthesis Banner */}
          <div className="bg-zinc-50 dark:bg-zinc-900/60 p-5 sm:p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-zinc-400">
                  Overall Composite Leader
                </span>
                <h3 className="text-lg font-black text-zinc-900 dark:text-zinc-100">
                  🏆 {result.winner.overall}
                </h3>
              </div>
            </div>

            {/* Notable Gaps & Tradeoffs */}
            <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
                <span>Notable Gaps & Strategic Tradeoffs</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
                {result.notableGaps.map((gap, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-zinc-900 dark:text-zinc-100 font-bold">•</span>
                    <span>{gap}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Radar Chart & Dimension Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recharts Radar Spider Chart */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
                <span>Quality Profile Radar Overlay</span>
              </h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={getRadarData()}>
                    <PolarGrid opacity={0.3} />
                    <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    {result.repos.map((r, idx) => {
                      const repoKey = `${r.details.owner}/${r.details.repo}`;
                      return (
                        <Radar
                          key={repoKey}
                          name={repoKey}
                          dataKey={repoKey}
                          stroke={COLORS[idx % COLORS.length]}
                          fill={COLORS[idx % COLORS.length]}
                          fillOpacity={0.2}
                        />
                      );
                    })}
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Matrix Side-by-side Cards */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Side-by-Side Dimension Scores
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 uppercase text-[10px]">
                      <th className="py-2.5 px-3">Dimension</th>
                      {result.repos.map((r) => (
                        <th key={`${r.details.owner}/${r.details.repo}`} className="py-2.5 px-3">
                          {r.details.owner}/{r.details.repo}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-medium">
                    <tr className="bg-zinc-50 dark:bg-zinc-800/40">
                      <td className="py-3 px-3 font-bold text-zinc-900 dark:text-zinc-100">
                        Composite Score
                      </td>
                      {result.repos.map((r) => {
                        const isWinner = result.winner.overall === `${r.details.owner}/${r.details.repo}`;
                        return (
                          <td key={`${r.details.owner}/${r.details.repo}`} className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 font-black text-sm px-2.5 py-1 rounded-lg ${
                                isWinner
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-300'
                                  : 'text-zinc-700 dark:text-zinc-300'
                              }`}
                            >
                              {r.score.compositeScore}/100
                              {isWinner && <Trophy className="w-3.5 h-3.5 text-emerald-600" />}
                            </span>
                          </td>
                        );
                      })}
                    </tr>

                    {[
                      'Tech Stack & Quality',
                      'Functionality & Completeness',
                      'Documentation Quality',
                      'Maintenance Health',
                      'Security & Secret Hygiene',
                    ].map((dimName) => (
                      <tr key={dimName} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                        <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-300">
                          {dimName}
                        </td>
                        {result.repos.map((r) => {
                          const dim = r.score.dimensions.find((d) => d.name === dimName);
                          const isLead = result.winner.perDimension[dimName] === `${r.details.owner}/${r.details.repo}`;
                          return (
                            <td key={`${r.details.owner}/${r.details.repo}`} className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded ${
                                  isLead
                                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold'
                                    : 'text-zinc-600 dark:text-zinc-400'
                                }`}
                              >
                                {dim ? `${dim.score}/100` : 'N/A'}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
