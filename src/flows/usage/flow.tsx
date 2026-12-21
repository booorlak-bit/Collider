'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  CircleAlert,
  CreditCard,
  Gauge,
  Pause,
  Play,
  Plug,
  RotateCcw,
  Settings,
  Shield,
  User,
  Zap,
  type LucideIcon,
} from 'lucide-react';

import { Button, Pill, Segmented as Choice } from '@/parts/kit/ui';
import { UsageLimits } from '@/parts/usage-limits/usage-limits';
import { Segmented } from '@/site/segmented';
import {
  AGENTS,
  CAP_PICK,
  CAPS,
  CARD,
  DAY_USE,
  DEEP_RATE,
  DEEP_SHARE,
  NAV,
  PLAN,
  PRODUCT,
  RESETS,
  SPEND,
  WEEKDAYS,
} from './story';

import './flow.css';

type Scene = 'week' | 'ahead' | 'reached' | 'credits';

const STEPS: { id: Scene; label: string }[] = [
  { id: 'week', label: 'On pace' },
  { id: 'ahead', label: 'Ahead of pace' },
  { id: 'reached', label: 'Limit reached' },
  { id: 'credits', label: 'Extra credits' },
];

const DAYS = 7;
/** How far the week moves on with each tick of the film. */
const TICK_DAY = 0.25;
const TICK_MS = 650;
/** A new state of things is read before the film goes on. */
const READ_MS = 2600;
const PICK_MS = 1100;
const SPEND_MS = 900;

interface World {
  day: number;
  credits: boolean;
  cap: number;
  spent: number;
  /** The card that sets the monthly cap, open over the week. */
  capOpen: boolean;
  capPick: number;
}

/** The share of the weekly limit used by a point in the week, from the days' own use. */
function usedAt(day: number) {
  const whole = Math.floor(day);
  const done = DAY_USE.slice(0, whole).reduce((sum, use) => sum + use, 0);
  return Math.min(1, done + (day - whole) * (DAY_USE[whole] ?? 0));
}

/** Where the story stands, from the numbers: never kept apart from them. */
function sceneOf(world: World): Scene {
  const used = usedAt(world.day);
  if (used >= 1) return world.credits ? 'credits' : 'reached';
  return used > world.day / DAYS ? 'ahead' : 'week';
}

const CALM: World = { day: 2, credits: false, cap: CAP_PICK, spent: 0, capOpen: false, capPick: CAP_PICK };

/** Where the film starts each step. */
const BASES: Record<Scene, World> = {
  week: CALM,
  ahead: { ...CALM, day: 4.25 },
  reached: { ...CALM, day: 6 },
  credits: { ...CALM, day: 6, credits: true },
};

/** One moment of each step, for a picture. */
const STILLS: Record<Scene, World> = {
  week: { ...CALM, day: 3 },
  ahead: { ...CALM, day: 4.75 },
  reached: { ...CALM, day: 6 },
  credits: { ...CALM, day: 6, credits: true, spent: 6.4 },
};

const TILE_STEP: Scene = 'ahead';
const PICK_UP_MS = 900;

