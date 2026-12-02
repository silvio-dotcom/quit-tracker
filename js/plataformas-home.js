import { CURRENCIES } from './constants.js';
import {
  cigarettesAvoided,
  moneySaved,
  formatMoney,
  msSinceQuit,
  currentStreakDays,
} from './stats.js';
import { chipStatuses, highestEarnedChip, nextChipTarget, isAtMaxChip, formatChipRemaining } from './chips.js';
import { allChipTiers } from './chips.js';
import { getCurrentRank, getNextRank, rankMetrics, formatSmokeFreeRequirement } from './ranks.js';
import { xpLevelProgress } from './xp.js';
import { getNextHealthMilestone, formatCountdown } from './next-up.js';
import { healthProgress } from './stats.js';
import { htmlPixelDias, htmlPixelifyWord, padDaysHud } from './plataformas-text.js';
import { renderPixelCoin } from './chip-art.js';
import { cravingsBeatenCount } from './journal.js';
import { shouldReduceMotion } from './a11y.js';

const MS_D = 24 * 60 * 60 * 1000;
const PATH_BLOCKS = 14;

function $(sel) {
  return document.querySelector(sel);
}

function setHtml(sel, html) {
  const el = $(sel);
  if (el) el.innerHTML = html;
}

function setText(sel, text) {
  const el = $(sel);
  if (el) el.textContent = text;
}

/** Progress 0–100 between previous chip tier and next target. */
export function chipIntervalProgress(state, now = Date.now()) {
  if (!state.profile.quitDate) return { pct: 0, next: null, prevMs: 0 };
  const quit = new Date(state.profile.quitDate).getTime();
  const elapsed = now - quit;
  const next = nextChipTarget(state, now);
  if (!next) return { pct: 100, next: null, prevMs: elapsed };
  const earned = highestEarnedChip(state, now);
  const prevMs = earned ? earned.tier.ms : 0;
  const span = next.tier.ms - prevMs;
  const into = elapsed - prevMs;
  const pct = span > 0 ? Math.min(100, Math.max(0, (into / span) * 100)) : 0;
  return { pct, next, prevMs, remainingMs: next.remainingMs };
}

export function renderChipPathBlocks(state, now = Date.now()) {
  const root = $('#plat-chip-path-blocks');
  if (!root) return;
  if (!state.profile.quitDate) {
    root.innerHTML = '';
    return;
  }
  const { pct, next } = chipIntervalProgress(state, now);
  const filled = Math.round((pct / 100) * PATH_BLOCKS);
  const blocks = [];
  for (let i = 0; i < PATH_BLOCKS; i += 1) {
    blocks.push(i < filled ? '<i class="used" aria-hidden="true"></i>' : '<i class="rem" aria-hidden="true"></i>');
  }
  root.innerHTML = blocks.join('');
  const headTarget = $('#plat-path-target');
  const headEta = $('#plat-path-eta');
  if (isAtMaxChip(state, now)) {
    if (headTarget) headTarget.innerHTML = htmlPixelifyWord('MAX');
    if (headEta) headEta.textContent = 'Level complete';
  } else if (next) {
    if (headTarget) headTarget.textContent = next.tier.label;
    if (headEta) headEta.textContent = `${formatCountdown(next.remainingMs)} left · ${Math.round(pct)}%`;
  }
}

export function renderPlataformasStage(state, now = Date.now()) {
  const stage = $('#plat-stage');
  if (!stage || !state.profile.quitDate) return;
  const earned = highestEarnedChip(state, now);
  const next = nextChipTarget(state, now);
  const atMax = isAtMaxChip(state, now);
  const coinSize = 49;
  let coinHtml = '';
  const spin = !shouldReduceMotion(state);
  if (earned) {
    coinHtml = renderPixelCoin(earned.tier, { size: coinSize, mode: 'earned', idleSpin: spin });
  } else if (next) {
    coinHtml = renderPixelCoin(next.tier, { size: coinSize, mode: 'next', progress: next.progress, idleSpin: spin });
  }
  const goalBlock = atMax
    ? '<div class="plat-block goal" aria-hidden="true">★</div>'
    : '<div class="plat-block goal" aria-hidden="true">→</div>';
  stage.innerHTML = `<div class="plat-stage-coin">${coinHtml}</div>
    <div class="plat-stage-blocks">
      <div class="plat-block step" aria-hidden="true"></div>
      <div class="plat-block step" aria-hidden="true"></div>
      ${goalBlock}
    </div>`;
  const tag = $('#plat-medal-tag');
  if (tag) {
    if (earned) {
      const name = earned.tier.notifyLabel;
      tag.innerHTML = `Badge: <b>${name}</b>`;
    } else {
      tag.innerHTML = 'Badge: <b>24 hours</b>';
    }
  }
}

