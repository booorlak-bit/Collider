'use client';

import { Heart, Minus, MoreHorizontal, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type Dispatch } from 'react';

import { Button, IconButton, Menu, Option, OptionGroup, Segmented, Tabs, TabPanel, toast } from '@/parts/kit/ui';
import { figure } from './account';
import { DotPicture, DotWave, voiceOf, type Scene } from './dots';
import { TAKE_COST, type Action, type State, type Take } from './store';

const VOICES: readonly { id: string; line: string; scene: Scene }[] = [
  { id: 'June', line: 'Warm, unhurried', scene: 'voice' },
  { id: 'Omar', line: 'Low, dry', scene: 'orb' },
  { id: 'Priya', line: 'Bright, quick', scene: 'sea' },
];
const coverOf = (voice: string): Scene => VOICES.find((item) => item.id === voice)?.scene ?? 'beans';
const MAX = 240;
const clock = (seconds: number) => `0:${String(Math.round(seconds)).padStart(2, '0')}`;

export function Studio({ state, send, onTopUp }: { state: State; send: Dispatch<Action>; onTopUp: () => void }) {
  const [kind, setKind] = useState<Take['kind']>('speech');
  const [script, setScript] = useState('');
  const [sound, setSound] = useState('');
  const [voice, setVoice] = useState('June');
  const [count, setCount] = useState(2);
  const [show, setShow] = useState<'all' | 'liked'>('all');
  const [playing, setPlaying] = useState<{ id: string; at: number } | null>(null);
  const words = kind === 'speech' ? script : sound;
  const setWords = kind === 'speech' ? setScript : setSound;
  const price = count * TAKE_COST;
  const short = price > state.credits;
  const ready = words.trim().length > 0 && words.length <= MAX;
  const list = state.takes.filter((take) => show === 'all' || take.liked);

  // The one take that plays. The demo has no sound: only the lit dots move.
  const now = state.takes.find((take) => take.id === playing?.id);
  const length = now?.seconds ?? 0;
  const active = playing !== null && !!now;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () => setPlaying((was) => (was ? (was.at + 0.1 >= length ? null : { ...was, at: was.at + 0.1 }) : was)),
      100,
    );
    return () => clearInterval(timer);
  }, [active, length]);

  return (
    <div className="vt-studio">
      <form
        className="vt-card vt-desk"
        onSubmit={(event) => {
          event.preventDefault();
          if (short) return onTopUp();
          if (!ready) return;
          send({ type: 'speak', words: words.trim(), voice: kind === 'speech' ? voice : 'Sound', kind, count });
          setShow('all');
        }}
      >
        <h1 className="kit-sr">Voice studio</h1>
        <Tabs
          id="vt-desk"
          label="What to make"
          value={kind}
          onChange={setKind}
          items={[
            { value: 'speech', label: 'Speech' },
            { value: 'sound', label: 'Sound' },
          ]}
        />
        <TabPanel id="vt-desk" value={kind} className="vt-desk-body">
          <label className="vt-area">
            <span>{kind === 'speech' ? 'Script' : 'What is heard'}</span>
            <textarea
              value={words}
              onChange={(event) => setWords(event.target.value)}
              placeholder={
                kind === 'speech'
                  ? 'Write exactly what the voice reads out. Put (a direction) in brackets.'
                  : 'Milk being steamed, close, then a cup set down on wood'
              }
            />
            <span className="vt-count" data-over={words.length > MAX || undefined}>
              {words.length > MAX ? `${words.length - MAX} too many` : `${words.length} of ${MAX}`}
            </span>
          </label>
          {kind === 'speech' && (
            <OptionGroup label="Voice" value={voice} onValueChange={setVoice} className="vt-voices">
              {VOICES.map((item) => (
                <Option key={item.id} value={item.id}>
                  <span className="vt-voice">
                    <DotPicture scene={item.scene} across={13} live={voice === item.id} />
                    <b>{item.id}</b>
                    <span>{item.line}</span>
                  </span>
                </Option>
              ))}
            </OptionGroup>
          )}
        </TabPanel>
        <div className="vt-stepper">
          <span id="vt-takes">Takes</span>
          <div role="group" aria-labelledby="vt-takes">
            <button
              type="button"
              aria-label="One take fewer"
              disabled={count === 1}
              onClick={() => setCount(count - 1)}
            >
              <Minus aria-hidden />
            </button>
            <output>{count}</output>
            <button type="button" aria-label="One take more" disabled={count === 4} onClick={() => setCount(count + 1)}>
              <Plus aria-hidden />
            </button>
          </div>
        </div>
        <Button type="submit" variant="primary" size="large" wide disabled={!ready && !short}>
          {short ? 'Top up to record' : `Record ${count === 1 ? 'one take' : `${count} takes`} · ${figure(price)}`}
        </Button>
      </form>

      <section className="vt-takes" aria-label="Takes">
        <header className="vt-head">
          <h2>Takes</h2>
          <Segmented
            label="Which takes"
            value={show}
            onChange={setShow}
            options={[
              { value: 'all', label: 'All' },
              { value: 'liked', label: 'Liked' },
            ]}
          />
        </header>
        {list.length === 0 && (
          <div className="vt-none">
            <DotWave levels={voiceOf(5).map((level) => level * 0.25)} />
            <b>{show === 'liked' ? 'No liked takes yet' : 'No takes yet'}</b>
            <span>
              {show === 'liked' ? 'Press the heart on one and it stays here.' : 'Write a line and record it.'}
            </span>
          </div>
        )}
        <ul>
          {list.map((take) => (
            <TakeRow
              key={take.id}
              take={take}
              at={playing?.id === take.id ? playing.at : null}
              onPlay={() => setPlaying(playing?.id === take.id ? null : { id: take.id, at: 0 })}
              onLike={() => send({ type: 'like', take: take.id })}
              onAgain={() => {
                setKind(take.kind);
                if (take.kind === 'speech') {
                  setScript(take.words);
                  setVoice(take.voice);
                } else setSound(take.words);
              }}
              onRemove={() => {
                const at = state.takes.indexOf(take);
                send({ type: 'remove', take: take.id });
                toast('Take deleted', {
                  action: { label: 'Undo', onPress: () => send({ type: 'restore', take, at }) },
                });
              }}
            />
          ))}
        </ul>
      </section>
    </div>
  );
}

