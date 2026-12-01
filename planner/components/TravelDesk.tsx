'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, MessageCircle, Plus } from 'lucide-react';
import Home from './Home';
import Results from './Results';
import DeskDialog from './DeskDialog';
import { StatusAnnouncer } from './StatusAnnouncer';
import { ORIGIN, DESTINATION, type JourneyResult, type TripInput } from '../lib/planner';

type View = 'plan' | 'rides';
type Pair = { original: JourneyResult; current: JourneyResult };
const sessionKey = 'clarion.delhi.v1';

export default function TravelDesk({ initialTrip }: { initialTrip: TripInput }) {
  const [view, setView] = useState<View>('plan');
  const [pair, setPair] = useState<Pair | null>(null);
  const [draft, setDraft] = useState(initialTrip);
  const [dialog, setDialog] = useState<'about' | 'guide' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [focusForm, setFocusForm] = useState(false);
  const [notice, setNotice] = useState('');
  const request = useRef<AbortController | null>(null);
  const pairRef = useRef<Pair | null>(null);

  function show(next: View) {
    if (next !== view) history.pushState(null, '', next === 'rides' ? '?view=rides' : location.pathname);
    setView(next);
  }
  const stopRequest = useCallback(() => { request.current?.abort(); request.current = null; setBusy(false); }, []);
  useEffect(() => {
    // Keep navigation and reload working within this tab. Only trip inputs are persisted.
    let mounted = true;
    async function restore() {
      stopRequest();
      setError('');
      if (new URLSearchParams(location.search).get('view') !== 'rides') { setView('plan'); return; }
      if (pairRef.current) { setView('rides'); return; }
      try {
        const saved = sessionStorage.getItem(sessionKey);
        if (!saved) { history.replaceState(null, '', location.pathname); return; }
        const { original, current } = JSON.parse(saved) as { original: TripInput; current: TripInput };
        const abort = new AbortController(); request.current = abort;
        const get = async (trip: TripInput) => {
          const res = await fetch('/api/journeys', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({trip}), signal: abort.signal });
          if (!res.ok) throw new Error('Unable to restore');
          return res.json() as Promise<JourneyResult>;
        };
        const first = await get(original);
        const latest = JSON.stringify(original) === JSON.stringify(current) ? first : await get(current);
        if (!mounted || abort.signal.aborted) return;
        const savedPair = {original: first, current: latest};
        pairRef.current = savedPair; setPair(savedPair); setDraft(latest.trip); setView('rides');
      } catch (cause) {
        if (mounted && !(cause instanceof DOMException && cause.name === 'AbortError')) {
          history.replaceState(null, '', location.pathname); setView('plan'); setError('Your previous search could not be restored. You can compare the demo again.');
        }
      }
    }
    void restore(); window.addEventListener('popstate', restore);
    return () => { mounted = false; window.removeEventListener('popstate', restore); request.current?.abort(); };
  }, [stopRequest]);
  function editTrip() {
    stopRequest(); setError(''); setDialog(null);
    if (pair && view === 'rides') setDraft(pair.current.trip);
    setFocusForm(true); show('plan');
    requestAnimationFrame(() => { const input = document.querySelector<HTMLInputElement>('#trip-desk input'); input?.focus({preventScroll:true}); document.getElementById('trip-desk')?.scrollIntoView({block:'start'}); });
  }
  function home() {
    stopRequest(); setDialog(null); setFocusForm(false); setError(''); show('plan');
    requestAnimationFrame(() => { window.scrollTo(0,0); document.querySelector<HTMLElement>('#main-content')?.focus({preventScroll:true}); });
  }
  async function compare(trip: TripInput, revise = false, keepDialog = false) {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setError(''); setBusy(true); if (!keepDialog) setDialog(null);
    try {
      const res = await fetch('/api/journeys',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({trip}),signal:controller.signal});
      if (!res.ok) {
        if (res.status === 429) throw new Error('You’ve made several quick searches. Give the desk a moment, then try again.');
        if (res.status === 400 || res.status === 422) {
          const detail = await res.json().catch(() => null);
          throw new Error(detail?.error ?? 'Check your dates, times and passenger details, then compare again.');
        }
        throw new Error('The travel desk could not complete this search. Try again.');
      }
      const result: JourneyResult = await res.json();
      if (controller.signal.aborted) return;
      const next = {original: revise && pair ? pair.original : result, current: result};
      pairRef.current = next; setPair(next); setDraft(result.trip); setFocusForm(false); show('rides');
      try { sessionStorage.setItem(sessionKey, JSON.stringify({original:next.original.trip,current:result.trip})); } catch {}
      setNotice(result.explanation);
      if (view !== 'rides') requestAnimationFrame(() => { document.getElementById('results-heading')?.focus({preventScroll:true}); window.scrollTo(0,0); });
    } catch (cause) { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to compare these rides.'); }
    finally { if (request.current === controller) { setBusy(false); request.current = null; } }
  }

  return <>
    <a href="#main-content" className="skip-link">Skip to trip planner</a>
    <header className="mast"><div className="mast-inner">
      <a className="brand" href="/" aria-label="Clarion home" onClick={e => { e.preventDefault(); home(); }}>
        <span className="brand-mark"><img src="/icon.svg" width="24" height="24" alt=""/></span>
        <span className="brand-text">
          <span className="brand-name">Clarion</span>
          <span className="brand-sub">India Wayfinder</span>
        </span>
      </a>
      <nav aria-label="Main navigation"><button className="nav-planner" type="button" onClick={editTrip}>Trip planner</button><button className="nav-how" type="button" onClick={() => setDialog('about')}>How it works</button><button className="ask-nav" type="button" onClick={() => setDialog('guide')}><MessageCircle aria-hidden="true" size={16}/>Ask Clarion</button></nav>
    </div></header>
    <main id="main-content" tabIndex={-1}>{view === 'rides' && pair ? <Results original={pair.original} current={pair.current} busy={busy} error={error} onEdit={editTrip} onGuide={() => setDialog('guide')} onSample={() => void compare({...pair.current.trip, from: ORIGIN, to: DESTINATION})} onChange={trip => void compare(trip,true)}/> : <Home initialTrip={draft} onDraftChange={setDraft} focusForm={focusForm} onSearch={trip => void compare(trip)} busy={busy} error={error} onOpenGuide={() => setDialog('guide')}/>}</main>
    <footer className="folio"><div className="folio-inner"><div className="folio-id"><Compass size={17} aria-hidden="true"/><span>Clarion</span><span className="folio-region">Delhi NCR & Jaipur · Sample demo</span></div><div className="folio-links"><button type="button" onClick={() => setDialog('about')}>How it works</button><details><summary>Credits <Plus size={12}/></summary><p>“Morning at India Gate” by <a href="https://commons.wikimedia.org/wiki/File:Morning_at_India_Gate.jpg">Sachin Ghai</a>. Cropped for display, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Instrument Serif, DM Sans and Space Grotesk use the SIL Open Font License. Jaipur study, papercraft vehicle miniatures and Wayfinder figures created for Clarion.</p></details></div></div></footer>
    <StatusAnnouncer message={notice}/>
    {dialog && <DeskDialog key={dialog} kind={dialog} close={() => setDialog(null)} current={pair && (view === 'rides' || JSON.stringify(pair.current.trip) === JSON.stringify(draft)) ? pair.current : null} trip={view === 'rides' && pair ? pair.current.trip : draft} apply={trip => void compare(trip, view === 'rides', dialog === 'guide')} plan={editTrip}/>}
  </>;
}
