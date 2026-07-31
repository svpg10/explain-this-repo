import React from 'react';
import { AlertCircle, Key, RefreshCw } from 'lucide-react';
import { AppError } from '../types';

interface ErrorMessageProps {
  error: AppError;
  onRetry?: () => void;
  onOpenAdvanced?: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ error, onRetry, onOpenAdvanced }) => {
  return (
    <div className="w-full p-4 rounded-xl border border-error/30 bg-error-container/30 text-on-error-container space-y-3 animate-fade-in">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-error shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-on-error-container">{error.message}</p>
          
          {error.type === 'RATE_LIMIT' && (
            <p className="mt-1 text-xs opacity-90">
              GitHub restricts unauthenticated requests to 60 per hour. Add a personal access token above to raise your limit to 5000/hr.
            </p>
          )}

          {error.type === 'REPO_NOT_FOUND' && (
            <p className="mt-1 text-xs opacity-90">
              Please verify the repository owner and name. Only public GitHub repositories are accessible without authentication credentials.
            </p>
          )}

          {error.type === 'INVALID_URL' && (
            <p className="mt-1 text-xs opacity-90">
              Valid formats include <code className="font-mono bg-surface-container-high px-1 py-0.5 rounded">https://github.com/owner/repo</code> or <code className="font-mono bg-surface-container-high px-1 py-0.5 rounded">owner/repo</code>.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-error/20">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/60 flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        )}

        {error.type === 'RATE_LIMIT' && onOpenAdvanced && (
          <button
            onClick={onOpenAdvanced}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-on-primary hover:bg-primary-container flex items-center gap-1.5 transition-colors"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Add GitHub Token</span>
          </button>
        )}
      </div>
    </div>
  );
};
