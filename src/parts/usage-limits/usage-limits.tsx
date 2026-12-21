'use client';

import { type CSSProperties } from 'react';

import { Switch } from '@/parts/kit/ui';

import './usage-limits.css';

export type UsageTone = 'calm' | 'ahead' | 'out' | 'credits';

export interface UsageShare {
  /** What the use went to, for example "Agents". */
  name: string;
  /** Its share of the weekly limit, 0 to 1. */
  used: number;
}

export interface UsageLimitsProps {
  /** Whose usage it is, for example "Collider AI". */
  title: string;
  /** The plan, for example "Pro plan". */
  detail?: string;
  /** How much of the weekly limit is used, 0 to 1. */
  used: number;
  /** Where the week stands: 5 means five days of `days` have gone. Fractions are fine. */
  day: number;
  days?: number;
  /** When the limit starts again, as the person reads it, for example "Wednesday 2:00 AM". */
  resets: string;
  /** What the use went to, drawn as branches under the meter. */
  shares?: UsageShare[];
  /** A model with a cap of its own inside the weekly limit. `used` is of its own cap. */
  capped?: { name: string; share: number; used: number };
  /** Paid use past a limit. `spent` and `cap` are money for the month. Leave it out when the plan has none. */
  credits?: { on: boolean; spent: number; cap: number };
  onCredits?: (on: boolean) => void;
  /** Laid flat, with no card of its own: for a settings page or a modal that is the card already. */
  flat?: boolean;
  /** Draws one moment with no motion, for a picture or a docs page. */
  still?: boolean;
  words?: Partial<typeof WORDS>;
}

const pct = (share: number) => `${Math.round(share * 100)}%`;

