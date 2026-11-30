import React, { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';

export const AnnouncementBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="w-full bg-[#0E1321] text-[#F4F1EA] border-b border-[#F4F1EA]/10 px-4 py-2.5 text-xs transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex-1 flex items-center justify-center gap-2.5 sm:gap-3 flex-wrap text-center">
          <span className="px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider bg-[#FF5A4E] text-[#F4F1EA]">
            Clarion AI
          </span>
          <span className="font-medium text-[#F4F1EA]/80 text-xs">
            Build multimodal interactive voice co-pilots with Model Context Protocol (MCP)
          </span>
          <a
            href="#studio"
            className="inline-flex items-center gap-1 font-bold text-[#FF5A4E] hover:text-[#FF7B71] transition-colors underline underline-offset-4"
          >
            <span>Launch Studio</span>
            <ArrowRight className="w-3 h-3" />
          </a>
        </div>

        <button
          onClick={() => setIsVisible(false)}
          className="text-[#F4F1EA]/50 hover:text-[#F4F1EA] transition-colors p-1"
          aria-label="Dismiss banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
