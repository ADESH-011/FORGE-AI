import React, { useState } from 'react';
import { AgoraConfig, ThemeMode } from '../types';
import { X, Key, Radio, Settings, ShieldCheck, Check, Sparkles, MapPin, Car, Volume2 } from 'lucide-react';
import { geminiService, DEFAULT_GEMINI_KEY } from '../services/geminiService';
import { elevenLabsService, DEFAULT_ELEVENLABS_VOICE_ID } from '../services/elevenLabsService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: AgoraConfig;
  onSaveConfig: (config: AgoraConfig) => void;
  theme: ThemeMode;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  theme
}) => {
  const [formData, setFormData] = useState<AgoraConfig>(config);
  const [geminiKey, setGeminiKey] = useState<string>(() => geminiService.getApiKey() || DEFAULT_GEMINI_KEY);
  const [gmapsKey, setGmapsKey] = useState<string>(() => (typeof window !== 'undefined' && (localStorage.getItem('clarion_gmaps_key') || localStorage.getItem('forge_gmaps_key'))) || '');
  const [uberToken, setUberToken] = useState<string>(() => (typeof window !== 'undefined' && (localStorage.getItem('clarion_uber_token') || localStorage.getItem('forge_uber_token'))) || '');
  const [elevenLabsKey, setElevenLabsKey] = useState<string>(() => elevenLabsService.getApiKey());
  const [elevenLabsVoiceId, setElevenLabsVoiceId] = useState<string>(() => elevenLabsService.getVoiceId() || DEFAULT_ELEVENLABS_VOICE_ID);
  const [saved, setSaved] = useState(false);
  const isInkNavy = theme === 'dark';

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(formData);
    geminiService.setApiKey(geminiKey);
    elevenLabsService.setApiKey(elevenLabsKey);
    elevenLabsService.setVoiceId(elevenLabsVoiceId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('clarion_gmaps_key', gmapsKey.trim());
      localStorage.setItem('clarion_uber_token', uberToken.trim());
    }
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 700);
  };

  const inputStyle = isInkNavy
    ? 'bg-[#141B2D] border border-[#F4F1EA]/12 text-[#F4F1EA] placeholder:text-[#F4F1EA]/35'
    : 'bg-white border border-[#141B2D]/15 text-[#141B2D] placeholder:text-[#141B2D]/40';

  const mutedText = isInkNavy ? 'text-[#F4F1EA]/60' : 'text-[#141B2D]/60';
  const labelText = isInkNavy ? 'text-[#F4F1EA]/80' : 'text-[#141B2D]/80';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1321]/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className={`w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl p-6 border shadow-2xl transition-all ${
        isInkNavy
          ? 'bg-[#192238] border-[#F4F1EA]/15 text-[#F4F1EA]'
          : 'bg-[#F4F1EA] border-[#141B2D]/15 text-[#141B2D]'
      }`}>
        <div className="flex items-center justify-between pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-[#FF5A4E]/15 text-[#FF5A4E]">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Clarion Settings</h3>
              <p className={`text-xs ${mutedText}`}>Configure Gemini AI &amp; Agora RTC</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-full transition-colors ${
              isInkNavy ? 'text-[#F4F1EA]/60 hover:text-[#F4F1EA]' : 'text-[#141B2D]/60 hover:text-[#141B2D]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-4">
          {/* Gemini AI Key */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#FF5A4E] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gemini API Key (Live Active)</span>
              </label>
              <span className="text-[10px] text-emerald-400 font-semibold">● Connected</span>
            </div>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Enter Gemini API Key..."
              className={`w-full px-3 py-2.5 text-xs rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#FF5A4E] font-mono ${inputStyle}`}
            />
            <p className={`text-[10px] mt-1 ${mutedText}`}>
              Powered by Google Gemini with Model Context Protocol function calling.
            </p>
          </div>

          {/* ElevenLabs Voice Settings */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${labelText} flex items-center gap-1.5`}>
                <Volume2 className="w-3.5 h-3.5 text-[#FF5A4E]" />
                <span>ElevenLabs Voice Settings</span>
              </label>
              <span className="text-[10px] text-[#FF5A4E] font-semibold">● MwUMLXurEzSN7bIfIdXF</span>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={elevenLabsVoiceId}
                onChange={(e) => setElevenLabsVoiceId(e.target.value)}
                placeholder="ElevenLabs Voice ID (Default: MwUMLXurEzSN7bIfIdXF)"
                className={`w-full px-3 py-2 text-xs rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#FF5A4E] font-mono ${inputStyle}`}
              />
              <input
                type="password"
                value={elevenLabsKey}
                onChange={(e) => setElevenLabsKey(e.target.value)}
                placeholder="Enter ElevenLabs API Key (xi-api-key)..."
                className={`w-full px-3 py-2 text-xs rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#FF5A4E] font-mono ${inputStyle}`}
              />
            </div>
            <p className={`text-[10px] mt-1 ${mutedText}`}>
              Ultra-realistic neural speech via ElevenLabs. Falls back to browser speech if key is omitted.
            </p>
          </div>

          {/* Google Maps Platform API Key */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${labelText} flex items-center gap-1.5`}>
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>Google Maps API Key (Optional)</span>
              </label>
              <span className="text-[10px] text-emerald-400 font-semibold">● Built-in Routing Active</span>
            </div>
            <input
              type="password"
              value={gmapsKey}
              onChange={(e) => setGmapsKey(e.target.value)}
              placeholder="AIzaSy... (Leave empty for built-in smart routing)"
              className={`w-full px-3 py-2.5 text-xs rounded-2xl focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono ${inputStyle}`}
            />
          </div>

          {/* Uber API Credentials */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${labelText} flex items-center gap-1.5`}>
                <Car className="w-3.5 h-3.5 text-[#FF5A4E]" />
                <span>Uber API / Server Token (Optional)</span>
              </label>
              <span className="text-[10px] text-[#FF5A4E] font-semibold">● Deep-Link Ready</span>
            </div>
            <input
              type="password"
              value={uberToken}
              onChange={(e) => setUberToken(e.target.value)}
              placeholder="Enter Uber Server Token / Client ID (Optional)..."
              className={`w-full px-3 py-2.5 text-xs rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#FF5A4E] font-mono ${inputStyle}`}
            />
          </div>

          <div>
            <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${mutedText}`}>
              Agora App ID
            </label>
            <div className="relative">
              <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none ${mutedText}`}>
                <Key className="w-4 h-4" />
              </div>
              <input
                type="text"
                placeholder="e.g. 4d8b9f... (Leave empty for browser fallback mode)"
                value={formData.appId}
                onChange={(e) => setFormData({ ...formData, appId: e.target.value })}
                className={`w-full pl-9 pr-3 py-2.5 text-xs rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#FF5A4E] ${inputStyle}`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${mutedText}`}>
              RTC Channel Name
            </label>
            <div className="relative">
              <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none ${mutedText}`}>
                <Radio className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={formData.channel}
                onChange={(e) => setFormData({ ...formData, channel: e.target.value })}
                className={`w-full pl-9 pr-3 py-2.5 text-xs rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#FF5A4E] ${inputStyle}`}
              />
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${
            isInkNavy
              ? 'bg-[#FF5A4E]/10 border-[#FF5A4E]/25 text-[#F4F1EA]'
              : 'bg-[#FF5A4E]/10 border-[#FF5A4E]/25 text-[#141B2D]'
          }`}>
            <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-[#FF5A4E]" />
            <div className="text-[11px] leading-relaxed">
              <strong>Live Gemini Tool Engine Active:</strong> Clarion processes real-time natural reasoning and triggers MCP tools with sub-second turnaround.
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 text-xs font-semibold rounded-2xl transition-colors ${
                isInkNavy ? 'hover:bg-[#141B2D] text-[#F4F1EA]/70' : 'hover:bg-white text-[#141B2D]/70'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold rounded-2xl bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] flex items-center gap-1.5 transition-colors shadow-coral-cta"
            >
              {saved ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Configuration</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
