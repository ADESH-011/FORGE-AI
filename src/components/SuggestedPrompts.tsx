import React from 'react';
import { ThemeMode } from '../types';
import { Sparkles, Car, Train, Calendar, ShoppingBag, Plane, User, CloudRain, Building2, DollarSign, CheckSquare, Compass, Sun, Moon, Brain } from 'lucide-react';

interface SuggestedPromptsProps {
  onSelectPrompt: (prompt: string) => void;
  theme: ThemeMode;
}

export const SuggestedPrompts: React.FC<SuggestedPromptsProps> = ({ onSelectPrompt, theme }) => {
  const isPureBlack = theme === 'dark';

  const prompts = [
    {
      title: 'AI Diagnostic',
      text: 'Run AI model diagnostic and cognitive telemetry benchmark',
      icon: Brain
    },
    {
      title: 'Cognitive Trace',
      text: 'Explain reasoning trace and few-shot alignment accuracy',
      icon: Brain
    },
    {
      title: 'Concierge Briefing',
      text: 'Give me my executive concierge briefing for today',
      icon: Sun
    },
    {
      title: 'Morning Commute',
      text: 'Plan my morning commute to Cyber Hub with traffic buffers',
      icon: Sun
    },
    {
      title: 'Evening Return',
      text: 'Book an Uber Premier to take me home from office',
      icon: Moon
    },
    {
      title: 'The Basics',
      text: 'Tell me the basics of Clarion and how MCP tools work',
      icon: Sparkles
    },
    {
      title: 'User Memory',
      text: 'Show my saved user profile & memory',
      icon: User
    },
    {
      title: 'Ride Home',
      text: 'Take me home in an Uber Premier',
      icon: Car
    },
    {
      title: 'Weather Radar',
      text: 'Check live weather radar and rain forecast for Mumbai',
      icon: CloudRain
    },
    {
      title: 'Executive Stays',
      text: 'Find executive luxury hotels in Mumbai BKC',
      icon: Building2
    },
    {
      title: 'FX Converter',
      text: 'Convert 500 dollars to rupees',
      icon: DollarSign
    },
    {
      title: 'Smart Checklist',
      text: 'What should I pack for Mumbai trip?',
      icon: CheckSquare
    },
    {
      title: 'Coach Position',
      text: 'Where is coach C4 on 12004 Shatabdi Express?',
      icon: Compass
    },
    {
      title: 'Showstopper',
      text: 'Book a cab to Central Station for the 6 PM train',
      icon: Sparkles
    },
    {
      title: 'Cab (Multi-Turn)',
      text: 'I want to book a cab',
      icon: Car
    },
    {
      title: 'Cab (Direct)',
      text: 'Book a cab from Connaught Place to Terminal 3 Airport',
      icon: Car
    },
    {
      title: 'Train',
      text: 'Check Vande Bharat Express live train status and platform',
      icon: Train
    },
    {
      title: 'Flight',
      text: 'Track IndiGo flight 6E-204 status and gate',
      icon: Plane
    },
    {
      title: 'Calendar',
      text: 'Schedule boarding reminder on Google Calendar at 6:15 PM',
      icon: Calendar
    },
    {
      title: 'Price',
      text: 'Find price of Apple 30W Fast Charger across Blinkit',
      icon: ShoppingBag
    }
  ];


  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-bold opacity-60 uppercase tracking-wider">
        <Sparkles className="w-3 h-3 text-[#FF5A4E]" />
        <span>Quick Suggestions</span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {prompts.map((p, idx) => {
          const Icon = p.icon;
          return (
            <button
              key={idx}
              onClick={() => onSelectPrompt(p.text)}
              className={`flex-shrink-0 group text-left px-3.5 py-2.5 rounded-xl border transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 ${
                isPureBlack
                  ? 'bg-[#192238] hover:bg-[#1D2740] border-[#F4F1EA]/12 hover:border-[#FF5A4E]/50 text-[#F4F1EA]'
                  : 'bg-white hover:bg-[#FAF8F3] border-[#141B2D]/12 hover:border-[#FF5A4E]/50 text-[#141B2D]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-[#FF5A4E]">
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-medium max-w-[170px] truncate">
                  {p.text}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
