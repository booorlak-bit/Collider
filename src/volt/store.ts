import type { ChipLook, Scene } from './dots';

/** Everything the demo app knows, and the one function that changes it. Nothing leaves the page. */

export type View = 'new' | 'chat' | 'studio' | 'connectors' | 'machines';
export type Look = 'draft' | 'final';

export interface Shot {
  id: string;
  name: string;
  scene: Scene;
  on: boolean;
  made: number;
  paid: boolean;
}
export interface Job {
  id: string;
  title: string;
  ask: string;
  look: Look;
  /** Goes ahead without asking. */
  ahead: boolean;
  phase: 'reading' | 'plan' | 'running' | 'done' | 'stopped';
  waited: number;
  unit: string;
  shots: Shot[];
  spent: number;
  seen: boolean;
}
export interface Take {
  id: string;
  words: string;
  voice: string;
  key: number;
  made: number;
  liked: boolean;
  kind: 'speech' | 'sound';
  seconds: number;
}
export interface Rental {
  id: string;
  machine: string;
  phase: 'starting' | 'on';
  up: number;
  minutes: number;
}
export interface Entry {
  id: string;
  what: string;
  amount: number;
}
export interface State {
  next: number;
  view: View;
  chat: string | null;
  credits: number;
  /** What the balance row counts as full. */
  full: number;
  log: Entry[];
  jobs: Job[];
  takes: Take[];
  rentals: Rental[];
  connected: string[];
  people: string[];
  muted: boolean;
  calm: boolean;
  /** Said once, in a note at the foot of the page, then dropped. */
  note: { id: number; words: string; job?: string; view?: View } | null;
}

export const COST: Record<Look, number> = { draft: 6, final: 12 };
export const TAKE_COST = 4;

interface Recipe {
  title: string;
  unit: string;
  shots: readonly (readonly [string, Scene])[];
}
const RECIPES: Record<'film' | 'covers' | 'photos', Recipe> = {
  film: {
    title: 'Autumn blend, 15 seconds',
    unit: 'shot',
    shots: [
      ['Steam over the cup', 'cup'],
      ['Beans falling', 'beans'],
      ['The street at opening', 'street'],
      ['End card', 'card'],
    ],
  },
  covers: {
    title: 'Covers for the shop playlist',
    unit: 'cover',
    shots: [
      ['Slow morning', 'sea'],
      ['Rush hour', 'street'],
      ['After closing', 'orb'],
      ['Live on Fridays', 'voice'],
    ],
  },
  photos: {
    title: 'Photos for the new menu',
    unit: 'photo',
    shots: [
      ['Flat white', 'cup'],
      ['House beans, 250 g', 'beans'],
      ['Back page', 'card'],
    ],
  },
};
function recipeFor(ask: string): Recipe {
  if (/cover|playlist|album/i.test(ask)) return RECIPES.covers;
  if (/photo|menu|picture/i.test(ask)) return RECIPES.photos;
  return RECIPES.film;
}

export interface Machine {
  id: string;
  name: string;
  memory: string;
  good: string;
  /** Credits a minute. */
  rate: number;
  power: 1 | 2 | 3 | 4;
  look: ChipLook;
}
export const MACHINES: readonly Machine[] = [
  {
    id: 'c24',
    name: 'C-24',
    memory: '24 GB',
    good: 'Drafts and single pictures',
    rate: 2,
    power: 1,
    look: { cores: 1, metal: [226, 148, 104] },
  },
  {
    id: 'c48',
    name: 'C-48',
    memory: '48 GB',
    good: 'Short films, one at a time',
    rate: 5,
    power: 2,
    look: { cores: 2, metal: [214, 218, 224] },
  },
  {
    id: 'c96',
    name: 'C-96',
    memory: '96 GB',
    good: 'Training on your own look',
    rate: 9,
    power: 3,
    look: { cores: 3, metal: [148, 176, 206] },
  },
  {
    id: 'c192',
    name: 'C-192',
    memory: '192 GB',
    good: 'Long films in full size',
    rate: 16,
    power: 4,
    look: { cores: 4, metal: [232, 206, 138] },
  },
];

export const START: State = {
  next: 1,
  view: 'new',
  chat: null,
  credits: 1240,
  full: 2000,
  log: [
    { id: 'e1', what: 'Window poster, final', amount: -12 },
    { id: 'e2', what: 'Voice for the bakery story', amount: -8 },
    { id: 'e3', what: 'Monthly credits', amount: 2000 },
  ],
  jobs: [],
  takes: [
    {
      id: 'k1',
      words: 'We roast on Mondays, so by Tuesday the whole street smells of it.',
      voice: 'June',
      key: 3,
      made: 1,
      liked: true,
      kind: 'speech',
      seconds: 6,
    },
    {
      id: 'k2',
      words: 'Two shots, oat milk, no sugar. You know who you are.',
      voice: 'Omar',
      key: 8,
      made: 1,
      liked: false,
      kind: 'speech',
      seconds: 5,
    },
    {
      id: 'k3',
      words: 'Beans poured into a steel hopper',
      voice: 'Sound',
      key: 14,
      made: 1,
      liked: false,
      kind: 'sound',
      seconds: 3,
    },
    {
      id: 'k4',
      words: 'Open at seven, closed when the last loaf is gone.',
      voice: 'June',
      key: 21,
      made: 1,
      liked: false,
      kind: 'speech',
      seconds: 4,
    },
  ],
  rentals: [],
  connected: ['files'],
  people: ['Dana Moreau'],
  muted: false,
  calm: false,
  note: null,
};

