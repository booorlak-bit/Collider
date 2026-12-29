'use client';

import { Check, Pause, Play, RotateCcw, Send, Square } from 'lucide-react';
import { useEffect, useState, type Dispatch } from 'react';

import { Button, Checkbox, Pill, RollingNumber } from '@/parts/kit/ui';
import { figure } from './account';
import { Composer } from './composer';
import { DotPicture, DotWait } from './dots';
import { COST, priceOf, type Action, type Job, type State } from './store';

const many = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
const SECONDS_EACH = 3.75;

/** One request from its words to what came of it: a plan to agree to, the making of it, and the finished piece. */
export function Run({
  state,
  send,
  onConnect,
  onTopUp,
}: {
  state: State;
  send: Dispatch<Action>;
  onConnect: (id: string) => void;
  onTopUp: () => void;
}) {
  const [words, setWords] = useState('');
  const job = state.jobs.find((item) => item.id === state.chat);
  if (!job) return null;
  return (
    <div className="vt-chat">
      <div className="vt-chat-scroll">
        <div className="vt-thread" key={job.id}>
          <h1 className="kit-sr">{job.title}</h1>
          <p className="vt-said">{job.ask}</p>
          {job.phase === 'reading' && (
            <p className="vt-line" role="status">
              <DotWait />
              Reading your brand kit and last month’s posts
            </p>
          )}
          {job.phase === 'plan' && <Plan job={job} state={state} send={send} onTopUp={onTopUp} setWords={setWords} />}
          {(job.phase === 'running' || job.phase === 'done' || job.phase === 'stopped') && (
            <Making job={job} state={state} send={send} onConnect={onConnect} onTopUp={onTopUp} />
          )}
        </div>
      </div>
      <Composer words={words} onWords={setWords} onSend={(ask) => (setWords(''), send({ type: 'send', ...ask }))} />
    </div>
  );
}

function Plan({
  job,
  state,
  send,
  onTopUp,
  setWords,
}: {
  job: Job;
  state: State;
  send: Dispatch<Action>;
  onTopUp: () => void;
  setWords: (words: string) => void;
}) {
  const price = priceOf(job);
  const short = price > state.credits;
  const count = job.shots.filter((shot) => shot.on).length;
  return (
    <section className="vt-card vt-plan" aria-label="Plan">
      <header>
        <h2>{job.title}</h2>
        <Pill tone="waiting">Waiting for you</Pill>
      </header>
      <ul className="vt-plan-shots">
        {job.shots.map((shot) => (
          <li key={shot.id} data-off={!shot.on || undefined}>
            <Checkbox
              label={shot.name}
              checked={shot.on}
              onCheckedChange={() => send({ type: 'pick', job: job.id, shot: shot.id })}
            />
            <span>{COST[job.look]}</span>
          </li>
        ))}
      </ul>
      <dl className="vt-sum">
        <div>
          <dt>
            {many(count, job.unit)}, {job.look}
          </dt>
          <dd>
            <RollingNumber value={figure(price)} /> credits
          </dd>
        </div>
        <div>
          <dt>Left after</dt>
          <dd data-short={short || undefined}>
            {short ? `${figure(price - state.credits)} short` : <RollingNumber value={figure(state.credits - price)} />}
          </dd>
        </div>
      </dl>
      <footer>
        <Button
          variant="tertiary"
          onClick={() => {
            setWords(job.ask);
            send({ type: 'drop', job: job.id });
          }}
        >
          Not this
        </Button>
        {short ? (
          <Button variant="primary" onClick={onTopUp}>
            Top up to start
          </Button>
        ) : (
          <Button variant="primary" disabled={!count} onClick={() => send({ type: 'start', job: job.id })}>
            {count ? `Start for ${figure(price)}` : `Pick a ${job.unit}`}
          </Button>
        )}
      </footer>
    </section>
  );
}

