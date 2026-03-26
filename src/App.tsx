import React, { useState } from 'react';
import { Send, Sparkles, Layers, Zap, ShieldAlert, X, Clock, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { callGemini, callGPT4, callClaude, evaluateResults, LLMResult } from './services/llmService';
import { LLMColumn } from './components/LLMColumn';
import { cn } from './lib/utils';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [identity, setIdentity] = useState<string | null>(null);
  const [expandedModel, setExpandedModel] = useState<string | null>(null);
  const [enabledModels, setEnabledModels] = useState({
    gemini: true,
    gpt4: true,
    claude: true
  });
  const [results, setResults] = useState<{
    gemini: LLMResult | null;
    gpt4: LLMResult | null;
    claude: LLMResult | null;
  }>({ gemini: null, gpt4: null, claude: null });
  const [evaluation, setEvaluation] = useState<any>(null);

  const checkIdentity = async () => {
    try {
      const res = await fetch('/api/identity');
      const data = await res.json();
      setIdentity(data.email || data.error);
    } catch (e) {
      setIdentity("Failed to fetch identity");
    }
  };

  const handleRun = async () => {
    if (!prompt.trim()) return;
    
    setLoading(true);
    setEvaluation(null);
    setResults({ gemini: null, gpt4: null, claude: null });

    // Run enabled models in parallel
    const promises: Promise<any>[] = [];
    const modelKeys: string[] = [];

    if (enabledModels.gemini) {
      promises.push(callGemini(prompt));
      modelKeys.push('gemini');
    }
    if (enabledModels.gpt4) {
      promises.push(callGPT4(prompt));
      modelKeys.push('gpt4');
    }
    if (enabledModels.claude) {
      promises.push(callClaude(prompt));
      modelKeys.push('claude');
    }

    const responses = await Promise.all(promises);
    
    const newResults = { ...results };
    responses.forEach((res, i) => {
      (newResults as any)[modelKeys[i]] = res;
    });

    setResults(newResults);
    setLoading(false);

    // Run evaluation after results are in
    const validResults = Object.values(newResults).filter(r => r && !r.error);
    if (validResults.length > 1) { // Only evaluate if we have at least 2 results to compare
      const evalData = await evaluateResults(prompt, validResults as LLMResult[]);
      setEvaluation(evalData);
    }
  };

  const toggleModel = (model: keyof typeof enabledModels) => {
    setEnabledModels(prev => ({ ...prev, [model]: !prev[model] }));
  };

  const SAMPLE_PROMPTS = [
    {
      label: "Python Scraper",
      text: "Write a Python script to scrape a news website and save the headlines to a CSV file. Include error handling and comments."
    },
    {
      label: "Creative Writing",
      text: "Write a short story (300 words) about a time-traveling librarian who accidentally changes the outcome of a famous historical event."
    },
    {
      label: "Code Refactor",
      text: "Refactor this JavaScript function for better performance and readability: \n\nfunction processData(arr) {\n  let result = [];\n  for(let i=0; i<arr.length; i++) {\n    if(arr[i].active) {\n      result.push(arr[i].value * 2);\n    }\n  }\n  return result;\n}"
    },
    {
      label: "Strategic Advice",
      text: "Act as a startup consultant. Give me 5 strategic tips for a bootstrapped SaaS company trying to acquire its first 100 customers."
    }
  ];

  const getExpandedData = () => {
    if (!expandedModel) return null;
    const key = expandedModel.toLowerCase().includes('claude') ? 'claude' : 
                expandedModel.toLowerCase().includes('gemini') ? 'gemini' : 'gpt4';
    return {
      title: expandedModel,
      result: results[key as keyof typeof results],
      evaluation: evaluation?.[expandedModel]
    };
  };

  const expandedData = getExpandedData();

  return (
    <div className="min-h-screen bg-black text-zinc-300 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Layers className="w-5 h-5 text-black" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">LLM Arena</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-full px-1 py-1">
              {[
                { id: 'claude', label: 'Claude' },
                { id: 'gemini', label: 'Gemini' },
                { id: 'gpt4', label: 'GPT-4' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => toggleModel(m.id as any)}
                  className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all",
                    enabledModels[m.id as keyof typeof enabledModels]
                      ? "bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                      : "text-zinc-600 hover:text-zinc-400"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="h-4 w-px bg-zinc-800 hidden md:block" />
            <div className="hidden md:flex items-center gap-4 text-xs font-medium text-zinc-500">
              <div className="flex items-center gap-1.5">
                <Zap className="w-3 h-3 text-emerald-500" />
                <span>Real-time Metrics</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Input Section */}
        <section className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-blue-500/20 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
          <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Prompt Suite</label>
                <div className="text-[10px] text-zinc-600">
                  {Object.values(enabledModels).filter(Boolean).length} models active
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2 mb-1">
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample.label}
                    onClick={() => setPrompt(sample.text)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-500 hover:text-zinc-200 hover:border-zinc-700 transition-all"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Write a Python script to scrape a website and save to CSV, ensuring robust error handling..."
                className="w-full h-32 bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-200 placeholder:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleRun}
                  disabled={loading || !prompt.trim() || Object.values(enabledModels).every(v => !v)}
                  className={cn(
                    "flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all",
                    loading || !prompt.trim() || Object.values(enabledModels).every(v => !v)
                      ? "bg-zinc-800 text-zinc-600 cursor-not-allowed" 
                      : "bg-emerald-500 text-black hover:bg-emerald-400 active:scale-95 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                  )}
                >
                  {loading ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-pulse" />
                      <span>Running Arena...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Run Comparison</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Comparison Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[600px]">
          <LLMColumn 
            title="Claude 4.5 Sonnet" 
            result={results.claude} 
            loading={loading && enabledModels.claude && !results.claude} 
            evaluation={evaluation?.["Claude 4.5 Sonnet"]}
            disabled={!enabledModels.claude}
            onExpand={() => setExpandedModel("Claude 4.5 Sonnet")}
          />
          <LLMColumn 
            title="Gemini 3 Flash" 
            result={results.gemini} 
            loading={loading && enabledModels.gemini && !results.gemini} 
            evaluation={evaluation?.["Gemini 3 Flash"]}
            disabled={!enabledModels.gemini}
            onExpand={() => setExpandedModel("Gemini 3 Flash")}
          />
          <LLMColumn 
            title="GPT-4o" 
            result={results.gpt4} 
            loading={loading && enabledModels.gpt4 && !results.gpt4} 
            evaluation={evaluation?.["GPT-4o"]}
            disabled={!enabledModels.gpt4}
            onExpand={() => setExpandedModel("GPT-4o")}
          />
        </section>
      </main>

      {/* Expanded Modal */}
      <AnimatePresence>
        {expandedModel && expandedData && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setExpandedModel(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-5xl h-full max-h-[90vh] bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
                    <Layers className="w-6 h-6 text-black" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{expandedData.title}</h2>
                    <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Detailed Analysis</p>
                  </div>
                </div>
                <button 
                  onClick={() => setExpandedModel(null)}
                  className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Model Response</h3>
                      <div className="markdown-body bg-zinc-950/50 border border-zinc-800/50 p-6 rounded-2xl">
                        <Markdown>{expandedData.result?.text || ""}</Markdown>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Performance Metrics</h3>
                      <div className="grid grid-cols-1 gap-3">
                        <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-3 text-zinc-400">
                            <Clock className="w-4 h-4" />
                            <span className="text-xs font-semibold">Latency</span>
                          </div>
                          <span className="text-sm font-bold text-zinc-100">{expandedData.result?.latency}ms</span>
                        </div>
                        <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-3 text-zinc-400">
                            <DollarSign className="w-4 h-4" />
                            <span className="text-xs font-semibold">Estimated Cost</span>
                          </div>
                          <span className="text-sm font-bold text-zinc-100">${expandedData.result?.cost.toFixed(6)}</span>
                        </div>
                      </div>
                    </div>

                    {expandedData.evaluation && (
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest">AI Evaluation</h3>
                        <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-2xl space-y-6">
                          <div className="grid grid-cols-1 gap-4">
                            {[
                              { label: 'Instruction Following', key: 'instructionFollowing' },
                              { label: 'Reasoning Quality', key: 'reasoningQuality' },
                              { label: 'Conciseness', key: 'conciseness' }
                            ].map((metric) => (
                              <div key={metric.key} className="space-y-2">
                                <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                                  <span>{metric.label}</span>
                                  <span className="text-emerald-500">{expandedData.evaluation[metric.key]}/10</span>
                                </div>
                                <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(expandedData.evaluation[metric.key] || 0) * 10}%` }}
                                    className="h-full bg-emerald-500"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="pt-4 border-t border-zinc-800">
                            <p className="text-xs text-zinc-400 leading-relaxed italic">
                              {expandedData.evaluation.justification}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 py-12 border-t border-zinc-900">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-zinc-600">
          <div className="flex flex-col gap-1">
            <p>© 2026 LLM Arena Comparator. Built for precision.</p>
            {identity ? (
              <p className="text-emerald-500 font-mono">Service Account: {identity}</p>
            ) : (
              <button 
                onClick={checkIdentity}
                className="text-zinc-700 hover:text-zinc-400 underline underline-offset-2 text-left"
              >
                Check Service Account Identity
              </button>
            )}
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-zinc-400 transition-colors">Documentation</a>
            <a href="#" className="hover:text-zinc-400 transition-colors">Pricing Data</a>
            <a href="#" className="hover:text-zinc-400 transition-colors">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
