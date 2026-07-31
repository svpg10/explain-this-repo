import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  TrendingUp,
  Calendar,
  History,
  Info,
  Award,
  ShieldCheck,
  Code2,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ScoreSnapshot } from '../types';

interface TrendViewProps {
  repoUrl: string;
  snapshots: ScoreSnapshot[];
}

export const TrendView: React.FC<TrendViewProps> = ({ snapshots }) => {
  const [activeMetric, setActiveMetric] = useState<'composite' | 'security' | 'techStack' | 'documentation'>('composite');
  const [showTimeline, setShowTimeline] = useState(false);

  // Sort snapshots chronologically
  const sortedSnapshots = [...snapshots].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const chartData = sortedSnapshots.map((s) => ({
    rawDate: s.date,
    date: new Date(s.date).toLocaleDateString([], { month: 'short', day: 'numeric' }),
    fullDate: new Date(s.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    compositeScore: s.compositeScore,
    techStack: s.dimensions['Tech Stack & Quality'] ?? Math.max(50, s.compositeScore - 5),
    documentation: s.dimensions['Documentation Quality'] ?? Math.max(50, s.compositeScore - 8),
    security: s.dimensions['Security & Secret Hygiene'] ?? Math.max(50, s.compositeScore + 2),
    summaryDelta: s.summaryDelta || 'Scored analysis snapshot',
  }));

  const latest = chartData[chartData.length - 1];
  const previous = chartData.length > 1 ? chartData[chartData.length - 2] : null;
  const scoreDelta = previous && latest ? latest.compositeScore - previous.compositeScore : 0;

  const highestScore = Math.max(...chartData.map((d) => d.compositeScore), 0);

  const getMetricConfig = () => {
    switch (activeMetric) {
      case 'security':
        return { label: 'Security & Hygiene', key: 'security', color: '#10b981', gradientId: 'colorSecurity' };
      case 'techStack':
        return { label: 'Tech Stack & Quality', key: 'techStack', color: '#3b82f6', gradientId: 'colorTech' };
      case 'documentation':
        return { label: 'Documentation Quality', key: 'documentation', color: '#f59e0b', gradientId: 'colorDoc' };
      default:
        return { label: 'Composite Score', key: 'compositeScore', color: '#6366f1', gradientId: 'colorComposite' };
    }
  };

  const currentMetric = getMetricConfig();

  return (
    <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              Score History & Quality Trend
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Track code health, security hygiene, and architectural evolution across evaluations
            </p>
          </div>
        </div>

        {/* Delta Badge */}
        {previous && latest && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 text-[11px] font-medium">
            <span className="text-zinc-500 dark:text-zinc-400">Recent Change:</span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                scoreDelta > 0
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                  : scoreDelta < 0
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {scoreDelta > 0 ? `+${scoreDelta} pts` : scoreDelta < 0 ? `${scoreDelta} pts` : 'Stable'}
            </span>
          </div>
        )}
      </div>

      {snapshots.length === 0 ? (
        <div className="py-6 text-center text-zinc-500 text-xs">No score snapshots logged yet.</div>
      ) : (
        <div className="space-y-4">
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 sm:p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/30">
              <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 block mb-0.5">
                Current Composite
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  {latest?.compositeScore ?? 0}
                </span>
                <span className="text-[10px] text-zinc-400 font-semibold">/100</span>
              </div>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/30">
              <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 block mb-0.5">
                Peak History Score
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {highestScore}
                </span>
                <span className="text-[10px] text-zinc-400 font-semibold">/100</span>
              </div>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/30">
              <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 block mb-0.5">
                Evaluations Recorded
              </span>
              <div className="text-xl font-black text-zinc-900 dark:text-zinc-100">
                {snapshots.length}
              </div>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/30">
              <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 block mb-0.5">
                Security Hygiene
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black text-emerald-500">
                  {latest?.security ?? 0}
                </span>
                <span className="text-[10px] text-zinc-400 font-semibold">/100</span>
              </div>
            </div>
          </div>

          {/* Metric Selector Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
              Focus Metric:
            </span>
            <div className="flex flex-wrap gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700/60 shadow-xs">
              {[
                { id: 'composite', label: 'Composite Score', icon: Award },
                { id: 'security', label: 'Security', icon: ShieldCheck },
                { id: 'techStack', label: 'Tech Stack', icon: Code2 },
                { id: 'documentation', label: 'Docs', icon: FileText },
              ].map((m) => {
                const Icon = m.icon;
                const isActive = activeMetric === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setActiveMetric(m.id as any)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all duration-200 ease-in-out cursor-pointer ${
                      isActive
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm font-bold scale-[1.02]'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bar Chart Container */}
          <div className="h-48 sm:h-52 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#71717a' }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-zinc-900 text-white p-3.5 rounded-xl text-xs space-y-2 shadow-xl border border-zinc-700">
                          <p className="font-bold flex items-center gap-1.5 text-zinc-300">
                            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{data.fullDate}</span>
                          </p>
                          <div className="text-emerald-400 font-extrabold text-sm">
                            Composite Score: {data.compositeScore}/100
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-zinc-300 border-t border-zinc-800 pt-2">
                            <div>Security: <span className="font-semibold text-emerald-300">{data.security}</span></div>
                            <div>Tech Stack: <span className="font-semibold text-zinc-300">{data.techStack}</span></div>
                            <div>Docs: <span className="font-semibold text-amber-300">{data.documentation}</span></div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey={currentMetric.key}
                  name={currentMetric.label}
                  fill={currentMetric.color}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Toggleable Detailed Snapshot Timeline */}
          <div className="pt-2">
            <button
              onClick={() => setShowTimeline(!showTimeline)}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <History className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
                <span>Recorded Snapshot Timeline ({snapshots.length})</span>
              </span>
              {showTimeline ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showTimeline && (
              <div className="mt-3 space-y-2.5">
                {sortedSnapshots.slice().reverse().map((snap, idx) => (
                  <div
                    key={snap.id || idx}
                    className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 flex items-center justify-center font-bold text-sm shrink-0">
                        {snap.compositeScore}
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                          <span>{new Date(snap.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                          {idx === 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              Latest Run
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {snap.summaryDelta || 'Full multi-dimensional repository hygiene check.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[11px] border-t sm:border-t-0 border-zinc-200 dark:border-zinc-700 pt-2 sm:pt-0">
                      {Object.entries(snap.dimensions).map(([dimName, scoreVal]) => (
                        <span
                          key={dimName}
                          className="px-2 py-1 rounded-md bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 font-mono"
                        >
                          {dimName.split(' ')[0]}: <strong className="text-zinc-900 dark:text-zinc-100">{scoreVal}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notice footer */}
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/60 dark:border-zinc-800 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <Info className="w-4 h-4 text-zinc-900 dark:text-zinc-100 shrink-0" />
            <span>
              Quality trend snapshots are logged automatically whenever you re-analyze a repository URL.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
