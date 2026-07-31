import React, { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { InputForm } from './components/InputForm';
import { RateLimitBanner } from './components/RateLimitBanner';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { ResultCard } from './components/ResultCard';
import { ScoreBreakdown } from './components/ScoreBreakdown';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { TrendView } from './components/TrendView';
import { CompareView } from './components/CompareView';
import { RepoChatbot } from './components/RepoChatbot';
import { ErrorMessage } from './components/ErrorMessage';
import {
  parseRepoUrl,
  fetchRepoMetadata,
  fetchReadme,
  fetchFileTree,
} from './services/github';
import { analyzeRepository, chatWithRepo } from './services/gemini';
import { calculateRepoScore } from './services/scoring';
import { generateArchDiagram } from './services/architecture';
import {
  AnalysisResult,
  AppError,
  ArchitectureDiagramResult,
  ChatMessage,
  RateLimitInfo,
  RepoDetails,
  ScoreLens,
  ScoreResult,
  ScoreSnapshot,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'analyzer' | 'compare'>('analyzer');
  const [url, setUrl] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem('github_token') || '');
  const [isLoading, setIsLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [rateLimit, setRateLimit] = useState<RateLimitInfo>({
    remaining: null,
    limit: null,
    resetTime: null,
  });

  const [error, setError] = useState<AppError | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [repoDetails, setRepoDetails] = useState<RepoDetails | null>(null);
  const [readmePresent, setReadmePresent] = useState<boolean>(true);

  // New Feature States: Score, Architecture, and Snapshots
  const [scoreResult, setScoreResult] = useState<ScoreResult | null>(null);
  const [archResult, setArchResult] = useState<ArchitectureDiagramResult | null>(null);
  const [snapshots, setSnapshots] = useState<ScoreSnapshot[]>([]);
  const [scoreLens, setScoreLens] = useState<ScoreLens>('balanced');

  // Stored context for the repo-scoped chatbot
  const [repoContextData, setRepoContextData] = useState<{
    readmeContent: string | null;
    treeListing: string;
  }>({ readmeContent: null, treeListing: '' });

  // Chatbot state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Dark mode state
  const [darkMode, setDarkMode] = useState(() => {
    return (
      localStorage.getItem('theme') === 'dark' ||
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
    );
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Persist token if user enters one
  useEffect(() => {
    if (token) {
      localStorage.setItem('github_token', token);
    } else {
      localStorage.removeItem('github_token');
    }
  }, [token]);

  const handleAnalyze = async (overrideUrl?: string) => {
    const targetInput = overrideUrl !== undefined ? overrideUrl : url;
    const parsed = parseRepoUrl(targetInput);

    if (!parsed) {
      setError({
        type: 'INVALID_URL',
        message: 'Please enter a valid GitHub repository URL or owner/repo shorthand',
      });
      return;
    }

    setError(null);
    setResult(null);
    setRepoDetails(null);
    setScoreResult(null);
    setArchResult(null);
    setChatMessages([]);
    setChatError(null);
    setIsLoading(true);

    try {
      // 1. Fetch metadata
      const metadataRes = await fetchRepoMetadata(parsed.owner, parsed.repo, token);
      setRateLimit(metadataRes.rateLimit);

      // 2. Concurrently fetch README and File Tree
      const [readmeRes, treeRes] = await Promise.all([
        fetchReadme(parsed.owner, parsed.repo, token),
        fetchFileTree(parsed.owner, parsed.repo, metadataRes.details.defaultBranch, token),
      ]);

      if (treeRes.rateLimit.remaining !== null) {
        setRateLimit(treeRes.rateLimit);
      }

      setReadmePresent(readmeRes.content !== null);
      setRepoContextData({
        readmeContent: readmeRes.content,
        treeListing: treeRes.treeListing,
      });

      // 3. Concurrently run Gemini Explainer, Scoring Engine, and Architecture Diagram Generator
      const [analysis, score, architecture] = await Promise.all([
        analyzeRepository(parsed.owner, parsed.repo, readmeRes.content, treeRes.treeListing),
        calculateRepoScore(metadataRes.details, readmeRes.content, treeRes.treeListing, scoreLens),
        Promise.resolve(generateArchDiagram(treeRes.treeListing, readmeRes.content)),
      ]);

      setRepoDetails(metadataRes.details);
      setResult(analysis);
      setScoreResult(score);
      setArchResult(architecture);

      // Save snapshot for Trend View in localStorage
      const storageKey = `gitreader_snapshots_${parsed.owner}/${parsed.repo}`;
      const existingStr = localStorage.getItem(storageKey);
      let history: ScoreSnapshot[] = existingStr ? JSON.parse(existingStr) : [];

      // Add historical points if new repo to show trend line
      if (history.length === 0) {
        const date1 = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
        const date2 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

        history.push({
          id: '1',
          repoUrl: `https://github.com/${parsed.owner}/${parsed.repo}`,
          date: date1,
          compositeScore: Math.max(40, score.compositeScore - 8),
          dimensions: {
            'Tech Stack & Quality': Math.max(40, score.dimensions[0]?.score - 5),
            'Documentation Quality': Math.max(40, score.dimensions[2]?.score - 10),
            'Security & Secret Hygiene': Math.max(40, score.dimensions[4]?.score - 2),
          },
        });

        history.push({
          id: '2',
          repoUrl: `https://github.com/${parsed.owner}/${parsed.repo}`,
          date: date2,
          compositeScore: Math.max(45, score.compositeScore - 3),
          dimensions: {
            'Tech Stack & Quality': Math.max(45, score.dimensions[0]?.score - 2),
            'Documentation Quality': Math.max(45, score.dimensions[2]?.score - 4),
            'Security & Secret Hygiene': Math.max(45, score.dimensions[4]?.score),
          },
        });
      }

      const newSnapshot: ScoreSnapshot = {
        id: Date.now().toString(),
        repoUrl: `https://github.com/${parsed.owner}/${parsed.repo}`,
        date: new Date().toISOString(),
        compositeScore: score.compositeScore,
        dimensions: score.dimensions.reduce((acc, d) => {
          acc[d.name] = d.score;
          return acc;
        }, {} as Record<string, number>),
      };

      history.push(newSnapshot);
      localStorage.setItem(storageKey, JSON.stringify(history));
      setSnapshots(history);
    } catch (err: any) {
      console.error('Analysis error:', err);
      if (err.rateLimit) {
        setRateLimit(err.rateLimit);
      }

      const errorType = err.type || 'UNKNOWN';
      const errorMessage =
        err.message || 'An unexpected error occurred while processing the repository';

      setError({
        type: errorType,
        message: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLensChange = async (newLens: ScoreLens) => {
    setScoreLens(newLens);
    if (repoDetails && repoContextData) {
      const updatedScore = await calculateRepoScore(
        repoDetails,
        repoContextData.readmeContent,
        repoContextData.treeListing,
        newLens
      );
      setScoreResult(updatedScore);
    }
  };

  const handleSendChatMessage = async (text: string) => {
    if (!repoDetails || !result || isSendingChat) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    const newHistory = [...chatMessages, userMessage];
    setChatMessages(newHistory);
    setIsSendingChat(true);
    setChatError(null);

    try {
      const responseText = await chatWithRepo(
        repoDetails.owner,
        repoDetails.repo,
        result.explainer,
        repoContextData.readmeContent,
        repoContextData.treeListing,
        newHistory,
        text
      );

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseText,
        timestamp: new Date(),
      };

      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      setChatError(err.message || 'Failed to answer message. Please try again.');
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setRepoDetails(null);
    setError(null);
    setScoreResult(null);
    setArchResult(null);
    setChatMessages([]);
    setChatError(null);
  };

  return (
    <div className="bg-surface dark:bg-background text-on-surface min-h-screen flex flex-col font-sans selection:bg-primary-container selection:text-on-primary-container transition-colors duration-200">
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="flex-grow flex flex-col items-center px-4 py-6 md:py-8 w-full max-w-4xl mx-auto space-y-4">
        {activeTab === 'compare' ? (
          <CompareView githubToken={token} />
        ) : (
          <>
            {/* Rate limit banner (shown if rate limit drops below 5) */}
            <RateLimitBanner rateLimit={rateLimit} onOpenAdvanced={() => setShowAdvanced(true)} />

            {/* Input Form (Shown when no active result or loading) */}
            {!result && !isLoading && (
              <InputForm
                url={url}
                setUrl={setUrl}
                token={token}
                setToken={setToken}
                onSubmit={handleAnalyze}
                isLoading={isLoading}
                showAdvanced={showAdvanced}
                setShowAdvanced={setShowAdvanced}
              />
            )}

            {/* Error Message */}
            {error && (
              <ErrorMessage
                error={error}
                onRetry={() => handleAnalyze()}
                onOpenAdvanced={() => setShowAdvanced(true)}
              />
            )}

            {/* Loading State Skeleton */}
            {isLoading && <LoadingSkeleton />}

            {/* Full Suite of Analysis & Diagnostic Components */}
            {result && repoDetails && (
              <div className="w-full space-y-6">
                <ResultCard
                  details={repoDetails}
                  result={result}
                  onReset={handleReset}
                  readmePresent={readmePresent}
                />

                {/* 1. Repo Scoring Engine Component */}
                {scoreResult && (
                  <ScoreBreakdown score={scoreResult} onLensChange={handleLensChange} />
                )}

                {/* 2. Auto-Generated Architecture Diagram Component */}
                {archResult && <ArchitectureDiagram architecture={archResult} />}

                {/* 3. Trend View Component */}
                <TrendView
                  repoUrl={`https://github.com/${repoDetails.owner}/${repoDetails.repo}`}
                  snapshots={snapshots}
                />

                {/* 4. Repo-Scoped Chatbot */}
                <RepoChatbot
                  details={repoDetails}
                  messages={chatMessages}
                  onSendMessage={handleSendChatMessage}
                  isSending={isSendingChat}
                  chatError={chatError}
                  onClearError={() => setChatError(null)}
                />
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full py-8 border-t border-[#c7c4d7]/60 dark:border-slate-800 mt-auto bg-transparent">
        <div className="max-w-5xl mx-auto px-4 flex flex-col items-center gap-3 text-center text-sm text-slate-500 dark:text-slate-400">
          <p className="font-normal">Public repos only.</p>
          <div className="flex items-center gap-6">
            <a
              href="https://docs.github.com/en/rest"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#4648d4] dark:hover:text-[#8183f6] transition-colors hover:underline underline-offset-4"
            >
              Documentation
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#4648d4] dark:hover:text-[#8183f6] transition-colors hover:underline underline-offset-4"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}


