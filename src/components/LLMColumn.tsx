import React from 'react';
import Markdown from 'react-markdown';
import { Loader2, AlertCircle, Clock, DollarSign, CheckCircle2, Maximize2 } from 'lucide-react';
import { motion } from 'motion/react';
import { LLMResult } from '../services/llmService';
import { cn } from '../lib/utils';

interface LLMColumnProps {
  title: string;
  result: LLMResult | null;
  loading: boolean;
  evaluation: any;
  disabled?: boolean;
  onExpand?: () => void;
}

export const LLMColumn: React.FC<LLMColumnProps> = ({ title, result, loading, evaluation, disabled, onExpand }) => {
  return (
    <div className={cn(
      "flex flex-col h-full border rounded-xl bg-zinc-900/50 overflow-hidden transition-all duration-500",
      disabled ? "border-zinc-900 opacity-40 grayscale" : "border-zinc-800 opacity-100 grayscale-0"
    )}>
      <div className="p-4 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-zinc-100">{title}</h3>
          {result && !result.error && !disabled && (
            <button 
              onClick={onExpand}
              className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-emerald-500 transition-colors"
              title="Expand View"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />}
        {disabled && <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Disabled</span>}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {disabled ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-700 text-center p-6 space-y-2">
            <AlertCircle className="w-8 h-8 opacity-20" />
            <p className="text-xs font-medium">Model is currently disabled in settings</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center h-full space-y-4 p-4">
            <div className="w-full h-4 bg-zinc-800/50 rounded animate-pulse" />
            <div className="w-full h-4 bg-zinc-800/50 rounded animate-pulse" />
            <div className="w-3/4 h-4 bg-zinc-800/50 rounded animate-pulse self-start" />
            <div className="w-full h-4 bg-zinc-800/50 rounded animate-pulse" />
            <div className="w-5/6 h-4 bg-zinc-800/50 rounded animate-pulse self-start" />
          </div>
        ) : result ? (
          <>
            {result.error ? (
              <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-red-400 text-xs leading-relaxed flex items-start gap-3">
                <AlertCircle className="w-5 h-5 mt-0.5 shrink-0 opacity-80" />
                <div className="space-y-2">
                  <p className="font-bold uppercase tracking-wider text-[10px]">Error Detected</p>
                  <p className="whitespace-pre-wrap">{result.error}</p>
                </div>
              </div>
            ) : (
              <div className="markdown-body">
                <Markdown>{result.text}</Markdown>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-zinc-700 italic text-sm">
            Waiting for prompt...
          </div>
        )}
      </div>

      {result && !result.error && (
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/50 space-y-4">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <Clock className="w-3 h-3" />
              <span>{result.latency}ms</span>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="w-3 h-3" />
              <span>${result.cost.toFixed(6)}</span>
            </div>
          </div>

          {evaluation && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative group/eval"
            >
              <div className="absolute -inset-2 bg-emerald-500/5 rounded-xl opacity-0 group-hover/eval:opacity-100 transition-opacity" />
              <div className="relative space-y-3">
                <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-500 uppercase tracking-[0.2em]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Automated Evaluation</span>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Instruction', key: 'instructionFollowing' },
                    { label: 'Reasoning', key: 'reasoningQuality' },
                    { label: 'Conciseness', key: 'conciseness' }
                  ].map((metric) => (
                    <div key={metric.key} className="bg-zinc-900 border border-zinc-800 p-2 rounded-lg text-center shadow-sm">
                      <div className="text-[9px] text-zinc-500 uppercase font-semibold mb-1">{metric.label}</div>
                      <div className="text-sm font-black text-zinc-100">
                        {evaluation[metric.key] || evaluation[metric.label.toLowerCase()] || "?"}/10
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="bg-zinc-900/80 border border-zinc-800/50 p-3 rounded-lg">
                  <p className="text-[11px] text-zinc-400 leading-relaxed italic">
                    {evaluation.justification || evaluation.reasoning || "Evaluation complete."}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};
