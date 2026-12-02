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

const FRAME = 64;
const INSET = 112;

function drawFrame(ctx, w, h) {
  ctx.fillStyle = '#5c94fc';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 16;
  ctx.strokeRect(FRAME / 2, FRAME / 2, w - FRAME, h - FRAME);
  const ix = INSET;
  const iy = INSET;
  const iw = w - INSET * 2;
  const ih = h - INSET * 2;
  ctx.fillStyle = '#fce0a8';
  ctx.fillRect(ix, iy, iw, ih);
  ctx.strokeStyle = '#c84c0c';
  ctx.lineWidth = 12;
  ctx.strokeRect(ix + 8, iy + 8, iw - 16, ih - 16);
  return { ix, iy, iw, ih };
}

async function loadShareFonts() {
  try {
    await document.fonts.load('600 14px Nunito');
    await document.fonts.load('700 14px Nunito');
    await document.fonts.load('700 52px "Pixelify Sans"');
    await document.fonts.load('700 36px "Pixelify Sans"');
  } catch {
    /* fallback */
  }
}

const READABLE = 'Nunito, system-ui, sans-serif';
const DISPLAY = '"Pixelify Sans", system-ui, sans-serif';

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
  base.headline = `${days} DAYS`;
  base.subhead = 'SMOKE-FREE';
  base.accentIcon = rank.icon;
  return base;
}

function drawStatBrick(ctx, x, y, w, h, kicker, value) {
  ctx.fillStyle = '#fff8e8';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 6;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.textAlign = 'left';
  ctx.font = `700 14px ${READABLE}`;
  ctx.fillStyle = '#4a1600';
  ctx.fillText(kicker, x + 14, y + 36);
  ctx.font = `700 20px ${READABLE}`;
  ctx.fillStyle = '#111';
  const val = value.length > 14 ? `${value.slice(0, 13)}…` : value;
  ctx.fillText(val, x + 14, y + 78);
}

function drawWordmark(ctx, cx, bottomY) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1f3c8c';
  ctx.font = `700 16px ${READABLE}`;
  ctx.fillText('Quit Tracker', cx, bottomY);
  ctx.textAlign = 'left';
}

export async function renderShareCardPng(state, now = Date.now(), kind = 'progress', extra = {}) {
  const meta = buildShareCardRenderData(state, now, kind, extra);
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_CARD_W;
  canvas.height = SHARE_CARD_H;
  const ctx = canvas.getContext('2d');
  const W = SHARE_CARD_W;
  const H = SHARE_CARD_H;

  await loadShareFonts();
  const { ix, iy, iw, ih } = drawFrame(ctx, W, H);
  const cx = ix + iw / 2;

  ctx.textAlign = 'center';

  if (kind === 'progress') {
    ctx.font = `700 52px ${DISPLAY}`;
    ctx.fillStyle = '#c84c0c';
    ctx.fillText(meta.headline, cx, iy + 120);
    ctx.font = `700 32px ${DISPLAY}`;
    ctx.fillStyle = '#1f3c8c';
    ctx.fillText(meta.subhead, cx, iy + 175);
  } else {
    ctx.font = '120px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillStyle = '#111';
    ctx.fillText(meta.accentIcon || '⭐', cx, iy + 130);
    ctx.font = '700 36px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillStyle = '#c84c0c';
    const head = meta.headline.length > 16 ? `${meta.headline.slice(0, 15)}…` : meta.headline;
    ctx.fillText(head, cx, iy + 200);
    ctx.font = `600 22px ${READABLE}`;
    ctx.fillStyle = '#4a1600';
    ctx.fillText(meta.subhead, cx, iy + 248);
  }

  const cur = state.profile?.currency || 'USD';
  const cigs = cigarettesAvoided(state, now);
  const money = formatMoney(moneySaved(state, now), cur, CURRENCIES);
  const timeBack = formatTimeBack(cigs).replace(' of life back', '');
  const brickY = iy + 290;
  const gap = 16;
  const brickW = (iw - gap * 2 - 32) / 3;
  const brickH = 110;
  const bx = ix + 16;
  drawStatBrick(ctx, bx, brickY, brickW, brickH, 'CIGS AVOIDED', cigs.toLocaleString('en-US'));
  drawStatBrick(ctx, bx + brickW + gap, brickY, brickW, brickH, 'MONEY SAVED', money);
  drawStatBrick(ctx, bx + (brickW + gap) * 2, brickY, brickW, brickH, 'TIME BACK', timeBack);

  const artY = brickY + brickH + 56;
  const chip = kind === 'progress' ? highestEarnedChip(state, now) : null;
  if (chip) {
    await drawChipOnCanvas(ctx, chip.tier, cx - 90, artY, 180);
  } else {
    ctx.font = '100px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillText(meta.accentIcon || getCurrentRank(rankMetrics(state, now)).icon, cx, artY + 100);
  }

  if (kind === 'rank') {
    ctx.font = `600 22px ${READABLE}`;
    ctx.fillStyle = '#111';
    ctx.fillText(`Current rank: ${meta.rankName}`, cx, artY + 220);
  }

  drawWordmark(ctx, cx, iy + ih - 48);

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
    return `I hit my reward goal "${extra.title || 'reward'}" with savings from not smoking — Quit Tracker`;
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