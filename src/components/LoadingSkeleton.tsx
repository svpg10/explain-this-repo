import React from 'react';
import { LoaderCircle } from 'lucide-react';
import { RouteMap } from './RouteMap';

const LOADING_STEPS = [
  'Fetching repository details',
  'Reading the README, file tree and good first issues',
  'Writing the summary with Gemini',
];

export const LoadingSkeleton: React.FC<{ stepIndex: number }> = ({ stepIndex }) => {
  return (
    <div className="w-full space-y-4 animate-fade-in">
      <div role="status" className="flex items-center gap-3">
        <LoaderCircle className="w-[18px] h-[18px] shrink-0 text-primary animate-spin motion-reduce:animate-none" />
        <p className="flex-1 text-sm">{LOADING_STEPS[stepIndex]}</p>
        <span className="text-sm text-on-surface-variant tabular-nums">
          {stepIndex + 1}/{LOADING_STEPS.length}
        </span>
      </div>

      {/* The line fills as the real stages finish */}
      <RouteMap step={stepIndex} />
    </div>
  );
};
