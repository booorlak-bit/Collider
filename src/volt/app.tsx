'use client';

import { ArrowLeft, AudioLines, Cpu, Menu as MenuGlyph, PanelLeft, Plug, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useReducer, useRef, useState, type RefObject } from 'react';

import { IconButton, RollingNumber, toast, Toaster } from '@/parts/kit/ui';
import { AccountPanel, Avatar, CreditBox, figure } from './account';
import { ConnectDialog, Connectors } from './connectors';
import { DotPicture, DotWait } from './dots';
import { Machines } from './machines';
import { NewChat } from './new-chat';
import { Run } from './run';
import { Mark, VoltSkin } from './skin';
import { isBusy, reduce, START, type View } from './store';
import { Studio } from './studio';
import './volt.css';

const PLACES: readonly { view: View; name: string; icon: typeof Plus }[] = [
  { view: 'new', name: 'New chat', icon: Plus },
  { view: 'studio', name: 'Voice studio', icon: AudioLines },
  { view: 'connectors', name: 'Connectors', icon: Plug },
  { view: 'machines', name: 'Machines', icon: Cpu },
];

/** Closes a panel on a press outside it or on Escape, which gives the focus back to its key. */
function useAway(holder: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    const press = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || holder.current?.contains(event.target)) return;
      latest.current();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      latest.current();
      holder.current?.querySelector<HTMLElement>('[data-opener]')?.focus();
    };
    document.addEventListener('pointerdown', press);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('keydown', key);
    };
  }, [holder, open]);
}

