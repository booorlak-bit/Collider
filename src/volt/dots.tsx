'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';

/**
 * Volt draws everything alive with dots: pictures, waveforms, the balance, the machines, the wait. One dot is one
 * reading, so a picture that is half made is half its dots, and a balance that is half spent is half its row.
 */

type Paint = [light: number, r: number, g: number, b: number];
type Draw = (u: number, v: number, t: number) => Paint;

const clamp = (n: number, low = 0, high = 1) => (n < low ? low : n > high ? high : n);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (from: number, to: number, n: number) => {
  const k = clamp((n - from) / (to - from));
  return k * k * (3 - 2 * k);
};
/** The same number for the same two seeds, every time, on the server and in the browser. */
const seed = (x: number, y = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const BEANS = Array.from({ length: 15 }, (_, i) => ({
  x: ((i % 5) / 4 - 0.5) * 3.3 + (seed(i, 3) - 0.5) * 0.5,
  y: seed(i, 7) * 2.7,
  size: 0.17 + seed(i, 11) * 0.12,
  turn: seed(i, 13) * Math.PI,
  fall: 0.1 + seed(i, 17) * 0.08,
}));

/** Each scene answers one dot: how lit it is and its colour. u runs left to right, v top to bottom, -1 to 1. */
const SCENES = {
  cup: (u, v, t) => {
    // The coffee in the cup, then its rim, its side, its handle, the table, the steam, the wall.
    const rim = (u / 0.56) ** 2 + ((v - 0.02) / 0.13) ** 2;
    if (rim < 0.72) return [0.34 + 0.2 * smooth(-0.4, 0.4, u), 168, 92, 48];
    if (rim < 1.05) return [0.98, 255, 246, 228];
    const deep = clamp((v - 0.02) / 0.66);
    const half = 0.56 * Math.sqrt(Math.max(0, 1 - deep ** 3.2));
    if (v > 0.02 && v < 0.68 && Math.abs(u) < half) {
      const lit = 0.4 + 0.56 * Math.cos((u / 0.56 + 0.42) * 1.35);
      return [clamp(lit), 246, 236, 216];
    }
    const ring = Math.hypot((u - 0.62) * 0.95, v - 0.27);
    if (ring > 0.13 && ring < 0.225 && u > 0.5) return [0.62, 232, 218, 196];
    if (v > 0.62) {
      const shade = Math.exp(-((u / 0.8) ** 2) * 2) * 0.24;
      return [0.42 - shade - (v - 0.62) * 0.26, 214, 112, 54];
    }
    if (v < -0.06) {
      const lift = smooth(-1, -0.7, v) * smooth(-0.02, -0.3, v);
      for (const side of [-0.2, 0.04, 0.24]) {
        const bend = side + 0.09 * Math.sin(v * 5.2 + t * 1.3 + side * 9);
        const near = Math.abs(u - bend) / (0.045 + 0.05 * -v);
        if (near < 1) return [0.16 + 0.5 * (1 - near) * lift, 255, 226, 196];
      }
    }
    return [0.13 + 0.09 * smooth(1.6, 0, Math.hypot(u + 0.7, v + 0.6)), 206, 96, 52];
  },
  beans: (u, v, t) => {
    let out: Paint = [0.12 + 0.06 * (v + 1), 64, 128, 118];
    for (const bean of BEANS) {
      const y = ((bean.y + t * bean.fall) % 2.9) - 1.45;
      const angle = bean.turn + t * bean.fall * 1.4;
      const dx = u - bean.x;
      const dy = v - y;
      const x1 = dx * Math.cos(angle) + dy * Math.sin(angle);
      const y1 = -dx * Math.sin(angle) + dy * Math.cos(angle);
      const reach = (x1 / (bean.size * 1.35)) ** 2 + (y1 / bean.size) ** 2;
      if (reach > 1) continue;
      const crease = Math.abs(y1 + bean.size * 0.16 * Math.sin((x1 / bean.size) * 2.6)) < bean.size * 0.13;
      const light = crease ? 0.12 : 0.36 + 0.6 * (1 - reach) * (0.7 + 0.3 * (-dy / bean.size));
      out = [clamp(light), 255, 158, 74];
    }
    return out;
  },
  street: (u, v, t) => {
    const at = Math.floor((u + 4) * 3.4);
    const roof = 0.62 - seed(at, 5) * 0.72 * (0.45 + 0.55 * Math.min(1, Math.abs(u - 0.25)));
    if (v > roof) {
      const wx = ((u + 4) * 3.4 * 3) % 1;
      const wy = ((v + 4) * 6.4) % 1;
      const pane = Math.floor((u + 4) * 10.2) * 7 + Math.floor((v + 4) * 6.4);
      const on = seed(pane, 2) > 0.62 && wx > 0.2 && wx < 0.85 && wy > 0.2 && wy < 0.8;
      if (on) return [0.72 + 0.2 * Math.sin(t * 0.8 + pane), 255, 206, 110];
      return [0.12 + 0.07 * seed(at, 9), 122, 118, 168];
    }
    const rise = 0.12 - 0.05 * Math.sin(t * 0.25);
    const sun = Math.hypot(u - 0.25, v - rise);
    if (sun < 0.42) return [1, 255, 232, 150];
    const dusk = smooth(-1, 0.6, v);
    const halo = 0.4 * smooth(1.1, 0.42, sun);
    return [clamp(0.16 + 0.3 * dusk + halo), mix(126, 255, dusk), mix(86, 126, dusk), mix(196, 92, dusk)];
  },
  card: (u, v, t) => {
    // The end card: half a sun over its own reflection.
    const r = Math.hypot(u, v + 0.02);
    if (r < 0.62) {
      if (v < 0.02) return [1, 212, 251, 63];
      const band = ((v - 0.02) * 7.4 - t * 0.18 + 40) % 1;
      return band > 0.2 + v * 0.7 ? [0.8, 212, 251, 63] : [0.07, 120, 140, 60];
    }
    return [0.09 + 0.05 * smooth(1.6, 0.62, r), 150, 170, 90];
  },
  sea: (u, v, t) => {
    const moon = Math.hypot(u - 0.5, v + 0.42);
    if (moon < 0.26) return [1, 236, 244, 255];
    if (v < 0.02) return [0.1 + 0.2 * smooth(0.95, 0.26, moon), 92, 148, 255];
    const far = 1 / (v + 0.12);
    const swell = Math.sin(far * 5 + u * 2.4 * far * 0.4 + t * 1.2) * 0.5 + 0.5;
    const path = Math.exp(-(((u - 0.5) / (0.16 + v * 0.34)) ** 2));
    return [clamp(0.12 + 0.34 * swell * (0.4 + v) + 0.62 * path * swell), mix(48, 226, path), mix(128, 238, path), 255];
  },
  orb: (u, v, t) => {
    const r = Math.hypot(u, v);
    if (r > 0.84) return [0.07, 190, 190, 190];
    const z = Math.sqrt(1 - (r / 0.84) ** 2);
    const lit = clamp(0.12 + 0.95 * (-u * 0.5 - v * 0.55 + z * 0.62));
    const band = Math.sin(v * 9 + Math.sin(u * 3 + t) * 1.4) * 0.5 + 0.5;
    return [lit, mix(255, 164, band), mix(120, 82, band), mix(86, 240, band)];
  },
  bubble: (u, v) => {
    // An empty chat: two bubbles nobody has written in yet.
    const box = (x: number, y: number, w: number, h: number) => {
      const dx = Math.max(Math.abs(u - x) - w, 0);
      const dy = Math.max(Math.abs(v - y) - h, 0);
      return Math.hypot(dx, dy) < 0.16;
    };
    if (box(0.34, -0.42, 0.48, 0.14)) return [0.5, 200, 200, 196];
    if (box(-0.3, 0.36, 0.6, 0.2)) return [0.26, 170, 170, 168];
    return [0.03, 120, 120, 120];
  },
  voice: (u, v, t) => {
    const r = Math.hypot(u, v);
    const ring = Math.sin(r * 11 - t * 3) * 0.5 + 0.5;
    return [clamp((1.15 - r) * (0.25 + 0.8 * ring)), 255, mix(120, 176, r), mix(96, 72, r)];
  },
} satisfies Record<string, Draw>;

export type Scene = keyof typeof SCENES;

/** Set on the app when the person asks for calm: every drawing holds still, as it does when the system asks. */
function isCalm(node: Element | null) {
  return !!node?.closest('[data-calm="true"]') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Sizes a canvas to its box, then calls `paint` once when anything it draws from changes, and on every tick while
 * `moving` and in view. Twenty-four pictures a second is plenty for dots.
 */
function useCanvas(
  ref: RefObject<HTMLCanvasElement | null>,
  paint: (ctx: CanvasRenderingContext2D, width: number, height: number, seconds: number) => void,
  moving: boolean,
) {
  const latest = useRef(paint);
  latest.current = paint;
  const draw = useRef<(now?: number) => void>(() => {});

  useEffect(() => {
    const node = ref.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx) return;
    draw.current = (now = 0) => {
      const { clientWidth: width, clientHeight: height } = node;
      if (!width || !height) return;
      const dense = Math.min(window.devicePixelRatio || 1, 2);
      if (node.width !== Math.round(width * dense) || node.height !== Math.round(height * dense)) {
        node.width = Math.round(width * dense);
        node.height = Math.round(height * dense);
      }
      ctx.setTransform(dense, 0, 0, dense, 0, 0);
      ctx.clearRect(0, 0, width, height);
      latest.current(ctx, width, height, now / 1000);
    };
    const watch = new ResizeObserver(() => draw.current(performance.now()));
    watch.observe(node);
    return () => watch.disconnect();
  }, [ref]);

  // Every render may have changed what is drawn.
  useEffect(() => {
    if (!moving) draw.current(0);
  });

  useEffect(() => {
    const node = ref.current;
    if (!moving || !node) return;
    let frame = 0;
    let last = 0;
    let seen = true;
    const look = new IntersectionObserver(([entry]) => (seen = !!entry?.isIntersecting));
    look.observe(node);
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!seen || now - last < 40) return;
      last = now;
      draw.current(isCalm(node) ? 0 : now);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      look.disconnect();
    };
  }, [moving, ref]);
}