function Making({
  job,
  state,
  send,
  onConnect,
  onTopUp,
}: {
  job: Job;
  state: State;
  send: Dispatch<Action>;
  onConnect: (id: string) => void;
  onTopUp: () => void;
}) {
  const shots = job.shots.filter((shot) => shot.on);
  const current = shots.findIndex((shot) => shot.made < 1);
  const ready = shots.filter((shot) => shot.made >= 1);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sent, setSent] = useState(false);
  const running = job.phase === 'running';
  // While it works the big picture follows the shot in hand; after that the person leads.
  const shown = running && current >= 0 ? current : Math.min(at, shots.length - 1);
  const shot = shots[shown]!;
  const film = job.unit === 'shot';
  const linked = state.connected.includes('ads');

  useEffect(() => {
    if (!running) return;
    setPlaying(false);
    setSent(false);
  }, [running]);
  useEffect(() => {
    if (job.phase === 'done') setAt(0);
  }, [job.phase]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (at >= shots.length - 1) {
        setPlaying(false);
        setAt(0);
      } else setAt(at + 1);
    }, 2200);
    return () => clearTimeout(timer);
  }, [playing, at, shots.length]);

  const redo = () => {
    if (state.credits < COST[job.look]) return onTopUp();
    send({ type: 'redo', job: job.id, shot: shot.id });
  };

  return (
    <section className="vt-card vt-making" aria-label={job.title}>
      <div className="vt-screen">
        <DotPicture
          scene={shot.scene}
          made={shot.made}
          across={92}
          live={playing || (job.phase === 'done' && !film)}
          label={shot.made >= 1 ? shot.name : undefined}
        />
        {film && job.phase === 'done' && (
          <button type="button" className="vt-play" onClick={() => setPlaying(!playing)} data-on={playing || undefined}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            <span className="kit-sr">{playing ? 'Pause' : 'Play'}</span>
          </button>
        )}
      </div>

      <div
        className="vt-frames"
        role="group"
        aria-label={`Every ${job.unit}`}
        style={{ '--vt-count': shots.length } as React.CSSProperties}
      >
        {shots.map((item, i) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={i === shown}
            disabled={running || item.made < 1}
            onClick={() => {
              setPlaying(false);
              setAt(i);
            }}
          >
            <span className="vt-frame">
              <DotPicture scene={item.scene} made={item.made} across={30} />
              {playing && i === at && <i className="vt-frame-run" />}
            </span>
            <span className="vt-frame-name">{item.name}</span>
          </button>
        ))}
      </div>

      <footer className="vt-making-foot">
        <p role="status">
          {running && (
            <>
              <b>
                {many(shown + 1, job.unit).replace(
                  /^(\d+) (\w+?)s?$/,
                  (_, n, u) => `${u[0].toUpperCase()}${u.slice(1)} ${n}`,
                )}{' '}
                of {shots.length}
              </b>
              <span>
                <RollingNumber value={figure(job.spent)} /> credits so far
              </span>
            </>
          )}
          {job.phase === 'done' && (
            <>
              <b>
                {film
                  ? `${many(shots.length, job.unit)}, ${Math.round(shots.length * SECONDS_EACH)} seconds`
                  : many(shots.length, job.unit)}
              </b>
              <span>{figure(job.spent)} credits. Nothing has been posted.</span>
            </>
          )}
          {job.phase === 'stopped' && (
            <>
              <b>
                Stopped with {ready.length} of {shots.length} ready
              </b>
              <span>You paid {figure(job.spent)}. The one in hand was free.</span>
            </>
          )}
        </p>
        <div>
          {running && (
            <Button onClick={() => send({ type: 'stop', job: job.id })}>
              <Square aria-hidden />
              Stop
            </Button>
          )}
          {job.phase === 'stopped' && (
            <Button
              variant="primary"
              onClick={() => (priceOf(job) > state.credits ? onTopUp() : send({ type: 'start', job: job.id }))}
            >
              Carry on for {figure(priceOf(job))}
            </Button>
          )}
          {job.phase === 'done' && (
            <>
              <Button onClick={redo}>
                <RotateCcw aria-hidden />
                Redo this {job.unit} · {COST[job.look]}
              </Button>
              <Button variant="primary" disabled={sent} onClick={() => (linked ? setSent(true) : onConnect('ads'))}>
                {sent ? <Check aria-hidden /> : <Send aria-hidden />}
                {sent ? 'In your drafts' : linked ? 'Send to Ad manager' : 'Connect Ad manager'}
              </Button>
            </>
          )}
        </div>
      </footer>
    </section>
  );
}
