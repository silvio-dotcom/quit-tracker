import { cigarettesAvoided, moneySaved, formatDuration, msSinceQuit } from './stats.js';
import { formatMoney } from './stats.js';
import { CURRENCIES } from './constants.js';
import { getCurrentRank, rankMetrics } from './ranks.js';

export function normalizeBuddyName(name) {
  const t = String(name || '').trim().slice(0, 40);
  return t || '';
}

export function buildBuddyUpdateText(state, now = Date.now(), buddyName = '') {
  if (!state?.profile?.quitDate) {
    return 'I started tracking my smoke-free journey with Quit Tracker.';
  }
  const ms = msSinceQuit(state.profile, now);
  const dur = formatDuration(ms).label;
  const cigs = cigarettesAvoided(state, now);
  const money = formatMoney(moneySaved(state, now), state.profile.currency, CURRENCIES);
  const rank = getCurrentRank(rankMetrics(state, now));
  const who = normalizeBuddyName(buddyName);
  const hey = who ? `Hey ${who}!` : 'Hey!';
  return `${hey} Quick smoke-free update: ${dur} · ${cigs.toLocaleString('en-US')} cigs avoided · ${money} saved · rank ${rank.name}. (Sent from Quit Tracker — on my device only.)`;
}