export function renderPlataformasHealthSign(state, now = Date.now()) {
  const k = $('#plat-health-kicker');
  const p = $('#plat-health-body');
  if (!k || !p || !state.profile.quitDate) return;
  const items = healthProgress(now, state.profile.quitDate);
  const recentDone = [...items].reverse().find((m) => m.done);
  const next = getNextHealthMilestone(state, now);
  if (recentDone) {
    k.textContent = `HEALTH+ ${recentDone.title}`.toUpperCase();
    p.textContent = recentDone.displayBenefit;
  } else if (next) {
    k.textContent = `HEALTH+ ${next.title}`.toUpperCase();
    p.textContent = next.displayBenefit;
  } else {
    k.textContent = 'HEALTH+';
    p.textContent = 'Keep it smoke-free — every minute counts.';
  }
}

export function renderPlataformasPipeRank(state, now = Date.now()) {
  const el = $('#plat-pipe-rank');
  if (!el) return;
  const metrics = rankMetrics(state, now);
  const next = getNextRank(metrics);
  if (!next) {
    el.innerHTML = `<div class="rank-marker" aria-hidden="true"><div class="stem"></div><div class="plaque"></div></div>
      <div class="txt">Max rank reached — ${htmlPixelifyWord('legend')}</div>`;
    return;
  }
  const req = formatSmokeFreeRequirement(next.smokeFreeMs);
  el.innerHTML = `<div class="rank-marker" aria-hidden="true"><div class="stem"></div><div class="plaque"></div></div>
    <div class="txt">Next rank:<br><b>${htmlPixelifyWord(next.name.toUpperCase())}</b> ${req}</div>`;
}

export function renderPlataformasHud(state, now = Date.now()) {
  if (!state.profile.quitDate) return;
  const days = currentStreakDays(state, now);
  const earnedCount = chipStatuses(state, now).filter((s) => s.earned).length;
  const totalChips = allChipTiers().length;
  const xp = xpLevelProgress(state, now);
  const saved = formatMoney(moneySaved(state, now), state.profile.currency, CURRENCIES);
  const daysEl = $('#plat-hud-days');
  setText('#plat-hud-days', padDaysHud(days));
  if (daysEl) daysEl.setAttribute('aria-label', `${days} days smoke-free`);
  const coinsEl = $('#plat-hud-coins');
  setText('#plat-hud-coins', `${earnedCount}/${totalChips}`);
  if (coinsEl) coinsEl.setAttribute('aria-label', `${earnedCount} of ${totalChips} badges earned`);
  const moneyEl = $('#plat-hud-money');
  setText('#plat-hud-money', saved);
  if (moneyEl) moneyEl.setAttribute('aria-label', `${saved} saved`);
  const levelEl = $('#plat-hud-level');
  setText('#plat-hud-level', String(xp.level));
  if (levelEl) levelEl.setAttribute('aria-label', `Level ${xp.level}`);
  const diasLabel = $('#plat-hud-dias-label');
  if (diasLabel) diasLabel.innerHTML = htmlPixelDias();
  const heroDias = $('#plat-hero-dias');
  if (heroDias) heroDias.innerHTML = htmlPixelDias();
}

export function renderPlataformasHeroCounter(state, now = Date.now()) {
  const n = $('#plat-hero-days');
  const sub = $('#plat-hero-sub');
  if (!n || !state.profile.quitDate) return;
  const ms = msSinceQuit(state.profile, now);
  const days = Math.floor(ms / MS_D);
  n.textContent = String(days);
  const remMs = ms % MS_D;
  const h = Math.floor(remMs / (60 * 60 * 1000));
  const m = Math.floor((remMs % (60 * 60 * 1000)) / (60 * 1000));
  const xp = xpLevelProgress(state, now);
  const title = xp.title.charAt(0) + xp.title.slice(1).toLowerCase();
  if (sub) sub.textContent = `+${h} h ${m} min · ${title}`;
}

export function renderPlataformasBrickStats(state, now = Date.now()) {
  setText('#plat-stat-cigs', cigarettesAvoided(state, now).toLocaleString());
  const metrics = rankMetrics(state, now);
  const rank = getCurrentRank(metrics);
  const rankEl = $('#plat-stat-rank');
  if (rankEl) rankEl.textContent = rank.name;
}

export function renderPlataformasCravingHud(state) {
  const el = $('#plat-craving-wins');
  if (el) el.textContent = String(cravingsBeatenCount(state));
}

export function renderPlataformasHome(state, now = Date.now()) {
  renderPlataformasHud(state, now);
  renderPlataformasHeroCounter(state, now);
  renderPlataformasStage(state, now);
  renderChipPathBlocks(state, now);
  renderPlataformasBrickStats(state, now);
  renderPlataformasCravingHud(state);
  renderPlataformasHealthSign(state, now);
  renderPlataformasPipeRank(state, now);
}
