import type { Config } from 'tailwindcss';

// Every colour is a site token (globals.css), so the light theme only changes the tokens. text-gray-700 is the
// grey nearest the words; 200 and 400 are the reset's border and placeholder colours.
const gray = {
  200: 'var(--site-gray-200)',
  400: 'var(--site-gray-400)',
  700: 'var(--site-gray-700)',
};

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
    extend: {
      transitionDuration: {
        DEFAULT: '250ms',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        gray,
        // white/[0.06] and the like mean the words' colour at low strength: white in dark, near black in light.
        white: 'rgb(var(--kit-ink) / <alpha-value>)',
        page: 'var(--site-page)',
        stage: 'var(--site-stage)',
        well: 'var(--site-well)',
        ink: 'var(--site-ink)',
        soft: 'var(--site-soft)',
        faint: 'var(--site-faint)',
        chip: 'var(--site-chip)',
        'chip-on': 'var(--site-chip-on)',
        hair: 'var(--site-hair)',
      },
    },
  },
};

export default config;
