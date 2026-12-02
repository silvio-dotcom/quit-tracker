import { msSinceQuit, cigarettesAvoided, moneySaved, formatDuration, formatMoney } from './stats.js';
import { getCurrentRank, rankMetrics } from './ranks.js';
import { CURRENCIES } from './constants.js';
import { buildShareMessage, formatTimeBack } from './share-message.js';
import { isNativePlatform } from './platform.js';
import { highestEarnedChip, nextChipTarget } from './chips.js';
import { drawChipOnCanvas } from './chip-art.js';
import { badgeDisplayTitle } from './achievements.js';
import { getNextHealthMilestone } from './next-up.js';
import { xpLevelProgress } from './xp.js';
import { shareImageNative } from './share-native.js';

export const SHARE_CARD_W = 1080;
export const SHARE_CARD_H = 1350;

const FRAME = 64;
const INSET = 112;

function drawStarfield(ctx, x, y, w, h) {
  const dots = [
    [0.12, 0.18, '#ece8ff'],
    [0.28, 0.42, '#3dffc8'],
    [0.52, 0.12, '#ff8a3d'],
    [0.74, 0.28, '#ece8ff'],
    [0.88, 0.62, '#3dffc8'],
    [0.22, 0.78, '#ff8a3d'],
    [0.62, 0.88, '#ece8ff'],
  ];
  for (const [px, py, col] of dots) {
    ctx.fillStyle = col;
    ctx.fillRect(x + px * w, y + py * h, 3, 3);
  }
}

function drawFrame(ctx, w, h) {
  ctx.fillStyle = '#221d52';
  ctx.fillRect(0, 0, w, h);
  drawStarfield(ctx, 0, 0, w, h);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 16;
  ctx.strokeRect(FRAME / 2, FRAME / 2, w - FRAME, h - FRAME);
  const ix = INSET;
  const iy = INSET;
  const iw = w - INSET * 2;
  const ih = h - INSET * 2;
  ctx.fillStyle = '#ece8ff';
  ctx.fillRect(ix, iy, iw, ih);
  ctx.strokeStyle = '#4b4580';
  ctx.lineWidth = 8;
  ctx.strokeRect(ix + 6, iy + 6, iw - 12, ih - 12);
  ctx.strokeStyle = '#ff8a3d';
  ctx.lineWidth = 4;
  ctx.strokeRect(ix + 14, iy + 14, iw - 28, ih - 28);
  return { ix, iy, iw, ih };
}

