#!/usr/bin/env node
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stylesDir = path.join(repo, 'mockups/styles');
const art = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';

const VARIANTS = [
  ['1-calm-minimal.html', 'style-1-calm.png', 'Calm Minimal — soft neutrals, Headspace-like whitespace'],
  ['2-health-rings.html', 'style-2-rings.png', 'Health Rings — dark mode, Apple Fitness-style activity rings'],
  ['3-nature-growth.html', 'style-3-nature.png', 'Nature Growth — growing tree, earthy greens, Forest warmth'],
  ['4-glassmorphism.html', 'style-4-glass.png', 'Glassmorphism Premium — frosted cards on deep gradient'],
  ['5-bold-playful.html', 'style-5-playful.png', 'Bold Playful — chunky shapes, bright flat Duolingo energy'],
];

fs.mkdirSync(art, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();

const saved = [];
for (const [html, png, desc] of VARIANTS) {
  const file = path.join(stylesDir, html);
  await page.goto(`file://${file}`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(400);
  const out = path.join(art, png);
  await page.screenshot({ path: out, fullPage: false });
  saved.push({ out, desc, png });
  console.log(png, '→', out);
}

await browser.close();

const thumbW = 206;
const thumbH = 458;
const pad = 16;
const labelH = 36;
const cols = 5;
const sheetW = pad * 2 + cols * (thumbW + pad);
const sheetH = pad * 2 + labelH + thumbH + pad;

const composites = [];
let x = pad;
for (const { out, desc, png } of saved) {
  const resized = await sharp(out).resize(thumbW, thumbH, { fit: 'cover' }).png().toBuffer();
  const title = desc.split('—')[0].trim();
  const labelSvg = `<svg width="${thumbW}" height="${labelH}"><text x="4" y="24" font-family="sans-serif" font-size="14" font-weight="600" fill="#ece8ff">${title}</text></svg>`;
  const label = await sharp(Buffer.from(labelSvg)).png().toBuffer();
  composites.push({ input: label, top: pad, left: x });
  composites.push({ input: resized, top: pad + labelH, left: x });
  x += thumbW + pad;
}

const sheetPath = path.join(art, 'style-options.png');
await sharp({
  create: { width: sheetW, height: sheetH, channels: 3, background: '#120e2e' },
})
  .composite(composites)
  .png()
  .toFile(sheetPath);

console.log('contact sheet →', sheetPath);
console.log('\nDescriptions:');
for (const row of VARIANTS) console.log(`- ${row[1]}: ${row[2]}`);