function TakeRow({
  take,
  at,
  onPlay,
  onLike,
  onAgain,
  onRemove,
}: {
  take: Take;
  at: number | null;
  onPlay: () => void;
  onLike: () => void;
  onAgain: () => void;
  onRemove: () => void;
}) {
  const making = take.made < 1;
  const on = at !== null;
  return (
    <li className="vt-take" data-making={making || undefined} data-on={on || undefined}>
      <button
        type="button"
        className="vt-cover"
        disabled={making}
        onClick={onPlay}
        aria-label={on ? `Stop ${take.words}` : `Play ${take.words}`}
      >
        <DotPicture scene={coverOf(take.voice)} made={making ? take.made : 1} across={13} />
        {!making && (on ? <Pause aria-hidden /> : <Play aria-hidden />)}
      </button>
      <span className="vt-take-words">
        <b>{take.words}</b>
        <span role={making ? 'status' : undefined}>
          {take.voice} ·{' '}
          {making
            ? take.made > 0
              ? 'Recording'
              : 'Waiting its turn'
            : on
              ? `${clock(at)} of ${clock(take.seconds)}`
              : clock(take.seconds)}
        </span>
      </span>
      <DotWave levels={voiceOf(take.key)} made={take.made} heard={on ? at / take.seconds : 0} />
      <span className="vt-take-keys">
        <IconButton
          label={take.liked ? 'Unlike' : 'Like'}
          aria-pressed={take.liked}
          disabled={making}
          onClick={onLike}
          className="vt-like"
        >
          <Heart aria-hidden />
        </IconButton>
        <Menu
          label="More"
          icon={<MoreHorizontal aria-hidden />}
          align="end"
          items={[
            { id: 'again', label: 'Use this script again', onSelect: onAgain },
            { id: 'line', line: true },
            { id: 'delete', label: 'Delete', icon: <Trash2 />, tone: 'danger', disabled: making, onSelect: onRemove },
          ]}
        />
      </span>
    </li>
  );
}
