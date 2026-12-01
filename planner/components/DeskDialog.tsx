'use client';

import { ArrowUp, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buildOfflineAssistantReply, type AssistantReply } from '../lib/assistant';
import type { JourneyResult, Mode, TripInput } from '../lib/planner';
import ClarionBotFigure from './ClarionBotFigure';

interface DeskDialogProps {
  kind: 'about' | 'guide';
  close: () => void;
  current: JourneyResult | null;
  trip: TripInput;
  apply: (trip: TripInput) => void;
  plan: () => void;
}

type Turn = {
  id: string;
  role: 'user' | 'clarion';
  text: string;
  meta?: string;
};

const QUICK_PROMPTS = [
  'What if my friend joins?',
  'Why did you pick this ride?',
  'Dost saath jayega, 2 bags',
  'Is Uber included in rankings?',
  'Check booking & cancellation terms',
];

export default function DeskDialog({ kind, close, current, trip, apply, plan }: DeskDialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  useEffect(() => {
    const el = transcriptRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);

  async function ask(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || busy) return;
    setInput('');
    const selectedMode: Mode | null = current?.recommended ?? null;
    setTurns(prev => [...prev, { id: `${Date.now()}-u`, role: 'user', text: question }]);
    setBusy(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, trip, selectedMode }),
      });

      if (!response.ok) {
        throw new Error('Assistant endpoint returned an error.');
      }

      const payload = (await response.json()) as AssistantReply;
      if (payload.nextTrip) {
        apply(payload.nextTrip);
      }
      setTurns(prev => [
        ...prev,
        {
          id: `${Date.now()}-c`,
          role: 'clarion',
          text: payload.answer,
          meta: payload.mode === 'gemini' ? 'Gemini · verified tools' : 'Offline deterministic engine',
        },
      ]);
    } catch {
      const fallback = buildOfflineAssistantReply(question, trip, current, selectedMode);
      if (fallback.nextTrip) {
        apply(fallback.nextTrip);
      }
      setTurns(prev => [
        ...prev,
        {
          id: `${Date.now()}-c`,
          role: 'clarion',
          text: fallback.answer,
          meta: 'Offline deterministic engine',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className="desk-dialog"
      aria-labelledby="desk-dialog-heading"
      onCancel={event => {
        event.preventDefault();
        close();
      }}
      onClick={event => {
        if (event.target === ref.current) close();
      }}
    >
      <div className="dialog-title">
        <span className="dialog-kind">
          {kind === 'about' ? 'How Clarion works' : 'Clarion Wayfinder Assistant'}
        </span>
        <button type="button" className="icon-action" onClick={close} aria-label="Close dialog">
          <X size={18} />
        </button>
      </div>

      {kind === 'about' ? (
        <>
          <h2 id="desk-dialog-heading">Transparent door-to-door math.</h2>
          <p className="guide-intro">
            Clarion compares total journey duration and verified known fares on equal assumptions before ranking anything.
          </p>
          <ol className="guide-steps">
            <li>
              <strong>1. Hard constraints run first</strong>
              <span>Traveller count, carried bags, deadlines, step-free status, and strict budget filter options deterministically.</span>
            </li>
            <li>
              <strong>2. Every minute counts</strong>
              <span>Pickup wait, transfers, and road travel share one proportional timeline so short rides with long waits are visible.</span>
            </li>
            <li>
              <strong>3. Unknown totals stay honest</strong>
              <span>Unpriced legs are labelled explicitly and never ranked as cheapest. Uber links open externally outside rankings.</span>
            </li>
          </ol>
          <button
            type="button"
            className="desk-action"
            onClick={() => {
              close();
              plan();
            }}
          >
            Go to trip planner
          </button>
        </>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '10px' }}>
            <ClarionBotFigure variant="compact" decorative />
            <div>
              <h2 id="desk-dialog-heading" style={{ marginBottom: '4px' }}>
                Ask Clarion
              </h2>
              <p className="guide-intro" style={{ margin: 0 }}>
                English or Hinglish. All fares and rules stay grounded in tool data; chat never triggers payment.
              </p>
            </div>
          </div>

          <div className="guide-queries" role="group" aria-label="Example questions">
            {QUICK_PROMPTS.map(prompt => (
              <button key={prompt} type="button" onClick={() => void ask(prompt)} disabled={busy}>
                {prompt}
              </button>
            ))}
          </div>

          <div className="guide-transcript" ref={transcriptRef} aria-live="polite">
            {turns.map(turn => (
              <div key={turn.id}>
                <strong>
                  {turn.role === 'user' ? 'You' : 'Clarion'}
                  {turn.meta ? ` · ${turn.meta}` : ''}
                </strong>
                <p>{turn.text}</p>
              </div>
            ))}
          </div>

          <form
            className="guide-input"
            onSubmit={event => {
              event.preventDefault();
              void ask(input);
            }}
          >
            <input
              type="text"
              value={input}
              onChange={event => setInput(event.target.value)}
              placeholder="Ask in English or Hinglish…"
              aria-label="Ask Clarion a travel question"
              maxLength={600}
              disabled={busy}
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send question">
              <ArrowUp size={16} />
            </button>
          </form>
        </>
      )}
    </dialog>
  );
}