/** Collider AI, a made-up studio app, dressed in Volt. Every screen shares one balance, one list of chats, one clock. */
export function VoltApp() {
  const [state, send] = useReducer(reduce, START);
  const [slim, setSlim] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const [wallet, setWallet] = useState<'left' | 'topup' | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const accountBox = useRef<HTMLDivElement>(null);
  const walletBox = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  useAway(accountBox, account, () => setAccount(false));
  useAway(walletBox, wallet !== null, () => setWallet(null));
  useAway(rail, drawer && !account, () => setDrawer(false));

  const busy = isBusy(state);
  useEffect(() => {
    if (!busy) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      // A tab left in the background comes back where it was, not minutes ahead.
      send({ type: 'tick', ms: Math.min(now - last, 250) });
      last = now;
    }, 60);
    return () => clearInterval(timer);
  }, [busy]);

  // The address names the screen, so a link can open on one.
  useEffect(() => {
    const read = () => {
      const place = PLACES.find((item) => `#${item.view}` === window.location.hash);
      if (place) send({ type: 'go', view: place.view });
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = useCallback((view: View, chat?: string) => {
    send({ type: 'go', view, chat });
    setDrawer(false);
    window.history.replaceState(null, '', view === 'new' || view === 'chat' ? window.location.pathname : `#${view}`);
    main.current?.scrollTo(0, 0);
  }, []);

  const { note, muted } = state;
  useEffect(() => {
    if (!note || muted) return;
    toast(note.words, {
      tone: 'done',
      id: `volt-${note.id}`,
      action: { label: 'Open', onPress: () => (note.job ? go('chat', note.job) : go(note.view ?? 'new')) },
    });
    // Said once: a later change of the switch does not say it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note?.id]);

  const share = state.credits / state.full;
  const topUp = () => setWallet('topup');

  return (
    <div className="vt" data-slim={slim || undefined} data-drawer={drawer || undefined} data-calm={state.calm}>
      <VoltSkin />
      <nav ref={rail} className="vt-rail" aria-label="Collider AI">
        <div className="vt-rail-top">
          <button type="button" className="vt-brand" onClick={() => go('new')} aria-label="Collider AI, new chat">
            <span className="vt-brand-tile">
              <Mark size={16} />
            </span>
            <span className="vt-brand-word">Collider AI</span>
          </button>
          <IconButton
            label={slim ? 'Widen' : 'Narrow'}
            tip="right"
            aria-expanded={!slim}
            className="vt-fold"
            onClick={() => setSlim(!slim)}
          >
            <PanelLeft aria-hidden />
          </IconButton>
        </div>
        <ul className="vt-places">
          {PLACES.map(({ view, name, icon: Icon }) => (
            <li key={view}>
              <button
                type="button"
                className="vt-place"
                aria-current={state.view === view ? 'page' : undefined}
                title={slim ? name : undefined}
                onClick={() => go(view)}
              >
                <Icon aria-hidden />
                <span>{name}</span>
                {view === 'machines' && state.rentals.length > 0 && (
                  <span className="vt-count-on" aria-label={`${state.rentals.length} running`}>
                    {state.rentals.length}
                  </span>
                )}
                {view === 'studio' && state.takes.some((take) => take.made < 1) && <DotWait label="Recording" />}
              </button>
            </li>
          ))}
        </ul>
        <div className="vt-chats">
          <p id="vt-chats">Chats</p>
          {state.jobs.length === 0 ? (
            <div className="vt-chats-none">
              <DotPicture scene="bubble" across={24} />
              <span>Your first chat shows up here</span>
            </div>
          ) : (
            <ul aria-labelledby="vt-chats">
              {state.jobs.map((job) => (
                <li key={job.id}>
                  <button
                    type="button"
                    className="vt-place"
                    aria-current={state.view === 'chat' && state.chat === job.id ? 'page' : undefined}
                    title={slim ? job.title : undefined}
                    onClick={() => go('chat', job.id)}
                  >
                    {job.phase === 'running' || job.phase === 'reading' ? (
                      <DotWait label="Working" />
                    ) : (
                      <i
                        className="vt-chat-lamp"
                        data-tone={job.phase === 'plan' ? 'ask' : job.seen ? undefined : 'new'}
                      />
                    )}
                    <span>{job.title}</span>
                  </button>
                  <IconButton
                    label={`Delete ${job.title}`}
                    tip={false}
                    onClick={() => send({ type: 'drop', job: job.id })}
                  >
                    <Trash2 aria-hidden />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Link href="/" className="vt-place vt-back" prefetch={false} title={slim ? 'Back to Collider' : undefined}>
          <ArrowLeft aria-hidden />
          <span>Back to Collider</span>
        </Link>
        <div ref={accountBox} className="vt-me">
          <button
            type="button"
            data-opener
            className="vt-me-key"
            aria-label={slim ? 'Sam Lee, account' : undefined}
            aria-haspopup="dialog"
            aria-expanded={account}
            onClick={() => setAccount(!account)}
          >
            <Avatar share={share} />
            <span>
              <b>Sam Lee</b>
              <span>Studio plan</span>
            </span>
          </button>
          {account && (
            <div className="vt-pop" role="dialog" aria-label="Account">
              <AccountPanel state={state} send={send} />
            </div>
          )}
        </div>
      </nav>
      <button
        type="button"
        className="vt-shade"
        tabIndex={-1}
        aria-label="Close the menu"
        onClick={() => setDrawer(false)}
      />

      <main id="main" ref={main} className="vt-main" data-view={state.view}>
        <div className="vt-bar">
          <button
            type="button"
            className="vt-burger"
            aria-label="Menu"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
          >
            <MenuGlyph aria-hidden />
          </button>
          <div ref={walletBox} className="vt-wallet">
            <button
              type="button"
              data-opener
              className="kit-button"
              data-size="medium"
              aria-haspopup="dialog"
              aria-expanded={wallet !== null}
              onClick={() => setWallet(wallet ? null : 'left')}
            >
              <span className="vt-wallet-dots" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} data-lit={share * 5 > i || undefined} />
                ))}
              </span>
              <RollingNumber value={figure(state.credits)} />
              <span className="kit-sr">credits</span>
            </button>
            {wallet && (
              <div className="vt-pop" data-from="top" role="dialog" aria-label="Credits">
                <CreditBox key={wallet} state={state} send={send} start={wallet} />
              </div>
            )}
          </div>
        </div>
        <div className="vt-view" key={state.view === 'chat' ? `chat-${state.chat}` : state.view}>
          {state.view === 'new' && <NewChat state={state} send={send} onConnect={setAsked} />}
          {state.view === 'chat' && <Run state={state} send={send} onConnect={setAsked} onTopUp={topUp} />}
          {state.view === 'studio' && <Studio state={state} send={send} onTopUp={topUp} />}
          {state.view === 'connectors' && <Connectors state={state} send={send} onConnect={setAsked} />}
          {state.view === 'machines' && <Machines state={state} send={send} onTopUp={topUp} />}
        </div>
      </main>
      <ConnectDialog id={asked} state={state} send={send} onClose={() => setAsked(null)} />
      <Toaster />
      <noscript>
        This page needs JavaScript. <Link href="/design-system/">Read about the design system instead.</Link>
      </noscript>
    </div>
  );
}
