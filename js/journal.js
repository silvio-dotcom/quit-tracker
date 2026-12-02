/** On-device craving logs, slips, and quit reasons (v32). */

export const CRAVING_TRIGGERS = [
  'Coffee',
  'Stress',
  'After meal',
  'Alcohol',
  'Social',
  'Boredom',
  'Other',
];

export const MAX_REASONS = 5;
const MS_D = 24 * 60 * 60 * 1000;

export function normalizeReasons(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const row of arr) {
    if (!row || typeof row !== 'object') continue;
    const text = String(row.text ?? '').trim().slice(0, 160);
    if (!text) continue;
    const id = String(row.id || `${Date.now()}-${out.length}`);
    out.push({ id, text });
    if (out.length >= MAX_REASONS) break;
  }
  return out;
}

export function normalizeCravings(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const row of arr) {
    if (!row || typeof row !== 'object') continue;
    const at = row.at ? new Date(row.at).toISOString() : new Date().toISOString();
    const intensity = Math.min(5, Math.max(1, Number(row.intensity) || 3));
    let trigger = String(row.trigger ?? 'Other');
    if (!CRAVING_TRIGGERS.includes(trigger)) trigger = 'Other';
    const beaten =
      row.beaten === true || row.resisted === true
        ? true
        : row.beaten === false || row.resisted === false
          ? false
          : Boolean(row.beaten ?? row.resisted);
    out.push({
      id: String(row.id || at),
      at,
      intensity,
      trigger,
      beaten,
    });
  }
  return out.sort((a, b) => new Date(b.at) - new Date(a.at));
}

export function normalizeSlips(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const row of arr) {
    if (!row || typeof row !== 'object') continue;
    const at = row.at ? new Date(row.at).toISOString() : new Date().toISOString();
    const count = Math.min(99, Math.max(1, Number(row.count) || 1));
    out.push({ id: String(row.id || at), at, count });
  }
  return out.sort((a, b) => new Date(b.at) - new Date(a.at));
}

export function cravingsBeatenCount(state) {
  return (state.cravings || []).filter((c) => c.beaten).length;
}

export function lastSlipAtMs(state) {
  const slips = state.slips || [];
  if (!slips.length) return null;
  return slips.reduce((max, s) => Math.max(max, new Date(s.at).getTime()), 0);
}

/** Anchor for “streak since last slip” (quit date if no slips). */
export function streakAnchorMs(state) {
  const slip = lastSlipAtMs(state);
  if (slip != null) return slip;
  if (!state.profile?.quitDate) return null;
  return new Date(state.profile.quitDate).getTime();
}

export function msSinceStreakAnchor(state, now = Date.now()) {
  const anchor = streakAnchorMs(state);
  if (anchor == null) return 0;
  return Math.max(0, now - anchor);
}

export function streakDaysSinceSlip(state, now = Date.now()) {
  return Math.floor(msSinceStreakAnchor(state, now) / MS_D);
}

export function addCravingLog(state, { intensity, trigger, beaten }, uid) {
  if (!state.cravings) state.cravings = [];
  const entry = {
    id: uid(),
    at: new Date().toISOString(),
    intensity: Math.min(5, Math.max(1, Number(intensity) || 3)),
    trigger: CRAVING_TRIGGERS.includes(trigger) ? trigger : 'Other',
    beaten: Boolean(beaten),
  };
  state.cravings.unshift(entry);
  return entry;
}

export function addSlip(state, count, uid) {
  if (!state.slips) state.slips = [];
  const entry = {
    id: uid(),
    at: new Date().toISOString(),
    count: Math.min(99, Math.max(1, Number(count) || 1)),
  };
  state.slips.unshift(entry);
  return entry;
}

export function setReasons(state, reasons) {
  state.reasons = normalizeReasons(reasons);
}

/** Short value for "Since last slip: 12 days" (no repeated phrase). */
export function formatStreakSinceSlipShort(state, now = Date.now()) {
  const slips = state.slips?.length || 0;
  if (!slips) return 'No slips yet';
  const days = streakDaysSinceSlip(state, now);
  if (days >= 1) return `${days} day${days === 1 ? '' : 's'}`;
  const ms = msSinceStreakAnchor(state, now);
  const hours = Math.floor(ms / (60 * 60 * 1000));
  if (hours >= 1) return `${hours} hour${hours === 1 ? '' : 's'}`;
  const mins = Math.floor(ms / (60 * 1000));
  return `${mins} min`;
}

export function formatStreakSinceSlipLine(state, now = Date.now()) {
  const days = streakDaysSinceSlip(state, now);
  if (days >= 1) return `${days} day${days === 1 ? '' : 's'} since last slip`;
  const ms = msSinceStreakAnchor(state, now);
  const slips = state.slips?.length || 0;
  if (!slips) return 'No slips yet';
  const hours = Math.floor(ms / (60 * 60 * 1000));
  if (hours >= 1) return `${hours} h since last slip`;
  const mins = Math.floor(ms / (60 * 1000));
  return `${mins} min since last slip`;
}