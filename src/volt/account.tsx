'use client';

import { ArrowLeft, ChevronRight, Check, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useState, type Dispatch } from 'react';

import { Button, Field, Option, OptionGroup, RollingNumber, Switch } from '@/parts/kit/ui';
import { DotBoard, DotPicture } from './dots';
import type { Action, State } from './store';

const PACKS = [
  { amount: 500, price: '$5' },
  { amount: 1000, price: '$9' },
  { amount: 2500, price: '$20' },
] as const;

export const figure = (n: number) => n.toLocaleString('en-US');

/** The person's picture, in a ring that is as full as the balance. */
export function Avatar({ share, size = 30 }: { share: number; size?: number }) {
  return (
    <span className="vt-avatar" style={{ '--vt-share': share, width: size, height: size } as React.CSSProperties}>
      <DotPicture scene="orb" across={11} />
    </span>
  );
}

/** The balance: what is left, where it went, and the way to add to it, all in the one box. */
export function CreditBox({
  state,
  send,
  start = 'left',
}: {
  state: State;
  send: Dispatch<Action>;
  start?: 'left' | 'topup';
}) {
  const [face, setFace] = useState<'left' | 'history' | 'topup'>(start);
  const [pack, setPack] = useState('1000');
  const share = state.credits / state.full;
  const low = share < 0.12;
  const picked = PACKS.find((item) => String(item.amount) === pack)!;
  return (
    <section className="vt-credits" aria-label="Credits">
      <div className="vt-credits-top">
        {face === 'left' ? (
          <span>
            Credits left · <RollingNumber value={`${Math.round(share * 100)}%`} />
          </span>
        ) : (
          <button type="button" className="vt-quiet" onClick={() => setFace('left')}>
            <ArrowLeft aria-hidden />
            {face === 'history' ? 'Where they went' : 'Top up'}
          </button>
        )}
        {face === 'left' && (
          <button type="button" className="vt-quiet" onClick={() => setFace('history')}>
            History
            <ChevronRight aria-hidden />
          </button>
        )}
      </div>

      {face !== 'history' && <DotBoard value={state.credits} share={share} low={low} />}
      {face === 'left' && (
        <>
          {low && <p className="vt-credits-low">Enough for a few drafts. A run that costs more will stop and ask.</p>}
          <Button variant="primary" wide onClick={() => setFace('topup')}>
            Top up credits
          </Button>
        </>
      )}
      {face === 'topup' && (
        <>
          <OptionGroup label="How many credits" value={pack} onValueChange={setPack} className="vt-packs">
            {PACKS.map((item) => (
              <Option key={item.amount} value={String(item.amount)}>
                <span className="vt-pack">
                  <b>{figure(item.amount)}</b>
                  <span>{item.price}</span>
                </span>
              </Option>
            ))}
          </OptionGroup>
          <Button
            variant="primary"
            wide
            onClick={() => {
              send({ type: 'topup', amount: picked.amount });
              setFace('left');
            }}
          >
            Add {figure(picked.amount)} for {picked.price}
          </Button>
        </>
      )}
      {face === 'history' && (
        <ul className="vt-log">
          {state.log.slice(0, 7).map((entry) => (
            <li key={entry.id}>
              <span>{entry.what}</span>
              <span data-in={entry.amount > 0 || undefined}>
                {entry.amount > 0 ? '+' : '−'}
                {figure(Math.abs(entry.amount))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AccountPanel({
  state,
  send,
  start,
}: {
  state: State;
  send: Dispatch<Action>;
  start?: 'left' | 'topup';
}) {
  const [asking, setAsking] = useState(false);
  const [name, setName] = useState('');
  const [tries, setTries] = useState(0);
  const [sent, setSent] = useState<string | null>(null);
  const good = /^\S+@\S+\.\S+$/.test(name.trim());
  return (
    <div className="vt-account">
      <div className="vt-account-who">
        <Avatar share={state.credits / state.full} size={42} />
        <div>
          <b>Sam Lee</b>
          <span>
            Studio plan · {state.people.length + 1} {state.people.length ? 'people' : 'person'}
          </span>
        </div>
      </div>

      {asking ? (
        <form
          className="vt-invite"
          onSubmit={(event) => {
            event.preventDefault();
            if (!good) return setTries(tries + 1);
            send({ type: 'invite', name: name.trim() });
            setSent(name.trim());
            setName('');
            setAsking(false);
            setTries(0);
          }}
        >
          <Field
            autoFocus
            aria-label="Work email"
            placeholder="dana@morrow.coffee"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={tries > 0 && !good ? 'That is not a whole email address yet.' : undefined}
            shake={tries}
          />
          <Button type="submit">Invite</Button>
        </form>
      ) : (
        <Button wide onClick={() => setAsking(true)}>
          {sent ? <Check aria-hidden /> : <UserPlus aria-hidden />}
          {sent ? `Invited ${sent}` : 'Invite people'}
        </Button>
      )}

      <CreditBox state={state} send={send} start={start} />

      <div className="vt-account-rows">
        <Switch
          placement="end"
          label="Tell me when a run is ready"
          checked={!state.muted}
          onCheckedChange={(on) => send({ type: 'set', muted: !on })}
        />
        <Switch
          placement="end"
          label="Hold the dots still"
          checked={state.calm}
          onCheckedChange={(on) => send({ type: 'set', calm: on })}
        />
      </div>
      <div className="vt-account-links">
        <Link href="/volt/pieces/" prefetch={false}>
          Pieces of Volt
          <ChevronRight aria-hidden />
        </Link>
        <Link href="/design-system/" prefetch={false}>
          Collider design system
          <ChevronRight aria-hidden />
        </Link>
      </div>
    </div>
  );
}
