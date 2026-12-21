'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CreditCard, Gauge, Plug, Settings, SquarePen, User } from 'lucide-react';

import { Button, Switch } from '@/parts/kit/ui';
import { UsageLimits } from '@/parts/usage-limits/usage-limits';

import { SettingsModal } from './settings-modal';
import './demo.css';

const SECTIONS = [
  { id: 'general', label: 'General', icon: <Settings strokeWidth={2} /> },
  { id: 'account', label: 'Account', icon: <User strokeWidth={2} /> },
  { id: 'billing', label: 'Billing', icon: <CreditCard strokeWidth={2} /> },
  { id: 'usage', label: 'Usage', icon: <Gauge strokeWidth={2} /> },
  { id: 'connectors', label: 'Connectors', icon: <Plug strokeWidth={2} /> },
];

const CHATS = ['Supplier price check', 'Q3 board memo', 'Refund rules draft', 'Onboarding emails'];
const RESETS = 'Wednesday 2:00 AM';
const AGENTS = 0.8;

interface Frame {
  open: boolean;
  section: string;
  day: number;
  used: number;
  credits: boolean;
  spent: number;
}

const CLOSED: Frame = { open: false, section: 'usage', day: 2, used: 0.18, credits: false, spent: 0 };

const STATES: Record<string, Frame> = {
  usage: { ...CLOSED, open: true, day: 5, used: 0.34 },
  ahead: { ...CLOSED, open: true, day: 3, used: 0.58 },
  reached: { ...CLOSED, open: true, day: 6, used: 1 },
  credits: { ...CLOSED, open: true, day: 6, used: 1, credits: true, spent: 6.4 },
  closed: CLOSED,
};

const STEP = 800;
/** The week moves on while the window is open: the use runs past the pace line. */
const WEEK = [
  { day: 2.5, used: 0.3 },
  { day: 3, used: 0.46 },
  { day: 3.5, used: 0.6 },
];

export function SettingsModalDemo({
  view,
  nonce,
  auto,
  frozen = false,
  from,
}: {
  /** "play", or one state: "usage", "ahead", "reached", "credits", "closed". */
  view: string;
  /** Change it to play again from the start. */
  nonce: number;
  /** "open" presses Settings by itself, for a recording. */
  auto?: string;
  /** True when the state came from ?state=: draw it with no motion, for a picture. */
  frozen?: boolean;
  /** The state a gallery card showed still: the film picks up from it. */
  from?: string;
}) {
  const state = STATES[view] ?? null;
  const first = state ?? (from ? STATES[from] : undefined) ?? CLOSED;
  const [frame, setFrame] = useState<Frame>(first);
  const shot = `${view}-${nonce}-${from ?? ''}`;
  const [drawn, setDrawn] = useState(shot);
  if (drawn !== shot) {
    setDrawn(shot);
    setFrame(first);
  }
  const now = useRef(frame);
  const timers = useRef<number[]>([]);
  const stage = useRef<HTMLDivElement>(null);

  const put = useCallback((next: Frame) => {
    now.current = next;
    setFrame(next);
  }, []);
  const patch = useCallback((change: Partial<Frame>) => put({ ...now.current, ...change }), [put]);
  const clear = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);
  const later = useCallback((ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  }, []);

  useEffect(() => {
    clear();
    put(first);
    if (state && !(view === 'closed' && auto === 'open')) return clear;
    if (!first.open) {
      // The film presses the app's own Settings key, so the press looks like one.
      later(900, () => stage.current?.querySelector<HTMLButtonElement>('.sxd-settings')?.click());
      if (view === 'play' || !state) WEEK.forEach((step, index) => later(900 + 1400 + STEP * index, () => patch(step)));
    }
    return clear;
  }, [first, state, view, nonce, auto, clear, later, put, patch]);

  const still = Boolean(state) && frozen;
  const used = Math.min(frame.used, 1);

  const body =
    frame.section === 'usage' ? (
      <UsageLimits
        flat
        title="Plan usage limits"
        detail="Collider AI Pro"
        used={used}
        day={frame.day}
        resets={RESETS}
        shares={[
          { name: 'Agents', used: used * AGENTS },
          { name: 'Chats', used: used * (1 - AGENTS) },
        ]}
        capped={{ name: 'Deep mode', share: 0.5, used: Math.min(1, used * 0.9) }}
        credits={{ on: frame.credits, spent: frame.spent, cap: 40 }}
        onCredits={(credits) => patch({ credits })}
        still={still}
      />
    ) : frame.section === 'billing' ? (
      <div className="sxd-rows">
        <div className="sxd-row">
          <div>
            <div className="sxd-row-name">Pro plan</div>
            <div className="sxd-row-sub">$20 a month, renews January 14</div>
          </div>
          <Button size="small">Change plan</Button>
        </div>
        <div className="sxd-row">
          <div>
            <div className="sxd-row-name">Payment</div>
            <div className="sxd-row-sub">Visa ending 4242</div>
          </div>
          <Button size="small">Update</Button>
        </div>
      </div>
    ) : (
      <div className="sxd-rows">
        <Switch placement="end" label="Show thinking" subtext="See the steps under each answer." defaultChecked />
        <Switch placement="end" label="Sounds" subtext="A soft tone when a long task finishes." />
        <Switch placement="end" label="Weekly summary" subtext="An email each Monday with what agents did." />
      </div>
    );

  return (
    <div ref={stage} className="sxd">
      {/* The app the window opens over: a chat with its history, made up. */}
      <div className="sxd-app" inert={frame.open}>
        <aside className="sxd-side">
          <div className="sxd-brand">Collider AI</div>
          <button type="button" className="sxd-new" tabIndex={-1}>
            <SquarePen aria-hidden strokeWidth={2} />
            New chat
          </button>
          <div className="sxd-recent">Recent</div>
          {CHATS.map((chat) => (
            <div key={chat} className="sxd-chat">
              {chat}
            </div>
          ))}
          <div className="sxd-me">
            <span className="sxd-avatar" aria-hidden>
              SL
            </span>
            <span className="sxd-me-name">Sam Lee</span>
            <button
              type="button"
              className="sxd-settings"
              aria-label="Settings"
              onClick={() => patch({ open: true, section: 'usage' })}
            >
              <Settings aria-hidden strokeWidth={2} />
            </button>
          </div>
        </aside>
        <main className="sxd-main">
          <button
            type="button"
            className="sxd-settings sxd-settings-top"
            aria-label="Settings"
            onClick={() => patch({ open: true, section: 'usage' })}
          >
            <Settings aria-hidden strokeWidth={2} />
          </button>
          <div className="sxd-ask">Compare the three supplier quotes and flag anything over budget.</div>
          <div className="sxd-answer">
            <span />
            <span />
            <span />
          </div>
          <div className="sxd-composer">Reply to Collider AI…</div>
        </main>
      </div>

      <SettingsModal
        contained
        open={frame.open}
        onClose={() => patch({ open: false })}
        sections={SECTIONS}
        active={frame.section}
        onSection={(section) => patch({ section })}
        detail={frame.section === 'usage' ? 'How much of your plan is used, and what happens at the limit.' : undefined}
        still={still}
      >
        {body}
      </SettingsModal>
    </div>
  );
}
