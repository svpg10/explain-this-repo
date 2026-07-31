import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Link as LinkIcon, Settings, Sparkles, Key } from 'lucide-react';

interface InputFormProps {
  url: string;
  setUrl: (url: string) => void;
  token: string;
  setToken: (token: string) => void;
  onSubmit: (urlToSubmit?: string) => void;
  isLoading: boolean;
  showAdvanced: boolean;
  setShowAdvanced: (show: boolean) => void;
}

const PRESETS = [
  { label: 'facebook/react', url: 'facebook/react' },
  { label: 'expressjs/express', url: 'expressjs/express' },
  { label: 'tailwindlabs/tailwindcss', url: 'tailwindlabs/tailwindcss' },
  { label: 'lucide-icons/lucide', url: 'lucide-icons/lucide' },
];

export const InputForm: React.FC<InputFormProps> = ({
  url,
  setUrl,
  token,
  setToken,
  onSubmit,
  isLoading,
  showAdvanced,
  setShowAdvanced,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || isLoading) return;
    onSubmit();
  };

  const handlePresetClick = (presetUrl: string) => {
    setUrl(presetUrl);
    onSubmit(presetUrl);
  };

  return (
    <div className="w-full space-y-6">
      {/* Hero Section */}
      <section className="w-full text-center space-y-3 mb-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI-Powered Repository Context</span>
        </div>
        <p className="text-zinc-600 dark:text-zinc-400 max-w-[480px] mx-auto text-base sm:text-lg leading-relaxed">
          Enter a GitHub URL to get a comprehensive explanation of its architecture, patterns, and logic.
        </p>
      </section>

      {/* Main Form Inputs */}
      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div className="relative group">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-zinc-400 dark:text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-zinc-100 transition-colors">
            <LinkIcon className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isLoading}
            placeholder="github.com/owner/repo"
            className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100 focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-zinc-100/10 transition-all font-mono text-sm sm:text-base placeholder:text-zinc-400 dark:placeholder:text-zinc-500 disabled:opacity-60"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck="false"
          />
        </div>

        <button
          type="submit"
          disabled={!url.trim() || isLoading}
          className="w-full py-3.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900 active:scale-[0.99] text-white font-semibold text-base rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer"
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white dark:border-zinc-900 border-t-transparent rounded-full animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <span>Explain Repository</span>
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>

        {/* Presets */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Try popular repos:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              disabled={isLoading}
              onClick={() => handlePresetClick(preset.url)}
              className="px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-300 font-mono transition-colors disabled:opacity-50 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Advanced Toggle */}
        <div className="flex flex-col items-center pt-1">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors text-xs font-medium py-1.5 px-3 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>Advanced: add GitHub token</span>
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showAdvanced && (
            <div className="w-full mt-3 p-4 border border-zinc-200 dark:border-zinc-800 border-dashed rounded-xl bg-zinc-50 dark:bg-zinc-900/60 space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100" />
                  <span>Personal Access Token (Classic or Fine-grained)</span>
                </label>
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg font-mono text-xs focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100"
                />
                <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Used as <code className="font-mono bg-zinc-200 dark:bg-zinc-800 px-1 py-0.5 rounded text-zinc-800 dark:text-zinc-200">Authorization: Bearer &lt;token&gt;</code> header. Raises GitHub API limit from 60/hr to 5,000/hr.
                </p>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
