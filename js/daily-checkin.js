import { localDateKey } from './missions.js';

export function normalizeCheckIns(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const row of arr) {
    if (!row?.date) continue;
    const mood = Math.min(5, Math.max(1, Number(row.mood) || 3));
    const cravingsToday = Math.max(0, Math.min(99, Number(row.cravingsToday ?? row.cravings ?? 0)));
    out.push({
      id: String(row.id || row.date),
      date: row.date,
      mood,
      cravingsToday,
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

export function checkInForDate(state, dateKey = localDateKey()) {
  return (state.dailyCheckIns || []).find((c) => c.date === dateKey) || null;
}

export function saveDailyCheckIn(state, { mood, cravingsToday }, uid, dateKey = localDateKey()) {
  if (!state.dailyCheckIns) state.dailyCheckIns = [];
  const existing = state.dailyCheckIns.findIndex((c) => c.date === dateKey);
  const row = {
    id: existing >= 0 ? state.dailyCheckIns[existing].id : uid(),
    date: dateKey,
    mood: Math.min(5, Math.max(1, Number(mood) || 3)),
    cravingsToday: Math.max(0, Math.min(99, Number(cravingsToday) || 0)),
  };
  if (existing >= 0) state.dailyCheckIns[existing] = row;
  else state.dailyCheckIns.unshift(row);
  return row;
}