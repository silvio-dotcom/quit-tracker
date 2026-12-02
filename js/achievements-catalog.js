const M = 60 * 1000;
const H = 60 * M;
const D = 24 * H;
const MO = 30 * D;
const Y = 365 * D;

/** Time smoke-free badges (absolute; max 1 year). */
export const TIME_ACHIEVEMENTS = [
  { id: 'time-5m', category: 'time', icon: '🕹️', title: '5 minutes', desc: 'Your first pixels of freedom.', ms: 5 * M },
  { id: 'time-10m', category: 'time', icon: '👾', title: '10 minutes', desc: 'Double digits smoke-free.', ms: 10 * M },
  { id: 'time-20m', category: 'time', icon: '💪', title: '20 minutes', desc: 'The hardest stretch — you did it.', ms: 20 * M },
  { id: 'time-30m', category: 'time', icon: '⭐', title: '30 minutes', desc: 'Half an hour clean.', ms: 30 * M },
  { id: 'time-45m', category: 'time', icon: '🪙', title: '45 minutes', desc: 'Almost an hour!', ms: 45 * M },
  { id: 'time-1h', category: 'time', icon: '⏱️', title: '1 hour', desc: 'A full hour smoke-free.', ms: H },
  { id: 'time-3h', category: 'time', icon: '🎮', title: '3 hours', desc: 'Three hours on the clock.', ms: 3 * H },
  { id: 'time-6h', category: 'time', icon: '🌤️', title: '6 hours', desc: 'Half a workday with no cigarette.', ms: 6 * H },
  { id: 'time-12h', category: 'time', icon: '🌙', title: '12 hours', desc: 'Half a day milestone.', ms: 12 * H },
  { id: 'time-24h', category: 'time', icon: '🌅', title: '24 hours', desc: 'A full day as a non-smoker.', ms: D },
  { id: 'time-3d', category: 'time', icon: '🔥', title: '3 days', desc: 'Nicotine is clearing out.', ms: 3 * D },
  { id: 'time-4d', category: 'time', icon: '🧱', title: '4 days', desc: 'Four days stacked up.', ms: 4 * D },
  { id: 'time-7d', category: 'time', icon: '📅', title: '7 days', desc: 'One week smoke-free.', ms: 7 * D },
  { id: 'time-10d', category: 'time', icon: '🔟', title: '10 days', desc: 'Double-digit days.', ms: 10 * D },
  { id: 'time-14d', category: 'time', icon: '🛡️', title: '2 weeks', desc: 'Habits start to shift.', ms: 14 * D },
  { id: 'time-21d', category: 'time', icon: '🎯', title: '21 days', desc: 'Three weeks strong.', ms: 21 * D },
  { id: 'time-1mo', category: 'time', icon: '🏅', title: '1 month', desc: 'A major milestone.', ms: MO },
  { id: 'time-2mo', category: 'time', icon: '⭐', title: '2 months', desc: 'Two months of freedom.', ms: 2 * MO },
  { id: 'time-3mo', category: 'time', icon: '💎', title: '3 months', desc: 'Real momentum.', ms: 3 * MO },
  { id: 'time-6mo', category: 'time', icon: '🚀', title: '6 months', desc: 'Half a year smoke-free.', ms: 6 * MO },
  { id: 'time-9mo', category: 'time', icon: '🌈', title: '9 months', desc: 'Nine strong months.', ms: 9 * MO },
  { id: 'time-1y', category: 'time', icon: '🎉', title: '1 year', desc: 'A full year as a non-smoker.', ms: Y },
];

/** Scaled to 1-year projection — titles/descriptions generated in badge-year-scale.js */
export const CIGS_SPECS = [
  { id: 'cigs-1', yearFraction: 0.004, icon: '🚭' },
  { id: 'cigs-5', yearFraction: 0.012, icon: '🕹️' },
  { id: 'cigs-10', yearFraction: 0.022, icon: '🔟' },
  { id: 'cigs-25', yearFraction: 0.04, icon: '🎮' },
  { id: 'cigs-first-pack', packFraction: 0.055, icon: '📦' },
  { id: 'cigs-50', yearFraction: 0.08, icon: '🌿' },
  { id: 'cigs-100', yearFraction: 0.12, icon: '💯' },
  { id: 'cigs-200', yearFraction: 0.17, icon: '🪙' },
  { id: 'cigs-5pack', packFraction: 0.22, icon: '📦' },
  { id: 'cigs-10pack', packFraction: 0.3, icon: '🎁' },
  { id: 'cigs-250', yearFraction: 0.38, icon: '🚬' },
  { id: 'cigs-500', yearFraction: 0.48, icon: '🏔️' },
  { id: 'cigs-750', yearFraction: 0.58, icon: '⛰️' },
  { id: 'cigs-1000', yearFraction: 0.68, icon: '🌟' },
  { id: 'cigs-1500', yearFraction: 0.78, icon: '💫' },
  { id: 'cigs-2500', yearFraction: 0.88, icon: '🔥' },
  { id: 'cigs-year', yearFraction: 1, icon: '🏰' },
];

