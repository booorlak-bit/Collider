'use client';

import {
  ArrowUp,
  CalendarDays,
  Check,
  Clapperboard,
  Files,
  Mail,
  Megaphone,
  MessageCircle,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Table2,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useState, type CSSProperties, type Dispatch, type ReactNode } from 'react';

import { Button, Dialog, Field, Menu, Segmented } from '@/parts/kit/ui';
import { DotPicture } from './dots';
import type { Action, State } from './store';

type Kind = 'channels' | 'team' | 'files' | 'shop';
export interface Tool {
  id: string;
  name: string;
  line: string;
  kind: Kind;
  icon: LucideIcon;
  /** The tile's two colours, top then bottom. */
  paint: readonly [string, string];
  reads: string;
  does: string;
  asks: string;
}

export const TOOLS: readonly Tool[] = [
  {
    id: 'ads',
    name: 'Ad manager',
    line: 'Puts finished films in your drafts and reads how they did',
    kind: 'channels',
    icon: Megaphone,
    paint: ['#5b9bff', '#2458e6'],
    reads: 'Campaigns, spend and results',
    does: 'Adds films and pictures to your drafts',
    asks: 'Publishing, and anything that spends money',
  },
  {
    id: 'messages',
    name: 'Messages',
    line: 'Start a run from your phone and get the picture back',
    kind: 'channels',
    icon: MessageCircle,
    paint: ['#3cc8dc', '#0b7c9c'],
    reads: 'What you write to Collider AI',
    does: 'Answers in the same chat',
    asks: 'Writing to anyone but you',
  },
  {
    id: 'clips',
    name: 'Short video',
    line: 'Posts upright films with their sound and captions',
    kind: 'channels',
    icon: Clapperboard,
    paint: ['#ff6fae', '#c02468'],
    reads: 'Your posts and their captions',
    does: 'Uploads films as private drafts',
    asks: 'Making a film public',
  },
  {
    id: 'team',
    name: 'Team chat',
    line: 'Sends drafts to a channel and waits for a yes',
    kind: 'team',
    icon: Users,
    paint: ['#a98bff', '#5f3bd1'],
    reads: 'Channels you add it to',
    does: 'Posts drafts and collects answers',
    asks: 'Joining a new channel',
  },
  {
    id: 'files',
    name: 'Files',
    line: 'Your brand kit, shoots and finished work',
    kind: 'files',
    icon: Files,
    paint: ['#ffcf5c', '#d98a08'],
    reads: 'The folders you pick',
    does: 'Saves finished work to one folder',
    asks: 'Changing or deleting a file',
  },
  {
    id: 'mail',
    name: 'Mail',
    line: 'Turns a newsletter brief into pictures and a draft',
    kind: 'channels',
    icon: Mail,
    paint: ['#ff8a70', '#d13a22'],
    reads: 'Threads you forward to it',
    does: 'Writes drafts',
    asks: 'Sending anything',
  },
  {
    id: 'calendar',
    name: 'Calendar',
    line: 'Knows the launch day and works back from it',
    kind: 'team',
    icon: CalendarDays,
    paint: ['#7fa8ff', '#3b5fd0'],
    reads: 'Event names and dates',
    does: 'Suggests posting times',
    asks: 'Adding an event',
  },
  {
    id: 'store',
    name: 'Online store',
    line: 'Takes product names, prices and photos as they are',
    kind: 'shop',
    icon: ShoppingBag,
    paint: ['#6fdc9a', '#17884c'],
    reads: 'Products, prices and photos',
    does: 'Prepares new product pictures',
    asks: 'Replacing a picture in the store',
  },
  {
    id: 'sheets',
    name: 'Sheets',
    line: 'One row in, one picture out',
    kind: 'files',
    icon: Table2,
    paint: ['#7edb8c', '#218a4a'],
    reads: 'The sheets you pick',
    does: 'Fills one column with links',
    asks: 'Changing any other column',
  },
  {
    id: 'till',
    name: 'Till',
    line: 'Sees what sells, so the next ad is about that',
    kind: 'shop',
    icon: Receipt,
    paint: ['#c9ccd3', '#777c88'],
    reads: 'Daily totals by product',
    does: 'Nothing in the till itself',
    asks: 'It never writes, so it never asks',
  },
];
const byId = (id: string) => TOOLS.find((tool) => tool.id === id)!;

export function ToolTile({ id, big }: { id: string; big?: boolean }) {
  const tool = byId(id);
  const Icon = tool.icon;
  return (
    <span
      className="vt-tile"
      data-big={big || undefined}
      style={{ '--vt-a': tool.paint[0], '--vt-b': tool.paint[1] } as CSSProperties}
    >
      <Icon aria-hidden />
    </span>
  );
}

