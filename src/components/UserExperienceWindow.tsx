import React, { useState, useRef, useEffect } from 'react';
import { VoiceState, ThemeMode, ToolCallExecution, ReasoningTrace } from '../types';
import { ThreeOrb } from './ThreeOrb';
import {
  Mic,
  Square,
  Loader2,
  ArrowUp,
  Sparkles,
  Volume2,
  VolumeX,
  ChevronDown,
  RotateCcw,
  Flame,
  Check,
  Zap,
  Gauge,
  ArrowRight,
  Copy,
  Keyboard,
  Brain,
  Sliders,
  ThumbsUp,
  ThumbsDown,
  Cpu,
  ShieldCheck
} from 'lucide-react';
import { UserProfile } from './AuthModal';
import { ClarionIcon } from './ClarionIcon';
import { InlineActionCard } from './InlineActionCard';
import { audioCueService } from '../services/audioCueService';
import { geminiService } from '../services/geminiService';
import { aiTrainingService } from '../services/aiTrainingService';
import { CognitiveTraceDrawer } from './CognitiveTraceDrawer';
import { ModelTuningModal } from './ModelTuningModal';

interface Message {
  id: string;
  sender: 'user' | 'clarion';
  text: string;
  time: string;
  model?: 'p1' | 'p2';
  execution?: ToolCallExecution;
  followUpSuggestions?: string[];
  reasoningTrace?: ReasoningTrace;
  userFeedback?: 'positive' | 'negative';
}

interface UserExperienceWindowProps {
  voiceState: VoiceState;
  onStartListening: () => void;
  onStopListening: () => void;
  onTextSubmit: (text: string) => void;
  transcript: string;
  assistantSpeech: string;
  theme: ThemeMode;
  audioVolume: number;
  currentUser: UserProfile | null;
  executions: ToolCallExecution[];
}

