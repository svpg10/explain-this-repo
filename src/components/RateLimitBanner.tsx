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
      role="status"
      className={`w-full p-4 rounded-xl border flex flex-wrap items-center gap-3 ${
        isExceeded ? 'bg-error-container border-error/30' : 'bg-warning-container border-warning/30'
      }`}
    >
      <AlertTriangle className={`w-[18px] h-[18px] shrink-0 ${isExceeded ? 'text-error' : 'text-warning'}`} />
      <div className="flex-1 min-w-48 text-sm">
        <p className="font-medium tabular-nums">
          {isExceeded
            ? 'GitHub rate limit reached (0 remaining)'
            : `GitHub rate limit low: ${rateLimit.remaining}/${rateLimit.limit || 60} remaining`}
        </p>
        <p className="text-on-surface-variant">
          A personal access token raises your limit to 5,000 requests an hour
        </p>
      </div>
      {onOpenAdvanced && (
        <button onClick={onOpenAdvanced} className="btn">
          <Key className="w-4 h-4" />
          <span>Add token</span>
        </button>
      )}
    </div>
  );
};
