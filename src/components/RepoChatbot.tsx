import React, { useState, useRef, useEffect } from 'react';
import { Send, AlertCircle, LoaderCircle } from 'lucide-react';
import { ChatMessage, RepoDetails } from '../types';

interface RepoChatbotProps {
  details: RepoDetails;
  messages: ChatMessage[];
  onSendMessage: (messageText: string) => Promise<void>;
  isSending: boolean;
  chatError: string | null;
  onClearError: () => void;
}

const SUGGESTIONS = [
  'How do I run or build this repository locally?',
  'Explain the main entry point and folder structure',
  'What are the core dependencies and frameworks used?',
  'Are there test cases or CI/CD configurations?',
];

export const RepoChatbot: React.FC<RepoChatbotProps> = ({
  details,
  messages,
  onSendMessage,
  isSending,
  chatError,
  onClearError,
}) => {
  const [inputText, setInputText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  // Scroll the message list only; scrollIntoView moved the whole page on load
  useEffect(() => {
    if (messages.length === 0) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, isSending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSending) return;

    setInputText('');
    onClearError();
    await onSendMessage(trimmed);
  };

  const handleSuggestionClick = async (suggestion: string) => {
    if (isSending) return;
    onClearError();
    await onSendMessage(suggestion);
  };

  return (
    <section className="w-full rounded-2xl border border-outline-variant bg-surface overflow-hidden flex flex-col">
      <div className="px-4 sm:px-6 py-4 border-b border-outline-variant">
        <h2 className="text-base font-semibold break-words">
          Ask about {details.owner}/{details.repo}
        </h2>
        <p className="text-sm text-on-surface-variant">
          Answers come from this repo's README and file list
        </p>
      </div>

      <div ref={listRef} role="log" className="p-4 sm:p-6 max-h-96 overflow-y-auto space-y-4 text-sm">
        {messages.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => handleSuggestionClick(suggestion)}
                disabled={isSending}
                className="btn justify-start text-left font-normal py-2 disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 leading-relaxed ${
                  msg.role === 'user' ? 'bg-surface-container' : 'border border-outline-variant'
                }`}
              >
                <span className="sr-only">{msg.role === 'user' ? 'You:' : 'Answer:'}</span>
                <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                <div className="text-xs mt-1 text-right text-on-surface-variant tabular-nums">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div role="status" className="flex items-center gap-2 text-on-surface-variant">
            <LoaderCircle className="w-4 h-4 animate-spin motion-reduce:animate-none" />
            <span>Writing an answer</span>
          </div>
        )}
      </div>

      {chatError && (
        <div role="alert" className="px-4 sm:px-6 py-2 bg-error-container border-t border-error/30 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-error" />
            <span>{chatError}</span>
          </div>
          <button onClick={onClearError} className="btn">
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-3 border-t border-outline-variant flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isSending}
          aria-label={`Question about ${details.owner}/${details.repo}`}
          placeholder="Ask a question"
          className="field flex-1 min-w-0 text-base sm:text-sm"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className="btn min-h-11 sm:min-h-11 w-11 px-0 shrink-0 border-primary bg-primary text-on-primary hover:bg-primary-container disabled:border-outline-variant disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
          title="Send message"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );
};
