import { MISSION_POOL } from './missions-catalog.js';

export function localDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function missionForDate(dateKey = localDateKey(), pool = MISSION_POOL) {
  let h = 0;
  for (const c of dateKey) h = (h * 31 + c.charCodeAt(0)) | 0;
  return pool[Math.abs(h) % pool.length];
}

export function missionCompletedOn(state, dateKey) {
  return (state.missionLog || []).some((e) => e.date === dateKey);
}

export function totalMissionsCompleted(state) {
  return (state.missionLog || []).length;
}

export function computeMissionStreak(state, now = new Date()) {
  const log = [...(state.missionLog || [])].map((e) => e.date).sort();
  if (!log.length) return 0;
  const set = new Set(log);
  let streak = 0;
  const cursor = new Date(now);
  for (;;) {
    const key = localDateKey(cursor);
    if (!set.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function completeMission(state, dateKey = localDateKey(), uid) {
  if (missionCompletedOn(state, dateKey)) return null;
  const mission = missionForDate(dateKey);
  if (!state.missionLog) state.missionLog = [];
  state.missionLog.push({ id: uid(), date: dateKey, missionId: mission.id });
  state.missionStreak = computeMissionStreak(state);
  return mission;
}

export function normalizeMissionLog(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  const seen = new Set();
  for (const row of arr) {
    if (!row?.date || !row?.missionId) continue;
    if (seen.has(row.date)) continue;
    seen.add(row.date);
    out.push({ id: String(row.id || row.date), date: row.date, missionId: row.missionId });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}