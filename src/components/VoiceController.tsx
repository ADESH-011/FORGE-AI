import React, { useState } from 'react';
import { VoiceState, ThemeMode } from '../types';
import { Mic, Square, Loader2, Radio, ArrowUp, Keyboard } from 'lucide-react';

interface VoiceControllerProps {
  voiceState: VoiceState;
  onStartListening: () => void;
  onStopListening: () => void;
  onTextSubmit: (text: string) => void;
  transcript: string;
  assistantSpeech: string;
  theme: ThemeMode;
  agoraConnected: boolean;
  onToggleAgora: () => void;
}

export const VoiceController: React.FC<VoiceControllerProps> = ({
  voiceState,
  onStartListening,
  onStopListening,
  onTextSubmit,
  transcript,
  assistantSpeech,
  theme,
  agoraConnected,
  onToggleAgora
}) => {
  const isInkNavy = theme === 'dark';
  const isListening = voiceState === 'listening';
  const isSpeaking = voiceState === 'speaking';
  const isThinking = voiceState === 'thinking';
  const isExecuting = voiceState === 'executing';

  const [inputText, setInputText] = useState('');

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const query = inputText.trim();
    if (!query || isThinking || isExecuting) return;
    onTextSubmit(query);
    setInputText('');
  };

  const getStateText = () => {
    switch (voiceState) {
      case 'listening':
        return 'Listening to voice...';
      case 'thinking':
        return 'Planning actions...';
      case 'executing':
        return 'Executing MCP tool...';
      case 'speaking':
        return 'Speaking...';
      default:
        return 'Speak or Type';
    }
  };

  return (
    <div className="flex flex-col items-center text-center space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#FF5A4E]">
        <span className="w-2 h-2 rounded-full bg-[#FF5A4E] animate-pulse" />
        <span>{getStateText()}</span>
      </div>

      <div className="relative group my-1">
        <div
          className={`absolute -inset-4 rounded-full blur-2xl transition-all duration-500 ${
            isListening || isSpeaking
              ? 'bg-[#FF5A4E]/45 scale-125'
              : 'bg-[#FF5A4E]/20 group-hover:bg-[#FF5A4E]/35'
          }`}
        />

        <button
          onClick={isListening ? onStopListening : onStartListening}
          className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 transform active:scale-95 shadow-xl ${
            isListening
              ? 'bg-[#FF5A4E] text-[#F4F1EA] ring-4 ring-[#FF5A4E]/40 animate-pulse'
              : isSpeaking || isThinking || isExecuting
                ? 'bg-[#FF5A4E] text-[#F4F1EA] ring-4 ring-[#FF5A4E]/30'
                : isInkNavy
                  ? 'bg-[#192238] text-[#FF5A4E] border border-[#F4F1EA]/15 hover:text-[#F4F1EA] hover:bg-[#FF5A4E]'
                  : 'bg-white text-[#FF5A4E] border border-[#141B2D]/15 hover:bg-[#FF5A4E] hover:text-[#F4F1EA] shadow-md'
          }`}
        >
          {isListening ? (
            <Square className="w-7 h-7 fill-current" />
          ) : isThinking || isExecuting ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : (
            <Mic className="w-8 h-8" />
          )}
        </button>
      </div>

      <p className={`text-xs font-medium ${isInkNavy ? 'text-[#F4F1EA]/60' : 'text-[#141B2D]/60'}`}>
        {isListening ? 'Tap to finish speech' : 'Tap mic to talk, or type below'}
      </p>

      <form
        onSubmit={handleSendText}
        className={`w-full max-w-xl p-1.5 rounded-2xl border flex items-center gap-2 transition-all ${
          isInkNavy ? 'bg-[#192238] border-[#F4F1EA]/12' : 'bg-white border-[#141B2D]/12'
        }`}
      >
        <div className={`pl-3 ${isInkNavy ? 'text-[#F4F1EA]/50' : 'text-[#141B2D]/50'}`}>
          <Keyboard className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type a command (e.g. Book a cab, check train delay)..."
          disabled={isThinking || isExecuting}
          className={`flex-1 bg-transparent px-2 py-2 text-xs focus:outline-none ${
            isInkNavy ? 'text-[#F4F1EA] placeholder:text-[#F4F1EA]/40' : 'text-[#141B2D] placeholder:text-[#141B2D]/40'
          }`}
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isThinking || isExecuting}
          className={`p-2 rounded-xl transition-all ${
            inputText.trim() && !isThinking && !isExecuting
              ? 'bg-[#FF5A4E] text-[#F4F1EA] hover:bg-[#FF4436] shadow-md'
              : 'opacity-40 cursor-not-allowed'
          }`}
          title="Send Command"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>

      <div className={`w-full max-w-xl p-4 rounded-2xl border text-left transition-all ${
        isInkNavy ? 'bg-[#192238] border-[#F4F1EA]/12' : 'bg-white border-[#141B2D]/12'
      }`}>
        <div className={`text-[10px] uppercase tracking-wider font-bold mb-2 flex items-center justify-between ${
          isInkNavy ? 'text-[#F4F1EA]/55' : 'text-[#141B2D]/55'
        }`}>
          <span>Interaction Stream</span>
          {agoraConnected && (
            <span className="text-emerald-400 font-mono text-[9px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Voice
            </span>
          )}
        </div>

        {transcript && (
          <div className="mb-2">
            <span className="text-[11px] font-bold text-[#FF5A4E] block">Input</span>
            <p className="text-sm italic font-medium">
              "{transcript}"
            </p>
          </div>
        )}

        {assistantSpeech ? (
          <div>
            <span className="text-[11px] font-bold text-[#FF5A4E] block">Clarion</span>
            <p className="text-sm font-medium">
              {assistantSpeech}
            </p>
          </div>
        ) : !transcript ? (
          <p className={`text-xs italic ${isInkNavy ? 'text-[#F4F1EA]/55' : 'text-[#141B2D]/55'}`}>
            Say or type: "Book a cab to Central Station for the 6 PM train" or tap any quick suggestion.
          </p>
        ) : null}
      </div>

      <button
        onClick={onToggleAgora}
        className={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 border transition-all ${
          agoraConnected
            ? 'bg-[#FF5A4E]/15 border-[#FF5A4E]/40 text-[#FF5A4E]'
            : isInkNavy
            ? 'bg-[#192238] border-[#F4F1EA]/12 text-[#F4F1EA] hover:border-[#FF5A4E]/50'
            : 'bg-white border-[#141B2D]/12 text-[#141B2D] hover:border-[#FF5A4E]/50'
        }`}
      >
        <Radio className={`w-3.5 h-3.5 ${agoraConnected ? 'animate-pulse text-[#FF5A4E]' : 'text-[#FF5A4E]'}`} />
        <span>{agoraConnected ? 'Leave Voice Channel' : 'Join Voice Channel'}</span>
      </button>
    </div>
  );
};
