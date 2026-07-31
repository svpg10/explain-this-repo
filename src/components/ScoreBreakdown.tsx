import React, { useState, useEffect } from 'react';
import {
  Award,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Info,
  Sliders,
} from 'lucide-react';
import { DimensionScore, ScoreLens, ScoreResult } from '../types';

interface ScoreBreakdownProps {
  score: ScoreResult;
  onLensChange: (lens: ScoreLens) => void;
}

export const ScoreBreakdown: React.FC<ScoreBreakdownProps> = ({ score, onLensChange }) => {
  const [expandedDim, setExpandedDim] = useState<string | null>(null);
  const [showClaims, setShowClaims] = useState(true);
  const [activeLens, setActiveLens] = useState<ScoreLens>(score.lens);

  useEffect(() => {
    setActiveLens(score.lens);
  }, [score.lens]);

  const handleSelectLens = (lensOption: ScoreLens) => {
    setActiveLens(lensOption);
    onLensChange(lensOption);
  };

  const getScoreColor = (val: number) => {
    if (val >= 80) return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800';
    if (val >= 60) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800';
    return 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800';
  };

  const getMeterColor = (val: number) => {
    if (val >= 80) return 'bg-emerald-500';
    if (val >= 60) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const toggleExpand = (dimName: string) => {
    setExpandedDim((prev) => (prev === dimName ? null : dimName));
  };

  return (
    <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header & Lens Selection */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              Repo Quality & Security Score
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Evaluated across 6 structural & security dimensions
            </p>
          </div>
        </div>

        {/* Lens Selector */}
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-zinc-400" />
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Perspective:</span>
          <div className="flex bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700/60 shadow-xs">
            {(['balanced', 'recruiter', 'contributor', 'security'] as ScoreLens[]).map((lensOption) => {
              const isSelected = activeLens === lensOption;
              return (
                <button
                  key={lensOption}
                  onClick={() => handleSelectLens(lensOption)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition-all duration-200 ease-in-out cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm font-bold scale-[1.02]'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  {lensOption}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Composite Score Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-zinc-50 dark:bg-zinc-900/60 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-16 h-16 rounded-xl border-2 flex flex-col items-center justify-center shrink-0 shadow-xs ${getScoreColor(
              score.compositeScore
            )}`}
          >
            <span className="text-2xl font-black leading-none">{score.compositeScore}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5 opacity-80">Score</span>
          </div>
          <div>
            <h4 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
              {score.compositeScore >= 80
                ? 'High Quality Repository'
                : score.compositeScore >= 60
                ? 'Moderate Quality Repository'
                : 'Needs Refactoring & Hygiene'}
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
              Composite score calculated using {score.lens} lens weight distribution.
            </p>
          </div>
        </div>

        {/* Demo URL Badge if available */}
        <div className="md:col-span-2 flex flex-wrap items-center justify-end gap-3">
          {score.demoUrl ? (
            <a
              href={score.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 text-white font-medium text-xs hover:bg-emerald-600 transition-colors shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Live Demo Available</span>
            </a>
          ) : (
            <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
              No live demo link detected in README
            </div>
          )}
        </div>
      </div>

      {/* Claimed Features Check if present */}
      {score.claimedFeaturesCheck && score.claimedFeaturesCheck.length > 0 && (
        <div className="border border-[#c7c4d7]/60 dark:border-slate-800 rounded-xl overflow-hidden">
          <button
            onClick={() => setShowClaims(!showClaims)}
            className="w-full px-4 py-3 bg-[#f1f3ff]/60 dark:bg-slate-800/50 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#4648d4] dark:text-[#8183f6]" />
              <span>README Claimed Features Verification ({score.claimedFeaturesCheck.length})</span>
            </span>
            {showClaims ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showClaims && (
            <div className="p-4 space-y-2.5 bg-white dark:bg-slate-900 border-t border-[#c7c4d7]/40 dark:border-slate-800 text-xs">
              {score.claimedFeaturesCheck.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-start gap-3"
                >
                  {item.verdict === 'confirmed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : item.verdict === 'partial' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{item.feature}</span>
                      <span
                        className={`capitalize font-bold text-[10px] px-2 py-0.5 rounded-md ${
                          item.verdict === 'confirmed'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : item.verdict === 'partial'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {item.verdict}
                      </span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-1">{item.reasoning}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6 Dimension Grid */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Dimensional Breakdown & Evidence
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {score.dimensions.map((dim: DimensionScore) => {
            const isExpanded = expandedDim === dim.name;

            return (
              <div
                key={dim.key}
                className="p-4 rounded-xl border border-[#c7c4d7]/60 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#4648d4]/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                      {dim.name}
                    </span>
                    {dim.evaluable ? (
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${getScoreColor(
                          dim.score
                        )}`}
                      >
                        {dim.score}/100
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        N/A
                      </span>
                    )}
                  </div>

                  {/* Meter Bar */}
                  {dim.evaluable && (
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mb-3">
                      <div
                        className={`h-full transition-all duration-500 ${getMeterColor(dim.score)}`}
                        style={{ width: `${dim.score}%` }}
                      />
                    </div>
                  )}

                  {/* Weight label */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 mb-2">
                    <span>Weight: {Math.round(dim.weight * 100)}%</span>
                    <button
                      onClick={() => toggleExpand(dim.name)}
                      className="hover:text-[#4648d4] dark:hover:text-[#8183f6] flex items-center gap-1 font-medium"
                    >
                      <span>{isExpanded ? 'Hide evidence' : 'View evidence'}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                {/* Expanded evidence list */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {dim.evidence.map((ev, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Info className="w-3.5 h-3.5 text-[#4648d4] dark:text-[#8183f6] shrink-0 mt-0.5" />
                        <span className="leading-snug">{ev}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
