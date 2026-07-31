import React, { useEffect, useState } from 'react';
import { Sparkles, GitBranch, FileText, Cpu } from 'lucide-react';

const LOADING_STEPS = [
  { icon: GitBranch, label: 'Fetching repository details & metadata...' },
  { icon: FileText, label: 'Reading README & scanning file tree structure...' },
  { icon: Cpu, label: 'Analyzing architecture & tech stack with Gemini AI...' },
  { icon: Sparkles, label: 'Generating plain English explainer & first PR suggestion...' },
];

export const LoadingSkeleton: React.FC = () => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  const CurrentIcon = LOADING_STEPS[stepIndex].icon;

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* Active Step Indicator */}
      <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 dark:bg-primary-container/10 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary text-on-primary animate-pulse">
          <CurrentIcon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between text-xs font-semibold text-primary mb-1">
            <span>Analyzing Codebase</span>
            <span>Step {stepIndex + 1} of 4</span>
          </div>
          <p className="text-sm font-medium text-on-surface transition-all duration-300">
            {LOADING_STEPS[stepIndex].label}
          </p>
        </div>
      </div>

      {/* Main Skeleton Card */}
      <div className="w-full p-6 rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-inverse-surface space-y-6 shadow-sm">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between border-b border-outline-variant/40 pb-4">
          <div className="space-y-2 flex-1">
            <div className="h-6 w-48 bg-surface-container-high rounded-md animate-pulse" />
            <div className="h-4 w-32 bg-surface-container-low rounded-md animate-pulse" />
          </div>
          <div className="h-8 w-24 bg-surface-container-high rounded-lg animate-pulse" />
        </div>

        {/* Explainer Skeleton */}
        <div className="space-y-2.5">
          <div className="h-4 w-28 bg-surface-container-high rounded animate-pulse" />
          <div className="h-4 w-full bg-surface-container-low rounded animate-pulse" />
          <div className="h-4 w-11/12 bg-surface-container-low rounded animate-pulse" />
          <div className="h-4 w-4/5 bg-surface-container-low rounded animate-pulse" />
        </div>

        {/* Tech Stack Skeleton */}
        <div className="space-y-2.5 pt-2">
          <div className="h-4 w-32 bg-surface-container-high rounded animate-pulse" />
          <div className="flex flex-wrap gap-2">
            <div className="h-7 w-20 bg-surface-container-high rounded-full animate-pulse" />
            <div className="h-7 w-24 bg-surface-container-high rounded-full animate-pulse" />
            <div className="h-7 w-16 bg-surface-container-high rounded-full animate-pulse" />
            <div className="h-7 w-28 bg-surface-container-high rounded-full animate-pulse" />
          </div>
        </div>

        {/* First PR Skeleton */}
        <div className="p-4 rounded-xl border border-outline-variant/60 bg-surface-container-low/60 space-y-3">
          <div className="h-5 w-40 bg-surface-container-high rounded animate-pulse" />
          <div className="h-4 w-full bg-surface-container-high rounded animate-pulse" />
          <div className="h-4 w-3/4 bg-surface-container-low rounded animate-pulse" />
        </div>
      </div>
    </div>
  );
};