const money = (amount: number) => (Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`);

interface Cue {
  key: string;
  wait: number;
  run: (world: World) => World | 'open';
}

/** What the film does next, as a person would, once the screen has had time to be read. */
function cueOf(world: World): Cue | null {
  const scene = sceneOf(world);
  if (world.capOpen) {
    if (world.capPick !== CAP_PICK)
      return { key: `pick-${world.capPick}`, wait: PICK_MS, run: (w) => ({ ...w, capPick: CAP_PICK }) };
    return {
      key: 'turn-on',
      wait: PICK_MS,
      run: (w) => ({ ...w, capOpen: false, credits: true, cap: w.capPick }),
    };
  }
  if (scene === 'credits') {
    const next = SPEND.find((spent) => spent > world.spent);
    if (next === undefined) return null;
    return {
      key: `spend-${next}`,
      wait: world.spent === 0 ? READ_MS / 2 : SPEND_MS,
      run: (w) => ({ ...w, spent: next }),
    };
  }
  if (scene === 'reached') return { key: 'credits-key', wait: READ_MS, run: () => 'open' };
  // The week goes on. The first tick in a new state waits while that state is read.
  const before = sceneOf({ ...world, day: world.day - TICK_DAY });
  return {
    key: `tick-${world.day}`,
    wait: before !== scene ? READ_MS : TICK_MS,
    run: (w) => ({ ...w, day: Math.min(6, w.day + TICK_DAY) }),
  };
}

const NAV_ICONS: Record<(typeof NAV)[number]['id'], LucideIcon> = {
  general: Settings,
  account: User,
  billing: CreditCard,
  usage: Gauge,
  connectors: Plug,
  privacy: Shield,
};

function Mark() {
  return (
    <span className="us-mark" aria-hidden>
      <Zap strokeWidth={2.2} />
    </span>
  );
}

/** The week by day: one bar a day against an even day's share, the days to come drawn empty. */
function Week({ day, still }: { day: number; still: boolean }) {
  const today = Math.min(Math.floor(day), DAYS - 1);
  const top = 0.3;
  const even = 1 / DAYS;
  return (
    <div className="us-card us-week" data-still={still}>
      <div className="us-card-head">
        <div className="us-card-title">This week</div>
        <div className="us-card-sub">Each day against an even share of the limit</div>
      </div>
      <div className="us-bars" style={{ '--us-even': even / top } as CSSProperties}>
        <span className="us-even" aria-hidden>
          <span>Even pace</span>
        </span>
        {WEEKDAYS.map((name, index) => {
          const use = index < today ? DAY_USE[index] : index === today ? (day - today) * (DAY_USE[index] ?? 0) : 0;
          const over = use > even + 0.001;
          return (
            <div key={name} className="us-day" data-today={index === today} data-future={index > today}>
              <div className="us-bar-room">
                <span
                  className="us-bar"
                  data-over={over}
                  style={{ '--us-h': Math.min((use ?? 0) / top, 1) } as CSSProperties}
                />
              </div>
              <span className="us-day-name" title={name}>
                {name.slice(0, 3)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Usage before the limit: a plan's settings page where the week's pace shows before the limit does, and extra credits
 * go on with a cap picked first. It takes the whole page as a small app of its own, built from the Usage limits part
 * and the kit, with a strip under it that runs the film. It plays by itself; a press inside the app hands it to the
 * person. `lead` and `aside` are the site's own ends of the top strip. With `tile` it draws only the app, as a picture
 * for a card: still on one step, and playing on from that step while `playing` is on.
 */
export function UsageFlow({
  lead,
  aside,
  tile = false,
  playing = false,
}: {
  lead?: ReactNode;
  aside?: ReactNode;
  tile?: boolean;
  playing?: boolean;
}) {
  const [run, setRun] = useState<{ step: Scene; nonce: number }>({ step: tile ? TILE_STEP : 'week', nonce: 0 });
  const [still, setStill] = useState(tile);
  // A page opens with the film paused: the visitor tries the app first and presses Play to watch. A card plays it.
  const [film, setFilm] = useState(tile);
  const [world, setWorld] = useState<World>(tile ? BASES[TILE_STEP] : CALM);
  const now = useRef(world);
  const frame = useRef<HTMLDivElement>(null);
  const pickedUp = useRef(false);

  const put = (next: World) => {
    now.current = next;
    setWorld(next);
  };
  const patch = (change: Partial<World>) => put({ ...now.current, ...change });

  const openCap = () => patch({ capOpen: true, capPick: now.current.credits ? now.current.cap : CAPS[0] });
  const setCredits = (on: boolean) => {
    if (on) openCap();
    else patch({ credits: false, capOpen: false });
  };
  const turnOn = () => patch({ capOpen: false, credits: true, cap: now.current.capPick });

  // ?step=<id> draws one step still, for a picture. Decided after mount, so the server and the first frame agree.
  useEffect(() => {
    if (tile) return;
    const step = new URLSearchParams(window.location.search).get('step');
    if (step && STEPS.some((item) => item.id === step)) {
      setStill(true);
      setRun({ step: step as Scene, nonce: 1 });
    }
  }, [tile]);

  // On a card: at rest it is a still of one step; under the pointer the film picks up from that still.
  useEffect(() => {
    if (!tile) return;
    setFilm(true);
    setStill(!playing);
    pickedUp.current = playing;
    if (!playing) setRun((last) => ({ step: TILE_STEP, nonce: last.nonce + 1 }));
  }, [tile, playing]);

  // The parts' own ways in were held while the card stood still; letting go of the still must not play them now.
  useLayoutEffect(() => {
    if (!tile || still) return;
    for (const motion of frame.current?.getAnimations({ subtree: true }) ?? []) {
      if (motion instanceof CSSAnimation && motion.effect?.getComputedTiming().iterations !== Infinity) motion.finish();
    }
  }, [tile, still]);

  useEffect(() => {
    const next = still && !tile ? STILLS[run.step] : BASES[run.step];
    now.current = next;
    setWorld(next);
  }, [run, still, tile]);

  // The film's next press, once the screen has had time to be read.
  const cue = film && !still ? cueOf(world) : null;
  const cueKey = cue?.key;
  const cueWait = cue?.wait ?? 0;
  const cueRun = useRef(cue?.run);
  cueRun.current = cue?.run;
  useEffect(() => {
    if (!cueKey) return;
    const timer = window.setTimeout(
      () => {
        pickedUp.current = false;
        const done = cueRun.current?.(now.current);
        if (done === 'open') {
          // The film presses the notice's own key, so the press looks like one.
          const key = frame.current?.querySelector<HTMLButtonElement>('.us-notice .us-go');
          if (key) key.click();
          else openCap();
        } else if (done) put(done);
      },
      pickedUp.current ? Math.min(cueWait, PICK_UP_MS) : cueWait,
    );
    return () => window.clearTimeout(timer);
    // openCap and put only write through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cueKey, cueWait]);

  // A real press inside the window hands the story to the person. What is already under way stays as it is.
  const takeOver = (event: PointerEvent | KeyboardEvent) => {
    if (event.nativeEvent.isTrusted && film) setFilm(false);
  };

  const jump = (step: Scene) => {
    put(BASES[step]);
    setStill(false);
    setRun({ step, nonce: run.nonce + 1 });
  };

  const scene = sceneOf(world);
  const used = usedAt(world.day);
  const rate = world.day > 0 ? used / world.day : 0;
  const outDay = Math.min(DAYS - 1, Math.floor(world.day + (1 - used) / Math.max(rate, 0.001)));

  const notice: { tone: 'amber' | 'quiet'; text: string; key: string; main: boolean; onKey: () => void } | null =
    scene === 'ahead'
      ? {
          tone: 'amber',
          text: world.credits
            ? `At this rate the weekly limit runs out ${WEEKDAYS[outDay]}. Extra credits carry on past it, up to ${money(world.cap)} a month.`
            : `You are ahead of pace. At this rate the weekly limit runs out ${WEEKDAYS[outDay]}, before it resets on Wednesday.`,
          key: world.credits ? 'Change cap' : 'Set up extra credits',
          main: false,
          onKey: openCap,
        }
      : scene === 'reached'
        ? {
            tone: 'amber',
            text: `Weekly limit reached. Agents and chats wait until it resets ${RESETS}.`,
            key: 'Turn on extra credits',
            main: true,
            onKey: openCap,
          }
        : scene === 'credits'
          ? {
              tone: 'quiet',
              text: `Running on extra credits: ${money(world.spent)} of your ${money(world.cap)} monthly cap. Back on the plan ${RESETS}.`,
              key: 'Change cap',
              main: false,
              onKey: openCap,
            }
          : null;

  const app = (
    <div
      ref={frame}
      className="us-window"
      data-still={still}
      data-tile={tile || undefined}
      onPointerDownCapture={takeOver}
      onKeyDownCapture={takeOver}
    >
      <div className="us-body">
        <aside className="us-side">
          <div className="us-head">
            <Mark />
            {PRODUCT}
            <span className="us-head-sub">Settings</span>
          </div>
          <nav className="us-nav" aria-label="Settings">
            {NAV.map((item) => {
              const Icon = NAV_ICONS[item.id];
              return (
                <span key={item.id} className="us-nav-item" aria-current={item.id === 'usage' ? 'page' : undefined}>
                  <Icon aria-hidden strokeWidth={2} />
                  {item.label}
                </span>
              );
            })}
          </nav>
        </aside>

        <section className="us-hand">
          <div className="us-top">
            <div>
              <h2 className="us-title">Usage</h2>
              <p className="us-sub">
                {PRODUCT} {PLAN}. The weekly limit resets every Wednesday at 2:00 AM.
              </p>
            </div>
            <Pill>{PLAN} plan</Pill>
          </div>

          <div className="us-notice-room" data-open={Boolean(notice)} inert={!notice}>
            <div className="us-notice-in">
              {notice && (
                <div key={`${scene}-${world.credits}`} className="us-notice" data-tone={notice.tone}>
                  <CircleAlert aria-hidden className="us-notice-icon" strokeWidth={2} />
                  <p className="us-notice-text">{notice.text}</p>
                  <Button
                    size="small"
                    variant={notice.main ? 'primary' : 'secondary'}
                    className="us-go"
                    onClick={notice.onKey}
                  >
                    {notice.key}
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="us-grid">
            <UsageLimits
              title="Plan usage"
              detail="Updated just now"
              used={used}
              day={world.day}
              resets={RESETS}
              shares={[
                { name: 'Agents', used: used * AGENTS },
                { name: 'Chats', used: used * (1 - AGENTS) },
              ]}
              capped={{ name: 'Deep mode', share: DEEP_SHARE, used: Math.min(1, used * DEEP_RATE) }}
              credits={{ on: world.credits, spent: world.spent, cap: world.cap }}
              onCredits={setCredits}
              still={still}
            />
            <div className="us-col">
              <Week day={world.day} still={still} />
              <div className="us-cap-room" data-open={world.capOpen} inert={!world.capOpen}>
                <div className="us-cap-in">
                  <div className="us-card us-cap">
                    <div className="us-card-head">
                      <div className="us-card-title">Extra credits</div>
                      <div className="us-card-sub">
                        Paid per use once a limit is reached. Never more than the cap in a month.
                      </div>
                    </div>
                    <div className="us-cap-row">
                      <span className="us-cap-label">Monthly cap</span>
                      <Choice
                        label="Monthly cap"
                        options={CAPS.map((cap) => ({ value: String(cap), label: money(cap) }))}
                        value={String(world.capPick)}
                        onChange={(value) => patch({ capPick: Number(value) })}
                      />
                    </div>
                    <p className="us-cap-card">Billed to {CARD}</p>
                    <div className="us-cap-keys">
                      <Button variant="tertiary" onClick={() => patch({ capOpen: false })}>
                        Not now
                      </Button>
                      <Button variant="primary" className="us-go" onClick={turnOn}>
                        {world.credits ? 'Save cap' : 'Turn on'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );

  if (tile) return app;

  return (
    <div className="us-page">
      <div className="us-strip">
        <div className="us-strip-lead">{lead}</div>
        <div className="us-strip-aside">{aside}</div>
      </div>

      {app}

      <div className="us-strip us-film">
        <button
          type="button"
          className="kit-chip"
          aria-label={film && !still ? 'Pause' : 'Play film'}
          onClick={() => {
            const on = !film || still;
            if (still) jump(scene);
            setFilm(on);
          }}
        >
          {film && !still ? <Pause aria-hidden /> : <Play aria-hidden />}
          <span className="us-film-word">{film && !still ? 'Pause' : 'Play film'}</span>
        </button>
        <button
          type="button"
          className="kit-chip"
          aria-label="Replay"
          onClick={() => {
            setFilm(true);
            jump('week');
          }}
        >
          <RotateCcw aria-hidden />
          <span className="us-film-word">Replay</span>
        </button>
        <span className="us-film-rule" aria-hidden />
        <div className="us-film-steps">
          <Segmented
            small
            label="Step"
            items={STEPS}
            value={scene}
            onChange={(id) => {
              // A step picked by hand is yours to look at: the film stops until it is played again.
              setFilm(false);
              jump(id as Scene);
            }}
          />
        </div>
      </div>
    </div>
  );
}
