'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { UsageLimits } from './usage-limits';

const CAP = 40;
/** Of the week's use, how much went to agents: the rest went to chats. */
const AGENTS = 0.8;

interface Frame {
  day: number;
  used: number;
  deep: number;
  credits: boolean;
  spent: number;
}

const STEP = 900;
/** The week goes by faster than any week does: days pass, the use climbs past the pace line, then the limit. */
const WEEK: Partial<Frame>[] = [
  { day: 2.6, used: 0.31, deep: 0.24 },
  { day: 3.1, used: 0.47, deep: 0.4 },
  { day: 3.6, used: 0.63, deep: 0.58 },
  { day: 4.1, used: 0.79, deep: 0.76 },
  { day: 4.5, used: 0.92, deep: 0.9 },
  { day: 4.8, used: 1, deep: 1 },
];
/** What the credits spend once they carry on. */
const SPEND = [1.6, 3.4, 5.2, 6.4];
/** A recording: when it turns the credits on. */
const CREDITS_AT = 1600;

const START: Frame = { day: 2, used: 0.18, deep: 0.12, credits: false, spent: 0 };

const STATES: Record<string, Frame> = {
  calm: { day: 5, used: 0.34, deep: 0.22, credits: false, spent: 0 },
  ahead: { day: 3, used: 0.58, deep: 0.64, credits: false, spent: 0 },
  reached: { day: 4.8, used: 1, deep: 1, credits: false, spent: 0 },
  credits: { day: 5.6, used: 1, deep: 1, credits: true, spent: 6.4 },
};

export function UsageLimitsDemo({
  view,
  nonce,
  auto,
  frozen = false,
  from,
}: {
  /** "play", or one state: "calm", "ahead", "reached", "credits". */
  view: string;
  /** Change it to play again from the start. */
  nonce: number;
  /** "credits" turns the credits on by itself once the limit is reached, for a recording. */
  auto?: string;
  /** True when the state came from ?state=: draw it with no motion, for a picture. A state picked on the stage stays alive. */
  frozen?: boolean;
  /** The state a gallery card showed still: the film picks up from it. */
  from?: string;
}) {
  const state = STATES[view] ?? null;
  const first = state ?? (from ? STATES[from] : undefined) ?? START;
  const [frame, setFrame] = useState<Frame>(first);
  // A new view starts from its own first frame, not from wherever the last one stood.
  const shot = `${view}-${nonce}-${from ?? ''}`;
  const [drawn, setDrawn] = useState(shot);
  if (drawn !== shot) {
    setDrawn(shot);
    setFrame(first);
  }
  // The latest frame, for the timers: they read it here and write through put, never inside a state update.
  const now = useRef(frame);
  const timers = useRef<number[]>([]);

  const put = useCallback((next: Frame) => {
    now.current = next;
    setFrame(next);
  }, []);

  const clear = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  const later = useCallback((ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  }, []);

  /** Credits on at the limit: they spend a little at a time while the work carries on. */
  const spend = useCallback(() => {
    SPEND.forEach((spent, index) =>
      later(STEP * (index + 1), () => {
        if (now.current.credits && now.current.used >= 1 && spent > now.current.spent) put({ ...now.current, spent });
      }),
    );
  }, [later, put]);

  const setCredits = useCallback(
    (on: boolean) => {
      put({ ...now.current, credits: on });
      if (on && now.current.used >= 1) spend();
    },
    [put, spend],
  );

  useEffect(() => {
    clear();
    put(first);
    if (state) return clear;
    if (first === START) {
      WEEK.forEach((step, index) => later(STEP * (index + 1), () => put({ ...now.current, ...step })));
      if (auto === 'credits') later(STEP * WEEK.length + CREDITS_AT, () => setCredits(true));
    } else if (auto === 'credits' && first.used >= 1 && !first.credits) later(CREDITS_AT, () => setCredits(true));
    return clear;
  }, [first, state, nonce, auto, clear, later, put, setCredits]);

  return (
    <UsageLimits
      key={shot}
      title="Collider AI"
      detail="Pro plan"
      used={frame.used}
      day={frame.day}
      resets="Wednesday 2:00 AM"
      shares={[
        { name: 'Agents', used: frame.used * AGENTS },
        { name: 'Chats', used: frame.used * (1 - AGENTS) },
      ]}
      capped={{ name: 'Deep mode', share: 0.5, used: frame.deep }}
      credits={{ on: frame.credits, spent: frame.spent, cap: CAP }}
      onCredits={setCredits}
      still={Boolean(state) && frozen}
    />
  );
}
