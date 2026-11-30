import React, { useState } from 'react';
import { ThemeMode, AgoraConfig } from '../types';
import { Moon, Sun, Settings, Volume2, ChevronDown } from 'lucide-react';
import { ClarionIcon } from './ClarionIcon';
import { UserProfile } from './AuthModal';
import { Avatar } from './Avatar';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  agoraConnected: boolean;
  agoraConfig: AgoraConfig;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  currentUser: UserProfile | null;
  volume: number;
  onStartVoice?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onToggleTheme,
  agoraConnected,
  onOpenSettings,
  onOpenAuth,
  currentUser,
  volume,
  onStartVoice
}) => {
  const isInkNavy = theme === 'dark';
  const [isRotating, setIsRotating] = useState(false);

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    setIsRotating(true);
    setTimeout(() => setIsRotating(false), 500);
    onToggleTheme(e);
  };

  return (
    <header className={`sticky top-0 z-40 w-full backdrop-blur-xl border-b transition-colors duration-300 ${
      isInkNavy
        ? 'bg-[#141B2D]/85 border-[#F4F1EA]/10 text-[#F4F1EA]'
        : 'bg-[#F4F1EA]/90 border-[#141B2D]/10 text-[#141B2D]'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">

        {/* Left: Clarion Brand Lockup */}
        <a href="#" className="flex items-center gap-3 group flex-shrink-0">
          <ClarionIcon size={34} className="w-8 h-8 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className={`font-extrabold text-lg tracking-tight ${
              isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
            }`}>Clarion</span>
            <span className={`text-[9px] font-bold uppercase tracking-[0.18em] mt-0.5 ${
              isInkNavy ? 'text-[#F4F1EA]/55' : 'text-[#141B2D]/55'
            }`}>VOICE AI &amp; MCP</span>
          </div>
        </a>

        {/* Center: Clean Editorial Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold">
          <a
            href="#models"
            className={`transition-colors flex items-center gap-1 ${
              isInkNavy ? 'text-[#F4F1EA]/75 hover:text-[#F4F1EA]' : 'text-[#141B2D]/75 hover:text-[#141B2D]'
            }`}
          >
            Models <ChevronDown className="w-3 h-3 opacity-60" />
          </a>

          <a
            href="#capabilities"
            className={`transition-colors flex items-center gap-1 ${
              isInkNavy ? 'text-[#F4F1EA]/75 hover:text-[#F4F1EA]' : 'text-[#141B2D]/75 hover:text-[#141B2D]'
            }`}
          >
            Capabilities
          </a>

          <a
            href="#studio"
            className="text-[#FF5A4E] hover:text-[#ff766c] font-bold transition-colors"
          >
            Voice Studio
          </a>

          <a
            href="https://github.com/AgoraIO-Conversational-AI/recipe-agent-mcp"
            target="_blank"
            rel="noreferrer"
            className={`transition-colors ${
              isInkNavy ? 'text-[#F4F1EA]/75 hover:text-[#F4F1EA]' : 'text-[#141B2D]/75 hover:text-[#141B2D]'
            }`}
          >
            Developers
          </a>

          <a
            href="#footer"
            className={`transition-colors ${
              isInkNavy ? 'text-[#F4F1EA]/75 hover:text-[#F4F1EA]' : 'text-[#141B2D]/75 hover:text-[#141B2D]'
            }`}
          >
            Contact
          </a>
        </nav>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">

          {/* Audio Volume Bar */}
          {agoraConnected && (
            <div className={`hidden md:flex items-center gap-2 text-[11px] ${
              isInkNavy ? 'text-[#F4F1EA]/70' : 'text-[#141B2D]/70'
            }`}>
              <Volume2 className="w-3.5 h-3.5 text-[#FF5A4E]" />
              <div className={`w-12 h-1 rounded-full overflow-hidden ${
                isInkNavy ? 'bg-[#F4F1EA]/15' : 'bg-[#141B2D]/15'
              }`}>
                <div
                  className="h-full bg-[#FF5A4E] transition-all duration-75 rounded-full"
                  style={{ width: `${Math.min(100, Math.round(volume * 150))}%` }}
                />
              </div>
            </div>
          )}

          {/* Login / Profile */}
          <button
            onClick={onOpenAuth}
            className={`text-xs font-semibold transition-colors px-2 py-1 rounded-lg ${
              isInkNavy ? 'text-[#F4F1EA]/80 hover:text-[#F4F1EA] hover:bg-[#F4F1EA]/5' : 'text-[#141B2D]/80 hover:text-[#141B2D] hover:bg-[#141B2D]/5'
            }`}
          >
            {currentUser ? (
              <span className="flex items-center gap-1.5">
                <Avatar name={currentUser.name} size="xs" />
                <span className="hidden sm:inline font-bold">{currentUser.name.split(' ')[0]}</span>
              </span>
            ) : (
              'Login'
            )}
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={handleThemeClick}
            className={`p-2 rounded-full transition-all ${
              isInkNavy
                ? 'hover:bg-[#F4F1EA]/10 text-[#FF5A4E]'
                : 'hover:bg-[#141B2D]/10 text-[#141B2D]'
            }`}
            title={isInkNavy ? 'Switch to Pearl White Mode' : 'Switch to Ink Navy Mode'}
          >
            <div className={`transition-transform duration-500 ${isRotating ? 'rotate-[360deg] scale-110' : 'rotate-0'}`}>
              {isInkNavy ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </div>
          </button>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            className={`p-2 rounded-full transition-colors ${
              isInkNavy
                ? 'hover:bg-[#F4F1EA]/10 text-[#F4F1EA]/70 hover:text-[#F4F1EA]'
                : 'hover:bg-[#141B2D]/10 text-[#141B2D]/70 hover:text-[#141B2D]'
            }`}
            title="Clarion Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Primary High-Contrast Pearl White / Ink Navy Top-Right CTA matching screenshot */}
          <a
            href="#studio"
            onClick={() => onStartVoice?.()}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shadow-sm ${
              isInkNavy
                ? 'bg-[#F4F1EA] hover:bg-white text-[#141B2D] shadow-[0_6px_20px_-6px_rgba(244,241,234,0.45)]'
                : 'bg-[#141B2D] hover:bg-[#1D2740] text-[#F4F1EA] shadow-[0_6px_20px_-6px_rgba(20,27,45,0.45)]'
            }`}
          >
            Talk to Clarion
          </a>

        </div>

      </div>
    </header>
  );
};
