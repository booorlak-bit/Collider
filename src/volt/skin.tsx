'use client';

import { useLayoutEffect } from 'react';

import { THEME_EVENT, THEME_KEY } from '@/site/theme';

/** Dresses the whole page in Volt while one of its pages is open, windows and notes included, and gives back the
 *  visitor's own theme on the way out. */
export function VoltSkin() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = 'volt';
    return () => {
      let kept: string | null = null;
      try {
        kept = localStorage.getItem(THEME_KEY);
      } catch {}
      if (kept === 'light') root.dataset.theme = 'light';
      else delete root.dataset.theme;
      window.dispatchEvent(new Event(THEME_EVENT));
    };
  }, []);
  return null;
}

export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M9 0a9 9 0 1 0 0 18A9 9 0 0 0 9 0Zm0 5.6a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 0 1 0-6.8ZM31 0a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM5.1 22.3h7.8a4.8 4.8 0 0 1 4.8 4.8v7.8a4.8 4.8 0 0 1-4.8 4.8H5.1a4.8 4.8 0 0 1-4.8-4.8v-7.8a4.8 4.8 0 0 1 4.8-4.8ZM37 22a2.7 2.7 0 0 1 2.7 2.7V37a2.7 2.7 0 0 1-2.7 2.7H24.7A2.7 2.7 0 0 1 22 37 15 15 0 0 1 37 22Z"
      />
    </svg>
  );
}
