'use client';

import { ArrowRight, Copy, Plus, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';

import {
  Button,
  buttonLook,
  Checkbox,
  Chip,
  Field,
  Menu,
  Option,
  OptionGroup,
  Pill,
  Segmented,
  Switch,
} from '@/parts/kit/ui';
import { PartCard } from '@/site/part-card';
import { figure } from './account';
import { DotBoard, DotMachine, DotPicture, DotWait, DotWave, voiceOf, type Scene } from './dots';
import { Mark, VoltSkin } from './skin';
import { MACHINES } from './store';
import './volt.css';

const PARTS_SHOWN = [
  'tool-permissions',
  'approval-inbox',
  'autonomy-dial',
  'voice-session',
  'spend-limit',
  'plan-that-ticks-off',
];

const COLOURS = [
  { name: 'Page', value: '#09090a', token: '--kit-page' },
  { name: 'Card', value: '#18181a', token: '--kit-surface' },
  { name: 'Key', value: '#2a2a2d', token: '--kit-key' },
  { name: 'Words', value: '#f6f6f4', token: '--kit-text' },
  { name: 'Lime', value: '#cdf52f', token: '--kit-main' },
  { name: 'Lime lip', value: '#75900f', token: '--vt-lip-main' },
  { name: 'Waiting', value: '#ffb84d', token: '--kit-amber' },
  { name: 'Failed', value: '#ff8276', token: '--kit-red' },
] as const;

const SCENES: readonly { value: Scene; label: string }[] = [
  { value: 'cup', label: 'Cup' },
  { value: 'street', label: 'Street' },
  { value: 'sea', label: 'Sea' },
];

function Tile({
  name,
  line,
  className,
  children,
}: {
  name: string;
  line: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`vt-card vt-bit ${className ?? ''}`} aria-label={name}>
      <div className="vt-bit-stage">{children}</div>
      <h3>{name}</h3>
      <p>{line}</p>
    </section>
  );
}

