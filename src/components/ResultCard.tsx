import React, { useState } from 'react';
import {
  Check,
  CircleDot,
  Copy,
  ExternalLink,
  GitFork,
  RefreshCw,
  RotateCcw,
  Star,
} from 'lucide-react';
import { AnalysisResult, BeginnerIssue, RepoDetails } from '../types';

interface ResultCardProps {
  details: RepoDetails;
  result: AnalysisResult;
  onReset: () => void;
  readmePresent: boolean;
  issues: BeginnerIssue[] | 'disabled' | null;
  savedAt: string;
  onRefresh: () => void;
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

export const ResultCard: React.FC<ResultCardProps> = ({
  details,
  result,
  onReset,
  readmePresent,
  issues,
  savedAt,
  onRefresh,
}) => {
  const [copied, setCopied] = useState(false);

  const repoUrl = `https://github.com/${details.owner}/${details.repo}`;
  const license = !details.license ? 'none detected' : details.license === 'NOASSERTION' ? 'unrecognized' : details.license;
  const tickets = Array.isArray(issues) ? issues : [];
  const noIssuesText =
    issues === 'disabled'
      ? 'This repository has issues turned off'
      : issues
        ? 'No open issues are labelled "good first issue"'
        : "Couldn't load issues from GitHub. Refresh to try again";

  const handleCopy = async () => {
    const activity = [
      details.stars !== undefined && `${details.stars.toLocaleString()} stars`,
      details.forks !== undefined && `${details.forks.toLocaleString()} forks`,
      details.pushedAt && `last push ${formatDate(details.pushedAt)}`,
      `license ${license}`,
      details.archived && 'archived (read-only)',
    ].filter(Boolean).join(', ');

    const formattedText = [
      `${details.owner}/${details.repo}\n${repoUrl}\n${activity}`,
      `What it does\n${result.explainer}`,
      `Good first issues\n${
        tickets.length > 0
          ? tickets.map((i) => `- ${i.title}\n  ${i.url}`).join('\n')
          : `${noIssuesText}\n${repoUrl}/contribute`
      }`,
      `First PR idea (AI suggestion)\n${result.first_pr.suggestion}\n${result.first_pr.reasoning}`,
      result.run_commands.length > 0 && `How to run it\n${result.run_commands.join('\n')}`,
      result.key_files.length > 0 && `Where to start reading\n${result.key_files.map((f) => `- ${f.path}: ${f.role}`).join('\n')}`,
      result.stack.length > 0 && `Tech stack\n${result.stack.join(', ')}`,
    ].filter(Boolean).join('\n\n');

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
    <div className="w-full space-y-4 animate-fade-in">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button onClick={onReset} className="btn">
          <RotateCcw className="w-4 h-4" />
          <span>Explain another repo</span>
        </button>

        <div className="flex items-center gap-2">
          <button onClick={onRefresh} className="btn">
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <button onClick={handleCopy} className="btn min-w-36">
            {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy summary'}</span>
          </button>
        </div>
      </div>

      {/* One line, one stop per step of the newcomer's route */}
      <div className="rail relative w-full pl-10 space-y-12 pb-8 pt-2">
        <div aria-hidden className="absolute inset-y-0 left-0 z-10 pointer-events-none">
          <span className="train" />
        </div>
        {/* Repo header and activity */}
        <div className="relative space-y-3">
          <span aria-hidden className="stop-ring" />
          <h1 className="text-2xl sm:text-3xl font-semibold break-all">
            <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4">
              <span className="text-on-surface-variant font-normal">{details.owner}/</span>
              {details.repo}
              <ExternalLink className="inline w-4 h-4 ml-2 text-outline" />
            </a>
          </h1>
          {details.description && (
            <p className="text-sm text-on-surface-variant">{details.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-surface-variant tabular-nums">
            {details.stars !== undefined && (
              <span className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5" />
                {details.stars.toLocaleString()}
                <span className="sr-only">stars</span>
              </span>
            )}
            {details.forks !== undefined && (
              <span className="flex items-center gap-1">
                <GitFork className="w-3.5 h-3.5" />
                {details.forks.toLocaleString()}
                <span className="sr-only">forks</span>
              </span>
            )}
            {details.pushedAt && <span>Last push {formatDate(details.pushedAt)}</span>}
            <span>License: {license}</span>
            {details.archived && <span className="text-warning">Archived (read-only)</span>}
          </div>

          {!readmePresent && (
            <p className="text-sm text-warning bg-warning-container px-3 py-2 rounded-lg">
              No README found, so this summary is based on the file names only
            </p>
          )}
        </div>

        <section className="relative space-y-2">
          <span aria-hidden className="stop-ring" />
          <h2 className="text-xl font-semibold">What it does</h2>
          <p className="text-base sm:text-lg leading-relaxed max-w-[65ch]">{result.explainer}</p>
        </section>

        {result.run_commands.length > 0 && (
          <section className="relative space-y-2">
            <span aria-hidden className="stop-ring" />
          <h2 className="text-xl font-semibold">How to run it</h2>
            <pre tabIndex={0} className="p-4 rounded-lg bg-surface-container-low text-sm leading-relaxed font-mono overflow-x-auto">
              {result.run_commands.join('\n')}
            </pre>
          </section>
        )}

        {result.key_files.length > 0 && (
          <section className="relative space-y-2">
            <span aria-hidden className="stop-ring" />
          <h2 className="text-xl font-semibold">Where to start reading</h2>
            <ol className="divide-y divide-outline-variant">
              {result.key_files.map((file) => (
                <li key={file.path} className="py-2 sm:flex sm:gap-4">
                  <a
                    href={`${repoUrl}/blob/${encodeURIComponent(details.defaultBranch)}/${file.path.split('/').map(encodeURIComponent).join('/')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block sm:w-64 sm:shrink-0 py-0.5 font-mono text-sm underline decoration-outline-variant underline-offset-4 hover:decoration-current break-all"
                  >
                    {file.path}
                  </a>
                  <p className="text-sm text-on-surface-variant">{file.role}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Beginner tasks */}
        <section className="relative space-y-2">
          <span aria-hidden className="stop-ring" />
          <h2 className="text-xl font-semibold">Good first issues</h2>
          {tickets.length > 0 ? (
            <ul className="rounded-lg bg-surface border-2 border-line-red divide-y divide-outline-variant">
              {tickets.map((issue, i) => {
                const number = issue.url.match(/\/(\d+)$/)?.[1];
                return (
                  // tickets arrive one after another; "backwards" hides each until its turn
                  <li key={issue.url} className="animate-fade-in [animation-fill-mode:backwards]" style={{ animationDelay: `${150 + i * 60}ms` }}>
                    <a
                      href={issue.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-12 items-start gap-3 px-3 py-3 hover:bg-surface-container-low transition-colors focus-visible:-outline-offset-2"
                    >
                      <CircleDot className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                      <span className="flex-1 min-w-0 text-sm font-medium break-words group-hover:underline underline-offset-4">
                        {issue.title}
                      </span>
                      {number && <span className="text-xs leading-5 text-on-surface-variant tabular-nums">#{number}</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-on-surface-variant">{noIssuesText}</p>
              <a href={`${repoUrl}/contribute`} target="_blank" rel="noopener noreferrer" className="btn">
                <span>Check the contribute page</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </section>

        <section className="relative space-y-2">
          <span aria-hidden className="stop-ring" />
          <h2 className="text-xl font-semibold">First PR idea, suggested by AI</h2>
          <p className="text-base font-medium">{result.first_pr.suggestion}</p>
          <p className="text-sm text-on-surface-variant leading-relaxed">{result.first_pr.reasoning}</p>
        </section>

        <section className="relative space-y-3">
          <span aria-hidden className="stop-ring" />
          <h2 className="text-xl font-semibold">Tech stack</h2>
          {result.stack.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {result.stack.map((tech, idx) => (
                <li key={idx} className="px-2 py-1 rounded-md bg-surface-container-low text-sm">
                  {tech}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-on-surface-variant">No stack detected</p>
          )}
        </section>
      </div>

      <p className="text-xs text-on-surface-variant">
        Saved {new Date(savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
      </p>
    </div>
  );
};