/** What it may read, what it does by itself, and what it always asks about, before anything is connected. */
export function ConnectDialog({
  id,
  state,
  send,
  onClose,
}: {
  id: string | null;
  state: State;
  send: Dispatch<Action>;
  onClose: () => void;
}) {
  const [kept, setKept] = useState(id);
  if (id && id !== kept) setKept(id);
  const [busy, setBusy] = useState(false);
  const tool = byId(kept ?? 'ads');
  const linked = state.connected.includes(tool.id);
  return (
    <Dialog
      open={id !== null}
      onOpenChange={(open) => !open && onClose()}
      busy={busy}
      title={linked ? `${tool.name} is connected` : `Connect ${tool.name}`}
      description={tool.line}
      icon={<ToolTile id={tool.id} big />}
      className="vt-connect"
      footer={
        linked ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="tertiary" disabled={busy} onClick={onClose}>
              Not now
            </Button>
            <Button
              variant="primary"
              busy={busy}
              busyLabel="Connecting"
              onClick={() => {
                setBusy(true);
                setTimeout(() => {
                  setBusy(false);
                  send({ type: 'link', id: tool.id });
                  onClose();
                }, 1300);
              }}
            >
              Connect
            </Button>
          </>
        )
      }
    >
      <dl className="vt-terms">
        <div>
          <dt>Reads</dt>
          <dd>{tool.reads}</dd>
        </div>
        <div>
          <dt>Does by itself</dt>
          <dd>{tool.does}</dd>
        </div>
        <div>
          <dt>Always asks first</dt>
          <dd>{tool.asks}</dd>
        </div>
      </dl>
    </Dialog>
  );
}

const ART: Record<string, ReactNode> = {
  ads: (
    <>
      <DotPicture
        className="vt-art-card"
        scene="street"
        across={22}
        style={{ '--r': '-13deg', '--x': '-62px', '--y': '14px' } as CSSProperties}
      />
      <DotPicture
        className="vt-art-card"
        scene="beans"
        across={22}
        style={{ '--r': '12deg', '--x': '62px', '--y': '12px' } as CSSProperties}
      />
      <DotPicture
        className="vt-art-card"
        scene="cup"
        across={26}
        style={{ '--r': '-3deg', '--x': '0px', '--y': '0px', '--s': 1.12 } as CSSProperties}
      />
      <span className="vt-art-tag" style={{ '--x': '-64px', '--y': '-64px', '--r': '-6deg' } as CSSProperties}>
        <i className="vt-art-lamp" />
        In drafts
      </span>
    </>
  ),
  messages: (
    <>
      <span
        className="vt-art-bubble"
        data-mine
        style={{ '--x': '34px', '--y': '-74px', '--r': '3deg' } as CSSProperties}
      >
        A wet street at opening time
      </span>
      <DotPicture
        className="vt-art-card vt-art-wide"
        scene="street"
        across={38}
        style={{ '--r': '2deg', '--x': '-14px', '--y': '-6px' } as CSSProperties}
      />
      <span className="vt-art-bubble" style={{ '--x': '-22px', '--y': '68px', '--r': '2deg' } as CSSProperties}>
        Now with rain
        <i className="vt-art-caret" />
      </span>
      <span className="vt-art-send" style={{ '--x': '78px', '--y': '70px', '--r': '0deg' } as CSSProperties}>
        <ArrowUp />
      </span>
    </>
  ),
  clips: (
    <>
      <DotPicture
        className="vt-art-card vt-art-tall"
        scene="sea"
        across={18}
        style={{ '--r': '-12deg', '--x': '-60px', '--y': '14px', '--s': 0.86 } as CSSProperties}
      />
      <DotPicture
        className="vt-art-card vt-art-tall"
        scene="orb"
        across={18}
        style={{ '--r': '12deg', '--x': '60px', '--y': '14px', '--s': 0.86 } as CSSProperties}
      />
      <DotPicture
        className="vt-art-card vt-art-tall"
        scene="beans"
        across={22}
        style={{ '--r': '3deg', '--x': '0px', '--y': '0px' } as CSSProperties}
      />
      <span className="vt-art-tag" style={{ '--x': '52px', '--y': '38px', '--r': '4deg' } as CSSProperties}>
        0:15
      </span>
    </>
  ),
  team: (
    <>
      <span className="vt-art-sheet" style={{ '--x': '-22px', '--y': '-18px', '--r': '-6deg' } as CSSProperties} />
      <span className="vt-art-sheet" data-front style={{ '--x': '6px', '--y': '6px', '--r': '-2deg' } as CSSProperties}>
        <b># launch</b>
        <span>Four shots for Monday. OK to use?</span>
        <DotPicture scene="card" across={40} />
      </span>
      <span className="vt-art-tag" style={{ '--x': '-52px', '--y': '74px', '--r': '-4deg' } as CSSProperties}>
        <Check />
        Dana said yes
      </span>
    </>
  ),
};
const FEATURED = ['ads', 'messages', 'clips', 'team'] as const;