/** Volt taken apart: what its keys, its dots and its colours are, and Collider's own parts wearing it. */
export function VoltPieces() {
  const [made, setMade] = useState(46);
  const [scene, setScene] = useState<Scene>('cup');
  const [left, setLeft] = useState(1240);
  const [heard, setHeard] = useState(0.4);
  const [awake, setAwake] = useState(true);
  const [mode, setMode] = useState<'ask' | 'go'>('ask');
  const [pick, setPick] = useState('2');
  const [busy, setBusy] = useState(false);
  const [chip, setChip] = useState(true);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setBusy(false), 2200);
    return () => clearTimeout(timer);
  }, [busy]);
  // The page scrolls, so the wave plays round and round by itself, slowly.
  useEffect(() => {
    const timer = setInterval(() => setHeard((was) => (was >= 1 ? 0 : was + 0.012)), 100);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="vt-board-page">
      <VoltSkin />
      <header className="vt-board-top">
        <Link href="/" className="vt-brand" prefetch={false}>
          <span className="vt-brand-tile">
            <Mark size={16} />
          </span>
          Collider
        </Link>
        <Link href="/volt/" {...buttonLook({ variant: 'primary' })}>
          Open the app
          <ArrowRight aria-hidden />
        </Link>
      </header>
      <main id="main">
        <div className="vt-board-hero">
          <h1>Volt</h1>
          <p>
            The same Collider in a charged skin. Its calm, its plain words and its habit of asking first are kept. Keys
            now stand on a lip, and everything alive is drawn in dots.
          </p>
        </div>

        <h2>Dots</h2>
        <div className="vt-bits">
          <Tile
            className="vt-bit-wide"
            name="Picture"
            line="A picture half made is half its dots. Pull it back and forth, or change what it shows."
          >
            <DotPicture scene={scene} made={made / 100} across={84} live className="vt-bit-picture" />
            <div className="vt-bit-row">
              <Segmented label="What it shows" value={scene} onChange={setScene} options={SCENES} />
              <input
                className="vt-range"
                type="range"
                min={0}
                max={100}
                value={made}
                aria-label="How much is made"
                style={{ '--vt-at': `${made}%` } as React.CSSProperties}
                onChange={(event) => setMade(Number(event.target.value))}
              />
              <output>{made}%</output>
            </div>
          </Tile>
          <Tile
            name="Balance"
            line="The figure on lamps, and a last row lit as far as it goes. Low, the row turns amber."
          >
            <div className="vt-credits">
              <DotBoard value={left} share={left / 2000} low={left < 240} />
            </div>
            <div className="vt-bit-row">
              <Button onClick={() => setLeft(Math.max(0, left - 380))} disabled={left === 0}>
                Spend {figure(Math.min(380, left) || 380)}
              </Button>
              <Button onClick={() => setLeft(Math.min(2000, left + 500))} disabled={left === 2000}>
                <Plus aria-hidden />
                500
              </Button>
            </div>
          </Tile>
          <Tile name="Voice" line="What has been heard is lit. Live, it moves with the speaker.">
            <div className="vt-bit-waves">
              <DotWave levels={voiceOf(3)} heard={heard} />
              <DotWave levels={[]} live />
            </div>
          </Tile>
          <Tile
            className="vt-bit-pair"
            name="Machine"
            line="Asleep it is bare metal. Awake, its cores light and the signal runs out to the pins."
          >
            <div className="vt-bit-machine">
              <DotMachine look={MACHINES[1]!.look} awake={awake} />
              <DotMachine look={MACHINES[3]!.look} awake={awake} />
            </div>
            <Switch label={awake ? 'Awake' : 'Asleep'} checked={awake} onCheckedChange={setAwake} />
          </Tile>
          <Tile name="Wait" line="Nine dots taking turns, wherever something works on its own.">
            <div className="vt-bit-wait">
              <DotWait />
            </div>
          </Tile>
        </div>

        <h2>Keys</h2>
        <div className="vt-bits vt-bits-keys">
          <Tile
            name="Keys"
            line="A press sends the key down into its lip. One lime key to a view, for the main action."
          >
            <div className="vt-bit-keys">
              <Button variant="primary" size="large" busy={busy} onClick={() => setBusy(true)}>
                Start for 24
              </Button>
              <Button size="large">
                <RotateCcw aria-hidden />
                Redo
              </Button>
              <Button variant="danger" size="large">
                Delete all
              </Button>
              <Button variant="tertiary" size="large">
                Not now
              </Button>
              <Button size="small">Connect</Button>
              <Button disabled>Off</Button>
              <Menu
                label="More"
                items={[
                  { id: 'copy', label: 'Copy link', icon: <Copy /> },
                  { id: 'again', label: 'Make another', icon: <RotateCcw /> },
                ]}
              />
            </div>
          </Tile>
          <Tile name="Choices" line="Picked, a tile sinks into the card. Lime stays with what is running.">
            <div className="vt-bit-choices">
              <OptionGroup label="How many" value={pick} onValueChange={setPick} className="vt-packs">
                {['1', '2', '4'].map((n) => (
                  <Option key={n} value={n}>
                    {n} {n === '1' ? 'take' : 'takes'}
                  </Option>
                ))}
              </OptionGroup>
              <Segmented
                label="Before it spends"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'ask', label: 'Ask first' },
                  { value: 'go', label: 'Go ahead' },
                ]}
              />
              <div className="vt-bit-row">
                <Chip picked={chip} onClick={() => setChip(!chip)}>
                  Warm light
                </Chip>
                <Pill tone="done">Ready</Pill>
                <Pill tone="waiting">Waiting for you</Pill>
                <Pill tone="failed">Stopped</Pill>
              </div>
            </div>
          </Tile>
          <Tile name="Fields" line="Sunk wells, so what you press stands up and what you fill in goes down.">
            <div className="vt-bit-choices">
              <Field label="Name" defaultValue="Autumn blend" />
              <Checkbox label="Use the brand kit" defaultChecked />
              <Switch label="Tell me when it is ready" defaultChecked />
            </div>
          </Tile>
        </div>

        <h2>Colours</h2>
        <ul className="vt-colours">
          {COLOURS.map((colour) => (
            <li key={colour.token}>
              <span style={{ background: colour.value }} />
              <b>{colour.name}</b>
              <code>{colour.value}</code>
              <code>{colour.token}</code>
            </li>
          ))}
        </ul>

        <h2>Collider’s parts in Volt</h2>
        <p className="vt-board-line">
          Nothing in them was redrawn. They read the same tokens, so all 76 change with one attribute.
        </p>
        <div className="vt-parts">
          {PARTS_SHOWN.map((slug) => (
            <PartCard key={slug} slug={slug} showShelf={false} />
          ))}
        </div>
      </main>
    </div>
  );
}