function drawProgressBar(ctx, x, y, width, label, pct) {
  ctx.textAlign = 'left';
  ctx.font = '600 20px "Pixelify Sans", system-ui, sans-serif';
  ctx.fillStyle = '#4b4580';
  ctx.fillText(label, x, y);
  const barY = y + 12;
  const barH = 16;
  ctx.fillStyle = '#120e2e';
  ctx.fillRect(x, barY, width, barH);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, barY, width, barH);
  ctx.fillStyle = '#3dffc8';
  ctx.fillRect(x + 3, barY + 3, Math.max(0, (width - 6) * (pct / 100)), barH - 6);
  ctx.fillStyle = '#ff8a3d';
  ctx.fillRect(x + width - 58, barY - 22, 54, 18);
  ctx.font = '14px "Press Start 2P", monospace';
  ctx.fillStyle = '#120e2e';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(pct)}%`, x + width - 31, barY - 8);
  ctx.textAlign = 'left';
}

async function loadPixelFont() {
  try {
    await document.fonts.load('24px "Press Start 2P"');
    await document.fonts.load('600 28px "Pixelify Sans"');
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
  base.headline = `${days} DAYS`;
  base.subhead = 'SMOKE-FREE';
  base.accentIcon = rank.icon;
  return base;
}

function drawStatBrick(ctx, x, y, w, h, kicker, value) {
  ctx.fillStyle = '#4b4580';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 6;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.textAlign = 'left';
  ctx.font = '600 22px "Pixelify Sans", system-ui, sans-serif';
  ctx.fillStyle = '#3dffc8';
  ctx.fillText(kicker, x + 14, y + 36);
  ctx.font = '22px "Press Start 2P", monospace';
  ctx.fillStyle = '#111';
  const val = value.length > 14 ? `${value.slice(0, 13)}…` : value;
  ctx.fillText(val, x + 14, y + 78);
}

function drawWordmark(ctx, cx, bottomY) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#120e2e';
  ctx.font = '18px "Press Start 2P", monospace';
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

  await loadPixelFont();
  const { ix, iy, iw, ih } = drawFrame(ctx, W, H);
  const cx = ix + iw / 2;

  ctx.textAlign = 'center';

  if (kind === 'progress') {
    ctx.font = '52px "Press Start 2P", monospace';
    ctx.fillStyle = '#ff8a3d';
    ctx.fillText(meta.headline, cx, iy + 120);
    ctx.font = '32px "Press Start 2P", monospace';
    ctx.fillStyle = '#120e2e';
    ctx.fillText(meta.subhead, cx, iy + 175);
  } else {
    ctx.font = '120px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillStyle = '#111';
    ctx.fillText(meta.accentIcon || '⭐', cx, iy + 130);
    ctx.font = '36px "Press Start 2P", monospace';
    ctx.fillStyle = '#ff8a3d';
    const head = meta.headline.length > 16 ? `${meta.headline.slice(0, 15)}…` : meta.headline;
    ctx.fillText(head, cx, iy + 200);
    ctx.font = '600 28px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillStyle = '#2ab89a';
    ctx.fillText(meta.subhead, cx, iy + 248);
  }

  const cur = state.profile?.currency || 'USD';
  const cigs = cigarettesAvoided(state, now);
  const money = formatMoney(moneySaved(state, now), cur, CURRENCIES);
  const timeBack = formatTimeBack(cigs).replace(' of life back', '');
  const brickY = iy + (kind === 'progress' ? 200 : 260);
  const gap = 16;
  const brickW = (iw - gap * 2 - 32) / 3;
  const brickH = 100;
  const bx = ix + 16;
  drawStatBrick(ctx, bx, brickY, brickW, brickH, 'CIGS AVOIDED', cigs.toLocaleString('en-US'));
  drawStatBrick(ctx, bx + brickW + gap, brickY, brickW, brickH, 'MONEY SAVED', money);
  drawStatBrick(ctx, bx + (brickW + gap) * 2, brickY, brickW, brickH, 'TIME BACK', timeBack);

  const rank = getCurrentRank(rankMetrics(state, now));
  const lvl = xpLevelProgress(state);
  ctx.font = '22px "Press Start 2P", monospace';
  ctx.fillStyle = '#120e2e';
  ctx.textAlign = 'center';
  ctx.fillText(`LV ${lvl.level} · ${rank.icon} ${rank.name}`, cx, brickY + brickH + 44);

  const artY = brickY + brickH + 72;
  const chip = kind === 'progress' ? highestEarnedChip(state, now) : null;
  const sigilSize = 220;
  if (chip) {
    await drawChipOnCanvas(ctx, chip.tier, cx - sigilSize * 0.45, artY, sigilSize);
  } else {
    ctx.font = '100px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillStyle = '#120e2e';
    ctx.fillText(meta.accentIcon || rank.icon, cx, artY + 120);
  }

  const nextChip = nextChipTarget(state, now);
  const chipPct = nextChip ? Math.round(nextChip.progress) : 100;
  const chipLabel = nextChip ? `Next sigil: ${nextChip.tier.label}` : 'All sigils earned';
  drawProgressBar(ctx, ix + 24, artY + sigilSize + 24, iw - 48, chipLabel, chipPct);

  const health = getNextHealthMilestone(state, now);
  ctx.font = '600 24px "Pixelify Sans", system-ui, sans-serif';
  ctx.fillStyle = '#2ab89a';
  ctx.textAlign = 'center';
  if (health) {
    const mins = Math.ceil(health.remainingMs / 60000);
    ctx.fillText(`Health boost next: ${health.title} (~${mins}m)`, cx, artY + sigilSize + 78);
  } else {
    ctx.fillText('Health boost: milestones unlocked', cx, artY + sigilSize + 78);
  }

  if (kind === 'rank') {
    ctx.font = '600 26px "Pixelify Sans", system-ui, sans-serif';
    ctx.fillStyle = '#ff8a3d';
    ctx.fillText(`Rank up: ${meta.rankName}`, cx, artY + sigilSize + 112);
  }

  drawWordmark(ctx, cx, iy + ih - 40);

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