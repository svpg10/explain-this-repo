import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  GitFork,
  GitPullRequest,
  Github,
  Layers,
  Lightbulb,
  RotateCcw,
  Star,
  Sparkles,
} from 'lucide-react';
import { AnalysisResult, RepoDetails } from '../types';

interface ResultCardProps {
  details: RepoDetails;
  result: AnalysisResult;
  onReset: () => void;
  readmePresent: boolean;
}

export const ResultCard: React.FC<ResultCardProps> = ({
  details,
  result,
  onReset,
  readmePresent,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const formattedText = `📌 Repository: ${details.owner}/${details.repo}
https://github.com/${details.owner}/${details.repo}

📖 Explainer:
${result.explainer}

🛠️ Tech Stack:
${result.stack.join(', ')}

🚀 Suggested First PR:
- Suggestion: ${result.first_pr.suggestion}
- Reasoning: ${result.first_pr.reasoning}`;

    try {
      await navigator.clipboard.writeText(formattedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy if clipboard API fails
      const textarea = document.createElement('textarea');
      textarea.value = formattedText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* Top Controls bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onReset}
          className="px-3 py-1.5 text-xs font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg border border-outline-variant/60 flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Explain another repo</span>
        </button>

        <button
          onClick={handleCopy}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-all ${
            copied
              ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
              : 'bg-surface-container-low hover:bg-surface-container text-on-surface border-outline-variant/60'
          }`}
          title="Copy explanation to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy summary</span>
            </>
          )}
        </button>
      </div>

      {/* Main Result Card */}
      <div className="w-full p-6 sm:p-7 rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-inverse-surface space-y-6 shadow-sm">
        {/* Repo Header */}
        <div className="border-b border-outline-variant/50 pb-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Github className="w-5 h-5 text-on-surface-variant" />
                <a
                  href={`https://github.com/${details.owner}/${details.repo}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xl sm:text-2xl font-bold text-on-surface hover:text-primary transition-colors flex items-center gap-1.5 group"
                >
                  <span>
                    <span className="text-on-surface-variant font-normal">{details.owner} / </span>
                    {details.repo}
                  </span>
                  <ExternalLink className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
                </a>
              </div>
              {details.description && (
                <p className="mt-1.5 text-xs sm:text-sm text-on-surface-variant line-clamp-2">
                  {details.description}
                </p>
              )}
            </div>

            {/* Badges */}
            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
              {details.stars !== undefined && (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant/40 font-mono">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20" />
                  {details.stars.toLocaleString()}
                </span>
              )}
              {details.forks !== undefined && (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant/40 font-mono">
                  <GitFork className="w-3.5 h-3.5 text-on-surface-variant" />
                  {details.forks.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {!readmePresent && (
            <div className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/20 inline-block font-medium">
              Note: No README found in repo. Summary inferred from file structure & configuration files.
            </div>
          )}
        </div>

        {/* 30-Second Explainer */}
        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>30-Second Explainer</span>
          </h2>
          <p className="text-base text-on-surface leading-relaxed font-normal">
            {result.explainer}
          </p>
        </div>

        {/* Tech Stack Badges */}
        <div className="space-y-2.5 pt-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
            <span>Detected Tech Stack</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {result.stack && result.stack.length > 0 ? (
              result.stack.map((tech, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-full text-xs font-medium font-mono border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200"
                >
                  {tech}
                </span>
              ))
            ) : (
              <span className="text-xs text-on-surface-variant italic">No stack tags detected</span>
            )}
          </div>
        </div>

        {/* Suggested First PR Callout Box */}
        <div className="p-4 sm:p-5 rounded-xl border border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 space-y-3 relative overflow-hidden">
          <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-semibold text-sm">
            <div className="p-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900">
              <GitPullRequest className="w-4 h-4" />
            </div>
            <span>Suggested First PR</span>
          </div>

          <div className="space-y-1.5 pl-0.5">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {result.first_pr.suggestion}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed flex items-start gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{result.first_pr.reasoning}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
