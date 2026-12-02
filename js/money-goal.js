import { moneySaved, msSinceQuit } from './stats.js';

export function normalizeMoneyGoal(state) {
  const g = state.moneyGoal;
  if (!g || typeof g !== 'object') {
    return { active: null, history: [] };
  }
  const active = g.active
    ? {
        id: String(g.active.id || 'goal'),
        title: String(g.active.title || 'My reward').slice(0, 80),
        amount: Math.max(1, Number(g.active.amount) || 1),
        emoji: String(g.active.emoji || '🎁').slice(0, 4),
      }
    : null;
  const history = Array.isArray(g.history)
    ? g.history.map((h) => ({
        title: String(h.title || ''),
        amount: Number(h.amount) || 0,
        emoji: String(h.emoji || '🎉'),
        reachedAt: h.reachedAt || null,
      }))
    : [];
  return { active, history };
}

export function goalProgress(state, now = Date.now(), formatMoneyFn) {
  const { active } = normalizeMoneyGoal(state);
  if (!active) return null;
  const saved = moneySaved(state, now);
  const pct = Math.min(100, (saved / active.amount) * 100);
  const remaining = Math.max(0, active.amount - saved);
  const ms = msSinceQuit(state.profile, now);
  let eta = null;
  if (saved > 0 && ms > 0 && remaining > 0) {
    const rate = saved / ms;
    const etaMs = remaining / rate;
    eta = new Date(now + etaMs);
  } else if (remaining <= 0) {
    eta = new Date(now);
  }
  const reached = saved >= active.amount;
  return {
    ...active,
    saved,
    pct,
    remaining,
    eta,
    reached,
    savedLabel: formatMoneyFn ? formatMoneyFn(saved, state.profile.currency) : `$${saved.toFixed(2)}`,
    targetLabel: formatMoneyFn ? formatMoneyFn(active.amount, state.profile.currency) : `$${active.amount}`,
  };
}

export function setActiveGoal(state, { title, amount, emoji }, uid) {
  if (!state.moneyGoal) state.moneyGoal = { active: null, history: [] };
  state.moneyGoal.active = {
    id: uid(),
    title: String(title || 'My reward').trim().slice(0, 80),
    amount: Math.max(1, Number(amount) || 1),
    emoji: emoji || '🎁',
  };
}

export function markGoalReached(state, now = Date.now()) {
  const { active, history } = normalizeMoneyGoal(state);
  if (!active) return false;
  if (!state.moneyGoal) state.moneyGoal = { active: null, history: [] };
  state.moneyGoal.history = [
    {
      title: active.title,
      amount: active.amount,
      emoji: active.emoji,
      reachedAt: new Date(now).toISOString(),
    },
    ...history,
  ];
  state.moneyGoal.active = null;
  return true;
}