const KINDS = [
  { value: 'all', label: 'All' },
  { value: 'channels', label: 'Channels' },
  { value: 'team', label: 'Team' },
  { value: 'files', label: 'Files' },
  { value: 'shop', label: 'Shop' },
] as const;

export function Connectors({
  state,
  send,
  onConnect,
}: {
  state: State;
  send: Dispatch<Action>;
  onConnect: (id: string) => void;
}) {
  const [mine, setMine] = useState<'explore' | 'mine'>('explore');
  const [kind, setKind] = useState<(typeof KINDS)[number]['value']>('all');
  const [find, setFind] = useState('');
  const words = find.trim().toLowerCase();
  const list = TOOLS.filter(
    (tool) =>
      (mine === 'explore' || state.connected.includes(tool.id)) &&
      (kind === 'all' || tool.kind === kind) &&
      (!words || `${tool.name} ${tool.line}`.toLowerCase().includes(words)),
  );
  return (
    <div className="vt-page">
      <header className="vt-head">
        <h1>Connectors</h1>
        <Segmented
          label="Which connectors"
          value={mine}
          onChange={setMine}
          options={[
            { value: 'explore', label: 'Explore' },
            { value: 'mine', label: `Mine · ${state.connected.length}` },
          ]}
        />
        <span className="vt-grow" />
        <div className="vt-find">
          <Field
            type="search"
            aria-label="Find a connector"
            placeholder="Find"
            prefix={<Search aria-hidden />}
            value={find}
            onChange={(event) => setFind(event.target.value)}
          />
        </div>
      </header>

      {mine === 'explore' && !words && kind === 'all' && (
        <div className="vt-feature">
          {FEATURED.map((id) => {
            const tool = byId(id);
            const on = state.connected.includes(id);
            return (
              <button
                key={id}
                type="button"
                className="vt-feature-card"
                style={{ '--vt-a': tool.paint[0], '--vt-b': tool.paint[1] } as CSSProperties}
                onClick={() => onConnect(id)}
              >
                <span className="vt-art" aria-hidden>
                  {ART[id]}
                </span>
                <span className="vt-feature-words">
                  <ToolTile id={id} big />
                  <b>
                    {tool.name}
                    {on && <Check aria-label="Connected" />}
                  </b>
                  <span>{tool.line}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="vt-kinds" role="group" aria-label="Kind">
        {KINDS.map((item) => (
          <button key={item.value} type="button" aria-pressed={kind === item.value} onClick={() => setKind(item.value)}>
            {item.label}
          </button>
        ))}
      </div>

      {list.length ? (
        <ul className="vt-tools">
          {list.map((tool) => {
            const on = state.connected.includes(tool.id);
            return (
              <li key={tool.id}>
                <ToolTile id={tool.id} big />
                <span className="vt-tool-words">
                  <b>{tool.name}</b>
                  <span>
                    {on ? `Asks first: ${tool.asks.charAt(0).toLowerCase()}${tool.asks.slice(1)}` : tool.line}
                  </span>
                </span>
                {on ? (
                  <Menu
                    label="Connected"
                    look={{ size: 'small', variant: 'tertiary' }}
                    align="end"
                    items={[
                      { id: 'see', label: 'What it may do', onSelect: () => onConnect(tool.id) },
                      { id: 'line', line: true },
                      {
                        id: 'off',
                        label: 'Disconnect',
                        tone: 'danger',
                        onSelect: () => send({ type: 'unlink', id: tool.id }),
                      },
                    ]}
                  />
                ) : (
                  <button
                    type="button"
                    className="vt-add"
                    aria-label={`Connect ${tool.name}`}
                    onClick={() => onConnect(tool.id)}
                  >
                    <Plus aria-hidden />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="vt-none">
          <DotPicture scene="sea" made={0.12} across={34} />
          <b>{words ? `Nothing called “${find.trim()}”` : 'Nothing connected here yet'}</b>
          <Button
            onClick={() => {
              setFind('');
              setKind('all');
              setMine('explore');
            }}
          >
            See them all
          </Button>
        </div>
      )}
    </div>
  );
}
