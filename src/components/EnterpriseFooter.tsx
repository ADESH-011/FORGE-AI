import React from 'react';
import { ThemeMode } from '../types';
import { ClarionIcon } from './ClarionIcon';
import { ArrowUpRight, MessageCircle } from 'lucide-react';

interface EnterpriseFooterProps {
  theme?: ThemeMode;
}

export const EnterpriseFooter: React.FC<EnterpriseFooterProps> = ({ theme = 'dark' }) => {
  const isInkNavy = theme === 'dark';

  return (
    <footer
      id="footer"
      className={`w-full border-t pt-16 pb-12 transition-colors duration-300 ${
        isInkNavy
          ? 'bg-[#0E1321] text-[#F4F1EA] border-[#F4F1EA]/10'
          : 'bg-[#EAE6DC] text-[#141B2D] border-[#141B2D]/10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        {/* Main Grid: Brand + 4 Nav Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10 pb-16">

          {/* Brand & Awards Column (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center gap-3">
              <ClarionIcon size={36} className="w-9 h-9" />
              <div className="flex flex-col leading-none">
                <span className={`font-extrabold text-xl tracking-tight ${
                  isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
                }`}>Clarion</span>
                <span className={`text-[9px] font-bold uppercase tracking-[0.18em] mt-1 ${
                  isInkNavy ? 'text-[#F4F1EA]/55' : 'text-[#141B2D]/55'
                }`}>AUTONOMOUS VOICE AI</span>
              </div>
            </div>

            <p className={`text-xs max-w-sm leading-relaxed ${
              isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/70'
            }`}>
              The next-generation conversational Voice AI co-pilot. Orchestrating real-world side effects via Model Context Protocol (MCP) with Agora SD-RTN sub-25ms latency and Gemini multimodal intelligence.
            </p>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5">
              {['LinkedIn', 'X', 'GitHub', 'Discord', 'YouTube'].map((net) => (
                <a
                  key={net}
                  href="#"
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors border ${
                    isInkNavy
                      ? 'bg-[#192238] border-[#F4F1EA]/12 hover:bg-[#FF5A4E] hover:border-[#FF5A4E] text-[#F4F1EA]/70 hover:text-[#F4F1EA]'
                      : 'bg-[#F4F1EA] border-[#141B2D]/12 hover:bg-[#FF5A4E] hover:border-[#FF5A4E] text-[#141B2D]/75 hover:text-[#F4F1EA]'
                  }`}
                  title={net}
                >
                  {net[0]}
                </a>
              ))}
            </div>

            {/* Trust Badges */}
            <div className="flex items-center gap-2.5 pt-2">
              <div className={`px-3 py-2 rounded-xl text-center border ${
                isInkNavy
                  ? 'bg-[#141B2D] border-[#F4F1EA]/12'
                  : 'bg-[#F4F1EA] border-[#141B2D]/12 shadow-sm'
              }`}>
                <div className="text-[9px] uppercase font-bold text-[#FF5A4E]">Leader</div>
                <div className={`text-[11px] font-black ${isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'}`}>Voice AI</div>
                <div className={`text-[8px] ${isInkNavy ? 'text-[#F4F1EA]/50' : 'text-[#141B2D]/50'}`}>2026</div>
              </div>

              <div className={`px-3 py-2 rounded-xl text-center border ${
                isInkNavy
                  ? 'bg-[#141B2D] border-[#F4F1EA]/12'
                  : 'bg-[#F4F1EA] border-[#141B2D]/12 shadow-sm'
              }`}>
                <div className="text-[9px] uppercase font-bold text-[#FF5A4E]">Top Rated</div>
                <div className={`text-[11px] font-black ${isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'}`}>MCP Tools</div>
                <div className={`text-[8px] ${isInkNavy ? 'text-[#F4F1EA]/50' : 'text-[#141B2D]/50'}`}>2026</div>
              </div>

              <div className={`px-3 py-2 rounded-xl text-center border ${
                isInkNavy
                  ? 'bg-[#141B2D] border-[#F4F1EA]/12'
                  : 'bg-[#F4F1EA] border-[#141B2D]/12 shadow-sm'
              }`}>
                <div className="text-[9px] uppercase font-bold text-emerald-400">Speed</div>
                <div className={`text-[11px] font-black ${isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'}`}>&lt;25ms RTT</div>
                <div className={`text-[8px] ${isInkNavy ? 'text-[#F4F1EA]/50' : 'text-[#141B2D]/50'}`}>Global</div>
              </div>
            </div>
          </div>

          {/* Column 1: Products */}
          <div className="space-y-3.5">
            <h4 className={`text-xs font-bold uppercase tracking-wider ${
              isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
            }`}>Products</h4>
            <ul className={`space-y-2.5 text-xs ${
              isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/70'
            }`}>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Conversational Voice AI</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Real-Time Audio Engine</a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">MCP Tool Orchestrator</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Agora SD-RTN Integration</a></li>
              <li><a href="#models" className="hover:text-[#FF5A4E] transition-colors">Clarion P1 &amp; P2 Engines</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Acoustic Echo Cancellation</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Voice Studio Playground</a></li>
            </ul>
          </div>

          {/* Column 2: Solutions */}
          <div className="space-y-3.5">
            <h4 className={`text-xs font-bold uppercase tracking-wider ${
              isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
            }`}>Solutions</h4>
            <ul className={`space-y-2.5 text-xs ${
              isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/70'
            }`}>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">Autonomous Travel &amp; Cabs</a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">Rail &amp; Transit Logistics</a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">Calendar Schedule Buffer</a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">Instant Commerce &amp; Deals</a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">Executive Concierge Briefs</a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">Weather Radar Advisories</a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">Global FX &amp; Stays</a></li>
            </ul>
          </div>

          {/* Column 3: Developers */}
          <div className="space-y-3.5">
            <h4 className={`text-xs font-bold uppercase tracking-wider ${
              isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
            }`}>Developers</h4>
            <ul className={`space-y-2.5 text-xs ${
              isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/70'
            }`}>
              <li><a href="https://github.com/AgoraIO-Conversational-AI/recipe-agent-mcp" target="_blank" rel="noreferrer" className="hover:text-[#FF5A4E] transition-colors flex items-center gap-1">Developer Hub <ArrowUpRight className="w-3 h-3" /></a></li>
              <li><a href="#capabilities" className="hover:text-[#FF5A4E] transition-colors">MCP Protocol Spec</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Agora RTC Web SDK</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Gemini Function Calling</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Documentation</a></li>
              <li><a href="#studio" className="hover:text-[#FF5A4E] transition-colors">Interactive API Console</a></li>
              <li><a href="#models" className="hover:text-[#FF5A4E] transition-colors">Model Benchmarks</a></li>
            </ul>
          </div>

          {/* Column 4: Company */}
          <div className="space-y-3.5">
            <h4 className={`text-xs font-bold uppercase tracking-wider ${
              isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'
            }`}>Company</h4>
            <ul className={`space-y-2.5 text-xs ${
              isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/70'
            }`}>
              <li><a href="#" className="hover:text-[#FF5A4E] transition-colors">About Clarion</a></li>
              <li><span className="font-semibold text-[#FF5A4E]">Creator: Tanmay (Adesh Srivastava)</span></li>
              <li><a href="#models" className="hover:text-[#FF5A4E] transition-colors">Architecture Overview</a></li>
              <li><a href="#" className="hover:text-[#FF5A4E] transition-colors">Security &amp; Privacy</a></li>
              <li><a href="mailto:clarion.ai@gmail.com" className="hover:text-[#FF5A4E] transition-colors font-medium">clarion.ai@gmail.com</a></li>
              <li><a href="#" className="hover:text-[#FF5A4E] transition-colors">System Status</a></li>
            </ul>
          </div>

        </div>

        {/* Bottom Legal Bar */}
        <div className={`pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${
          isInkNavy ? 'border-[#F4F1EA]/10 text-[#F4F1EA]/50' : 'border-[#141B2D]/12 text-[#141B2D]/60'
        }`}>
          <div>
            Copyright © 2021-2026 Clarion AI. All Rights Reserved. Built by <strong className={isInkNavy ? 'text-[#F4F1EA]' : 'text-[#141B2D]'}>Tanmay (Adesh Srivastava)</strong>.
          </div>

          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-[#FF5A4E] transition-colors">Privacy policy</a>
            <a href="#" className="hover:text-[#FF5A4E] transition-colors">Cookie notice</a>
            <a href="#" className="hover:text-[#FF5A4E] transition-colors">Terms of service</a>
          </div>
        </div>

      </div>

      {/* Floating Bottom-Right Electric Coral CTA Pill */}
      <a
        href="#studio"
        className="fixed bottom-6 right-6 z-40 px-5 py-3 rounded-full font-bold text-xs bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] shadow-coral-cta flex items-center gap-2 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
      >
        <MessageCircle className="w-4 h-4" />
        <span>Talk to Clarion</span>
      </a>
    </footer>
  );
};
