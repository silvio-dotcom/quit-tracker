import { cravingsBeatenCount } from './journal.js';

const MS_D = 24 * 60 * 60 * 1000;

function startOfWeek(d) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = (day + 6) % 7;
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - diff);
  return x;
}

function weekRange(offsetWeeks = 0, now = Date.now()) {
  const start = startOfWeek(new Date(now));
  start.setDate(start.getDate() + offsetWeeks * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start: start.getTime(), end: end.getTime() };
}

function inRange(at, start, end) {
  const t = new Date(at).getTime();
  return t >= start && t < end;
}

function cravingsInWeek(state, offset) {
  const { start, end } = weekRange(offset);
  const logs = state.cravings || [];
  const logged = logs.filter((c) => inRange(c.at, start, end));
  const beaten = logged.filter((c) => c.beaten);
  return { logged: logged.length, beaten: beaten.length };
}

const TIME_BUCKETS = [
  { id: 'night', label: 'Night', hours: [0, 1, 2, 3, 4, 5] },
  { id: 'morning', label: 'Morning', hours: [6, 7, 8, 9, 10, 11] },
  { id: 'afternoon', label: 'Afternoon', hours: [12, 13, 14, 15, 16, 17] },
  { id: 'evening', label: 'Evening', hours: [18, 19, 20, 21, 22, 23] },
];

export function cravingsByTimeBucket(state) {
  const counts = Object.fromEntries(TIME_BUCKETS.map((b) => [b.id, 0]));
  for (const c of state.cravings || []) {
    const h = new Date(c.at).getHours();
    const bucket = TIME_BUCKETS.find((b) => b.hours.includes(h));
    if (bucket) counts[bucket.id] += 1;
  }
  const max = Math.max(1, ...Object.values(counts));
  return TIME_BUCKETS.map((b) => ({
    ...b,
    count: counts[b.id],
    pct: (counts[b.id] / max) * 100,
  }));
}

export function topTriggers(state, limit = 5) {
  const tallies = {};
  for (const c of state.cravings || []) {
    const t = c.trigger || 'Other';
    tallies[t] = (tallies[t] || 0) + 1;
  }
  const sorted = Object.entries(tallies).sort((a, b) => b[1] - a[1]);
  const max = sorted[0]?.[1] || 1;
  return sorted.slice(0, limit).map(([trigger, count]) => ({
    trigger,
    count,
    pct: (count / max) * 100,
  }));
}

export function averageStrengthByWeek(state, weeks = 4, now = Date.now()) {
  const rows = [];
  for (let w = weeks - 1; w >= 0; w -= 1) {
    const { start, end } = weekRange(-w, now);
    const cravings = (state.cravings || []).filter((c) => inRange(c.at, start, end));
    const avg =
      cravings.length > 0
        ? cravings.reduce((s, c) => s + (Number(c.intensity) || 3), 0) / cravings.length
        : 0;
    const label = w === 0 ? 'This wk' : `${w}w ago`;
    rows.push({ label, avg, hasData: cravings.length > 0 });
  }
  return rows;
}

export function buildInsightsSummary(state, now = Date.now()) {
  const thisWeek = cravingsInWeek(state, 0);
  const lastWeek = cravingsInWeek(state, -1);
  const totalBeat = cravingsBeatenCount(state);
  const beatRate =
    thisWeek.logged > 0 ? Math.round((thisWeek.beaten / thisWeek.logged) * 100) : null;
  return {
    thisWeek,
    lastWeek,
    totalBeat,
    beatRate,
    timeBuckets: cravingsByTimeBucket(state),
    triggers: topTriggers(state),
    strengthTrend: averageStrengthByWeek(state, 4, now),
    slips: [...(state.slips || [])].slice(0, 20),
    hasCravings: (state.cravings || []).length > 0,
  };
}

/** Hour of day with most cravings (0-23), needs >= minLogs. */
export function peakCravingHour(state, minLogs = 5) {
  const logs = state.cravings || [];
  if (logs.length < minLogs) return null;
  const counts = new Array(24).fill(0);
  for (const c of logs) {
    counts[new Date(c.at).getHours()] += 1;
  }
  let best = 0;
  let hour = 12;
  counts.forEach((n, h) => {
    if (n > best) {
      best = n;
      hour = h;
    }
  });
  return hour;
}