import React from 'react';
import { ReasoningTrace, ThemeMode } from '../types';
import { Brain, X, CheckCircle2, Clock, Zap, Target, Database, ShieldCheck, Sparkles, Layers } from 'lucide-react';

interface CognitiveTraceDrawerProps {
  trace: ReasoningTrace | null;
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
}

export const CognitiveTraceDrawer: React.FC<CognitiveTraceDrawerProps> = ({
  trace,
  isOpen,
  onClose,
  theme
}) => {
  if (!isOpen || !trace) return null;

  const isInkNavy = theme === 'dark';
  const mutedText = isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65';
  const divider = isInkNavy ? 'border-[#F4F1EA]/12' : 'border-[#141B2D]/12';

  const getStepIcon = (step: string) => {
    switch (step) {
      case 'intent_classification':
        return <Target className="w-4 h-4 text-emerald-400" />;
      case 'entity_extraction':
        return <Layers className="w-4 h-4 text-[#FF5A4E]" />;
      case 'memory_retrieval':
        return <Database className="w-4 h-4 text-[#FF8A7A]" />;
      case 'few_shot_matching':
        return <Sparkles className="w-4 h-4 text-amber-400" />;
      case 'tool_selection':
        return <Zap className="w-4 h-4 text-[#FF5A4E]" />;
      case 'safety_evaluation':
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      case 'response_synthesis':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      default:
        return <Brain className="w-4 h-4 text-[#FF5A4E]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#0E1321]/75 backdrop-blur-sm transition-opacity animate-in fade-in">
      <div
        className={`w-full max-w-xl h-full shadow-2xl flex flex-col border-l transition-transform transform ${
          isInkNavy
            ? 'bg-[#141B2D] border-[#F4F1EA]/12 text-[#F4F1EA]'
            : 'bg-[#F4F1EA] border-[#141B2D]/15 text-[#141B2D]'
        }`}
      >
        {/* Header */}
        <div className={`p-6 border-b ${divider} flex items-center justify-between ${isInkNavy ? 'bg-[#192238]' : 'bg-white/80'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF5A4E]/15 border border-[#FF5A4E]/30 flex items-center justify-center">
              <Brain className="w-5 h-5 text-[#FF5A4E]" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Cognitive Reasoning Trace</h2>
              <p className={`text-xs ${mutedText}`}>
                Step-by-step LLM explainability &amp; intent verification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors ${
              isInkNavy ? 'hover:bg-[#141B2D] text-[#F4F1EA]/65 hover:text-[#F4F1EA]' : 'hover:bg-[#F4F1EA] text-[#141B2D]/65 hover:text-[#141B2D]'
            }`}
            title="Close Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Query Summary Banner */}
        <div className={`p-5 border-b ${divider} ${isInkNavy ? 'bg-[#192238]/55' : 'bg-white/60'}`}>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className={`font-mono uppercase tracking-wider ${mutedText}`}>Input Query</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/25 font-medium">
              Model: {trace.selectedModel.toUpperCase()}
            </span>
          </div>
          <p className="text-sm font-medium italic mb-3">
            &ldquo;{trace.query}&rdquo;
          </p>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className={`p-2.5 rounded-lg border ${isInkNavy ? 'bg-[#141B2D] border-[#F4F1EA]/10' : 'bg-white border-[#141B2D]/10'}`}>
              <div className={`text-[10px] uppercase font-mono ${mutedText}`}>Latency</div>
              <div className="font-semibold text-emerald-400 mt-0.5 flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" />
                {trace.totalLatencyMs} ms
              </div>
            </div>
            <div className={`p-2.5 rounded-lg border ${isInkNavy ? 'bg-[#141B2D] border-[#F4F1EA]/10' : 'bg-white border-[#141B2D]/10'}`}>
              <div className={`text-[10px] uppercase font-mono ${mutedText}`}>Confidence</div>
              <div className="font-semibold text-[#FF5A4E] mt-0.5">
                {Math.round(trace.overallConfidence * 100)}%
              </div>
            </div>
            <div className={`p-2.5 rounded-lg border ${isInkNavy ? 'bg-[#141B2D] border-[#F4F1EA]/10' : 'bg-white border-[#141B2D]/10'}`}>
              <div className={`text-[10px] uppercase font-mono ${mutedText}`}>Target Tool</div>
              <div className="font-mono font-medium text-[#FF5A4E] mt-0.5 truncate px-1">
                {trace.primaryIntent}
              </div>
            </div>
          </div>
        </div>

        {/* Step Breakdown */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>
              Cognitive Trajectory ({trace.steps.length} Steps)
            </h3>
            <span className={`text-[11px] ${mutedText}`}>
              Evaluated at {trace.timestamp}
            </span>
          </div>

          <div className={`relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 ${
            isInkNavy ? 'before:bg-[#F4F1EA]/15' : 'before:bg-[#141B2D]/15'
          }`}>
            {trace.steps.map((st, idx) => (
              <div
                key={idx}
                className={`relative rounded-xl border p-4 transition-all ${
                  isInkNavy
                    ? 'bg-[#192238] border-[#F4F1EA]/12 hover:border-[#FF5A4E]/40'
                    : 'bg-white border-[#141B2D]/12 hover:border-[#FF5A4E]/45'
                }`}
              >
                <div className={`absolute -left-[31px] top-4 w-5 h-5 rounded-full border flex items-center justify-center ${
                  isInkNavy
                    ? 'bg-[#141B2D] border-[#FF5A4E]/50 text-[#F4F1EA]'
                    : 'bg-[#F4F1EA] border-[#FF5A4E] text-[#141B2D]'
                }`}>
                  <span className="text-[10px] font-mono font-bold">{idx + 1}</span>
                </div>

                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    {getStepIcon(st.step)}
                    <span className="text-xs font-semibold tracking-tight">{st.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {st.tokensUsed && (
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        isInkNavy ? 'bg-[#141B2D] text-[#F4F1EA]/70' : 'bg-[#F4F1EA] text-[#141B2D]/70'
                      }`}>
                        {st.tokensUsed} tokens
                      </span>
                    )}
                    <span className={`text-[10px] font-mono ${mutedText}`}>
                      {st.durationMs}ms
                    </span>
                  </div>
                </div>

                <p className={`text-xs leading-relaxed ${mutedText}`}>
                  {st.detail}
                </p>

                <div className="mt-2.5 flex items-center gap-2">
                  <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isInkNavy ? 'bg-[#141B2D]' : 'bg-[#F4F1EA]'}`}>
                    <div
                      className="h-full bg-gradient-to-r from-[#FF5A4E] to-emerald-400 rounded-full"
                      style={{ width: `${Math.round(st.confidence * 100)}%` }}
                    />
                  </div>
                  <span className={`text-[10px] font-mono font-medium ${mutedText}`}>
                    {Math.round(st.confidence * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className={`p-4 border-t ${divider} text-center text-xs ${mutedText} ${isInkNavy ? 'bg-[#192238]/60' : 'bg-white/70'}`}>
          Clarion Cognitive Engine v2.4 • Dynamic Few-Shot Grounded Inference
        </div>
      </div>
    </div>
  );
};
