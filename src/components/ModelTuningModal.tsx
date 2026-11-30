import React, { useState } from 'react';
import { PromptTuningPreset, ThemeMode } from '../types';
import { Sliders, X, Check, Sparkles, Shield, RotateCcw, Zap } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { audioCueService } from '../services/audioCueService';

interface ModelTuningModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onPresetApplied?: (preset: PromptTuningPreset) => void;
}

const PRESET_LIBRARY: PromptTuningPreset[] = [
  {
    id: 'preset-executive',
    name: 'Executive Deterministic',
    temperature: 0.15,
    topP: 0.85,
    topK: 40,
    reasoningDepth: 'balanced',
    description: 'High-precision tool invocation with zero hallucinations and crisp verbal conciseness.'
  },
  {
    id: 'preset-balanced',
    name: 'Balanced Co-Pilot',
    temperature: 0.40,
    topP: 0.90,
    topK: 50,
    reasoningDepth: 'balanced',
    description: 'Natural conversational flow balanced with reliable structured MCP parameter binding.'
  },
  {
    id: 'preset-creative',
    name: 'Creative Concierge',
    temperature: 0.75,
    topP: 0.95,
    topK: 64,
    reasoningDepth: 'deep_chain',
    description: 'Expressive travel storytelling and proactive multi-tool diurnal planning.'
  }
];

export const ModelTuningModal: React.FC<ModelTuningModalProps> = ({
  isOpen,
  onClose,
  theme,
  onPresetApplied
}) => {
  const isInkNavy = theme === 'dark';
  const initialPreset = geminiService.getTuningPreset();

  const [activePreset, setActivePreset] = useState<PromptTuningPreset>(initialPreset);
  const [temperature, setTemperature] = useState<number>(initialPreset.temperature);
  const [topP, setTopP] = useState<number>(initialPreset.topP);
  const [topK, setTopK] = useState<number>(initialPreset.topK);
  const [reasoningDepth, setReasoningDepth] = useState<'rapid' | 'balanced' | 'deep_chain'>(initialPreset.reasoningDepth);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSelectPreset = (p: PromptTuningPreset) => {
    setActivePreset(p);
    setTemperature(p.temperature);
    setTopP(p.topP);
    setTopK(p.topK);
    setReasoningDepth(p.reasoningDepth);
    audioCueService.playActionSuccess();
  };

  const handleSave = () => {
    const updated: PromptTuningPreset = {
      id: activePreset.id || 'custom',
      name: activePreset.name || 'Custom Preset',
      temperature,
      topP,
      topK,
      reasoningDepth,
      description: activePreset.description || 'Custom hyperparameter profile'
    };

    geminiService.setTuningPreset(updated);
    audioCueService.playActionSuccess();
    setSaveSuccess(true);
    onPresetApplied?.(updated);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  const handleReset = () => {
    handleSelectPreset(PRESET_LIBRARY[0]);
  };

  const mutedText = isInkNavy ? 'text-[#F4F1EA]/60' : 'text-[#141B2D]/60';
  const divider = isInkNavy ? 'border-[#F4F1EA]/12' : 'border-[#141B2D]/12';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1321]/75 backdrop-blur-sm p-4 animate-in fade-in">
      <div
        className={`w-full max-w-lg rounded-2xl shadow-2xl border flex flex-col overflow-hidden ${
          isInkNavy
            ? 'bg-[#192238] border-[#F4F1EA]/15 text-[#F4F1EA]'
            : 'bg-[#F4F1EA] border-[#141B2D]/15 text-[#141B2D]'
        }`}
      >
        {/* Header */}
        <div className={`p-6 border-b ${divider} flex items-center justify-between ${isInkNavy ? 'bg-[#141B2D]/60' : 'bg-white/70'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF5A4E]/15 border border-[#FF5A4E]/30 flex items-center justify-center">
              <Sliders className="w-5 h-5 text-[#FF5A4E]" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Clarion Model Hyperparameter Tuning</h2>
              <p className={`text-xs ${mutedText}`}>
                Fine-tune inference profile &amp; sampling parameters
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors ${
              isInkNavy ? 'hover:bg-[#141B2D] text-[#F4F1EA]/60 hover:text-[#F4F1EA]' : 'hover:bg-white text-[#141B2D]/60 hover:text-[#141B2D]'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
          <div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-2.5 ${mutedText}`}>
              Cognitive Presets
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_LIBRARY.map((preset) => {
                const isSelected = activePreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset)}
                    className={`p-3 rounded-xl border text-left transition-all text-xs flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#FF5A4E] bg-[#FF5A4E]/15 text-[#FF5A4E] font-semibold shadow-sm'
                        : isInkNavy
                          ? 'border-[#F4F1EA]/12 hover:border-[#F4F1EA]/25 bg-[#141B2D] text-[#F4F1EA]/80'
                          : 'border-[#141B2D]/12 hover:border-[#141B2D]/25 bg-white text-[#141B2D]/80'
                    }`}
                  >
                    <span>{preset.name}</span>
                    <span className="font-mono text-[10px] mt-2 opacity-75">T={preset.temperature}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF5A4E]" />
                Temperature (Randomness vs Precision)
              </span>
              <span className="font-mono font-semibold px-2 py-0.5 rounded bg-[#FF5A4E]/15 text-[#FF5A4E]">
                {temperature.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.0"
              step="0.05"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-full accent-[#FF5A4E] h-1.5 bg-[#141B2D]/40 rounded-lg cursor-pointer"
            />
            <div className={`flex justify-between text-[10px] font-mono ${mutedText}`}>
              <span>0.0 (Deterministic)</span>
              <span>1.0 (Creative)</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#FF5A4E]" />
                Top-P (Nucleus Sampling)
              </span>
              <span className="font-mono font-semibold px-2 py-0.5 rounded bg-[#FF5A4E]/15 text-[#FF5A4E]">
                {topP.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={topP}
              onChange={(e) => setTopP(parseFloat(e.target.value))}
              className="w-full accent-[#FF5A4E] h-1.5 bg-[#141B2D]/40 rounded-lg cursor-pointer"
            />
          </div>

          <div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${mutedText}`}>
              Reasoning Depth &amp; Speed
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['rapid', 'balanced', 'deep_chain'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setReasoningDepth(mode)}
                  className={`p-2.5 rounded-xl border text-center transition-all capitalize font-medium ${
                    reasoningDepth === mode
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : isInkNavy
                        ? 'border-[#F4F1EA]/12 hover:border-[#F4F1EA]/25 bg-[#141B2D] text-[#F4F1EA]/70'
                        : 'border-[#141B2D]/12 hover:border-[#141B2D]/25 bg-white text-[#141B2D]/70'
                  }`}
                >
                  {mode.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={`p-5 border-t ${divider} flex items-center justify-between ${isInkNavy ? 'bg-[#141B2D]/60' : 'bg-white/70'}`}>
          <button
            onClick={handleReset}
            className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors ${
              isInkNavy ? 'hover:bg-[#192238] text-[#F4F1EA]/70' : 'hover:bg-[#F4F1EA] text-[#141B2D]/70'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
                isInkNavy ? 'hover:bg-[#192238] text-[#F4F1EA]/80' : 'hover:bg-[#F4F1EA] text-[#141B2D]/80'
              }`}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] shadow-coral-cta flex items-center gap-1.5 transition-all"
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  Applied!
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  Save &amp; Apply
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
