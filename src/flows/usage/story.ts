/* Everything the flow shows, in one place. The product, the plan and the card are made up. */

export const PRODUCT = 'Collider AI';
export const PLAN = 'Pro';
export const RESETS = 'Wednesday 2:00 AM';

/** The week starts at the reset, so its first day is the reset's day. */
export const WEEKDAYS = ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday'];

/**
 * How much of the weekly limit each day of this week takes. It starts slow and picks up mid-week, as a real week does
 * when a deadline lands, and the six days add up to the whole limit: it runs out on the Tuesday, a day before the reset.
 */
export const DAY_USE = [0.07, 0.11, 0.13, 0.24, 0.27, 0.18, 0];

/** Of the week's use, how much went to agents: the rest went to chats. */
export const AGENTS = 0.8;
/** The heavy model's use, as a share of its own cap, for each share of the weekly limit used. */
export const DEEP_RATE = 0.9;
export const DEEP_SHARE = 0.5;

/** Monthly caps to pick from when extra credits go on. */
export const CAPS = [20, 40, 100] as const;
export const CAP_PICK = 40;
export const CARD = 'Visa ending 4242';

/** What credits spend once they carry on, step by step. */
export const SPEND = [1.2, 2.8, 4.6, 6.4];

export const NAV = [
  { id: 'general', label: 'General' },
  { id: 'account', label: 'Account' },
  { id: 'billing', label: 'Billing' },
  { id: 'usage', label: 'Usage' },
  { id: 'connectors', label: 'Connectors' },
  { id: 'privacy', label: 'Privacy' },
] as const;
