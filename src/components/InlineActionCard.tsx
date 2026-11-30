import React from 'react';
import {
  ThemeMode,
  ToolCallExecution,
  WeatherRadarResult,
  HotelBookingResult,
  CurrencyConverterResult,
  SmartChecklistResult,
  TrainCoachPositionResult,
  SmartConciergeResult,
  ModelDiagnosticResult
} from '../types';
import {
  Sparkles,
  Car,
  Train,
  Calendar,
  ShoppingBag,
  MapPin,
  Clock,
  Plane,
  ExternalLink,
  ArrowRight,
  User,
  Navigation,
  CloudRain,
  Building2,
  DollarSign,
  CheckSquare,
  Compass,
  Sun,
  Moon,
  Brain,
  Check
} from 'lucide-react';

interface InlineActionCardProps {
  execution: ToolCallExecution;
  theme: ThemeMode;
  onCommandClick?: (cmd: string) => void;
}

export const InlineActionCard: React.FC<InlineActionCardProps> = ({ execution, theme, onCommandClick }) => {
  const isInkNavy = theme === 'dark';
  const { toolName, result } = execution;

  const cardShell = isInkNavy
    ? 'bg-[#192238] border-[#F4F1EA]/12 text-[#F4F1EA]'
    : 'bg-white border-[#141B2D]/12 text-[#141B2D] shadow-md';

  const subPanel = isInkNavy
    ? 'bg-[#141B2D] border-[#F4F1EA]/10'
    : 'bg-[#FAF8F3] border-[#141B2D]/10';

  const divider = isInkNavy ? 'border-[#F4F1EA]/10' : 'border-[#141B2D]/10';
  const mutedText = isInkNavy ? 'text-[#F4F1EA]/65' : 'text-[#141B2D]/65';
  const subtleText = isInkNavy ? 'text-[#F4F1EA]/50' : 'text-[#141B2D]/50';

  // 0. Personalized User Memory & Executive Context Card
  if (toolName === 'user_memory') {
    const data = result as any;
    const profile = data.currentProfile || {};
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-4 border transition-all ${cardShell}`}>
        <div className={`flex items-center justify-between pb-3 border-b ${divider}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-[#FF8A7A] flex items-center justify-center text-[#F4F1EA] shadow-lg shadow-[#FF5A4E]/25">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-sm sm:text-base tracking-tight">{profile.name || 'Personalized User Profile'}</h4>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
                  {profile.tier || 'Executive Diamond'}
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                {profile.email} • User-Aware In-Model Reasoning
              </p>
            </div>
          </div>
          <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
            data.action === 'updated'
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              : 'bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30'
          }`}>
            {data.action === 'updated' ? '✓ Updated' : 'Recalled'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className={`p-3 rounded-xl border ${subPanel}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[#FF5A4E] font-bold text-[10px] uppercase flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Saved Home
              </span>
              <button
                type="button"
                onClick={() => onCommandClick?.('Take me home')}
                className="text-[10px] text-[#FF5A4E] hover:underline font-semibold"
              >
                Ride Home →
              </button>
            </div>
            <p className="font-semibold text-xs">
              {profile.homeAddress || 'Connaught Place, New Delhi'}
            </p>
          </div>

          <div className={`p-3 rounded-xl border ${subPanel}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[#FF5A4E] font-bold text-[10px] uppercase flex items-center gap-1">
                <Navigation className="w-3 h-3" /> Saved Office
              </span>
              <button
                type="button"
                onClick={() => onCommandClick?.('Take me to work')}
                className="text-[10px] text-[#FF5A4E] hover:underline font-semibold"
              >
                Ride Office →
              </button>
            </div>
            <p className="font-semibold text-xs">
              {profile.workAddress || 'Cyber Hub Building 10, Gurugram'}
            </p>
          </div>
        </div>

        {profile.preferences?.diurnalPreferences && (
          <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${subPanel}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A4E] block">
              🕒 Diurnal Commute Intelligence
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className={subtleText}>Morning Buffer:</span>{' '}
                <strong>{profile.preferences.diurnalPreferences.morningBufferMins || 15} mins</strong>
              </div>
              <div>
                <span className={subtleText}>Evening Pickup:</span>{' '}
                <strong>{profile.preferences.diurnalPreferences.eveningPickup || 'Cyber Hub Gate 2'}</strong>
              </div>
            </div>
          </div>
        )}

        <div className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 flex-wrap ${subPanel}`}>
          <div>
            <span className={`text-[10px] uppercase tracking-wider ${subtleText} block`}>Preferred Fleet</span>
            <span className="font-bold text-[#FF5A4E]">{profile.preferredRideService || 'Premier'} (Auto Selected)</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onCommandClick?.('Take me home')}
              className="px-2.5 py-1 text-[11px] rounded-lg bg-[#FF5A4E] hover:bg-[#FF4436] text-[#F4F1EA] font-bold transition-colors"
            >
              "Take me home"
            </button>
            <button
              type="button"
              onClick={() => onCommandClick?.('Take me to work')}
              className="px-2.5 py-1 text-[11px] rounded-lg border border-[#FF5A4E]/40 hover:bg-[#FF5A4E]/10 text-[#FF5A4E] font-bold transition-colors"
            >
              "Take me to work"
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 1. Clarion Basics & System Architecture Card
  if (toolName === 'clarion_basics' || toolName === 'forge_basics') {
    const data = result as any;
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-4 border transition-all ${cardShell}`}>
        <div className={`flex items-start justify-between pb-3 border-b ${divider}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-[#FF8A7A] flex items-center justify-center text-[#F4F1EA] shadow-lg shadow-[#FF5A4E]/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-sm sm:text-base tracking-tight">{data.title || 'Clarion Architecture & Basics'}</h4>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
                  Autonomous AI
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                Built by Tanmay (Adesh Srivastava) • Sub-25ms Real-Time Engine
              </p>
            </div>
          </div>
        </div>

        <div>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${subtleText}`}>
            ⚡ Autonomous End-to-End Pipeline
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className={`p-2.5 rounded-xl border ${subPanel}`}>
              <span className="text-[#FF5A4E] font-bold block text-[10px] uppercase">1. Voice Ingestion</span>
              <p className="text-[11px] font-medium mt-0.5">Sub-25ms WebRTC / Agora SD-RTN</p>
            </div>
            <div className={`p-2.5 rounded-xl border ${subPanel}`}>
              <span className="text-[#FF8A7A] font-bold block text-[10px] uppercase">2. Intelligence</span>
              <p className="text-[11px] font-medium mt-0.5">Gemini Native Function Calling</p>
            </div>
            <div className={`p-2.5 rounded-xl border ${subPanel}`}>
              <span className="text-emerald-400 font-bold block text-[10px] uppercase">3. Real MCP Tools</span>
              <p className="text-[11px] font-medium mt-0.5">Uber, Railways, Flights, Blinkit, Calendar</p>
            </div>
            <div className={`p-2.5 rounded-xl border ${subPanel}`}>
              <span className="text-amber-400 font-bold block text-[10px] uppercase">4. Neural Voice</span>
              <p className="text-[11px] font-medium mt-0.5">ElevenLabs Neural Speech Output</p>
            </div>
          </div>
        </div>

        <div>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-2 flex items-center justify-between ${subtleText}`}>
            <span>🛠️ Real-World Capabilities &amp; Sample Commands</span>
            <span className="text-[10px] text-[#FF5A4E] font-medium">Click any to run</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(data.pillars || []).map((pillar: any, idx: number) => (
              <button
                key={idx}
                type="button"
                onClick={() => onCommandClick?.(pillar.sampleCommand)}
                className={`p-2.5 rounded-xl border text-left transition-all hover:scale-[1.01] active:scale-[0.99] group ${subPanel} hover:border-[#FF5A4E]/50`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs text-[#FF5A4E]">{pillar.name}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                    isInkNavy ? 'bg-[#192238] text-[#F4F1EA]/80' : 'bg-[#EAE6DC] text-[#141B2D]'
                  }`}>
                    {pillar.badge}
                  </span>
                </div>
                <p className={`text-[11px] leading-snug line-clamp-2 ${mutedText}`}>
                  {pillar.description}
                </p>
                <div className={`mt-1.5 text-[10px] font-semibold ${subtleText} group-hover:text-[#FF5A4E] flex items-center gap-1`}>
                  <span className="truncate max-w-[240px]">"{pillar.sampleCommand}"</span>
                  <ArrowRight className="w-3 h-3 flex-shrink-0 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className={`pt-2.5 border-t ${divider} text-[11px] flex flex-col sm:flex-row items-center justify-between gap-2 ${mutedText}`}>
          <div>
            <strong className="text-[#FF5A4E]">Clarion P1:</strong> Normal Velocity • <strong className="text-amber-400">Clarion P2:</strong> Extreme Reasoning
          </div>
          <span className={`text-[10px] ${subtleText}`}>Engineered by Tanmay • clarion.ai@gmail.com</span>
        </div>
      </div>
    );
  }

  // 2. Cab Dispatch Card
  if (toolName === 'cab_dispatch') {
    const options = result.options || [];
    const route = result.route;

    return (
      <div className={`p-4 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF5A4E] flex items-center justify-center text-[#F4F1EA] shadow-sm">
              <Car className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h5 className="font-bold text-xs">Uber Ride Dispatched</h5>
                <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-[#FF5A4E]/15 text-[#FF5A4E]">
                  Google Maps
                </span>
              </div>
              <p className={`text-[11px] ${mutedText}`}>
                {route ? `${route.distanceKm} km • ~${route.durationMinutes} mins • ${route.trafficLevel} Traffic` : result.destination}
              </p>
            </div>
          </div>
          <span className="text-base font-extrabold text-[#FF5A4E]">
            {result.fareEstimate}
          </span>
        </div>

        {options.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
            {options.map((opt: any) => (
              <div
                key={opt.service}
                className={`p-1.5 rounded-lg text-center border text-[11px] ${
                  opt.name === result.service
                    ? 'bg-[#FF5A4E]/15 border-[#FF5A4E] text-[#FF5A4E] font-bold'
                    : `${subPanel} ${mutedText}`
                }`}
              >
                <div className="text-[10px] truncate">{opt.name.replace('Uber ', '')}</div>
                <div className="font-extrabold">{opt.fare}</div>
              </div>
            ))}
          </div>
        )}

        <div className={`pt-2 border-t ${divider} flex items-center justify-between text-xs`}>
          <div>
            <div className="font-bold text-[11px]">{result.driver.name} ★ {result.driver.rating}</div>
            <div className={`text-[10px] ${mutedText}`}>
              {result.driver.carModel} • {result.driver.licensePlate}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className={`text-[9px] uppercase font-bold block ${subtleText}`}>
                Start PIN
              </span>
              <span className="font-mono text-base font-extrabold text-[#FF5A4E]">
                {result.otp}
              </span>
            </div>
            {result.uberDeepLink && (
              <a
                href={result.uberDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className={`p-1.5 rounded-lg flex items-center gap-1 text-[10px] font-bold shadow-sm ${
                  isInkNavy
                    ? 'bg-[#F4F1EA] text-[#141B2D] hover:bg-white'
                    : 'bg-[#141B2D] text-[#F4F1EA] hover:bg-[#1D2740]'
                }`}
                title="Open in Uber"
              >
                <span>Uber</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. Train Status Card
  if (toolName === 'transit_tracker') {
    return (
      <div className={`p-4 rounded-2xl space-y-2.5 border transition-all ${cardShell}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF5A4E] flex items-center justify-center text-[#F4F1EA] shadow-sm">
              <Train className="w-4 h-4" />
            </div>
            <div>
              <h5 className="font-bold text-xs">{result.trainName}</h5>
              <p className={`text-[11px] ${mutedText}`}>
                #{result.trainNumber} • {result.departureStation} → {result.arrivalStation}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
            On Time
          </span>
        </div>

        <div className={`pt-2 border-t ${divider} grid grid-cols-3 gap-2 text-xs`}>
          <div>
            <span className={`text-[9px] block uppercase font-bold ${subtleText}`}>Platform</span>
            <span className="font-bold text-sm text-[#FF5A4E]">{result.platform}</span>
          </div>
          <div>
            <span className={`text-[9px] block uppercase font-bold ${subtleText}`}>Speed</span>
            <span className="font-semibold text-xs">{result.currentSpeed || '130 km/h'}</span>
          </div>
          <div className="text-right">
            <span className={`text-[9px] block uppercase font-bold ${subtleText}`}>Departure</span>
            <span className="font-semibold text-xs">{result.scheduledDeparture}</span>
          </div>
        </div>

        {result.cateringStatus && (
          <div className={`text-[10px] pt-1 border-t ${divider} ${mutedText}`}>
            🍽️ {result.cateringStatus}
          </div>
        )}
      </div>
    );
  }

  // 4. Flight Tracker Card
  if (toolName === 'flight_tracker') {
    return (
      <div className={`p-4 rounded-2xl space-y-2.5 border transition-all ${cardShell}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF5A4E] flex items-center justify-center text-[#F4F1EA] shadow-sm">
              <Plane className="w-4 h-4" />
            </div>
            <div>
              <h5 className="font-bold text-xs">{result.airline} {result.flightNumber}</h5>
              <p className={`text-[11px] ${mutedText}`}>
                {result.origin} → {result.destination}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
            {result.status}
          </span>
        </div>

        <div className={`pt-2 border-t ${divider} grid grid-cols-3 gap-2 text-xs`}>
          <div>
            <span className={`text-[9px] block uppercase font-bold ${subtleText}`}>Gate</span>
            <span className="font-bold text-sm text-[#FF5A4E]">{result.gate}</span>
          </div>
          <div>
            <span className={`text-[9px] block uppercase font-bold ${subtleText}`}>Terminal</span>
            <span className="font-semibold text-xs">{result.terminal}</span>
          </div>
          <div className="text-right">
            <span className={`text-[9px] block uppercase font-bold ${subtleText}`}>Departure</span>
            <span className="font-semibold text-xs">{result.scheduledDeparture}</span>
          </div>
        </div>

        <div className={`text-[10px] pt-1.5 border-t ${divider} flex items-center justify-between ${mutedText}`}>
          <span>🧳 Carousel: {result.baggageBelt}</span>
          <span>⏱️ Security Wait: ~{result.securityWaitMins} mins</span>
        </div>
      </div>
    );
  }

  // 5. Calendar Sync Card
  if (toolName === 'calendar_sync') {
    return (
      <div className={`p-4 rounded-2xl space-y-2 border transition-all ${cardShell}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF5A4E] flex items-center justify-center text-[#F4F1EA] shadow-sm">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h5 className="font-bold text-xs">{result.title}</h5>
              <p className={`text-[10px] ${mutedText}`}>{result.date}</p>
            </div>
          </div>
          <span className="text-[10px] font-bold text-[#FF5A4E]">
            Google Calendar Synced
          </span>
        </div>
        <div className={`text-xs flex items-center gap-2 pt-1 border-t ${divider} ${mutedText}`}>
          <Clock className="w-3.5 h-3.5 text-[#FF5A4E]" />
          <span>{result.startTime} - {result.endTime}</span>
          {result.location && <span className="text-[11px] truncate max-w-[200px]">• {result.location}</span>}
        </div>
      </div>
    );
  }

  // 6. Local Pricing Card
  if (toolName === 'local_pricing') {
    const options = result.options || [];
    return (
      <div className={`p-4 rounded-2xl space-y-3 border transition-all ${cardShell}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF5A4E] flex items-center justify-center text-[#F4F1EA] shadow-sm">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h5 className="font-bold text-xs">{result.product}</h5>
              <p className={`text-[11px] ${mutedText}`}>
                Best: {result.cheapestVendor}
              </p>
            </div>
          </div>
          <span className="text-base font-extrabold text-[#FF5A4E]">
            {result.lowestPrice}
          </span>
        </div>

        {options.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
            {options.map((opt: any, idx: number) => (
              <div
                key={idx}
                className={`p-2 rounded-lg border text-left text-[11px] ${
                  idx === 0
                    ? 'bg-[#FF5A4E]/15 border-[#FF5A4E] text-[#FF5A4E] font-bold'
                    : `${subPanel} ${mutedText}`
                }`}
              >
                <div className="text-[10px] font-semibold truncate">{opt.store}</div>
                <div className="font-extrabold mt-0.5">{opt.price}</div>
                <div className={`text-[9px] mt-0.5 ${subtleText}`}>{opt.deliveryTime}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 7. Weather Radar Card
  if (toolName === 'weather_radar') {
    const data = result as WeatherRadarResult;
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-[#FF8A7A] flex items-center justify-center text-[#F4F1EA] shadow-md">
              <CloudRain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-extrabold text-sm sm:text-base tracking-tight">{data.city} Weather Radar</h5>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
                  Live Radar
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                {data.condition} • Visibility {data.visibilityKm} km
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xl sm:text-2xl font-black text-[#FF5A4E]">{data.temperature}</span>
            <div className={`text-[10px] ${mutedText}`}>Rain: {data.rainChance}</div>
          </div>
        </div>

        {data.advisory && (
          <div className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
            data.rainChance && parseInt(data.rainChance) > 50
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : subPanel
          }`}>
            <span className="font-bold text-[11px] flex-shrink-0">⚠️ Transit Buffer:</span>
            <span className="text-[11px] leading-tight">{data.advisory}</span>
          </div>
        )}

        {data.hourlyForecast && data.hourlyForecast.length > 0 && (
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {data.hourlyForecast.map((h, i) => (
              <div key={i} className={`p-2 rounded-xl border text-center text-xs ${subPanel}`}>
                <div className={`text-[10px] font-semibold ${subtleText}`}>{h.time}</div>
                <div className="font-extrabold text-xs my-0.5 text-[#FF5A4E]">{h.temp}</div>
                <div className={`text-[9px] truncate ${mutedText}`}>{h.condition}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 8. Hotel Booking Card
  if (toolName === 'hotel_booking') {
    const data = result as HotelBookingResult;
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className={`flex items-center justify-between pb-2 border-b ${divider}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-amber-500 flex items-center justify-center text-[#F4F1EA] shadow-md">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-extrabold text-sm sm:text-base tracking-tight">{data.destination} Accommodations</h5>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
                  Verified Stays
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                Check-in: {data.checkIn} • Top Pick: {data.recommendedHotel}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {(data.hotels || []).map((h, i) => (
            <div
              key={i}
              className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-all ${
                i === 0
                  ? 'bg-[#FF5A4E]/10 border-[#FF5A4E]/45'
                  : subPanel
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs">{h.name}</span>
                  {h.badge && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-[#FF5A4E] text-[#F4F1EA]">
                      {h.badge}
                    </span>
                  )}
                </div>
                <div className={`text-[11px] ${mutedText}`}>
                  {h.location} • ★ {h.rating} ({h.stars} Stars)
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {h.amenities?.map((am: string, idx: number) => (
                    <span
                      key={idx}
                      className={`text-[9px] px-1.5 py-0.5 rounded ${
                        isInkNavy ? 'bg-[#192238] text-[#F4F1EA]/80' : 'bg-[#EAE6DC] text-[#141B2D]'
                      }`}
                    >
                      {am}
                    </span>
                  ))}
                </div>
              </div>

              <div className={`flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 ${divider}`}>
                <span className="font-extrabold text-sm text-[#FF5A4E]">{h.pricePerNight}</span>
                <span className="text-[9px] text-emerald-400 font-semibold mt-0.5">Free Cancellation</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 9. Currency Converter Card
  if (toolName === 'currency_converter') {
    const data = result as CurrencyConverterResult;
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-[#F4F1EA] shadow-md">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-extrabold text-sm sm:text-base tracking-tight">Real-Time FX Converter</h5>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Zero Markup
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                Rate: 1 {data.fromCurrency} = {data.exchangeRate} {data.toCurrency}
              </p>
            </div>
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border text-center ${subPanel}`}>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 tracking-tight">
            {data.formattedResult}
          </div>
          <p className={`text-[11px] mt-1 ${mutedText}`}>
            {data.feeEstimate}
          </p>
        </div>
      </div>
    );
  }

  // 10. Smart Checklist Card
  if (toolName === 'smart_checklist') {
    const data = result as SmartChecklistResult;
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className={`flex items-center justify-between pb-2 border-b ${divider}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-[#FF8A7A] flex items-center justify-center text-[#F4F1EA] shadow-md">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-extrabold text-sm sm:text-base tracking-tight">{data.destination} Packing Checklist</h5>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
                  {data.tripType?.toUpperCase() || 'TRIP'}
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                {data.weatherContext} • {data.totalItems} Items
              </p>
            </div>
          </div>
        </div>

        {data.proactiveTip && (
          <div className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${subPanel}`}>
            <span className="font-bold text-[#FF5A4E] text-[11px] flex-shrink-0">💡 Proactive Tip:</span>
            <span className="text-[11px] leading-tight">{data.proactiveTip}</span>
          </div>
        )}

        <div className="space-y-2.5">
          {(data.categories || []).map((cat, idx) => (
            <div key={idx} className={`p-3 rounded-xl border ${subPanel}`}>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF5A4E] mb-2">
                {cat.categoryName}
              </div>
              <div className="space-y-1.5">
                {cat.items.map((it, itemIdx) => (
                  <div key={itemIdx} className="flex items-center justify-between text-xs">
                    <span className={`flex items-center gap-2 ${it.packed ? `line-through ${subtleText}` : ''}`}>
                      <span className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[9px] ${
                        it.packed ? 'bg-emerald-500 text-[#141B2D] font-bold' : `border ${divider}`
                      }`}>
                        {it.packed ? '✓' : ''}
                      </span>
                      {it.item}
                    </span>
                    {it.essential && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-[#FF5A4E]/20 text-[#FF5A4E]">
                        Essential
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 11. Coach Position Card
  if (toolName === 'coach_position') {
    const data = result as TrainCoachPositionResult;
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className={`flex items-center justify-between pb-2 border-b ${divider}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-amber-500 flex items-center justify-center text-[#F4F1EA] shadow-md">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-extrabold text-sm sm:text-base tracking-tight">{data.trainName} Platform Guide</h5>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
                  {data.platform}
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                Coach: {data.passengerCoach} • Rake Layout
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto py-2">
          <div className="flex items-center gap-1.5 min-w-max">
            {(data.coaches || []).map((c, i) => {
              const isUserCoach = c.code === data.passengerCoach;
              return (
                <div
                  key={i}
                  className={`px-2.5 py-2 rounded-lg border text-center transition-all ${
                    isUserCoach
                      ? 'bg-[#FF5A4E] text-[#F4F1EA] font-black border-[#FF5A4E] scale-105 shadow-md ring-2 ring-[#FF5A4E]/50'
                      : subPanel
                  }`}
                >
                  <div className="text-[9px] uppercase opacity-70">
                    {c.code === 'ENG' ? 'Loco' : c.code === 'EOG' ? 'Power' : `C-${i}`}
                  </div>
                  <div className="text-xs font-bold">{c.code}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${subPanel}`}>
          <span className="font-bold text-[#FF5A4E] text-[11px] flex-shrink-0">🚶 Boarding Tip:</span>
          <span className="text-[11px] leading-tight">{data.walkingTip}</span>
        </div>
      </div>
    );
  }

  // 12. Smart Concierge & Diurnal Briefing Card
  if (toolName === 'smart_concierge') {
    const data = result as SmartConciergeResult;
    const isDay = data.dayPhase === 'morning' || data.dayPhase === 'afternoon';

    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className={`flex items-center justify-between pb-3 border-b ${divider}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-[#FF8A7A] flex items-center justify-center text-[#F4F1EA] shadow-md">
              {isDay ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-extrabold text-sm sm:text-base tracking-tight">Executive Concierge Briefing</h5>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
                  {data.currentTime || 'Live'}
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                {data.greeting || 'Daily Diurnal Overview'}
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
            {data.dayPhase || 'Diurnal'}
          </span>
        </div>

        {data.commuteRecommendation && (
          <div className={`p-3 rounded-xl border space-y-2 ${subPanel}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A4E] flex items-center gap-1">
                <Car className="w-3.5 h-3.5" /> Recommended Commute
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
                {data.commuteRecommendation.trafficStatus}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="truncate max-w-[42%]">{data.commuteRecommendation.pickup}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${subtleText} flex-shrink-0`} />
              <span className="truncate max-w-[42%] text-right">{data.commuteRecommendation.destination}</span>
            </div>

            <div className={`flex items-center justify-between text-[11px] pt-1 border-t ${divider}`}>
              <span className={mutedText}>
                Fleet: <strong>{data.commuteRecommendation.preferredFleet}</strong> ({data.commuteRecommendation.suggestedRoute})
              </span>
              <span className="text-[#FF5A4E] font-bold">
                {data.commuteRecommendation.estimatedFare}
              </span>
            </div>
          </div>
        )}

        {data.weatherHighlight && (
          <div className={`p-3 rounded-xl border flex items-center gap-3 ${subPanel}`}>
            <div className="w-8 h-8 rounded-lg bg-[#FF5A4E]/15 border border-[#FF5A4E]/30 flex items-center justify-center text-[#FF5A4E] flex-shrink-0">
              <CloudRain className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold">{data.weatherHighlight.temp} • {data.weatherHighlight.condition}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FF5A4E]/15 text-[#FF5A4E]">Rain: {data.weatherHighlight.rainChance}</span>
              </div>
              <p className={`text-[11px] ${mutedText} line-clamp-1`}>
                {data.weatherHighlight.transitNote}
              </p>
            </div>
          </div>
        )}

        {data.priorityEvents && data.priorityEvents.length > 0 && (
          <div className="space-y-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider block ${subtleText}`}>
              Priority Events &amp; Agenda ({data.priorityEvents.length})
            </span>
            <div className="space-y-1.5">
              {data.priorityEvents.map((evt, eIdx) => (
                <div
                  key={eIdx}
                  className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${subPanel}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="w-3.5 h-3.5 text-[#FF5A4E] flex-shrink-0" />
                    <div className="truncate">
                      <span className="font-bold block truncate">{evt.title}</span>
                      <span className={`text-[10px] ${mutedText}`}>
                        {evt.status}
                      </span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${subPanel} flex-shrink-0`}>
                    {evt.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {data.suggestedActionPills && data.suggestedActionPills.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {data.suggestedActionPills.map((pill, pIdx) => (
              <button
                key={pIdx}
                type="button"
                onClick={() => onCommandClick?.(pill)}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-full border transition-all text-left flex items-center gap-1 group active:scale-95 ${subPanel} hover:border-[#FF5A4E]/60 hover:text-[#FF5A4E]`}
              >
                <span>{pill}</span>
                <ArrowRight className="w-2.5 h-2.5 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 text-[#FF5A4E] transition-all" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 13. Cognitive Model Diagnostics & Benchmark Card
  if (toolName === 'model_diagnostic') {
    const data = result as ModelDiagnosticResult;
    return (
      <div className={`p-4 sm:p-5 rounded-2xl space-y-3.5 border transition-all ${cardShell}`}>
        <div className={`flex items-center justify-between pb-3 border-b ${divider}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5A4E] to-emerald-500 flex items-center justify-center text-[#F4F1EA] shadow-md">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-extrabold text-sm sm:text-base tracking-tight">AI Model Diagnostic &amp; Telemetry</h5>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {data.accuracyRate}% Accuracy
                </span>
              </div>
              <p className={`text-xs ${mutedText} mt-0.5`}>
                {data.engine} • Evaluated at {data.lastEvaluationTimestamp}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-[#FF5A4E]/15 text-[#FF5A4E] border border-[#FF5A4E]/30">
            {data.toolRegistryCount} MCP Tools
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className={`p-2.5 rounded-xl border text-center ${subPanel}`}>
            <div className={`text-[10px] uppercase font-mono ${subtleText}`}>Latency</div>
            <div className="font-extrabold text-sm text-[#FF5A4E] mt-0.5">{data.averageInferenceLatencyMs} ms</div>
          </div>
          <div className={`p-2.5 rounded-xl border text-center ${subPanel}`}>
            <div className={`text-[10px] uppercase font-mono ${subtleText}`}>Few-Shots</div>
            <div className="font-extrabold text-sm text-[#FF8A7A] mt-0.5">{data.fewShotCount} Exemplars</div>
          </div>
          <div className={`p-2.5 rounded-xl border text-center ${subPanel}`}>
            <div className={`text-[10px] uppercase font-mono ${subtleText}`}>Throughput</div>
            <div className="font-extrabold text-sm text-emerald-400 mt-0.5">{data.tokenThroughputPerSec} t/s</div>
          </div>
          <div className={`p-2.5 rounded-xl border text-center ${subPanel}`}>
            <div className={`text-[10px] uppercase font-mono ${subtleText}`}>Phonetics</div>
            <div className="font-extrabold text-sm text-amber-400 mt-0.5 capitalize">{data.phoneticNormalizerStatus}</div>
          </div>
        </div>

        {data.recommendations && data.recommendations.length > 0 && (
          <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${subPanel}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A4E] block">
              Alignment &amp; Diagnostic Findings:
            </span>
            {data.recommendations.map((rec, rIdx) => (
              <div key={rIdx} className="flex items-start gap-1.5 text-[11px]">
                <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span className={mutedText}>{rec}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
};
