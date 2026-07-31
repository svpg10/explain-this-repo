import React from 'react';
import { AlertTriangle, Key } from 'lucide-react';
import { RateLimitInfo } from '../types';

interface RateLimitBannerProps {
  rateLimit: RateLimitInfo;
  onOpenAdvanced?: () => void;
}

export const RateLimitBanner: React.FC<RateLimitBannerProps> = ({ rateLimit, onOpenAdvanced }) => {
  if (rateLimit.remaining === null || rateLimit.remaining >= 5) {
    return null;
  }

  const isExceeded = rateLimit.remaining <= 0;

  return (
    <div
      className={`w-full p-3.5 rounded-xl border flex items-start gap-3 text-sm transition-all ${
        isExceeded
          ? 'bg-error-container/40 border-error/30 text-on-error-container'
          : 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
      }`}
    >
      <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${isExceeded ? 'text-error' : 'text-amber-500'}`} />
      <div className="flex-1 text-xs sm:text-sm">
        <p className="font-semibold">
          {isExceeded
            ? 'GitHub rate limit reached (0 remaining)'
            : `GitHub rate limit low: ${rateLimit.remaining}/${rateLimit.limit || 60} remaining`}
        </p>
        <p className="mt-0.5 text-xs opacity-90">
          Add a personal access token in Advanced settings to raise your limit to 5000 requests/hr.
        </p>
      </div>
      {onOpenAdvanced && (
        <button
          onClick={onOpenAdvanced}
          className="shrink-0 px-2.5 py-1 text-xs font-medium rounded-lg bg-background/80 hover:bg-background border border-outline-variant/60 flex items-center gap-1 transition-colors"
        >
          <Key className="w-3.5 h-3.5" />
          <span>Add Token</span>
        </button>
      )}
    </div>
  );
};
