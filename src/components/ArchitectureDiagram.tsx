import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { GitFork, Copy, Check, Code, Network, AlertCircle } from 'lucide-react';
import { ArchitectureDiagramResult } from '../types';

interface ArchitectureDiagramProps {
  architecture: ArchitectureDiagramResult;
}

export const ArchitectureDiagram: React.FC<ArchitectureDiagramProps> = ({ architecture }) => {
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: 'neutral',
      securityLevel: 'loose',
      htmlLabels: false,
      fontFamily: 'Plus Jakarta Sans, sans-serif',
    });
  }, []);

  useEffect(() => {
    if (!architecture.mermaidSyntax || !architecture.diagrammable || showRaw) return;

    let isMounted = true;
    const renderDiagram = async () => {
      try {
        setRenderError(null);
        const id = `mermaid-svg-${Math.random().toString(36).substring(2, 9)}`;
        const { svg } = await mermaid.render(id, architecture.mermaidSyntax!);
        
        if (isMounted && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (err: any) {
        console.error('Mermaid render error:', err);
        if (isMounted) {
          setRenderError(err.message || 'Failed to render diagram graphically.');
        }
      }
    };

    renderDiagram();

    return () => {
      isMounted = false;
    };
  }, [architecture.mermaidSyntax, architecture.diagrammable, showRaw]);

  const handleCopySyntax = () => {
    if (!architecture.mermaidSyntax) return;
    navigator.clipboard.writeText(architecture.mermaidSyntax);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!architecture.diagrammable) {
    return (
      <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400">
          <AlertCircle className="w-5 h-5 text-amber-500" />
          <span className="text-sm">
            {architecture.reason || 'Architecture diagram is not evaluable for this repository structure.'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              Auto-Generated Architecture Diagram
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              High-level module relationship graph derived from directory structure
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRaw(!showRaw)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
          >
            <Code className="w-3.5 h-3.5" />
            <span>{showRaw ? 'Rendered Graph' : 'Mermaid Syntax'}</span>
          </button>

          <button
            onClick={handleCopySyntax}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>
      </div>

      {/* Main Diagram Render or Code View */}
      {showRaw ? (
        <div className="relative">
          <pre className="p-3 bg-zinc-900 text-zinc-100 text-[11px] font-mono rounded-xl overflow-x-auto leading-relaxed border border-zinc-800 max-h-60">
            {architecture.mermaidSyntax}
          </pre>
        </div>
      ) : renderError ? (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-xs text-amber-800 dark:text-amber-200 space-y-2">
          <p className="font-semibold text-xs">Unable to render graphic diagram preview.</p>
          <pre className="p-2.5 bg-zinc-900 text-zinc-100 font-mono rounded text-[10px] overflow-x-auto max-h-44">
            {architecture.mermaidSyntax}
          </pre>
        </div>
      ) : (
        <div className="w-full min-h-[180px] max-h-[300px] p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-auto">
          <div ref={containerRef} className="w-full flex justify-center [&_svg]:max-w-full [&_svg]:max-h-[270px] [&_svg]:w-auto [&_svg]:h-auto" />
        </div>
      )}

      {/* Module Summary Table */}
      {architecture.moduleSummary.length > 0 && (
        <div className="pt-1">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2">
            Architectural Modules ({architecture.moduleSummary.length})
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {architecture.moduleSummary.map((mod, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-lg border border-zinc-200/60 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 block truncate">
                    {mod.name}
                  </span>
                  <span className="text-[10px] text-zinc-600 dark:text-zinc-400 font-medium block truncate">
                    {mod.role}
                  </span>
                </div>
                <div className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1 font-mono">
                  {mod.fileCount} file{mod.fileCount > 1 ? 's' : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