export type Action =
  | { type: 'tick'; ms: number }
  | { type: 'go'; view: View; chat?: string }
  | { type: 'send'; ask: string; look: Look; ahead: boolean }
  | { type: 'pick'; job: string; shot: string }
  | { type: 'start'; job: string }
  | { type: 'stop'; job: string }
  | { type: 'redo'; job: string; shot: string }
  | { type: 'drop'; job: string }
  | { type: 'topup'; amount: number }
  | { type: 'link'; id: string }
  | { type: 'unlink'; id: string }
  | { type: 'speak'; words: string; voice: string; kind: Take['kind']; count: number }
  | { type: 'like'; take: string }
  | { type: 'remove'; take: string }
  | { type: 'restore'; take: Take; at: number }
  | { type: 'rent'; machine: string }
  | { type: 'release'; rental: string }
  | { type: 'invite'; name: string }
  | { type: 'set'; muted?: boolean; calm?: boolean };

/** What the plan costs as it stands: only the shots left on. */
export const priceOf = (job: Job) => job.shots.filter((shot) => shot.on && !shot.paid).length * COST[job.look];

/** True while something moves by itself, so the clock only runs when it has work. */
export const isBusy = (state: State) =>
  state.jobs.some((job) => job.phase === 'reading' || job.phase === 'running') ||
  state.takes.some((take) => take.made < 1) ||
  state.rentals.length > 0;

const SHOT_MS = 2400;
const TAKE_MS = 2600;
const READ_MS = 1500;
const BOOT_MS = 2600;
/** On the demo's clock a second is a minute. */
const MINUTE_MS = 1000;

function spend(state: State, what: string, amount: number): State {
  if (!amount) return state;
  // The same line again adds up instead of repeating.
  const [first, ...rest] = state.log;
  const log =
    first && first.what === what
      ? [{ ...first, amount: first.amount - amount }, ...rest]
      : [{ id: `e-${state.next}`, what, amount: -amount }, ...state.log];
  return { ...state, credits: Math.max(0, state.credits - amount), log, next: state.next + 1 };
}

function tickJobs(state: State, ms: number): State {
  let next = state;
  const jobs = state.jobs.map((job): Job => {
    if (job.phase === 'reading') {
      const waited = job.waited + ms;
      if (waited < READ_MS) return { ...job, waited };
      // Without the money for it, even a run that never asks stops to ask.
      const go = job.ahead && next.credits >= priceOf(job);
      return { ...job, waited, phase: go ? 'running' : 'plan' };
    }
    if (job.phase !== 'running') return job;
    const at = job.shots.findIndex((shot) => shot.on && shot.made < 1);
    if (at < 0) return { ...job, phase: 'done' };
    const made = Math.min(1, job.shots[at]!.made + ms / SHOT_MS);
    const finished = made >= 1;
    const shots = job.shots.map((shot, i) => (i === at ? { ...shot, made, paid: finished || shot.paid } : shot));
    const price = finished ? COST[job.look] : 0;
    if (price) next = spend(next, job.title, price);
    const over = finished && !shots.some((shot) => shot.on && shot.made < 1);
    const watching = next.view === 'chat' && next.chat === job.id;
    if (over && !watching) next = { ...next, note: { id: next.next, words: `${job.title} is ready`, job: job.id } };
    return { ...job, shots, spent: job.spent + price, phase: over ? 'done' : 'running', seen: watching || !over };
  });
  return { ...next, jobs };
}

function tickTakes(state: State, ms: number): State {
  // One take at a time, the oldest first.
  const at = state.takes.findLastIndex((take) => take.made < 1);
  if (at < 0) return state;
  const take = state.takes[at]!;
  const made = Math.min(1, take.made + ms / TAKE_MS);
  let next: State = { ...state, takes: state.takes.map((other, i) => (i === at ? { ...other, made } : other)) };
  if (made >= 1) {
    next = spend(next, take.kind === 'speech' ? 'Voice takes' : 'Sounds', TAKE_COST);
    const more = next.takes.some((other) => other.made < 1);
    if (!more && next.view !== 'studio') {
      next = { ...next, note: { id: next.next, words: 'Your takes are ready', view: 'studio' } };
    }
  }
  return next;
}

