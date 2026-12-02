#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(repo, 'store');
const shotDir = path.join(outDir, 'screenshots');
const art = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';

fs.mkdirSync(shotDir, { recursive: true });

const iconSrc = path.join(repo, 'icons/icon-512.png');
const iconDst = path.join(outDir, 'icon-512.png');
fs.copyFileSync(iconSrc, iconDst);

const w = 1024;
const h = 500;
const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#221d52"/>
  <rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="#ece8ff" stroke="#000" stroke-width="8"/>
  <text x="64" y="200" font-family="monospace" font-size="56" fill="#ff8a3d">QUIT QUEST ARCADE</text>
  <text x="64" y="280" font-family="sans-serif" font-size="36" fill="#120e2e">Smoke-free journey — retro NES arcade</text>
  <text x="64" y="380" font-family="sans-serif" font-size="28" fill="#2ab89a">SOS · Badges · Insights · No account</text>
</svg>`;
await sharp(Buffer.from(svg)).png().toFile(path.join(outDir, 'feature-graphic-1024x500.png'));
await sharp(iconSrc).resize(512, 512).png().toFile(path.join(outDir, 'icon-512.png'));
fs.copyFileSync(path.join(outDir, 'feature-graphic-1024x500.png'), path.join(art, 'v35-feature-graphic.png'));

const captions = [
  ['v35-home-scroll.png', '01-home.png', 'Quit Quest Arcade home'],
  ['v35-insights.png', '02-insights.png', 'Craving insights on-device'],
  ['v35-checkin-daily.png', '03-checkin.png', 'Daily check-in'],
  ['v35-more-settings.png', '04-settings.png', 'Accessibility & privacy'],
  ['v35-share-card.png', '05-share.png', 'Share milestone cards'],
  ['v35-home-scroll.png', '06-mission.png', 'Daily missions'],
  ['v35-sos.png', '07-sos.png', 'Boss fight: craving SOS'],
  ['v35-home.png', '08-badges.png', 'HUD stats & sigils'],
];

for (const [srcName, dstName, caption] of captions) {
  const src = path.join(art, srcName);
  if (!fs.existsSync(src)) {
    console.warn('skip', srcName, '(capture first)');
    continue;
  }
  const phoneW = 1080;
  const phoneH = 1920;
  const capH = 140;
  const inner = await sharp(src).resize(phoneW, phoneH - capH, { fit: 'cover' }).toBuffer();
  const safe = caption.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const capSvg = `<svg width="${phoneW}" height="${capH}"><rect width="100%" height="100%" fill="#120e2e"/><text x="540" y="92" text-anchor="middle" font-family="monospace" font-size="42" fill="#ff8a3d">${safe}</text></svg>`;
  const capBuf = await sharp(Buffer.from(capSvg)).png().toBuffer();
  await sharp({ create: { width: phoneW, height: phoneH, channels: 3, background: '#221d52' } })
    .composite([
      { input: inner, top: 0, left: 0 },
      { input: capBuf, top: phoneH - capH, left: 0 },
    ])
    .png()
    .toFile(path.join(shotDir, dstName));
}

console.log('store graphics →', outDir);