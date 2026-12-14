import React from 'react';
import { Link as LinkIcon } from 'lucide-react';

interface InputFormProps {
  url: string;
  setUrl: (url: string) => void;
  onSubmit: (urlToSubmit?: string) => void;
  isLoading: boolean;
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
  onSubmit,
  isLoading,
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

      </form>
    </div>
  );
};