const WORDS = {
  /** The app knows the currency and the locale: hand in its own way of writing money. */
  money: (amount: number) => (Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`),
  calm: 'On pace',
  ahead: 'Ahead of pace',
  out: 'Limit reached',
  credits: 'On credits',
  weekly: 'Weekly limit',
  resets: (when: string) => `Resets ${when}`,
  used: (share: number) => `${pct(share)} used`,
  now: (day: number, days: number) => `Now · day ${day} of ${days}`,
  capOf: (share: number) => `Up to ${pct(share)} of your weekly limit`,
  capOut: 'Reached. Other models still work.',
  calmLine: (by: number) => `On pace: about ${pct(by)} of the limit by the reset.`,
  aheadLine: (days: number) =>
    days < 1
      ? 'Ahead of pace. At this rate the limit runs out today, before it resets.'
      : `Ahead of pace. At this rate the limit runs out in about ${Math.round(days)} day${Math.round(days) === 1 ? '' : 's'}, before it resets.`,
  outLine: (when: string) => `You have used the whole weekly limit. It resets ${when}.`,
  creditsLine: (when: string) => `Limit reached. Extra credits keep you going until ${when}.`,
  extra: 'Extra credits',
  extraSub: 'When a limit is reached, keep going and pay per use.',
  monthly: 'Monthly cap',
  of: (spent: string, cap: string) => `${spent} of ${cap}`,
};

/** Calm while the week's use keeps under the reset, ahead once it would run out first, out at the limit. */
function toneOf(used: number, day: number, days: number, credits: boolean): UsageTone {
  if (used >= 1) return credits ? 'credits' : 'out';
  // The pace line: an even spread of the limit over the week. Above it, the limit runs out before the reset.
  return day > 0 && used > day / days ? 'ahead' : 'calm';
}

/**
 * How much of a plan's weekly limit is used, against how much of the week has gone. One mark on the meter is now, so
 * the fill past it reads as ahead of pace before any number does. Under it: what the use went to, a model with a cap
 * of its own, and paid credits that carry on past the limit.
 */
export function UsageLimits({
  title,
  detail,
  used: rawUsed,
  day,
  days = 7,
  resets,
  shares = [],
  capped,
  credits,
  onCredits,
  flat = false,
  still = false,
  words: ownWords,
}: UsageLimitsProps) {
  const words = { ...WORDS, ...ownWords };
  const used = Math.min(Math.max(rawUsed, 0), 1);
  const at = Math.min(Math.max(day, 0), days);
  const tone = toneOf(used, at, days, Boolean(credits?.on));
  const rate = at > 0 ? used / at : 0;

  const line =
    tone === 'calm'
      ? words.calmLine(Math.min(rate * days, 1))
      : tone === 'ahead'
        ? words.aheadLine((1 - used) / rate)
        : tone === 'out'
          ? words.outLine(resets)
          : words.creditsLine(resets);

  const now = { '--ul-now': at / days } as CSSProperties;
  const capUsed = capped ? Math.min(Math.max(capped.used, 0), 1) : 0;
  const capOut = capUsed >= 1;
  const capTone = capped ? (capOut ? 'out' : toneOf(capUsed, at, days, false)) : 'calm';

  return (
    <div className="ul" data-tone={tone} data-flat={flat} data-still={still}>
      <div className="ul-head">
        <div>
          <div className="ul-title">{title}</div>
          {detail && <div className="ul-detail">{detail}</div>}
        </div>
        <span className="ul-pill" data-tone={tone}>
          <span key={tone} className="ul-swap">
            {words[tone]}
          </span>
        </span>
      </div>

      {/* The weekly limit: the meter, now on it, and what the use went to. */}
      <div className="ul-block">
        <div className="ul-row">
          <div>
            <div className="ul-name">{words.weekly}</div>
            <div className="ul-sub">{words.resets(resets)}</div>
          </div>
          <span className="ul-pct">
            <span key={pct(used)} className="ul-swap">
              {words.used(used)}
            </span>
          </span>
        </div>
        <Gauge fill={used} tone={tone} style={now} label={words.now(Math.max(1, Math.ceil(at)), days)} />
        {shares.length > 0 && (
          <ul className="ul-tree">
            {shares.map((share) => (
              <li key={share.name} className="ul-leaf">
                <span className="ul-branch" aria-hidden />
                <span className="ul-leaf-name">{share.name}</span>
                <span className="ul-leaf-pct">
                  <span key={pct(share.used)} className="ul-swap">
                    {pct(share.used)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* One line says where the week stands. Only a limit that runs out first, or has, is tinted. */}
      <div className="ul-line" data-tone={tone}>
        <span key={line} className="ul-swap">
          {line}
        </span>
      </div>

      {capped && (
        <div className="ul-block ul-capped">
          <div className="ul-row">
            <div>
              <div className="ul-name">{capped.name}</div>
              <div className="ul-sub">
                <span key={String(capOut)} className="ul-swap">
                  {capOut ? words.capOut : words.capOf(capped.share)}
                </span>
              </div>
            </div>
            <span className="ul-pct" data-out={capOut}>
              <span key={pct(capUsed)} className="ul-swap">
                {words.used(capUsed)}
              </span>
            </span>
          </div>
          <Gauge fill={capUsed} tone={capTone} style={now} />
        </div>
      )}

      {credits && (
        <div className="ul-credits">
          <Switch
            placement="end"
            label={words.extra}
            subtext={words.extraSub}
            checked={credits.on}
            onCheckedChange={(on) => onCredits?.(on)}
          />
          <div className="ul-fold" data-open={credits.on} inert={!credits.on}>
            <div className="ul-fold-in">
              <div className="ul-row ul-month">
                <span className="ul-sub">{words.monthly}</span>
                <span className="ul-pct">
                  <span key={credits.spent} className="ul-swap">
                    {words.of(words.money(credits.spent), words.money(credits.cap))}
                  </span>
                </span>
              </div>
              <Gauge fill={credits.cap > 0 ? Math.min(credits.spent / credits.cap, 1) : 0} tone="calm" thin />
            </div>
          </div>
        </div>
      )}

      <span className="ul-sr" role="status">
        {tone === 'calm' ? '' : line}
      </span>
    </div>
  );
}

/** One meter. With a style that sets --ul-now it also draws now, as a mark that stands taller than the bar. */
function Gauge({
  fill,
  tone,
  style,
  label,
  thin = false,
}: {
  fill: number;
  tone: UsageTone;
  style?: CSSProperties;
  label?: string;
  thin?: boolean;
}) {
  return (
    <div
      className="ul-gauge"
      data-tone={tone}
      data-thin={thin}
      data-now={Boolean(style)}
      style={{ ...style, '--ul-fill': fill } as CSSProperties}
      aria-hidden
    >
      {label && <span className="ul-now-label">{label}</span>}
      <span className="ul-track">
        <span className="ul-fill" />
      </span>
      {style && <span className="ul-now" />}
    </div>
  );
}
