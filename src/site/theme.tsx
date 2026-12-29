'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

import { buttonLook } from '@/parts/kit/ui';

/** Where the visitor's choice is kept, and the event a drawing listens for to redraw in the other theme. */
export const THEME_KEY = 'collider-theme';
export const THEME_EVENT = 'collider-theme';

export type Theme = 'dark' | 'light';

/**
 * Set on <html> before the first paint, so a light visitor never sees a dark flash. Dark is the default. A ?theme= in
 * the address is kept, so the next page opens in it too. The Volt pages wear their own skin whatever the choice.
 */
export const THEME_BOOT = `try{var q=new URLSearchParams(location.search).get('theme');if(q==='light'||q==='dark')localStorage.setItem('${THEME_KEY}',q);var t=q||localStorage.getItem('${THEME_KEY}');if(t==='light')document.documentElement.dataset.theme='light';if(/^\\/volt(\\/|$)/.test(location.pathname))document.documentElement.dataset.theme='volt'}catch(e){}`;

export function currentTheme(): Theme {
  return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/** The theme the page is in now, kept up to date when the visitor switches. */
export function useTheme(): Theme {
  const [theme, setTheme] = useState<Theme>('dark');
  useEffect(() => {
    const read = () => setTheme(currentTheme());
    read();
    window.addEventListener(THEME_EVENT, read);
    return () => window.removeEventListener(THEME_EVENT, read);
  }, []);
  return theme;
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'light') root.dataset.theme = 'light';
  else delete root.dataset.theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** The key in the top bar that turns the whole site, parts included, between dark and light. */
export function ThemeKey() {
  const theme = useTheme();
  const light = theme === 'light';
  return (
    <button
      type="button"
      {...buttonLook({}, 'site-theme-key')}
      aria-label="Light theme"
      aria-pressed={light}
      title={light ? 'Switch to dark' : 'Switch to light'}
      onClick={() => applyTheme(light ? 'dark' : 'light')}
    >
      {/* Both are drawn and the page's theme picks one, so the right icon shows before the page wakes up. */}
      <Sun aria-hidden className="site-theme-sun" />
      <Moon aria-hidden className="site-theme-moon" />
    </button>
  );
}
