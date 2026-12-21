'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import './settings-modal.css';

export interface SettingsSection {
  id: string;
  label: string;
  /** A small mark before the label, 16px. */
  icon?: ReactNode;
}

export interface SettingsModalProps {
  open: boolean;
  /** Escape, a press on the dim and the close key all ask for this. */
  onClose: () => void;
  /** Over the menu, for example "Settings". */
  title?: string;
  sections: SettingsSection[];
  active: string;
  onSection: (id: string) => void;
  /** The open section's own content. Its heading is drawn from the section's label. */
  children: ReactNode;
  /** A line under the open section's heading. */
  detail?: ReactNode;
  /**
   * Fills the nearest positioned box instead of the screen: for a preview, a docs page or a modal inside a pane. It
   * still dims what is under it and holds the focus.
   */
  contained?: boolean;
  /** Draws one moment with no motion, for a picture or a docs page. */
  still?: boolean;
  words?: Partial<typeof WORDS>;
}

const WORDS = {
  close: 'Close',
  menu: 'Sections',
};

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A settings window over the app: the sections as a menu on its left, the open one on its right, a close key in the
 * corner. It opens in place over a dim, takes the focus and gives it back on close. On a narrow screen it is a sheet
 * from the foot, and the menu runs along its top.
 */
export function SettingsModal({
  open,
  onClose,
  title = 'Settings',
  sections,
  active,
  onSection,
  children,
  detail,
  contained = false,
  still = false,
  words: ownWords,
}: SettingsModalProps) {
  const words = { ...WORDS, ...ownWords };
  const own = useId();
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const latest = useRef(onClose);
  latest.current = onClose;

  // It stays drawn while it leaves, so it can fade out.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const leaving = mounted && !open;
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setMounted(false), still ? 0 : 200);
    return () => window.clearTimeout(timer);
  }, [leaving, still]);

  // On open the focus goes into the window, not onto the page under it; on close it goes back to what opened it.
  useLayoutEffect(() => {
    if (!open || still) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const first = box.current?.querySelector<HTMLElement>('[aria-current="page"]');
    (first ?? box.current)?.focus({ preventScroll: true });
    return () => {
      // A frame later: the app under the dim may still be inert in this commit, and inert takes no focus.
      const back = opener.current;
      window.requestAnimationFrame(() => {
        if (back?.isConnected) back.focus({ preventScroll: true });
      });
    };
  }, [open, still]);

  // Escape closes. Tab goes round inside the window and never out of it onto the page under the dim.
  useEffect(() => {
    if (!open || still) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        latest.current();
        return;
      }
      if (event.key !== 'Tab' || !box.current) return;
      const keys = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!keys.length) return;
      const first = keys[0];
      const last = keys[keys.length - 1];
      const at = document.activeElement;
      if (event.shiftKey && (at === first || at === box.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && at === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, still]);

  // A full-screen window holds the page still under it.
  useEffect(() => {
    if (!open || contained || still) return;
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = was;
    };
  }, [open, contained, still]);

  if (!mounted) return null;

  const section = sections.find((item) => item.id === active) ?? sections[0];

  return (
    <div className="sx-layer" data-contained={contained} data-state={open ? 'open' : 'closed'} data-still={still}>
      <div className="sx-dim" aria-hidden onPointerDown={() => latest.current()} />
      <div ref={box} className="sx" role="dialog" aria-modal="true" aria-labelledby={`${own}-title`} tabIndex={-1}>
        <nav className="sx-side" aria-label={words.menu}>
          <div className="sx-title">{title}</div>
          <div className="sx-menu">
            {sections.map((item) => (
              <button
                key={item.id}
                type="button"
                className="sx-item"
                aria-current={item.id === section?.id ? 'page' : undefined}
                onClick={() => onSection(item.id)}
              >
                {item.icon && (
                  <span className="sx-item-icon" aria-hidden>
                    {item.icon}
                  </span>
                )}
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <section className="sx-pane">
          <div className="sx-pane-head">
            <div>
              <h2 id={`${own}-title`} className="sx-heading">
                <span key={section?.id} className="sx-swap">
                  {section?.label}
                </span>
              </h2>
              {detail && <p className="sx-detail">{detail}</p>}
            </div>
            <button type="button" className="sx-close" aria-label={words.close} onClick={() => latest.current()}>
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
          <div key={section?.id} className="sx-body sx-swap">
            {children}
          </div>
        </section>
      </div>
    </div>
  );
}
