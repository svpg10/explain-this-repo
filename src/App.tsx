import React, { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { InputForm } from './components/InputForm';
import { RateLimitBanner } from './components/RateLimitBanner';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { ResultCard } from './components/ResultCard';
import { RouteMap } from './components/RouteMap';
import { RepoChatbot } from './components/RepoChatbot';
import { ErrorMessage } from './components/ErrorMessage';
import {
  parseRepoUrl,
  fetchRepoMetadata,
  fetchReadme,
  fetchFileTree,
  fetchBeginnerIssues,
} from './services/github';
import { analyzeRepository, chatWithRepo } from './services/gemini';
import { loadSaved, saveResult, SavedResult } from './services/storage';
import { AppError, ChatMessage, RateLimitInfo } from './types';

export default function App() {
  const [url, setUrl] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem('github_token') || '');
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('gemini_key') || '');
  const [isLoading, setIsLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [rateLimit, setRateLimit] = useState<RateLimitInfo>({
    remaining: null,
    limit: null,
    resetTime: null,
  });

  const [error, setError] = useState<AppError | null>(null);
  // Everything about the analyzed repo, in the same shape it is saved in
  const [saved, setSaved] = useState<SavedResult | null>(null);

  // Chatbot state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  // Bumped when the chat is cleared, so a late answer about the previous repo is dropped
  const chatVersion = useRef(0);

  const [loadingStep, setLoadingStep] = useState(0);

  const clearChat = () => {
    chatVersion.current++;
    setChatMessages([]);
    setIsSendingChat(false);
    setChatError(null);
  };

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

  useEffect(() => {
    if (geminiKey) {
      localStorage.setItem('gemini_key', geminiKey);
    } else {
      localStorage.removeItem('gemini_key');
    }
  }, [geminiKey]);

  const show = (key: string, data: SavedResult | null) => {
    setSaved(data);
    history.replaceState(null, '', data ? `?repo=${key}` : window.location.pathname);
  };

  const handleAnalyze = async (overrideUrl?: string, force = false) => {
    const targetInput = overrideUrl !== undefined ? overrideUrl : url;
    const parsed = parseRepoUrl(targetInput);

    if (!parsed) {
      setError({
        type: 'INVALID_URL',
        message: 'Please enter a valid GitHub repository URL or owner/repo shorthand',
      });
      return;
    }

    const key = `${parsed.owner}/${parsed.repo}`;
    const cached = loadSaved(key);

    setUrl(targetInput);
    setError(null);
    // A refresh keeps the chat until the new result arrives
    if (!force) clearChat();

    if (cached && !force) {
      show(key, cached);
      return;
    }

    setSaved(null);
    setLoadingStep(0);
    setIsLoading(true);

    try {
      // 1. Fetch metadata
      const metadataRes = await fetchRepoMetadata(parsed.owner, parsed.repo, token);
      setRateLimit(metadataRes.rateLimit);
      const { details } = metadataRes;

      // 2. Concurrently fetch README, File Tree and beginner issues
      setLoadingStep(1);
      const [readmeRes, treeRes, issues] = await Promise.all([
        fetchReadme(parsed.owner, parsed.repo, token),
        fetchFileTree(parsed.owner, parsed.repo, details.defaultBranch, token),
        fetchBeginnerIssues(details.owner, details.repo, token),
      ]);

      if (treeRes.rateLimit.remaining !== null) {
        setRateLimit(treeRes.rateLimit);
      }

      // 3. Gemini explainer
      setLoadingStep(2);
      const result = await analyzeRepository(parsed.owner, parsed.repo, readmeRes.content, treeRes.treeListing, geminiKey);

      const data: SavedResult = {
        savedAt: new Date().toISOString(),
        details,
        result,
        issues,
        readmeContent: readmeRes.content,
        treeListing: treeRes.treeListing,
      };
      saveResult(key, data);
      clearChat();
      show(key, data);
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
      // A failed refresh keeps the saved copy on screen
      if (cached) show(key, cached);
    } finally {
      setIsLoading(false);
    }
  };

  // Analyze the repo named in a shared ?repo= link; the ref stops StrictMode running it twice
  const openedLink = useRef(false);
  useEffect(() => {
    if (openedLink.current) return;
    openedLink.current = true;
    const repo = new URLSearchParams(window.location.search).get('repo');
    if (repo) handleAnalyze(repo);
  }, []);

  const handleSendChatMessage = async (text: string) => {
    if (!saved || isSendingChat) return;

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
    const version = chatVersion.current;

    try {
      const responseText = await chatWithRepo(
        saved.details.owner,
        saved.details.repo,
        saved.result.explainer,
        saved.readmeContent,
        saved.treeListing,
        newHistory,
        text,
        geminiKey
      );

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseText,
        timestamp: new Date(),
      };

      if (version === chatVersion.current) setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      if (version === chatVersion.current) {
        setChatError(err.message || 'Failed to answer message. Please try again.');
      }
    } finally {
      if (version === chatVersion.current) setIsSendingChat(false);
    }
  };

  const handleReset = () => {
    show('', null);
    setError(null);
    clearChat();
  };

  // The token field lives in the input form, which is hidden while a result is showing
  const openAdvanced = () => {
    setShowAdvanced(true);
    if (saved) handleReset();
  };

  return (
    <div className="min-h-screen flex flex-col font-sans selection:bg-primary/25">
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
      />

      <main
        className={`flex-grow flex flex-col px-4 py-6 md:py-10 w-full mx-auto space-y-4 ${
          saved || isLoading ? 'max-w-3xl' : 'max-w-6xl'
        }`}
      >
        {/* Rate limit banner (shown if rate limit drops below 5) */}
        {error?.type !== 'RATE_LIMIT' && <RateLimitBanner rateLimit={rateLimit} onOpenAdvanced={openAdvanced} />}

        {/* Home: the form on one side, the animated map on the other */}
        {!saved && !isLoading && (
          <div className="grid lg:grid-cols-[5fr_6fr] gap-10 lg:gap-14 items-center lg:my-auto">
            <div className="min-w-0 space-y-4">
              <InputForm
                url={url}
                setUrl={setUrl}
                geminiKey={geminiKey}
                setGeminiKey={setGeminiKey}
                token={token}
                setToken={setToken}
                onSubmit={handleAnalyze}
                isLoading={isLoading}
                showAdvanced={showAdvanced}
                setShowAdvanced={setShowAdvanced}
              />
              {error && (
                <ErrorMessage error={error} onRetry={() => handleAnalyze()} onOpenAdvanced={openAdvanced} />
              )}
            </div>
            <RouteMap />
          </div>
        )}

        {/* A failed refresh shows its error above the saved result */}
        {saved && error && (
          <ErrorMessage error={error} onRetry={() => handleAnalyze(url, true)} onOpenAdvanced={openAdvanced} />
        )}

        {/* Loading State Skeleton */}
        {isLoading && <LoadingSkeleton stepIndex={loadingStep} />}

        {saved && (
          <div className="w-full space-y-6">
            <ResultCard
              details={saved.details}
              result={saved.result}
              onReset={handleReset}
              readmePresent={saved.readmeContent !== null}
              issues={saved.issues}
              savedAt={saved.savedAt}
              onRefresh={() => handleAnalyze(url, true)}
            />

            {/* Repo-Scoped Chatbot */}
            <RepoChatbot
              details={saved.details}
              messages={chatMessages}
              onSendMessage={handleSendChatMessage}
              isSending={isSendingChat}
              chatError={chatError}
              onClearError={() => setChatError(null)}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full py-4 border-t border-outline-variant mt-auto">
        <p className="max-w-6xl mx-auto px-4 text-sm text-on-surface-variant">
          Works with public repos. Data comes from GitHub, summaries are written by Gemini and can be wrong
        </p>
      </footer>
    </div>
  );
}


