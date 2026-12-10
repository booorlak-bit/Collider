import type { Theme } from './theme';

/**
 * The colours the drawn backdrops (the knobs on the home page, the faders on About) paint with. The drawings are
 * written in their dark colours; in light each one is looked up here. Ink is the ticks, dots and marks: white in dark,
 * near black in light. A white edge that catches the light stays white in light too, on a white knob.
 */
const LIGHT: Record<string, string> = {
  // A knob's or a cap's body, top to bottom.
  '#272727': '#ffffff',
  '#1c1c1c': '#f5f5f5',
  '#141414': '#e9e9e9',
  '#2c2c2c': '#ffffff',
  '#181818': '#ebebeb',
  // The sunk face inside a knob, and a fader's slot.
  '#111111': '#e1e1e1',
  '#1a1a1a': '#eeeeee',
  '#0c0c0c': '#dcdcdc',
  '#151515': '#ebebeb',
  // Shadows under a body.
  'rgba(0, 0, 0, 0.55)': 'rgba(0, 0, 0, 0.16)',
  'rgba(0, 0, 0, 0.6)': 'rgba(0, 0, 0, 0.18)',
  // Edges: the light along the top, the dark along the bottom.
  'rgba(255, 255, 255, 0.18)': 'rgba(255, 255, 255, 1)',
  'rgba(255, 255, 255, 0.16)': 'rgba(255, 255, 255, 1)',
  'rgba(255, 255, 255, 0.07)': 'rgba(255, 255, 255, 0.7)',
  'rgba(255, 255, 255, 0.08)': 'rgba(255, 255, 255, 0.9)',
  'rgba(255, 255, 255, 0.03)': 'rgba(0, 0, 0, 0.07)',
  'rgba(255, 255, 255, 0.02)': 'rgba(0, 0, 0, 0.09)',
};

export interface DrawPalette {
  /** The colour to paint for one written in its dark value. */
  c: (dark: string) => string;
  /** The ink at a strength from 0 to 1. */
  ink: (alpha: number | string) => string;
}

export function drawPalette(theme: Theme): DrawPalette {
  if (theme === 'light') {
    return {
      c: (dark) => LIGHT[dark] ?? dark,
      ink: (alpha) => `rgba(0, 0, 0, ${Math.min(1, Number(alpha) * 0.92).toFixed(3)})`,
    };
  }
  return { c: (dark) => dark, ink: (alpha) => `rgba(255, 255, 255, ${alpha})` };
}
