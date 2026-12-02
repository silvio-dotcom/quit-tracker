import { msSinceQuit, cigarettesAvoided, moneySaved, formatDuration, formatMoney } from './stats.js';
import { getCurrentRank, rankMetrics } from './ranks.js';
import { CURRENCIES } from './constants.js';
import { buildShareMessage, formatTimeBack } from './share-message.js';
import { isNativePlatform } from './platform.js';
import { highestEarnedChip } from './chips.js';
import { drawChipOnCanvas } from './chip-art.js';
import { badgeDisplayTitle } from './achievements.js';
import { shareImageNative } from './share-native.js';

export const SHARE_CARD_W = 1080;
export const SHARE_CARD_H = 1350;

function pixelFrame(ctx, x, y, w, h) {
  ctx.fillStyle = '#5c94fc';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 14;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
  ctx.fillStyle = '#fce0a8';
  ctx.fillRect(x + 28, y + 28, w - 56, h - 56);
  ctx.strokeStyle = '#c84c0c';
  ctx.lineWidth = 10;
  ctx.strokeRect(x + 38, y + 38, w - 76, h - 76);
}

async function loadPixelFont() {
  try {
    await document.fonts.load('18px "Press Start 2P"');
    await document.fonts.load('600 24px "Pixelify Sans"');
  } catch {
    /* fallback */
  }
}

/**
 * Pure stats for tests (no canvas).
 * @param {'progress'|'badge'|'rank'|'goal'} kind
 */
export function buildShareCardRenderData(state, now = Date.now(), kind = 'progress', extra = {}) {
  const ms = state.profile?.quitDate ? msSinceQuit(state.profile, now) : 0;
  const cur = state.profile?.currency || 'USD';
  const cigs = cigarettesAvoided(state, now);
  const money = moneySaved(state, now);
  const rank = getCurrentRank(rankMetrics(state, now));
  const days = Math.floor(ms / (24 * 60 * 60 * 1000));
  const base = {
    kind,
    daysSmokeFree: days,
    durationLabel: state.profile?.quitDate ? formatDuration(ms).label : '—',
    cigarettesAvoided: cigs,
    moneySaved: money,
    moneyLabel: formatMoney(money, cur, CURRENCIES),
    rankName: rank.name,
    rankIcon: rank.icon,
    headline: '',
    subhead: '',
    accentIcon: '',
  };
  if (kind === 'badge' && extra.achievement) {
    const a = extra.achievement;
    base.headline = badgeDisplayTitle(a, cur);
    base.subhead = 'Medal unlocked';
    base.accentIcon = a.icon || '🏅';
    return base;
  }
  if (kind === 'rank') {
    base.headline = rank.name;
    base.subhead = extra.tagline || rank.tagline || 'Rank milestone';
    base.accentIcon = rank.icon || '🏆';
    return base;
  }
  if (kind === 'goal') {
    base.headline = extra.title || 'Reward goal';
    base.subhead = extra.reached ? 'Goal reached!' : 'Saving up';
    base.accentIcon = extra.emoji || '🎁';
    return base;
  }
  base.headline = 'Smoke-free';
  base.subhead = formatTimeBack(cigs).replace(' of life back', ' time back');
  base.accentIcon = rank.icon;
  return base;
}

function drawWordmark(ctx, w, h) {
  ctx.fillStyle = '#1f3c8c';
  ctx.font = '20px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Quit Tracker', w / 2, h - 54);
  ctx.textAlign = 'left';
}

function drawStatsBlock(ctx, state, now, yStart = 520) {
  const cur = state.profile.currency || 'USD';
  const cigs = cigarettesAvoided(state, now);
  const money = formatMoney(moneySaved(state, now), cur, CURRENCIES);
  const ms = msSinceQuit(state.profile, now);
  const dur = formatDuration(ms).label;
  const lines = [
    `Smoke-free: ${dur.length > 28 ? dur.slice(0, 28) : dur}`,
    `Cigs avoided: ${cigs.toLocaleString('en-US')}`,
    `Money saved: ${money}`,
  ];
  ctx.font = '600 28px "Pixelify Sans", system-ui, sans-serif';
  ctx.fillStyle = '#111';
  let y = yStart;
  for (const line of lines) {
    ctx.fillText(line, 80, y);
    y += 52;
  }
}