export interface DotPictureProps {
  scene: Scene;
  /** 0 is only noise, 1 the whole picture. In between, that share of the dots has found its place. */
  made?: number;
  /** Dots across. */
  across?: number;
  /** The scene itself moves: steam rises, beans fall. */
  live?: boolean;
  /** What it shows, read out. Left out, it is only decoration. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** A picture in dots. When its scene changes, every dot walks from the old picture to the new one. */
export function DotPicture({ scene, made = 1, across = 56, live = false, label, className, style }: DotPictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [turn, setTurn] = useState<{ from: Scene; to: Scene; since: number } | null>(null);
  const [shown, setShown] = useState(scene);
  if (scene !== shown) {
    setTurn({ from: shown, to: scene, since: typeof performance === 'undefined' ? 0 : performance.now() });
    setShown(scene);
  }
  useEffect(() => {
    if (!turn) return;
    const timer = setTimeout(() => setTurn(null), 620);
    return () => clearTimeout(timer);
  }, [turn]);

  useCanvas(
    canvas,
    (ctx, width, height, seconds) => {
      const cell = width / across;
      const down = Math.max(1, Math.round(height / cell));
      const step = height / down;
      const now = SCENES[shown] as Draw;
      const before = turn ? (SCENES[turn.from] as Draw) : null;
      const walk = turn && seconds ? clamp((seconds * 1000 - turn.since) / 560) : 1;
      const beat = Math.floor(seconds * 7);
      for (let j = 0; j < down; j += 1) {
        const v = ((j + 0.5 - down / 2) / down) * 2;
        for (let i = 0; i < across; i += 1) {
          const u = ((i + 0.5 - across / 2) / down) * 2;
          const chance = seed(i + 1, j + 1);
          let [light, r, g, b] = now(u, v, seconds);
          if (before && walk < 1) {
            const own = clamp(walk * 1.7 - chance * 0.7);
            const old = before(u, v, seconds);
            const pinch = 1 - 0.75 * Math.sin(own * Math.PI);
            light = mix(old[0], light, own) * pinch;
            r = mix(old[1], r, own);
            g = mix(old[2], g, own);
            b = mix(old[3], b, own);
          }
          if (made < 1) {
            // The middle finds its place first, the corners last, with chance in between.
            const due = 0.06 + 0.86 * (0.55 * chance + 0.45 * Math.min(1, Math.hypot(u / 1.8, v)));
            const own = clamp((made - due) / 0.07);
            const flick = 0.05 + 0.16 * seed(i + beat * 3, j + beat);
            if (own <= 0) [light, r, g, b] = [flick, 210, 214, 200];
            else if (own < 1) {
              light = mix(1, light, own);
              r = mix(212, r, own);
              g = mix(251, g, own);
              b = mix(63, b, own);
            }
          }
          const size = cell * (0.13 + 0.35 * Math.sqrt(clamp(light)));
          ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${0.22 + 0.78 * clamp(light * 1.25)})`;
          ctx.beginPath();
          ctx.arc((i + 0.5) * cell, (j + 0.5) * step, size, 0, 6.2832);
          ctx.fill();
        }
      }
    },
    live || made < 1 || !!turn,
  );
  return (
    <canvas
      ref={canvas}
      className={className ? `vt-dots ${className}` : 'vt-dots'}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

/** A made-up recording: how loud each column is, 0 to 1. The same seed gives the same recording. */
export function voiceOf(key: number, columns = 96) {
  return Array.from({ length: columns }, (_, i) => {
    const phrase = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.11 + key * 1.7) * Math.cos(i * 0.043 + key));
    const breath = seed(Math.floor(i / 9), key) > 0.84 ? 0.18 : 1;
    return clamp((0.22 + 0.78 * seed(i, key + 4)) * phrase * breath);
  });
}

/** A waveform in dots. What has been heard is lit. While `live` it moves as if someone were speaking. */
export function DotWave({
  levels,
  heard = 0,
  made = 1,
  live = false,
  rows = 9,
  className,
}: {
  levels: readonly number[];
  heard?: number;
  made?: number;
  live?: boolean;
  rows?: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useCanvas(
    canvas,
    (ctx, width, height, seconds) => {
      const pitch = height / rows;
      const columns = Math.max(8, Math.floor(width / pitch));
      const left = (width - columns * pitch) / 2;
      const middle = (rows - 1) / 2;
      const beat = Math.floor(seconds * 8);
      for (let i = 0; i < columns; i += 1) {
        const place = (i + 0.5) / columns;
        let level = levels[Math.floor(place * levels.length)] ?? 0;
        if (live)
          level = clamp(0.1 + 0.85 * Math.abs(Math.sin(i * 0.33 + seconds * 5) * Math.sin(i * 0.12 - seconds * 2.4)));
        const ready = made >= 1 || place <= made;
        if (!ready) level = 0.1 + 0.5 * seed(i + beat, beat);
        const reach = level * (middle + 0.35);
        for (let j = 0; j < rows; j += 1) {
          const off = Math.abs(j - middle);
          if (off > reach && off !== 0) continue;
          const lit = live || place <= heard;
          const edge = 1 - 0.4 * (off / (middle || 1));
          ctx.fillStyle = !ready
            ? 'rgba(255,255,255,0.14)'
            : lit
              ? `rgba(212,251,63,${edge})`
              : `rgba(240,240,236,${0.5 * edge})`;
          ctx.beginPath();
          ctx.arc(left + (i + 0.5) * pitch, (j + 0.5) * pitch, pitch * 0.36, 0, 6.2832);
          ctx.fill();
        }
      }
    },
    live || made < 1,
  );
  return <canvas ref={canvas} aria-hidden className={className ? `vt-dots ${className}` : 'vt-dots'} />;
}

const GLYPHS: Record<string, readonly string[]> = {
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ',': ['00', '00', '00', '00', '00', '01', '10'],
};

const BOARD = { across: 43, down: 11, pitch: 6 };

/** The balance on a board of lamps: the figure in the middle, and a last row that is lit as far as the balance goes. */
export function DotBoard({ value, share, low = false }: { value: number; share: number; low?: boolean }) {
  const lamps = useMemo(() => {
    const text = value.toLocaleString('en-US');
    const wide = [...text].reduce((sum, glyph) => sum + (GLYPHS[glyph]?.[0]?.length ?? 0) + 1, -1);
    const on = new Set<string>();
    let x = Math.round((BOARD.across - wide) / 2);
    for (const glyph of text) {
      const rows = GLYPHS[glyph];
      if (!rows) continue;
      rows.forEach((row, y) => [...row].forEach((bit, at) => bit === '1' && on.add(`${x + at}-${y + 1}`)));
      x += rows[0]!.length + 1;
    }
    return on;
  }, [value]);
  const lit = Math.round(clamp(share) * BOARD.across);
  const last = BOARD.down - 1;
  return (
    <svg
      className="vt-board"
      viewBox={`0 0 ${BOARD.across * BOARD.pitch} ${BOARD.down * BOARD.pitch}`}
      role="img"
      aria-label={`${value.toLocaleString('en-US')} credits left`}
      data-low={low || undefined}
    >
      {Array.from({ length: BOARD.across * BOARD.down }, (_, at) => {
        const x = at % BOARD.across;
        const y = Math.floor(at / BOARD.across);
        if (y === last - 1) return null;
        const state = y === last ? (x < lit ? 'bar' : undefined) : lamps.has(`${x}-${y}`) ? 'on' : undefined;
        return (
          <circle
            key={at}
            cx={(x + 0.5) * BOARD.pitch}
            cy={(y + 0.5) * BOARD.pitch}
            r={2.05}
            data-lamp={state}
            style={{ transitionDelay: `${(x % 12) * 14}ms` }}
          />
        );
      })}
    </svg>
  );
}

/** Nine dots taking turns, for a wait. */
export function DotWait({ label }: { label?: string }) {
  return (
    <span className="vt-wait" role={label ? 'status' : undefined}>
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} aria-hidden style={{ animationDelay: `${((i % 3) + Math.floor(i / 3)) * 110}ms` }} />
      ))}
      {label && <span className="kit-sr">{label}</span>}
    </span>
  );
}

export interface ChipLook {
  /** Cores on each side of the block on top. */
  cores: number;
  /** The metal its board is drawn in. */
  metal: readonly [number, number, number];
}

/** A machine drawn as a board of dots seen from a corner. `awake` lights its cores; `up` is how far it has started. */
export function DotMachine({ look, awake, up = 1 }: { look: ChipLook; awake: boolean; up?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useCanvas(
    canvas,
    (ctx, width, height, seconds) => {
      const size = 26;
      const pitch = Math.min(width / (size * 1.86), height / (size * 1.28));
      const cx = width / 2;
      const cy = height / 2 - size * pitch * 0.36;
      const [mr, mg, mb] = look.metal;
      const dot = (
        i: number,
        j: number,
        z: number,
        light: number,
        color: readonly [number, number, number],
        r = 0.36,
      ) => {
        const x = cx + (i - j) * pitch * 0.88;
        const y = cy + (i + j) * pitch * 0.47 - z * pitch * 0.92;
        ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${clamp(light)})`;
        ctx.beginPath();
        ctx.arc(x, y, pitch * r, 0, 6.2832);
        ctx.fill();
      };
      const metal = [mr, mg, mb] as const;
      const low = 5;
      const high = size - 6;
      const tall = 8;
      const wave = (i: number, j: number) =>
        awake ? 0.5 + 0.5 * Math.sin(Math.hypot(i - size / 2, j - size / 2) * 0.75 - seconds * 4) : 0;
      // The board.
      for (let j = 0; j < size; j += 1) {
        for (let i = 0; i < size; i += 1) {
          const edge = i === size - 1 || j === size - 1;
          const pin = (i === 0 || j === 0 || edge) && (i + j) % 2 === 0;
          const inside = i > low && i < high && j > low && j < high;
          if (inside) continue;
          const trace = (i % 5 === 2 || j % 5 === 2) && !pin;
          const pulse = trace ? wave(i, j) * 0.5 * up : 0;
          if (pulse > 0.12) dot(i, j, 0, 0.25 + pulse, [212, 251, 63], 0.3);
          else dot(i, j, 0, pin ? 0.85 : trace ? 0.42 : 0.2, metal, pin ? 0.38 : 0.28);
          if (edge) for (let z = 1; z <= 2; z += 1) dot(i, j, -z * 0.8, 0.16, metal, 0.3);
        }
      }
      // The block on it: two sides in shade, then the top in light.
      for (let z = 0; z < tall; z += 1) {
        for (let i = low; i <= high; i += 1) dot(i, high, z, 0.26 + z * 0.04, metal, 0.4);
        for (let j = low; j <= high; j += 1) dot(high, j, z, 0.12 + z * 0.025, metal, 0.4);
      }
      const span = high - low + 1;
      const gap = 1;
      const core = (span - 2 - gap * (look.cores + 1)) / look.cores;
      for (let j = low; j <= high; j += 1) {
        for (let i = low; i <= high; i += 1) {
          const px = (i - low - 1 - gap) / (core + gap);
          const py = (j - low - 1 - gap) / (core + gap);
          const inCore =
            px >= 0 &&
            py >= 0 &&
            px < look.cores &&
            py < look.cores &&
            (px % 1) * (core + gap) < core - 0.01 &&
            (py % 1) * (core + gap) < core - 0.01;
          if (inCore) {
            const which = Math.floor(px) + Math.floor(py) * look.cores;
            const lit = (which + 1) / (look.cores * look.cores) <= up + 0.001;
            if (awake && lit) dot(i, j, tall, 0.55 + 0.45 * wave(i, j), [212, 251, 63], 0.47);
            else dot(i, j, tall, 0.16, metal, 0.42);
          } else dot(i, j, tall, 0.95 - ((i + j - 2 * low) / (2 * span)) * 0.5, metal, 0.42);
        }
      }
    },
    awake,
  );
  return <canvas ref={canvas} aria-hidden className="vt-dots" />;
}