export const MONEY_SPECS = [
  { id: 'money-5', yearFraction: 0.01, icon: '🪙' },
  { id: 'money-10', yearFraction: 0.025, icon: '💵' },
  { id: 'money-15', yearFraction: 0.04, icon: '🎮' },
  { id: 'money-25', yearFraction: 0.06, icon: '🪙' },
  { id: 'money-50', yearFraction: 0.09, icon: '💰' },
  { id: 'money-75', yearFraction: 0.13, icon: '👾' },
  { id: 'money-100', yearFraction: 0.17, icon: '💸' },
  { id: 'money-150', yearFraction: 0.23, icon: '🏦' },
  { id: 'money-250', yearFraction: 0.32, icon: '💎' },
  { id: 'money-500', yearFraction: 0.45, icon: '🎁' },
  { id: 'money-750', yearFraction: 0.58, icon: '🌟' },
  { id: 'money-1000', yearFraction: 0.7, icon: '🏆' },
  { id: 'money-2500', yearFraction: 0.85, icon: '👑' },
  { id: 'money-year', yearFraction: 1, icon: '🚀' },
];

export const TIMEBACK_SPECS = [
  { id: 'timeback-30m', yearFraction: 0.02, icon: '⏳' },
  { id: 'timeback-1h', yearFraction: 0.05, icon: '🕐' },
  { id: 'timeback-3h', yearFraction: 0.1, icon: '🕒' },
  { id: 'timeback-6h', yearFraction: 0.16, icon: '🌤️' },
  { id: 'timeback-12h', yearFraction: 0.24, icon: '🌙' },
  { id: 'timeback-1d', yearFraction: 0.32, icon: '📆' },
  { id: 'timeback-3d', yearFraction: 0.44, icon: '🗓️' },
  { id: 'timeback-1w', yearFraction: 0.56, icon: '📅' },
  { id: 'timeback-1mo', yearFraction: 0.7, icon: '🏅' },
  { id: 'timeback-3mo', yearFraction: 0.85, icon: '💎' },
  { id: 'timeback-year', yearFraction: 1, icon: '🎉' },
];

/** Cravings beaten — not scaled to profile. */
export const MISSION_ACHIEVEMENTS = [
  {
    id: 'mission-streak-7',
    category: 'mission',
    icon: '📅',
    title: '7-day mission streak',
    desc: 'Seven daily missions in a row.',
    count: 7,
    kind: 'streak',
  },
  {
    id: 'mission-total-30',
    category: 'mission',
    icon: '⭐',
    title: '30 missions done',
    desc: 'Thirty daily missions completed.',
    count: 30,
    kind: 'total',
  },
];

export const CRAVING_ACHIEVEMENTS = [
  {
    id: 'craving-first',
    category: 'craving',
    icon: '🆘',
    title: 'First craving beaten',
    desc: 'You rode out your first urge.',
    count: 1,
  },
  {
    id: 'craving-10',
    category: 'craving',
    icon: '🔥',
    title: '10 cravings beaten',
    desc: 'Ten battles won.',
    count: 10,
  },
  {
    id: 'craving-50',
    category: 'craving',
    icon: '👑',
    title: '50 cravings beaten',
    desc: 'A true craving champion.',
    count: 50,
  },
];

export function allBadgeTemplateIds() {
  return [
    ...TIME_ACHIEVEMENTS.map((a) => a.id),
    ...CIGS_SPECS.map((a) => a.id),
    ...MONEY_SPECS.map((a) => a.id),
    ...TIMEBACK_SPECS.map((a) => a.id),
    ...CRAVING_ACHIEVEMENTS.map((a) => a.id),
    ...MISSION_ACHIEVEMENTS.map((a) => a.id),
  ];
}