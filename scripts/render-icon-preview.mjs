#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const svg = fs.readFileSync(path.join(repo, 'icons/logo.svg'));
const outDir = path.join(repo, 'artifacts');
const art = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(art, { recursive: true });

const nearest = sharp.kernel.nearest;
const small = await sharp(svg, { density: 96 }).resize(48, 48, { kernel: nearest }).png().toBuffer();
const large = await sharp(svg, { density: 96 }).resize(512, 512, { kernel: nearest }).png().toBuffer();

const pad = 24;
const labelH = 40;
const w = pad + 48 + pad + 512 + pad;
const h = 512 + labelH + pad * 2;

const labelSvg = (text, x, y, size) =>
  `<svg width="${w}" height="${labelH}"><text x="${x}" y="${y}" font-family="monospace" font-size="${size}" fill="#ece8ff">${text}</text></svg>`;

const lbl48 = await sharp(Buffer.from(labelSvg('48px (launcher)', pad + 24, 28, 18))).png().toBuffer();
const lbl512 = await sharp(Buffer.from(labelSvg('512px (store)', pad + 48 + pad + 256, 28, 18))).png().toBuffer();

for (const dest of [path.join(outDir, 'v35-icon-preview.png'), path.join(art, 'v35-icon-preview.png')]) {
  await sharp({
    create: { width: w, height: h, channels: 3, background: '#120e2e' },
  })
    .composite([
      { input: lbl48, top: 8, left: 0 },
      { input: lbl512, top: 8, left: 0 },
      { input: small, top: labelH + pad + Math.floor((512 - 48) / 2), left: pad },
      { input: large, top: labelH + pad, left: pad + 48 + pad },
    ])
    .png()
    .toFile(dest);
}

console.log('wrote v35-icon-preview.png →', outDir, '+', art);