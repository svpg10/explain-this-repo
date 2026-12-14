import React from 'react';
import { ChevronDown,ChevronUp, Link as LinkIcon, Settings } from 'lucide-react';

interface InputFormProps {
  url: string;
  setUrl: (url: string) => void;
  geminiKey: string;
  setGeminiKey: (key: string) => void;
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
  geminiKey,
  setGeminiKey,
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
    <div className="w-full space-y-8">
      <section className="space-y-4">
        <h1 className="text-4xl sm:text-6xl font-extrabold leading-[1.05] tracking-tight text-balance">
          Your route to a first pull request
        </h1>
        <p className="text-lg text-on-surface-variant leading-relaxed max-w-md">
          Paste a public GitHub repo. See what it does, how to run it, what to read and which issue to pick
        </p>
      </section>

      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 min-w-0">
            <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline pointer-events-none" />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isLoading}
              aria-label="GitHub repository URL or owner/repo"
              placeholder="github.com/owner/repo"
              className="field min-h-12 pl-10 font-mono text-base"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck="false"
            />
          </div>

          <button
            type="submit"
            disabled={!url.trim() || isLoading}
            className="btn min-h-12 sm:min-h-12 px-5 border-primary bg-primary text-on-primary hover:bg-primary-container disabled:border-outline-variant disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
          >
            <span>Show my route</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-on-surface-variant">Or try</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              disabled={isLoading}
              onClick={() => handlePresetClick(preset.url)}
              className="btn font-normal disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="pt-4 border-t border-outline-variant">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            aria-expanded={showAdvanced}
            className="flex min-h-11 items-center gap-2 rounded-lg text-sm text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span>Advanced: add your keys</span>
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showAdvanced && (
            <div className="mt-2 space-y-2">
              <label htmlFor="gemini-key" className="block text-sm font-medium">
                Gemini API key
              </label>
              <input
                id="gemini-key"
                type="password"
                autoFocus
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                autoComplete="off"
                className="field font-mono text-sm"
              />
              <p className="text-sm text-on-surface-variant leading-relaxed pb-2">
                Needed to write summaries. Sent to Google and kept in this browser, so only save it on your own computer
              </p>

              <label htmlFor="github-token" className="block text-sm font-medium">
                Personal access token (classic or fine-grained)
              </label>
              <input
                id="github-token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                className="field font-mono text-sm"
              />
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Sent to GitHub as an <code className="font-mono text-xs">Authorization: Bearer</code> header and kept in this browser. Raises the API limit from 60 to 5,000 requests an hour
              </p>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