function tickRentals(state: State, ms: number): State {
  let next = state;
  const rentals: Rental[] = [];
  for (const rental of state.rentals) {
    const machine = MACHINES.find((item) => item.id === rental.machine)!;
    if (rental.phase === 'starting') {
      const up = Math.min(1, rental.up + ms / BOOT_MS);
      rentals.push({ ...rental, up, phase: up >= 1 ? 'on' : 'starting' });
      continue;
    }
    const minutes = rental.minutes + ms / MINUTE_MS;
    if (Math.floor(minutes) > Math.floor(rental.minutes)) {
      if (next.credits < machine.rate) {
        next = {
          ...next,
          note: { id: next.next, words: `${machine.name} stopped: no credits left`, view: 'machines' },
        };
        continue;
      }
      next = spend(next, `${machine.name}, by the minute`, machine.rate);
    }
    rentals.push({ ...rental, minutes });
  }
  return { ...next, rentals };
}

const editJob = (state: State, id: string, edit: (job: Job) => Job): State => ({
  ...state,
  jobs: state.jobs.map((job) => (job.id === id ? edit(job) : job)),
});

export function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'tick':
      return tickRentals(tickTakes(tickJobs(state, action.ms), action.ms), action.ms);
    case 'go': {
      const chat = action.view === 'chat' ? (action.chat ?? state.chat) : state.chat;
      const view = action.view === 'chat' && !state.jobs.some((job) => job.id === chat) ? 'new' : action.view;
      const next: State = { ...state, view, chat, note: null };
      return view === 'chat' && chat ? editJob(next, chat, (job) => ({ ...job, seen: true })) : next;
    }
    case 'send': {
      const id = `j${state.next}`;
      const recipe = recipeFor(action.ask);
      const job: Job = {
        id,
        title: recipe.title,
        ask: action.ask,
        look: action.look,
        ahead: action.ahead,
        phase: 'reading',
        waited: 0,
        unit: recipe.unit,
        shots: recipe.shots.map(([name, scene], i) => ({
          id: `${id}-${i}`,
          name,
          scene,
          on: true,
          made: 0,
          paid: false,
        })),
        spent: 0,
        seen: true,
      };
      return { ...state, next: state.next + 1, jobs: [job, ...state.jobs], view: 'chat', chat: id };
    }
    case 'pick':
      return editJob(state, action.job, (job) => ({
        ...job,
        shots: job.shots.map((shot) => (shot.id === action.shot ? { ...shot, on: !shot.on } : shot)),
      }));
    case 'start':
      return editJob(state, action.job, (job) =>
        state.credits >= priceOf(job) && priceOf(job) > 0 ? { ...job, phase: 'running' } : job,
      );
    case 'stop':
      // The shot in hand is dropped and not paid for. What is finished stays.
      return editJob(state, action.job, (job) => ({
        ...job,
        phase: 'stopped',
        shots: job.shots.map((shot) => (shot.made < 1 ? { ...shot, made: 0 } : shot)),
      }));
    case 'redo':
      return editJob(state, action.job, (job) =>
        state.credits < COST[job.look]
          ? job
          : {
              ...job,
              phase: 'running',
              shots: job.shots.map((shot) => (shot.id === action.shot ? { ...shot, made: 0, on: true } : shot)),
            },
      );
    case 'drop': {
      const jobs = state.jobs.filter((job) => job.id !== action.job);
      return { ...state, jobs, view: state.chat === action.job ? 'new' : state.view };
    }
    case 'topup': {
      const credits = state.credits + action.amount;
      return {
        ...state,
        credits,
        full: Math.max(state.full, credits),
        log: [{ id: `e-${state.next}`, what: 'Top-up', amount: action.amount }, ...state.log],
        next: state.next + 1,
      };
    }
    case 'link':
      return state.connected.includes(action.id) ? state : { ...state, connected: [...state.connected, action.id] };
    case 'unlink':
      return { ...state, connected: state.connected.filter((id) => id !== action.id) };
    case 'speak': {
      const fresh = Array.from({ length: action.count }, (_, i): Take => ({
        id: `k-${state.next}-${i}`,
        words: action.words,
        voice: action.voice,
        key: 30 + state.next * 7 + i * 3,
        made: 0,
        liked: false,
        kind: action.kind,
        seconds: Math.max(2, Math.round(action.words.length / 13)),
      }));
      return { ...state, next: state.next + 1, takes: [...fresh, ...state.takes] };
    }
    case 'like':
      return {
        ...state,
        takes: state.takes.map((take) => (take.id === action.take ? { ...take, liked: !take.liked } : take)),
      };
    case 'remove':
      return { ...state, takes: state.takes.filter((take) => take.id !== action.take) };
    case 'restore':
      return { ...state, takes: state.takes.toSpliced(action.at, 0, action.take) };
    case 'rent':
      return state.rentals.some((rental) => rental.machine === action.machine)
        ? state
        : {
            ...state,
            next: state.next + 1,
            rentals: [
              ...state.rentals,
              { id: `r${state.next}`, machine: action.machine, phase: 'starting', up: 0, minutes: 0 },
            ],
          };
    case 'release':
      return { ...state, rentals: state.rentals.filter((rental) => rental.id !== action.rental) };
    case 'invite':
      return { ...state, people: [...state.people, action.name] };
    case 'set':
      return { ...state, muted: action.muted ?? state.muted, calm: action.calm ?? state.calm };
  }
}