export async function renderShareCardPng(state, now = Date.now(), kind = 'progress', extra = {}) {
  const meta = buildShareCardRenderData(state, now, kind, extra);
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_CARD_W;
  canvas.height = SHARE_CARD_H;
  const ctx = canvas.getContext('2d');
  const W = SHARE_CARD_W;
  const H = SHARE_CARD_H;

  await loadPixelFont();
  ctx.fillStyle = '#5c94fc';
  ctx.fillRect(0, 0, W, H);
  pixelFrame(ctx, 48, 48, W - 96, H - 96);

  ctx.fillStyle = '#1f3c8c';
  ctx.font = '32px "Press Start 2P", monospace';
  ctx.fillText('SMOKE FREE', 80, 140);
  ctx.font = '600 26px "Pixelify Sans", system-ui, sans-serif';
  ctx.fillStyle = '#7a2b00';
  ctx.fillText(meta.subhead, 80, 182);

  ctx.font = '44px "Press Start 2P", monospace';
  ctx.fillStyle = '#c84c0c';
  const head = meta.headline.length > 18 ? `${meta.headline.slice(0, 18)}…` : meta.headline;
  ctx.fillText(head, 80, 280);

  ctx.font = '120px "Pixelify Sans", system-ui, sans-serif';
  ctx.fillStyle = '#111';
  const icon = meta.accentIcon || '⭐';
  ctx.fillText(icon, W - 200, 300);

  if (kind === 'progress' && state.profile?.quitDate) {
    const chip = highestEarnedChip(state, now);
    if (chip) {
      await drawChipOnCanvas(ctx, chip.tier, W - 220, 360, 140);
    }
  }

  drawStatsBlock(ctx, state, now);

  if (kind === 'rank') {
    ctx.font = '600 30px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillText(`Rank: ${meta.rankName}`, 80, 720);
  }

  drawWordmark(ctx, W, H);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not create image'));
    }, 'image/png');
  });
}

/** @deprecated alias */
export const renderSharePng = (state, now) => renderShareCardPng(state, now, 'progress');

export function shareMessageForKind(state, now, kind, extra) {
  if (kind === 'badge' && extra.achievement) {
    const title = badgeDisplayTitle(extra.achievement, state.profile.currency);
    return `I earned the ${title} medal in Quit Tracker!`;
  }
  if (kind === 'rank') {
    const rank = getCurrentRank(rankMetrics(state, now));
    return `I reached rank ${rank.name} in Quit Tracker!`;
  }
  if (kind === 'goal') {
    return `I hit my reward goal “${extra.title || 'reward'}” with savings from not smoking — Quit Tracker`;
  }
  return buildShareMessage(state, now);
}

export async function shareProgressPayload(state, text, blob, title = 'My smoke-free progress') {
  const file = new File([blob], 'quit-tracker-card.png', { type: 'image/png' });

  if (navigator.share) {
    try {
      const base = { title, text };
      if (navigator.canShare?.({ ...base, files: [file] })) {
        await navigator.share({ ...base, files: [file] });
        return 'shared';
      }
      await navigator.share(base);
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }

  if (isNativePlatform()) {
    try {
      const ok = await shareImageNative(blob, { title, text });
      if (ok) return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
    const Share = window.Capacitor?.Plugins?.Share;
    if (Share?.share) {
      try {
        await Share.share({ title, text, dialogTitle: title });
        return 'shared';
      } catch {
        /* fall through */
      }
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'quit-tracker-card.png';
    a.click();
    URL.revokeObjectURL(url);
    return 'copy-download';
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'quit-tracker-card.png';
  a.click();
  URL.revokeObjectURL(url);
  return 'download';
}

export async function copyShareText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

export function prepareShareContent(state, now = Date.now(), kind = 'progress', extra = {}) {
  const text = shareMessageForKind(state, now, kind, extra);
  return { text, kind, extra, render: () => renderShareCardPng(state, now, kind, extra) };
}