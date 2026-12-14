import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleDarkMode,
}) => {
  return (
    <header className="w-full sticky top-0 z-50 bg-background border-b border-outline-variant">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <a href="./" className="flex items-center gap-3 min-h-11 rounded-lg">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          <span className="font-semibold text-lg">Explain This Repo</span>
        </a>

        <button
          onClick={onToggleDarkMode}
          className="btn w-11 sm:w-9 px-0"
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
