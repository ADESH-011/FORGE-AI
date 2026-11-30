import { MCPLogEntry, ToolCallExecution, VoiceState, ReasoningTrace } from '../types';
import { executeMCPTool, MCP_TOOLS } from './mcpTools';
import { geminiService } from './geminiService';
import { elevenLabsService } from './elevenLabsService';
import { audioCueService } from './audioCueService';
import { aiTrainingService } from './aiTrainingService';



export interface OrchestratorCallbacks {
  onVoiceStateChange: (state: VoiceState) => void;
  onTranscriptUpdate: (text: string, isFinal: boolean) => void;
  onAssistantSpeech: (text: string) => void;
  onToolExecuted: (execution: ToolCallExecution) => void;
  onMCPLog: (log: MCPLogEntry) => void;
  onCognitiveTrace?: (trace: ReasoningTrace) => void;
}

export class VoiceAgentOrchestrator {
  private callbacks: OrchestratorCallbacks | null = null;
  private userProfile: any = null;
  private recognition: any = null;
  private isListening = false;
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private latestCognitiveTrace: ReasoningTrace | null = null;
  private pendingCabState: {
    step: 'awaiting_locations' | 'awaiting_destination';
    pickup?: string;
    destination?: string;
  } | null = null;

  private entityMemory: {
    lastCity?: string;
    lastDestination?: string;
    lastOrigin?: string;
    lastTrainQuery?: string;
    lastFlightQuery?: string;
    lastToolName?: string;
  } = {};

  public getEntityMemory() {
    return { ...this.entityMemory };
  }

  public clearEntityMemory() {
    this.entityMemory = {};
  }

  public getLatestCognitiveTrace(): ReasoningTrace | null {
    return this.latestCognitiveTrace;
  }

  private notifyToolExecuted(execution: ToolCallExecution) {
    this.updateEntityMemoryFromExecution(execution);
    this.callbacks?.onToolExecuted(execution);
  }

  private updateEntityMemoryFromExecution(execution: ToolCallExecution) {
    this.entityMemory.lastToolName = execution.toolName;
    const args = execution.args || {};
    const res = execution.result || {};
    if (args.destination) this.entityMemory.lastDestination = args.destination;
    if (res.destination) this.entityMemory.lastDestination = res.destination;
    if (args.pickup) this.entityMemory.lastOrigin = args.pickup;
    if (res.pickup) this.entityMemory.lastOrigin = res.pickup;
    if (args.city) this.entityMemory.lastCity = args.city;
    if (res.city) this.entityMemory.lastCity = res.city;
    if (args.train_query) this.entityMemory.lastTrainQuery = args.train_query;
    if (res.trainName) this.entityMemory.lastTrainQuery = res.trainName;
    if (args.flight_number) this.entityMemory.lastFlightQuery = args.flight_number;
    if (res.flightNumber) this.entityMemory.lastFlightQuery = res.flightNumber;
  }

  public setUserProfile(profile: any) {
    this.userProfile = profile;
    geminiService.setUserContext(profile);
  }