export const UserExperienceWindow: React.FC<UserExperienceWindowProps> = ({
  voiceState,
  onStartListening,
  onStopListening,
  onTextSubmit,
  transcript,
  assistantSpeech,
  theme,
  audioVolume,
  executions
}) => {
  const isInkNavy = theme === 'dark';
  const isListening = voiceState === 'listening';
  const isSpeaking = voiceState === 'speaking';
  const isThinking = voiceState === 'thinking';
  const isExecuting = voiceState === 'executing';

  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasChatStarted = messages.length > 0;

  type ModelType = 'p1' | 'p2';
  type EfficiencyLevel = 'low' | 'medium' | 'high';

  const [selectedModel, setSelectedModel] = useState<ModelType>('p1');
  const [efficiency, setEfficiency] = useState<EfficiencyLevel>('medium');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isComposerDropdownOpen, setIsComposerDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const composerDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (composerDropdownRef.current && !composerDropdownRef.current.contains(e.target as Node)) {
        setIsComposerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [isSoundOn, setIsSoundOn] = useState(() => audioCueService.isSoundEnabled());
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [activeTraceForDrawer, setActiveTraceForDrawer] = useState<ReasoningTrace | null>(null);
  const [isTraceDrawerOpen, setIsTraceDrawerOpen] = useState(false);
  const [isTuningModalOpen, setIsTuningModalOpen] = useState(false);

  const handleCopyMessage = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedMessageId(id);
      audioCueService.playActionSuccess();
      setTimeout(() => setCopiedMessageId(null), 2000);
    }
  };

  const handleReplaySpeech = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFeedback = (messageId: string, feedback: 'positive' | 'negative') => {
    setMessages(prev => prev.map(m => {
      if (m.id === messageId) {
        aiTrainingService.recordFeedback({
          query: m.sender === 'clarion' ? 'Assistant Turn' : m.text,
          response: m.text,
          toolUsed: m.execution?.toolName,
          feedback
        });
        audioCueService.playActionSuccess();
        return { ...m, userFeedback: feedback };
      }
      return m;
    }));
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showShortcutsModal) {
          setShowShortcutsModal(false);
          return;
        }
        if (isListening) onStopListening();
        if (isSpeaking && typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isListening) onStopListening();
        else onStartListening();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setShowShortcutsModal(prev => !prev);
        return;
      }

      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (e.code === 'Space' && activeTag !== 'input' && activeTag !== 'textarea') {
        e.preventDefault();
        if (isListening) onStopListening();
        else onStartListening();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isListening, isSpeaking, showShortcutsModal, onStartListening, onStopListening]);

  const renderShortcutsModal = () => {
    if (!showShortcutsModal) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1321]/75 backdrop-blur-md animate-in fade-in duration-150">
        <div className={`w-full max-w-md rounded-3xl p-6 border shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 ${
          isInkNavy
            ? 'bg-[#192238] border-[#F4F1EA]/15 text-[#F4F1EA]'
            : 'bg-[#F4F1EA] border-[#141B2D]/15 text-[#141B2D]'
        }`}>
          <div className={`flex items-center justify-between pb-3 border-b ${
            isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10'
          }`}>
            <div className="flex items-center gap-2">
              <Keyboard className="w-5 h-5 text-[#FF5A4E]" />
              <h3 className="font-extrabold text-base tracking-tight">Keyboard Shortcuts</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowShortcutsModal(false)}
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                isInkNavy
                  ? 'border-[#F4F1EA]/15 hover:bg-[#141B2D] text-[#F4F1EA]/70 hover:text-[#F4F1EA]'
                  : 'border-[#141B2D]/15 hover:bg-white text-[#141B2D]/70 hover:text-[#141B2D]'
              }`}
            >
              Esc
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              { label: 'Toggle Voice Assistant', keys: ['Space', '⌘ K'] },
              { label: 'Stop Speaking / Cancel Listening', keys: ['Esc'] },
              { label: 'Send Message', keys: ['Enter'] },
              { label: 'Toggle Shortcuts Cheat Sheet', keys: ['⌘ /'] }
            ].map((item, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl border flex items-center justify-between ${
                  isInkNavy ? 'bg-[#141B2D] border-[#F4F1EA]/10' : 'bg-white border-[#141B2D]/10'
                }`}
              >
                <span className="font-medium">{item.label}</span>
                <div className="flex items-center gap-1.5">
                  {item.keys.map((k, kIdx) => (
                    <React.Fragment key={k}>
                      {kIdx > 0 && <span className="opacity-50">or</span>}
                      <kbd className={`px-2 py-0.5 rounded font-mono font-bold border ${
                        isInkNavy
                          ? 'bg-[#192238] border-[#F4F1EA]/15 text-[#FF5A4E]'
                          : 'bg-[#FAF8F3] border-[#141B2D]/15 text-[#FF5A4E]'
                      }`}>{k}</kbd>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setShowShortcutsModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] font-bold text-xs transition-colors shadow-coral-cta"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderModelDropdown = (onClose: () => void) => (
    <div className={`absolute left-0 bottom-full mb-2.5 w-72 sm:w-80 rounded-2xl border shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150 text-left ${
      isInkNavy
        ? 'bg-[#192238] border-[#F4F1EA]/15 text-[#F4F1EA]'
        : 'bg-white border-[#141B2D]/15 text-[#141B2D]'
    }`}>
      <div className={`px-3.5 py-2.5 border-b flex items-center justify-between text-[11px] font-bold uppercase tracking-wider ${
        isInkNavy ? 'border-[#F4F1EA]/10 text-[#F4F1EA]/60' : 'border-[#141B2D]/10 text-[#141B2D]/60 bg-[#FAF8F3]'
      }`}>
        <span>Select Model</span>
        <span className="text-[10px] text-[#FF5A4E] font-semibold">Autonomous AI</span>
      </div>

      <div className="p-2 space-y-1.5">
        {/* Clarion P1 */}
        <button
          type="button"
          onClick={() => {
            setSelectedModel('p1');
            onClose();
          }}
          className={`w-full p-2.5 rounded-xl flex items-start gap-3 transition-all text-left border ${
            selectedModel === 'p1'
              ? isInkNavy
                ? 'bg-[#141B2D] border-[#FF5A4E]/55 text-[#F4F1EA]'
                : 'bg-[#FF5A4E]/10 border-[#FF5A4E]/45 text-[#141B2D] shadow-sm'
              : isInkNavy
              ? 'hover:bg-[#141B2D]/60 border-transparent text-[#F4F1EA]/75'
              : 'hover:bg-[#FAF8F3] border-transparent text-[#141B2D]/75'
          }`}
        >
          <div className={`p-2 rounded-lg mt-0.5 ${
            selectedModel === 'p1'
              ? 'bg-[#FF5A4E] text-[#F4F1EA]'
              : isInkNavy ? 'bg-[#141B2D] text-[#F4F1EA]/60' : 'bg-[#F4F1EA] text-[#141B2D]/60'
          }`}>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="font-bold text-xs">Clarion P1</span>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                isInkNavy
                  ? 'bg-[#192238] text-[#F4F1EA]/80 border-[#F4F1EA]/15'
                  : 'bg-[#F4F1EA] text-[#141B2D]/80 border-[#141B2D]/15'
              }`}>
                Normal Work
              </span>
            </div>
            <p className={`text-[11px] mt-0.5 leading-snug ${isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65'}`}>
              Fast, everyday tasks &amp; sub-25ms autonomous voice response.
            </p>
          </div>
          {selectedModel === 'p1' && (
            <Check className="w-4 h-4 text-[#FF5A4E] mt-1 flex-shrink-0" />
          )}
        </button>

        {/* Clarion P2 */}
        <button
          type="button"
          onClick={() => {
            setSelectedModel('p2');
            onClose();
          }}
          className={`w-full p-2.5 rounded-xl flex items-start gap-3 transition-all text-left border ${
            selectedModel === 'p2'
              ? isInkNavy
                ? 'bg-[#141B2D] border-amber-500/55 text-[#F4F1EA]'
                : 'bg-amber-500/10 border-amber-500/45 text-[#141B2D] shadow-sm'
              : isInkNavy
              ? 'hover:bg-[#141B2D]/60 border-transparent text-[#F4F1EA]/75'
              : 'hover:bg-[#FAF8F3] border-transparent text-[#141B2D]/75'
          }`}
        >
          <div className={`p-2 rounded-lg mt-0.5 ${
            selectedModel === 'p2'
              ? 'bg-amber-500 text-[#141B2D]'
              : isInkNavy ? 'bg-[#141B2D] text-[#F4F1EA]/60' : 'bg-[#F4F1EA] text-[#141B2D]/60'
          }`}>
            <Flame className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="font-bold text-xs">Clarion P2</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-amber-500/15 text-amber-400 border-amber-500/35">
                Extreme Work
              </span>
            </div>
            <p className={`text-[11px] mt-0.5 leading-snug ${isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65'}`}>
              Deep reasoning, multi-step MCP execution &amp; extreme planning.
            </p>
          </div>
          {selectedModel === 'p2' && (
            <Check className="w-4 h-4 text-amber-400 mt-1 flex-shrink-0" />
          )}
        </button>
      </div>

      {/* Efficiency Section */}
      <div className={`p-3 border-t ${
        isInkNavy ? 'border-[#F4F1EA]/10 bg-[#141B2D]' : 'border-[#141B2D]/10 bg-[#FAF8F3]'
      }`}>
        <div className={`flex items-center justify-between text-[11px] font-bold mb-2 uppercase tracking-wider ${
          isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65'
        }`}>
          <span className="flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-[#FF5A4E]" />
            <span>Efficiency</span>
          </span>
          <span className="text-[10px] text-[#FF5A4E] capitalize font-semibold">{efficiency} Mode</span>
        </div>

        <div className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl border ${
          isInkNavy ? 'bg-[#192238] border-[#F4F1EA]/10' : 'bg-white border-[#141B2D]/10 shadow-inner'
        }`}>
          {(['low', 'medium', 'high'] as EfficiencyLevel[]).map((level) => {
            const isSelected = efficiency === level;
            const labels = {
              low: { name: 'Low', desc: 'Fastest' },
              medium: { name: 'Medium', desc: 'Balanced' },
              high: { name: 'High', desc: 'Max Depth' },
            };
            return (
              <button
                key={level}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEfficiency(level);
                }}
                className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-[#FF5A4E] text-[#F4F1EA] shadow-md'
                    : isInkNavy
                    ? 'text-[#F4F1EA]/60 hover:text-[#F4F1EA] hover:bg-[#141B2D]/70'
                    : 'text-[#141B2D]/60 hover:text-[#141B2D] hover:bg-[#F4F1EA]'
                }`}
              >
                <span className="text-[11px] font-bold">{labels[level].name}</span>
                <span className={`text-[9px] ${isSelected ? 'text-[#F4F1EA]/85' : 'opacity-60'}`}>
                  {labels[level].desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, assistantSpeech, transcript]);

  useEffect(() => {
    if (assistantSpeech) {
      const latestExecution = executions[0];
      setMessages(prev => {
        if (prev[prev.length - 1]?.text === assistantSpeech) return prev;
        const followUps = geminiService.getFollowUpSuggestions(assistantSpeech, latestExecution?.toolName);
        return [
          ...prev,
          {
            id: 'msg-' + Date.now(),
            sender: 'clarion',
            text: assistantSpeech,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            model: selectedModel,
            execution: latestExecution,
            followUpSuggestions: followUps
          }
        ];
      });
    }
  }, [assistantSpeech, executions, selectedModel]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = inputText.trim();
    if (!query || isThinking || isExecuting) return;

    setMessages(prev => [
      ...prev,
      {
        id: 'user-' + Date.now(),
        sender: 'user',
        text: query,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);

    onTextSubmit(query);
    setInputText('');
  };

  const handleQuickChip = (text: string) => {
    setMessages(prev => [
      ...prev,
      {
        id: 'user-' + Date.now(),
        sender: 'user',
        text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    onTextSubmit(text);
  };

  const handleResetChat = () => {
    setMessages([]);
    setInputText('');
  };

  const quickPills = [
    { label: '🌤️ Concierge Briefing', action: 'prompt', prompt: 'Give me my executive concierge briefing for today' },
    { label: '💡 The Basics', action: 'prompt', prompt: 'Tell me the basics of Clarion and how it works' },
    { label: '👤 My Memory', action: 'prompt', prompt: 'Show my saved user profile & memory' },
    { label: '🚗 Ride Home', action: 'prompt', prompt: 'Take me home' },
    { label: 'Talk with Clarion', action: 'voice', prompt: '' },
    { label: 'Cab Dispatch', action: 'prompt', prompt: 'Book an Uber Premier to Central Station for the 6 PM train' },
    { label: 'Live Trains', action: 'prompt', prompt: 'Check Vande Bharat Express live train status and platform' },
    { label: 'Flight Radar', action: 'prompt', prompt: 'Track IndiGo flight 6E-204 status and gate' },
    { label: 'Calendar Sync', action: 'prompt', prompt: 'Schedule boarding reminder on Google Calendar at 6:15 PM' },
    { label: 'Price Research', action: 'prompt', prompt: 'Research the price of Apple 30W Fast Charger across Blinkit' }
  ];

  const capabilityCards = [
    {
      title: 'Cab Dispatch',
      desc: '5-tier Uber fleet with Google Maps routing, live drivers, and fare breakdown.',
      sample: '"Book Uber Premier to Central Station" →',
      prompt: 'Book an Uber Premier to Central Station Platform 4 Gate'
    },
    {
      title: 'Live Trains',
      desc: 'Track Vande Bharat, Shatabdi & Rajdhani speeds, delays, and platforms.',
      sample: '"Check Vande Bharat Express status" →',
      prompt: 'Check Vande Bharat Express live train status and platform'
    },
    {
      title: 'Flight Radar',
      desc: 'Live airport gates, terminal security wait times, and baggage carousel tracking.',
      sample: '"Track IndiGo flight 6E-204" →',
      prompt: 'Track IndiGo flight 6E-204 status and gate'
    },
    {
      title: 'Calendar Sync',
      desc: 'Create events, schedule reminders, and sync Google Meet alerts hands-free.',
      sample: '"Schedule boarding reminder at 6:15 PM" →',
      prompt: 'Schedule boarding reminder on Google Calendar at 6:15 PM'
    },
    {
      title: 'Price Comparison',
      desc: 'Compare instant prices across Blinkit, Zepto, Swiggy Instamart, and Amazon.',
      sample: '"Compare Apple 30W Charger price" →',
      prompt: 'Research the price of Apple 30W Fast Charger across Blinkit'
    },
    {
      title: 'Architecture & Basics',
      desc: '4-stage pipeline, Model Context Protocol, and autonomous agents in sub-25ms.',
      sample: '"Tell me the basics of Clarion" →',
      prompt: 'Tell me the basics of Clarion and how MCP tools work'
    },
    {
      title: 'Weather Radar',
      desc: 'Hyper-local radar, precipitation warnings, and automated departure buffers.',
      sample: '"Check live weather radar for Mumbai" →',
      prompt: 'Check live weather radar and rain forecast for Mumbai'
    },
    {
      title: 'Executive Stays',
      desc: 'Discover business suites, club lounges, and corporate transit accommodations.',
      sample: '"Find luxury hotels in Mumbai BKC" →',
      prompt: 'Find executive luxury hotels in Mumbai BKC'
    },
    {
      title: 'FX Converter',
      desc: 'Real-time interbank foreign exchange rates with zero markup calculation.',
      sample: '"Convert 500 dollars to rupees" →',
      prompt: 'Convert 500 dollars to rupees'
    },
    {
      title: 'Smart Checklist',
      desc: 'Climate-aware packing lists tailored to trip duration and destination conditions.',
      sample: '"What should I pack for Mumbai trip?" →',
      prompt: 'What should I pack for Mumbai trip?'
    },
    {
      title: 'Coach Position Guide',
      desc: 'Engine-to-guard rake sequence and platform escalator walking directions.',
      sample: '"Where is coach C4 on Shatabdi?" →',
      prompt: 'Where is coach C4 on 12004 Shatabdi Express?'
    }
  ];

  // ==========================================
  // VIEW 1: CLARION EDITORIAL SPLIT HERO VIEW
  // ==========================================
  if (!hasChatStarted) {
    return (
      <div id="studio" className="w-full max-w-6xl mx-auto flex flex-col animate-in fade-in duration-300">

        {/* 1. Split Hero Section (Ink Navy + Pearl White + Electric Coral) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-4 sm:pt-8 pb-8">

          {/* Left Column: Editorial Headline, CTAs & 3 Metric Trust Cards */}
          <div className="lg:col-span-7 space-y-6 select-none">

            {/* Top Badge + Sound & Shortcut Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                isInkNavy
                  ? 'bg-[#192238]/85 text-[#F4F1EA]/90 border-[#F4F1EA]/15'
                  : 'bg-white/90 text-[#141B2D] border-[#141B2D]/15 shadow-sm'
              }`}>
                <Zap className="w-3.5 h-3.5 text-[#FF5A4E]" />
                <span>Sub-25ms Voice • Autonomous MCP Co-Pilot</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = audioCueService.toggleSound();
                  setIsSoundOn(next);
                }}
                className={`p-2 rounded-full border transition-all ${
                  isSoundOn
                    ? 'bg-[#FF5A4E]/15 text-[#FF5A4E] border-[#FF5A4E]/35'
                    : isInkNavy
                    ? 'bg-[#192238] text-[#F4F1EA]/50 border-[#F4F1EA]/10'
                    : 'bg-white text-[#141B2D]/50 border-[#141B2D]/15'
                }`}
                title={isSoundOn ? 'Sound FX Enabled (Click to Mute)' : 'Sound FX Muted (Click to Enable)'}
              >
                {isSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setShowShortcutsModal(true)}
                className={`hidden sm:flex p-2 rounded-full border transition-all ${
                  isInkNavy
                    ? 'bg-[#192238] text-[#F4F1EA]/70 hover:text-[#F4F1EA] border-[#F4F1EA]/10'
                    : 'bg-white text-[#141B2D]/70 hover:text-[#141B2D] border-[#141B2D]/15'
                }`}
                title="Keyboard Shortcuts (⌘ /)"
              >
                <Keyboard className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Big Editorial Display Headline matching reference layout */}
            <div className="space-y-4">
              <h1 className={`text-4xl sm:text-5xl lg:text-[3.85rem] font-extrabold tracking-[-0.03em] leading-[1.02] ${
                isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
              }`}>
                Voice AI,
                <br />
                real actions,
                <br />
                handled<span className="text-[#FF5A4E]">.</span>
              </h1>
              <p className={`text-sm sm:text-base max-w-lg leading-relaxed font-medium ${
                isInkNavy ? 'text-[#F4F1EA]/70' : 'text-[#141B2D]/70'
              }`}>
                Fast, reliable voice intelligence powered by{' '}
                <strong className={isInkNavy ? 'text-[#F4F1EA] font-bold' : 'text-[#141B2D] font-bold'}>Clarion AI</strong>{' '}
                — dispatch cabs, track live trains &amp; flights, sync calendars, and compare local prices hands-free.
              </p>
            </div>

            {/* Dual Hero CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={isListening ? onStopListening : onStartListening}
                className="px-5 py-3 rounded-xl text-xs sm:text-sm font-bold bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] shadow-coral-cta flex items-center gap-2 transition-all active:scale-[0.98]"
              >
                {isListening ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>Stop Listening</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>Talk to Clarion</span>
                  </>
                )}
              </button>

              <a
                href="#models"
                className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                  isInkNavy
                    ? 'border-[#F4F1EA]/25 hover:border-[#F4F1EA]/55 bg-[#192238]/60 text-[#F4F1EA]'
                    : 'border-[#141B2D]/25 hover:border-[#141B2D]/55 bg-white/80 text-[#141B2D]'
                }`}
              >
                Explore Models
              </a>
            </div>

            {/* 3 Glass Metric / Trust Cards (Matching Screenshot Trio) */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 max-w-xl pt-2">
              {[
                { icon: Zap, metric: '<25 ms', sub: 'voice latency' },
                { icon: Cpu, metric: '14 MCP', sub: 'live tools' },
                { icon: ShieldCheck, metric: '99.4%', sub: 'accuracy' }
              ].map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={idx}
                    className={`px-3.5 py-3 rounded-2xl border backdrop-blur-md transition-all ${
                      isInkNavy
                        ? 'bg-[#192238]/75 border-[#F4F1EA]/12 hover:border-[#FF5A4E]/40'
                        : 'bg-white/90 border-[#141B2D]/12 hover:border-[#FF5A4E]/45 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#FF5A4E] flex-shrink-0" />
                      <span className="font-extrabold text-sm sm:text-base tracking-tight">{stat.metric}</span>
                    </div>
                    <div className={`text-[11px] font-medium mt-0.5 ${
                      isInkNavy ? 'text-[#F4F1EA]/60' : 'text-[#141B2D]/60'
                    }`}>
                      {stat.sub}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Luminous Electric Coral + Ink Navy 3D Visualizer Stage */}
          <div className="lg:col-span-5 relative flex flex-col items-center justify-center">
            <div className="pointer-events-none absolute inset-4 rounded-full bg-[#FF5A4E]/15 blur-3xl" />

            <ThreeOrb
              voiceState={voiceState}
              volume={audioVolume}
              theme={theme}
            />

            <div className="text-xs font-semibold mt-2 flex items-center gap-2 text-[#FF5A4E]">
              <span className="w-2 h-2 rounded-full bg-[#FF5A4E] animate-pulse" />
              <span>
                {isListening
                  ? 'Listening to your voice...'
                  : isThinking
                  ? 'Clarion is processing...'
                  : isExecuting
                  ? 'Executing tool action...'
                  : isSpeaking
                  ? 'Speaking...'
                  : 'Clarion ready'}
              </span>
            </div>
          </div>
        </section>

        {/* 2. Elevated Clarion Command Composer Dock */}
        <div className="w-full max-w-4xl mx-auto mt-2">
          <form
            onSubmit={handleSend}
            className={`w-full rounded-[26px] border p-4 sm:p-5 flex flex-col justify-between transition-all focus-within:ring-2 focus-within:ring-[#FF5A4E]/30 ${
              isInkNavy
                ? 'bg-[#192238]/90 border-[#F4F1EA]/14 shadow-3d-dark focus-within:border-[#FF5A4E]/60'
                : 'bg-white border-[#141B2D]/14 shadow-3d-light focus-within:border-[#FF5A4E]/60'
            }`}
          >
            <textarea
              ref={textareaRef}
              rows={2}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask Clarion anything or tell it to book a ride, check trains, track flights..."
              disabled={isThinking || isExecuting}
              className={`w-full bg-transparent text-sm sm:text-base focus:outline-none resize-none leading-relaxed font-medium ${
                isInkNavy
                  ? 'text-[#F4F1EA] placeholder:text-[#F4F1EA]/40'
                  : 'text-[#141B2D] placeholder:text-[#141B2D]/40'
              }`}
            />

            <div className={`flex items-center justify-between pt-3 mt-1 border-t ${
              isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10'
            }`}>

              {/* Interactive Model & Efficiency Selector Badge */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(prev => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer select-none ${
                    isInkNavy
                      ? 'bg-[#141B2D] hover:bg-[#1D2740] border-[#F4F1EA]/15 text-[#F4F1EA]'
                      : 'bg-[#F4F1EA] hover:bg-[#EAE6DC] border-[#141B2D]/15 text-[#141B2D]'
                  }`}
                  title="Select Clarion Model & Efficiency"
                >
                  {selectedModel === 'p1' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#FF5A4E]" />
                  ) : (
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{selectedModel === 'p1' ? 'Clarion P1' : 'Clarion P2'}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium capitalize ${
                    isInkNavy ? 'bg-[#192238] text-[#F4F1EA]/65' : 'bg-white text-[#141B2D]/70'
                  }`}>
                    {efficiency}
                  </span>
                  <ChevronDown className={`w-3 h-3 opacity-60 ml-0.5 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isDropdownOpen && renderModelDropdown(() => setIsDropdownOpen(false))}
              </div>

              {/* Voice Mic + Send Arrow */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={isListening ? onStopListening : onStartListening}
                  className={`p-2.5 rounded-full flex items-center justify-center transition-all ${
                    isListening
                      ? 'bg-[#FF5A4E] text-[#F4F1EA] ring-4 ring-[#FF5A4E]/35 animate-pulse'
                      : isInkNavy
                      ? 'text-[#F4F1EA]/70 hover:text-[#F4F1EA] hover:bg-[#141B2D]'
                      : 'text-[#141B2D]/70 hover:text-[#141B2D] hover:bg-[#F4F1EA]'
                  }`}
                  title={isListening ? 'Stop Listening' : 'Speak with Clarion'}
                >
                  {isListening ? (
                    <Square className="w-4 h-4 fill-current text-[#F4F1EA]" />
                  ) : isThinking || isExecuting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#FF5A4E]" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="submit"
                  disabled={!inputText.trim() || isThinking || isExecuting}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                    inputText.trim()
                      ? 'bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] shadow-coral-cta cursor-pointer'
                      : isInkNavy
                      ? 'bg-[#141B2D] text-[#F4F1EA]/30 cursor-not-allowed'
                      : 'bg-[#F4F1EA] text-[#141B2D]/30 cursor-not-allowed'
                  }`}
                  title="Send to Clarion"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </form>

          {/* 3. Quick Action Pills */}
          <div className="w-full mt-4 flex items-center justify-center gap-2 py-1 px-2 flex-wrap">
            {quickPills.map((pill, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (pill.action === 'voice') {
                    if (!isListening) onStartListening();
                    else onStopListening();
                  } else {
                    handleQuickChip(pill.prompt);
                  }
                }}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  isInkNavy
                    ? 'bg-[#192238]/75 hover:bg-[#1D2740] text-[#F4F1EA]/85 border-[#F4F1EA]/12 hover:border-[#FF5A4E]/55'
                    : 'bg-white hover:bg-[#FAF8F3] text-[#141B2D]/85 border-[#141B2D]/12 hover:border-[#FF5A4E]/55 shadow-sm'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Two Intelligence Engines Section */}
        <section id="models" className="w-full max-w-5xl mx-auto mt-20 px-2 select-none">
          <div className="text-center mb-10">
            <span className="text-xs font-bold tracking-[0.2em] text-[#FF5A4E] uppercase block mb-2">
              TWO INTELLIGENCE ENGINES
            </span>
            <h2 className={`text-3xl sm:text-5xl font-extrabold tracking-tight mb-3 ${
              isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
            }`}>
              Choose your Clarion model
            </h2>
            <p className={`text-sm sm:text-base max-w-lg mx-auto leading-relaxed ${
              isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65'
            }`}>
              Select between everyday rapid velocity and deep multi-step autonomous planning.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Clarion P1 */}
            <div
              onClick={() => setSelectedModel('p1')}
              className={`cursor-pointer rounded-3xl p-6 sm:p-7 border transition-all space-y-3 ${
                selectedModel === 'p1'
                  ? isInkNavy
                    ? 'bg-[#192238] border-[#FF5A4E]/65 shadow-[0_0_32px_-10px_rgba(255,90,78,0.35)]'
                    : 'bg-white border-[#FF5A4E] shadow-lg'
                  : isInkNavy
                  ? 'bg-[#192238]/60 border-[#F4F1EA]/10 hover:border-[#F4F1EA]/25'
                  : 'bg-white/80 border-[#141B2D]/10 hover:border-[#141B2D]/25'
              }`}
            >
              <div className={`flex items-baseline justify-between border-b pb-3 ${
                isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10'
              }`}>
                <div className="flex items-baseline gap-2.5">
                  <h3 className="font-extrabold text-2xl sm:text-3xl tracking-tight">Clarion P1</h3>
                  <span className={`text-xs sm:text-sm font-medium ${
                    isInkNavy ? 'text-[#F4F1EA]/55' : 'text-[#141B2D]/55'
                  }`}>· Normal work</span>
                </div>
                {selectedModel === 'p1' && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FF5A4E]/15 text-[#FF5A4E]">Selected</span>
                )}
              </div>
              <p className={`text-sm leading-relaxed ${isInkNavy ? 'text-[#F4F1EA]/75' : 'text-[#141B2D]/75'}`}>
                Optimized for fast everyday tasks, quick lookups, single commands, and sub-25ms autonomous voice conversation.
              </p>
              <div className={`pt-1 text-xs sm:text-sm space-y-1.5 ${isInkNavy ? 'text-[#F4F1EA]/60' : 'text-[#141B2D]/65'}`}>
                <p>• Sub-25ms voice response time</p>
                <p>• Daily tasks, quick lookups &amp; reminders</p>
                <p>• Instant answers with low latency</p>
              </div>
            </div>

            {/* Clarion P2 */}
            <div
              onClick={() => setSelectedModel('p2')}
              className={`cursor-pointer rounded-3xl p-6 sm:p-7 border transition-all space-y-3 ${
                selectedModel === 'p2'
                  ? isInkNavy
                    ? 'bg-[#192238] border-[#FF5A4E]/65 shadow-[0_0_32px_-10px_rgba(255,90,78,0.35)]'
                    : 'bg-white border-[#FF5A4E] shadow-lg'
                  : isInkNavy
                  ? 'bg-[#192238]/60 border-[#F4F1EA]/10 hover:border-[#F4F1EA]/25'
                  : 'bg-white/80 border-[#141B2D]/10 hover:border-[#141B2D]/25'
              }`}
            >
              <div className={`flex items-baseline justify-between border-b pb-3 ${
                isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10'
              }`}>
                <div className="flex items-baseline gap-2.5">
                  <h3 className="font-extrabold text-2xl sm:text-3xl tracking-tight">Clarion P2</h3>
                  <span className={`text-xs sm:text-sm font-medium ${
                    isInkNavy ? 'text-[#F4F1EA]/55' : 'text-[#141B2D]/55'
                  }`}>· Extreme work</span>
                </div>
                {selectedModel === 'p2' && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400">Selected</span>
                )}
              </div>
              <p className={`text-sm leading-relaxed ${isInkNavy ? 'text-[#F4F1EA]/75' : 'text-[#141B2D]/75'}`}>
                Deep reasoning and complex multi-step execution across rides, trains, flights, calendars, and live stores simultaneously.
              </p>
              <div className={`pt-1 text-xs sm:text-sm space-y-1.5 ${isInkNavy ? 'text-[#F4F1EA]/60' : 'text-[#141B2D]/65'}`}>
                <p>• Multi-step autonomous tool chaining</p>
                <p>• Chained actions across multiple services</p>
                <p>• High-precision execution for extreme tasks</p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Capabilities Bento Grid */}
        <section id="capabilities" className={`w-full max-w-5xl mx-auto mt-20 pt-12 border-t px-2 select-none ${
          isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10'
        }`}>
          <div className="text-center mb-10">
            <span className="text-xs font-bold tracking-[0.2em] text-[#FF5A4E] uppercase block mb-2">
              CAPABILITIES
            </span>
            <h2 className={`text-3xl sm:text-5xl font-extrabold tracking-tight mb-3 ${
              isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
            }`}>
              What can you do with Clarion?
            </h2>
            <p className={`text-sm sm:text-base max-w-lg mx-auto leading-relaxed ${
              isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65'
            }`}>
              Speak naturally or tap any capability below to run live autonomous actions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {capabilityCards.map((cap, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleQuickChip(cap.prompt)}
                className={`text-left p-5 rounded-2xl border transition-all group space-y-2 hover:-translate-y-0.5 ${
                  isInkNavy
                    ? 'bg-[#192238]/65 hover:bg-[#192238] border-[#F4F1EA]/10 hover:border-[#FF5A4E]/55'
                    : 'bg-white/90 hover:bg-white border-[#141B2D]/10 hover:border-[#FF5A4E]/60 shadow-sm'
                }`}
              >
                <p className="text-base sm:text-lg font-bold tracking-tight group-hover:text-[#FF5A4E] transition-colors">
                  {cap.title}
                </p>
                <p className={`text-xs leading-relaxed ${
                  isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65'
                }`}>
                  {cap.desc}
                </p>
                <p className={`text-xs font-semibold pt-1 transition-colors ${
                  isInkNavy
                    ? 'text-[#F4F1EA]/45 group-hover:text-[#FF5A4E]'
                    : 'text-[#141B2D]/50 group-hover:text-[#FF5A4E]'
                }`}>
                  {cap.sample}
                </p>
              </button>
            ))}
          </div>

          {/* Clean Creator Credit */}
          <div className="mt-16 mb-8 text-center select-none text-xs sm:text-sm font-medium flex flex-col items-center gap-1.5">
            <span className={isInkNavy ? 'text-[#F4F1EA]/55' : 'text-[#141B2D]/60'}>Built by Tanmay (Adesh Srivastava)</span>
            <a
              href="mailto:clarion.ai@gmail.com"
              className="text-[#FF5A4E] hover:text-[#FF7B71] transition-colors font-semibold tracking-wide"
            >
              clarion.ai@gmail.com
            </a>
          </div>
        </section>

        {renderShortcutsModal()}
        <ModelTuningModal
          isOpen={isTuningModalOpen}
          onClose={() => setIsTuningModalOpen(false)}
          theme={theme}
        />
        <CognitiveTraceDrawer
          trace={activeTraceForDrawer}
          isOpen={isTraceDrawerOpen}
          onClose={() => setIsTraceDrawerOpen(false)}
          theme={theme}
        />
      </div>
    );
  }

  // ==========================================
  // VIEW 2: ACTIVE CLARION CONVERSATION WINDOW
  // ==========================================
  return (
    <div className={`w-full max-w-4xl mx-auto flex flex-col h-[78vh] min-h-[560px] rounded-3xl border shadow-2xl overflow-hidden animate-in fade-in duration-300 ${
      isInkNavy
        ? 'border-[#F4F1EA]/12 bg-[#141B2D] text-[#F4F1EA]'
        : 'border-[#141B2D]/15 bg-white text-[#141B2D]'
    }`}>

      {/* Chat Header */}
      <div className={`px-5 py-3.5 border-b flex items-center justify-between select-none ${
        isInkNavy ? 'border-[#F4F1EA]/10 bg-[#192238]' : 'border-[#141B2D]/10 bg-[#FAF8F3]'
      }`}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <ClarionIcon size={26} className="w-7 h-7" />
            <span className="font-extrabold text-base tracking-tight">Clarion</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Online • MCP Connected</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = audioCueService.toggleSound();
              setIsSoundOn(next);
            }}
            className={`p-1.5 sm:p-2 rounded-xl border transition-all ${
              isSoundOn
                ? 'bg-[#FF5A4E]/15 text-[#FF5A4E] border-[#FF5A4E]/35'
                : isInkNavy
                ? 'bg-[#141B2D] text-[#F4F1EA]/50 border-[#F4F1EA]/10'
                : 'bg-white text-[#141B2D]/50 border-[#141B2D]/15'
            }`}
            title={isSoundOn ? 'Sound FX Enabled (Click to Mute)' : 'Sound FX Muted (Click to Enable)'}
          >
            {isSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            className={`hidden sm:flex p-2 rounded-xl border transition-all ${
              isInkNavy
                ? 'bg-[#141B2D] text-[#F4F1EA]/70 hover:text-[#F4F1EA] border-[#F4F1EA]/10'
                : 'bg-white text-[#141B2D]/70 hover:text-[#141B2D] border-[#141B2D]/15 shadow-sm'
            }`}
            title="Keyboard Shortcuts (⌘ /)"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsTuningModalOpen(true);
              audioCueService.playActionSuccess();
            }}
            className={`p-1.5 sm:p-2 rounded-xl border transition-all ${
              isInkNavy
                ? 'bg-[#141B2D] text-[#F4F1EA]/70 hover:text-[#FF5A4E] border-[#F4F1EA]/10'
                : 'bg-white text-[#141B2D]/70 hover:text-[#FF5A4E] border-[#141B2D]/15 shadow-sm'
            }`}
            title="Tune AI Model Hyperparameters"
          >
            <Sliders className="w-3.5 h-3.5 text-[#FF5A4E]" />
          </button>

          <button
            onClick={handleResetChat}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all shadow-sm ${
              isInkNavy
                ? 'border-[#F4F1EA]/15 bg-[#141B2D] hover:bg-[#1D2740] text-[#F4F1EA]'
                : 'border-[#141B2D]/15 bg-white hover:bg-[#F4F1EA] text-[#141B2D]'
            }`}
            title="Start fresh conversation"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#FF5A4E]" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Message Stream */}
      <div
        role="log"
        aria-label="Conversation message stream"
        aria-live="polite"
        className={`flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 scrollbar-thin ${
          isInkNavy ? 'bg-[#141B2D]' : 'bg-[#F4F1EA]'
        }`}
      >
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5 animate-in fade-in duration-200`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[78%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed relative group ${
                  isUser
                    ? 'bg-[#FF5A4E] text-[#F4F1EA] rounded-br-sm shadow-md'
                    : isInkNavy
                    ? 'bg-[#192238] text-[#F4F1EA] rounded-bl-sm border border-[#F4F1EA]/12'
                    : 'bg-white text-[#141B2D] rounded-bl-sm border border-[#141B2D]/12 shadow-sm'
                }`}
              >
                {!isUser && (
                  <div className={`flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b select-none ${
                    isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded-full bg-[#FF5A4E]/20 border border-[#FF5A4E]/40 flex items-center justify-center text-[#FF5A4E]">
                        <Sparkles className="w-2.5 h-2.5" />
                      </div>
                      <span className="text-[10px] font-bold tracking-tight text-[#FF5A4E]">
                        {msg.model === 'p2' ? 'Clarion P2 (Performance)' : 'Clarion P1 (Efficiency)'}
                      </span>
                    </div>
                    <span className={`text-[10px] font-medium ${isInkNavy ? 'text-[#F4F1EA]/50' : 'text-[#141B2D]/50'}`}>
                      {msg.time}
                    </span>
                  </div>
                )}

                <p className="font-medium whitespace-pre-wrap">{msg.text}</p>

                {isUser ? (
                  <span className="text-[10px] mt-1.5 block font-medium text-[#F4F1EA]/80 text-right select-none">
                    {msg.time}
                  </span>
                ) : (
                  <div className={`flex items-center justify-end gap-1 pt-1.5 mt-1 border-t ${
                    isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10'
                  }`}>
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg.id, msg.text)}
                      className={`px-1.5 py-0.5 rounded-md transition-colors text-[10px] flex items-center gap-1 ${
                        copiedMessageId === msg.id
                          ? 'text-emerald-400 bg-emerald-500/10'
                          : isInkNavy
                          ? 'text-[#F4F1EA]/55 hover:text-[#F4F1EA] hover:bg-[#141B2D]'
                          : 'text-[#141B2D]/55 hover:text-[#141B2D] hover:bg-[#F4F1EA]'
                      }`}
                      title="Copy response text"
                    >
                      {copiedMessageId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-[9px] font-bold text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span className="text-[9px]">Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReplaySpeech(msg.text)}
                      className={`px-1.5 py-0.5 rounded-md transition-colors text-[10px] flex items-center gap-1 ${
                        isInkNavy
                          ? 'text-[#F4F1EA]/55 hover:text-[#FF5A4E] hover:bg-[#141B2D]'
                          : 'text-[#141B2D]/55 hover:text-[#FF5A4E] hover:bg-[#F4F1EA]'
                      }`}
                      title="Replay Voice Speech"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span className="text-[9px]">Speak</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const trace = msg.reasoningTrace || aiTrainingService.generateCognitiveTrace(
                          msg.execution?.args ? JSON.stringify(msg.execution.args) : msg.text,
                          msg.execution?.toolName || 'conversational_dialogue',
                          msg.execution?.confidence || 0.98
                        );
                        setActiveTraceForDrawer(trace);
                        setIsTraceDrawerOpen(true);
                        audioCueService.playActionSuccess();
                      }}
                      className={`px-1.5 py-0.5 rounded-md transition-colors text-[10px] flex items-center gap-1 ${
                        isInkNavy
                          ? 'text-[#F4F1EA]/55 hover:text-[#FF5A4E] hover:bg-[#141B2D]'
                          : 'text-[#141B2D]/55 hover:text-[#FF5A4E] hover:bg-[#F4F1EA]'
                      }`}
                      title="Inspect Cognitive Reasoning Trace"
                    >
                      <Brain className="w-3 h-3 text-[#FF5A4E]" />
                      <span className="text-[9px]">Reasoning</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFeedback(msg.id, 'positive')}
                      className={`px-1.5 py-0.5 rounded-md transition-colors text-[10px] flex items-center gap-1 ${
                        msg.userFeedback === 'positive'
                          ? 'text-emerald-400 bg-emerald-500/15'
                          : isInkNavy
                          ? 'text-[#F4F1EA]/55 hover:text-emerald-400 hover:bg-[#141B2D]'
                          : 'text-[#141B2D]/55 hover:text-emerald-600 hover:bg-[#F4F1EA]'
                      }`}
                      title="Good response (Train & Align AI Model)"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFeedback(msg.id, 'negative')}
                      className={`px-1.5 py-0.5 rounded-md transition-colors text-[10px] flex items-center gap-1 ${
                        msg.userFeedback === 'negative'
                          ? 'text-[#FF5A4E] bg-[#FF5A4E]/15'
                          : isInkNavy
                          ? 'text-[#F4F1EA]/55 hover:text-[#FF5A4E] hover:bg-[#141B2D]'
                          : 'text-[#141B2D]/55 hover:text-[#FF5A4E] hover:bg-[#F4F1EA]'
                      }`}
                      title="Needs improvement (Feedback for Retraining)"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {!isUser && msg.execution && msg.execution.result && (
                <div className="w-full max-w-[88%] sm:max-w-[82%] pt-1">
                  <InlineActionCard execution={msg.execution} theme={theme} onCommandClick={(cmd) => handleQuickChip(cmd)} />
                </div>
              )}

              {!isUser && msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                <div className="w-full max-w-[88%] sm:max-w-[82%] pt-1 flex flex-wrap items-center gap-1.5 animate-in fade-in duration-300">
                  <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 mr-1 select-none ${
                    isInkNavy ? 'text-[#F4F1EA]/50' : 'text-[#141B2D]/50'
                  }`}>
                    <Sparkles className="w-2.5 h-2.5 text-[#FF5A4E]" />
                    Suggested:
                  </span>
                  {msg.followUpSuggestions.map((suggestion, sIdx) => (
                    <button
                      key={sIdx}
                      type="button"
                      onClick={() => handleQuickChip(suggestion)}
                      className={`text-[11px] font-medium px-2.5 py-1 rounded-full border transition-all text-left flex items-center gap-1 group active:scale-95 ${
                        isInkNavy
                          ? 'bg-[#192238] hover:bg-[#1D2740] text-[#F4F1EA]/85 hover:text-[#F4F1EA] border-[#F4F1EA]/12 hover:border-[#FF5A4E]/55 shadow-sm'
                          : 'bg-white hover:bg-[#FAF8F3] text-[#141B2D]/80 hover:text-[#141B2D] border-[#141B2D]/12 hover:border-[#FF5A4E] shadow-sm'
                      }`}
                    >
                      <span>{suggestion}</span>
                      <ArrowRight className="w-2.5 h-2.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 text-[#FF5A4E] transition-all" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {isListening && transcript && (
          <div className="flex flex-col items-end space-y-1 animate-pulse">
            <div className="max-w-[80%] px-4 py-2.5 rounded-2xl text-xs bg-[#FF5A4E]/85 text-[#F4F1EA] italic shadow-md">
              "{transcript}"
            </div>
          </div>
        )}

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {isListening ? 'Voice assistant is listening' : isThinking ? 'Clarion is processing query' : isSpeaking ? assistantSpeech : ''}
        </div>

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Composer Bar */}
      <div className={`p-3 sm:p-4 border-t ${
        isInkNavy ? 'border-[#F4F1EA]/10 bg-[#192238]' : 'border-[#141B2D]/10 bg-[#FAF8F3]'
      }`}>
        <form
          onSubmit={handleSend}
          className={`w-full rounded-2xl p-2.5 pl-4 flex items-center gap-2.5 border transition-all ${
            isInkNavy
              ? 'border-[#F4F1EA]/12 bg-[#141B2D] focus-within:border-[#FF5A4E]/55'
              : 'border-[#141B2D]/15 bg-white shadow-sm focus-within:border-[#FF5A4E]/55'
          }`}
        >
          <div className="relative" ref={composerDropdownRef}>
            <button
              type="button"
              onClick={() => setIsComposerDropdownOpen(prev => !prev)}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold select-none border transition-all cursor-pointer ${
                isInkNavy
                  ? 'bg-[#192238] hover:bg-[#1D2740] text-[#F4F1EA] border-[#F4F1EA]/15'
                  : 'bg-[#F4F1EA] hover:bg-[#EAE6DC] text-[#141B2D] border-[#141B2D]/15 shadow-sm'
              }`}
              title="Select Model & Efficiency"
            >
              {selectedModel === 'p1' ? (
                <Sparkles className="w-3 h-3 text-[#FF5A4E]" />
              ) : (
                <Flame className="w-3 h-3 text-amber-400" />
              )}
              <span>{selectedModel === 'p1' ? 'Clarion P1' : 'Clarion P2'}</span>
              <span className={`text-[9px] px-1 rounded capitalize ${
                isInkNavy ? 'bg-[#141B2D] text-[#F4F1EA]/65' : 'bg-white text-[#141B2D]/70'
              }`}>
                {efficiency}
              </span>
              <ChevronDown className={`w-3 h-3 opacity-60 transition-transform ${isComposerDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isComposerDropdownOpen && renderModelDropdown(() => setIsComposerDropdownOpen(false))}
          </div>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Message Clarion..."
            disabled={isThinking || isExecuting}
            className={`flex-1 bg-transparent text-xs sm:text-sm focus:outline-none font-medium ${
              isInkNavy ? 'text-[#F4F1EA] placeholder:text-[#F4F1EA]/40' : 'text-[#141B2D] placeholder:text-[#141B2D]/40'
            }`}
          />

          <button
            type="button"
            onClick={isListening ? onStopListening : onStartListening}
            className={`p-2 rounded-full flex items-center justify-center transition-all ${
              isListening
                ? 'bg-[#FF5A4E] text-[#F4F1EA] ring-4 ring-[#FF5A4E]/35 animate-pulse'
                : isInkNavy
                ? 'text-[#F4F1EA]/65 hover:text-[#F4F1EA] hover:bg-[#192238]'
                : 'text-[#141B2D]/65 hover:text-[#141B2D] hover:bg-[#F4F1EA]'
            }`}
            title={isListening ? 'Stop Listening' : 'Speak to Clarion'}
          >
            {isListening ? (
              <Square className="w-4 h-4 fill-current text-[#F4F1EA]" />
            ) : isThinking || isExecuting ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FF5A4E]" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          <button
            type="submit"
            disabled={!inputText.trim() || isThinking || isExecuting}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              inputText.trim()
                ? 'bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] shadow-md cursor-pointer'
                : isInkNavy
                ? 'bg-[#192238] text-[#F4F1EA]/30 cursor-not-allowed'
                : 'bg-[#F4F1EA] text-[#141B2D]/30 cursor-not-allowed'
            }`}
            title="Send Message"
          >
            <ArrowUp className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>
      </div>

      {renderShortcutsModal()}
      <ModelTuningModal
        isOpen={isTuningModalOpen}
        onClose={() => setIsTuningModalOpen(false)}
        theme={theme}
      />
      <CognitiveTraceDrawer
        trace={activeTraceForDrawer}
        isOpen={isTraceDrawerOpen}
        onClose={() => setIsTraceDrawerOpen(false)}
        theme={theme}
      />
    </div>
  );
};
