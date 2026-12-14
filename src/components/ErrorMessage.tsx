import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { AppError } from '../types';

interface ErrorMessageProps {
  error: AppError;
  onRetry?: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ error, onRetry }) => {
  return (
    <div role="alert" className="w-full p-4 rounded-xl border border-error/30 bg-error-container space-y-3 animate-fade-in">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-[18px] h-[18px] text-error shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0 space-y-1">
          <p className="text-sm font-medium">{error.message}</p>

          {error.type === 'RATE_LIMIT' && (
            <p className="text-sm text-on-surface-variant">
              Without a token GitHub allows 60 requests an hour. Add GITHUB_READ_TOKEN to .env.local for 5,000
            </p>
          )}

          {error.type === 'REPO_NOT_FOUND' && (
            <p className="text-sm text-on-surface-variant">
              Check the owner and repository name
            </p>
          )}

          {error.type === 'INVALID_URL' && (
            <p className="text-sm text-on-surface-variant break-words">
              Use <code className="font-mono text-xs">https://github.com/owner/repo</code> or <code className="font-mono text-xs">owner/repo</code>
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pl-[30px]">
        {onRetry && (
          <button onClick={onRetry} className="btn">
            <RefreshCw className="w-4 h-4" />
            <span>Try again</span>
          </button>
        )}
      </div>
    </div>
  );
};