  constructor() {
    if (typeof window !== 'undefined') {
      this.synth = window.speechSynthesis;
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
      }
    }
  }

  public registerCallbacks(cb: OrchestratorCallbacks) {
    this.callbacks = cb;
  }

  public startListening() {
    if (!this.recognition) {
      console.warn('Speech recognition not available in this browser');
      return;
    }

    this.stopSpeaking();

    try {
      this.isListening = true;
      this.callbacks?.onVoiceStateChange('listening');
      audioCueService.playStartListening();

      this.recognition.onresult = (event: any) => {

        let interim = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const currentText = finalTranscript || interim;
        this.callbacks?.onTranscriptUpdate(currentText, Boolean(finalTranscript));

        if (finalTranscript) {
          this.handleUserInput(finalTranscript.trim());
        }
      };

      this.recognition.onerror = (e: any) => {
        console.warn('Speech recognition error:', e.error);
        if (this.isListening) {
          this.callbacks?.onVoiceStateChange('idle');
          this.isListening = false;
        }
      };

      this.recognition.onend = () => {
        this.isListening = false;
      };

      this.recognition.start();
    } catch (err) {
      console.warn('Speech recognition start failed:', err);
      this.callbacks?.onVoiceStateChange('idle');
    }
  }

  public stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
      this.callbacks?.onVoiceStateChange('idle');
      audioCueService.playStopListening();
    }
  }


  public stopSpeaking() {
    elevenLabsService.stopSpeaking();
    if (this.synth && this.synth.speaking) {
      this.synth.cancel();
      this.callbacks?.onVoiceStateChange('idle');
    }
  }

  public async handleUserInput(promptText: string) {
    this.callbacks?.onVoiceStateChange('thinking');

    // 0. Apply phonetic voice recognition normalization
    const { normalized, correctionsApplied } = aiTrainingService.normalizePhoneticQuery(promptText);
    const effectivePrompt = normalized || promptText;

    if (correctionsApplied.length > 0) {
      this.logMCP('client_to_server', 'nlp/phonetic_normalization', {
        raw: promptText,
        normalized: effectivePrompt,
        corrections: correctionsApplied
      });
    }

    // 1. Log MCP tools discovery
    this.logMCP('client_to_server', 'tools/list', {});
    this.logMCP('server_to_client', 'tools/list_response', { tools: MCP_TOOLS.map(t => t.name) });

    try {
      // 2. Process query via live Gemini 3.6 Flash with Function Calling!
      const reply = await geminiService.processQuery(
        effectivePrompt,
        (execution) => {
          this.notifyToolExecuted(execution);
        },
        (dir, method, payload, dur) => {
          this.logMCP(dir, method, payload, dur);
        }
      );

      const trace = aiTrainingService.generateCognitiveTrace(
        effectivePrompt,
        this.entityMemory.lastToolName,
        0.98
      );
      this.latestCognitiveTrace = trace;
      this.callbacks?.onCognitiveTrace?.(trace);

      await this.speakResponse(reply);
    } catch (err: any) {
      console.warn('Gemini live call error, using deterministic fail-safe:', err);

      // Fallback deterministic tool planner
      await this.fallbackPlanner(effectivePrompt);

      const trace = aiTrainingService.generateCognitiveTrace(
        effectivePrompt,
        this.entityMemory.lastToolName,
        0.95
      );
      this.latestCognitiveTrace = trace;
      this.callbacks?.onCognitiveTrace?.(trace);
    }
  }

  private async fallbackPlanner(promptText: string) {
    const lower = promptText.toLowerCase();

    // 0. Check if we are waiting for cab locations from a previous question
    if (this.pendingCabState?.step === 'awaiting_locations') {
      let pickup = 'Connaught Place';
      let destination = promptText.trim();

      const fromToMatch = promptText.match(/(?:from\s+)?(.+?)\s+(?:to|heading to|going to)\s+(.+)/i);
      if (fromToMatch) {
        pickup = fromToMatch[1].replace(/^from\s+/i, '').trim();
        destination = fromToMatch[2].trim();
      }

      this.pendingCabState = null;
      await this.executeSingleAction('cab_dispatch', {
        pickup,
        destination,
        vehicle_type: 'UberGo'
      });
      return;
    }

    const isMemoryQuery = lower.includes('who am i') || lower.includes('my profile') || lower.includes('my address') || lower.includes('home address') || lower.includes('work address') || lower.includes('my memory') || lower.includes('saved locations') || lower.includes('remember my');
    const isBasicsQuery = lower.includes('basic') || lower.includes('how does clarion work') || lower.includes('how does forge work') || lower.includes('how do you work') || lower.includes('what can you do') || lower.includes('features') || lower.includes('tour') || lower.includes('guide') || lower.includes('architecture') || lower.includes('what are you');
    const isCab = lower.includes('cab') || lower.includes('taxi') || lower.includes('uber') || lower.includes('ola') || lower.includes('ride');
    const isTrain = lower.includes('train') || lower.includes('shatabdi') || lower.includes('vande') || lower.includes('status') || lower.includes('platform');
    const isFlight = lower.includes('flight') || lower.includes('indigo') || lower.includes('air india') || lower.includes('emirates') || lower.includes('airport') || lower.includes('gate') || lower.includes('terminal');
    const isCalendar = lower.includes('remind') || lower.includes('calendar') || lower.includes('schedule') || lower.includes('meeting');
    const isPrice = lower.includes('price') || lower.includes('cost') || lower.includes('charger') || lower.includes('buy') || lower.includes('blinkit') || lower.includes('zepto');
    const isWeather = lower.includes('weather') || lower.includes('rain') || lower.includes('temperature') || lower.includes('climate') || lower.includes('forecast');
    const isHotel = lower.includes('hotel') || lower.includes('stay') || lower.includes('resort') || lower.includes('accommodation') || lower.includes('suite');
    const isChecklist = lower.includes('pack') || lower.includes('packing') || lower.includes('checklist') || lower.includes('luggage') || lower.includes('baggage');
    const isCurrency = lower.includes('currency') || lower.includes('convert') || lower.includes('exchange rate') || lower.includes('dollar') || lower.includes('rupee') || lower.includes('forex');
    const isCoach = lower.includes('coach') || lower.includes('bogie') || lower.includes('seat position') || lower.includes('rake') || lower.includes('platform walk');
    const isConcierge = lower.includes('briefing') || lower.includes('agenda') || lower.includes('overview of my day') || lower.includes('how is my day') || lower.includes('morning check') || lower.includes('what should i do') || lower.includes('concierge') || lower.includes('daily overview');

    const multiPlan = (isTrain || lower.includes('station')) && (isCab || lower.includes('go') || lower.includes('get to'));


    const isCreatorQuery = lower.includes('who are you') || lower.includes('who made you') || lower.includes('who built you') || lower.includes('who created you') || lower.includes('creator');


    if (isMemoryQuery) {
      if (lower.includes('remember my home') || lower.includes('set home')) {
        const homeMatch = promptText.match(/(?:remember my home(?: address)?(?: is| to)|set home(?: address)? to)\s+(.+)/i);
        const val = homeMatch ? homeMatch[1].trim() : 'Connaught Place, New Delhi';
        await this.executeSingleAction('user_memory', { action: 'set', key: 'homeAddress', value: val });
        return;
      } else if (lower.includes('remember my work') || lower.includes('set work')) {
        const workMatch = promptText.match(/(?:remember my work(?: address)?(?: is| to)|set work(?: address)? to)\s+(.+)/i);
        const val = workMatch ? workMatch[1].trim() : 'Cyber Hub, Gurugram';
        await this.executeSingleAction('user_memory', { action: 'set', key: 'workAddress', value: val });
        return;
      } else {
        await this.executeSingleAction('user_memory', { action: 'get', key: 'all' });
        return;
      }
    }

    if (isBasicsQuery) {
      await this.executeSingleAction('clarion_basics', { topic: 'overview' });
      return;
    }

    if (isCreatorQuery) {
      await this.speakResponse("I am Clarion P1, an autonomous voice co-pilot built by Tanmay (Adesh Srivastava). I control real-world services like booking rides, checking trains, tracking flights, and managing your schedule.");
      return;
    }

    if (multiPlan) {
      await this.executeMultiActionPlan();
    } else if (isCab) {
      // Smart Home / Work Resolution
      if (lower.includes('take me home') || lower.includes('ride home') || lower.includes('cab home')) {
        const home = this.userProfile?.homeAddress || 'Connaught Place, New Delhi';
        const work = this.userProfile?.workAddress || 'Cyber Hub Building 10, Gurugram';
        await this.executeSingleAction('cab_dispatch', {
          pickup: work,
          destination: home,
          vehicle_type: this.userProfile?.preferredRideService || 'Premier'
        });
        return;
      }
      if (lower.includes('take me to work') || lower.includes('ride to office') || lower.includes('cab to work') || lower.includes('to office')) {
        const home = this.userProfile?.homeAddress || 'Connaught Place, New Delhi';
        const work = this.userProfile?.workAddress || 'Cyber Hub Building 10, Gurugram';
        await this.executeSingleAction('cab_dispatch', {
          pickup: home,
          destination: work,
          vehicle_type: this.userProfile?.preferredRideService || 'Premier'
        });
        return;
      }

      // Check if user already specified both pickup and destination
      const fromToMatch = promptText.match(/(?:from\s+)(.+?)\s+(?:to|heading to|going to)\s+(.+)/i);
      if (fromToMatch) {
        const pickup = fromToMatch[1].trim();
        const destination = fromToMatch[2].trim();
        await this.executeSingleAction('cab_dispatch', {
          pickup,
          destination,
          vehicle_type: this.userProfile?.preferredRideService || 'Premier'
        });
        return;
      }

      // If user asked "I want to book a cab" without locations, ask where to where!
      this.pendingCabState = { step: 'awaiting_locations' };
      await this.speakResponse("Where are you right now, and where would you like to go?");
      return;
    } else if (isFlight) {
      const flightQuery = lower.includes('air india') ? 'Air India 102' : lower.includes('emirates') ? 'Emirates EK-512' : 'IndiGo 6E-204';
      await this.executeSingleAction('flight_tracker', {
        flight_query: flightQuery,
        departure_city: 'Delhi T3'
      });
    } else if (isTrain) {
      await this.executeSingleAction('transit_tracker', {
        train_query: 'Vande Bharat Express',
        departure_station: 'New Delhi Railway Station'
      });
    } else if (isCalendar) {
      await this.executeSingleAction('calendar_sync', {
        title: 'Boarding Vande Bharat Express',
        time: '18:00',
        category: 'travel'
      });
    } else if (isPrice) {
      await this.executeSingleAction('local_pricing', {
        item_name: 'Apple 30W USB-C Fast Charger'
      });
    } else if (isWeather) {
      const city = lower.includes('mumbai') ? 'Mumbai' : lower.includes('bengaluru') ? 'Bengaluru' : lower.includes('dubai') ? 'Dubai' : lower.includes('london') ? 'London' : 'New Delhi';
      await this.executeSingleAction('weather_radar', { city });
    } else if (isHotel) {
      const destination = lower.includes('mumbai') ? 'Mumbai BKC' : lower.includes('bengaluru') ? 'Bengaluru Whitefield' : lower.includes('dubai') ? 'Dubai Downtown' : 'New Delhi Connaught Place';
      const preference = lower.includes('luxury') ? 'luxury' : lower.includes('budget') ? 'budget' : 'business';
      await this.executeSingleAction('hotel_booking', { destination, preference });
    } else if (isChecklist) {
      const destination = lower.includes('kashmir') ? 'Kashmir' : lower.includes('mumbai') ? 'Mumbai' : 'Bengaluru';
      await this.executeSingleAction('smart_checklist', { destination, trip_type: 'business', duration_days: 3 });
    } else if (isCurrency) {
      await this.executeSingleAction('currency_converter', { amount: 500, from_currency: 'USD', to_currency: 'INR' });
    } else if (isCoach) {
      await this.executeSingleAction('coach_position', { train_query: '12004 Shatabdi Express', coach_code: 'C4' });
    } else if (isConcierge) {
      await this.executeSingleAction('smart_concierge', { focus: 'daily_overview' });
    } else {
      await this.speakResponse(`I am Clarion, built by Tanmay (Adesh Srivastava). You can say: "Tell me the basics", "Give me my daily briefing", or "Book an Uber to Central Station".`);
    }
  }


  private async executeSingleAction(toolName: string, args: Record<string, any>) {
    this.callbacks?.onVoiceStateChange('executing');

    const executionId = 'exec-' + Date.now().toString(36);
    const start = performance.now();

    this.logMCP('client_to_server', 'tools/call', { name: toolName, arguments: args });

    try {
      const result = await executeMCPTool(toolName, args);
      audioCueService.playActionSuccess();
      const duration = Math.round(performance.now() - start);

      this.logMCP('server_to_client', 'tools/call_result', {
        name: toolName,
        content: [{ type: 'text', text: JSON.stringify(result) }]
      }, duration);

      const execution: ToolCallExecution = {
        id: executionId,
        toolName,
        args,
        status: 'success',
        result,
        executedAt: new Date().toLocaleTimeString(),
        confidence: 0.99,
        reasoningDurationMs: duration
      };

      this.notifyToolExecuted(execution);

      let speech = '';
      if (toolName === 'user_memory') {
        speech = result.message || `Loaded personalized memory.`;
      } else if (toolName === 'clarion_basics' || toolName === 'forge_basics') {
        speech = `Clarion is an executive autonomous voice co-pilot built by Tanmay. I listen in sub-25ms, reason with Gemini, and trigger real-world tools—booking 5-tier Uber rides, checking express trains and flights, syncing calendars, and comparing instant prices across Blinkit.`;
      } else if (toolName === 'cab_dispatch') {
        speech = `Searched Uber options from ${result.pickup} to ${result.destination}. UberGo is ${result.fareEstimate} arriving in ${result.etaMinutes} mins. Driver ${result.driver.name} is confirmed with PIN ${result.otp}.`;
      } else if (toolName === 'transit_tracker') {
        speech = `${result.trainName} is on time at ${result.platform}. Departure is ${result.scheduledDeparture} with current speed ${result.currentSpeed || '130 km/h'}.`;
      } else if (toolName === 'flight_tracker') {
        speech = `Flight ${result.flightNumber} (${result.airline}) to ${result.destination} is ${result.status}. Departs from ${result.terminal}, ${result.gate}. Security wait time is ${result.securityWaitMins} minutes.`;
      } else if (toolName === 'calendar_sync') {
        speech = `Calendar synced! I've scheduled "${result.title}" at ${result.startTime}.`;
      } else if (toolName === 'local_pricing') {
        speech = `Found ${result.product} on ${result.cheapestVendor} for ${result.lowestPrice}.`;
      } else if (toolName === 'weather_radar') {
        speech = `In ${result.city}, it is currently ${result.temperature} and ${result.condition} with ${result.rainChance} chance of rain. ${result.advisory}`;
      } else if (toolName === 'hotel_booking') {
        speech = `Found top hotel stays in ${result.destination}. Recommended: ${result.recommendedHotel} starting at ${result.hotels[0]?.pricePerNight}.`;
      } else if (toolName === 'currency_converter') {
        speech = `${result.formattedResult}. Real-time conversion rate is ${result.exchangeRate}. ${result.feeEstimate}`;
      } else if (toolName === 'smart_checklist') {
        speech = `Created smart packing checklist with ${result.totalItems} items for ${result.destination}. ${result.proactiveTip}`;
      } else if (toolName === 'coach_position') {
        speech = `${result.trainName}: Coach ${result.passengerCoach} is at ${result.platform}. ${result.walkingTip}`;
      } else if (toolName === 'smart_concierge') {
        speech = `${result.greeting} Your commute to ${result.commuteRecommendation.destination} is ${result.commuteRecommendation.trafficStatus}. Weather is ${result.weatherHighlight.temp} with ${result.weatherHighlight.condition}.`;
      }



      await this.speakResponse(speech);
    } catch (err: any) {
      this.callbacks?.onVoiceStateChange('idle');
      console.error('MCP execution error:', err);
    }
  }

  private async executeMultiActionPlan() {
    this.callbacks?.onVoiceStateChange('executing');

    // 1. Train Status
    this.logMCP('client_to_server', 'tools/call', { name: 'transit_tracker', arguments: { train_query: 'Vande Bharat Express' } });
    const trainResult = await executeMCPTool('transit_tracker', { train_query: 'Vande Bharat Express' });
    this.logMCP('server_to_client', 'tools/call_result', { name: 'transit_tracker', content: [{ type: 'text', text: JSON.stringify(trainResult) }] });

    this.notifyToolExecuted({
      id: 'exec-train-' + Date.now(),
      toolName: 'transit_tracker',
      args: { train_query: 'Vande Bharat Express' },
      status: 'success',
      result: trainResult,
      executedAt: new Date().toLocaleTimeString()
    });

    // 2. Calendar Sync
    this.logMCP('client_to_server', 'tools/call', { name: 'calendar_sync', arguments: { title: 'Boarding Vande Bharat Express', time: '17:45' } });
    const calResult = await executeMCPTool('calendar_sync', { title: 'Boarding Vande Bharat Express', time: '17:45', location: 'Platform 4' });
    this.logMCP('server_to_client', 'tools/call_result', { name: 'calendar_sync', content: [{ type: 'text', text: JSON.stringify(calResult) }] });

    this.notifyToolExecuted({
      id: 'exec-cal-' + Date.now(),
      toolName: 'calendar_sync',
      args: { title: 'Boarding Vande Bharat Express', time: '17:45' },
      status: 'success',
      result: calResult,
      executedAt: new Date().toLocaleTimeString()
    });

    // 3. Cab Dispatch
    this.logMCP('client_to_server', 'tools/call', { name: 'cab_dispatch', arguments: { destination: 'New Delhi Central Station Platform 4 Gate', vehicle_type: 'Premier' } });
    const cabResult = await executeMCPTool('cab_dispatch', { destination: 'New Delhi Central Station Platform 4 Gate', vehicle_type: 'Premier' });
    this.logMCP('server_to_client', 'tools/call_result', { name: 'cab_dispatch', content: [{ type: 'text', text: JSON.stringify(cabResult) }] });

    this.notifyToolExecuted({
      id: 'exec-cab-' + Date.now(),
      toolName: 'cab_dispatch',
      args: { destination: 'New Delhi Central Station Platform 4 Gate' },
      status: 'success',
      result: cabResult,
      executedAt: new Date().toLocaleTimeString()
    });

    const multiSpeech = `Your Vande Bharat Express is on time at Platform 4. I've synced your boarding pass to your calendar and dispatched an Uber Premier arriving in ${cabResult.etaMinutes} minutes.`;
    await this.speakResponse(multiSpeech);
  }

  private async speakResponse(text: string): Promise<void> {
    this.callbacks?.onVoiceStateChange('speaking');
    this.callbacks?.onAssistantSpeech(text);

    // 1. Try ElevenLabs realistic voice with user's voice ID (MwUMLXurEzSN7bIfIdXF)
    const elevenLabsPlayed = await elevenLabsService.speak(text);
    if (elevenLabsPlayed) {
      this.callbacks?.onVoiceStateChange('idle');
      return;
    }

    // 2. Fall back to browser SpeechSynthesis
    return new Promise((resolve) => {
      const synth = this.synth;
      if (!synth) {
        this.callbacks?.onVoiceStateChange('idle');
        resolve();
        return;
      }

      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      this.currentUtterance = utterance;
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      const voices = synth.getVoices();
      const preferred = voices.find(v => v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || (v.lang.startsWith('en') && !v.localService));
      if (preferred) utterance.voice = preferred;

      utterance.onend = () => {
        this.callbacks?.onVoiceStateChange('idle');
        resolve();
      };

      utterance.onerror = () => {
        this.callbacks?.onVoiceStateChange('idle');
        resolve();
      };

      synth.speak(utterance);
    });
  }

  private logMCP(direction: 'client_to_server' | 'server_to_client', method: string, payload: any, durationMs?: number) {
    const log: MCPLogEntry = {
      id: 'mcp-' + Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      direction,
      method,
      payload,
      durationMs
    };
    this.callbacks?.onMCPLog(log);
  }
}

export const orchestrator = new VoiceAgentOrchestrator();
