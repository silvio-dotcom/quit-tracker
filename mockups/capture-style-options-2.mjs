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
  ['6-neo-brutalism.html', 'style-6-brutal.png', 'Neo-Brutalism — thick borders, offset shadows, Gumroad energy'],
  ['7-editorial-magazine.html', 'style-7-editorial.png', 'Editorial Magazine — serif numerals, warm paper, journal layout'],
  ['8-space-mission.html', 'style-8-space.png', 'Mission Control — space journey HUD, sci-fi progress to planet'],
  ['9-clay-3d.html', 'style-9-clay.png', 'Soft Clay — puffy 3D cards, pastel claymorphism'],
  ['10-sporty-streak.html', 'style-10-sporty.png', 'Sporty Streak — Strava-like orange/black athletic dashboard'],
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
  await page.waitForTimeout(450);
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
for (const { out, desc } of saved) {
  const resized = await sharp(out).resize(thumbW, thumbH, { fit: 'cover' }).png().toBuffer();
  const title = desc.split('—')[0].trim();
  const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const labelSvg = `<svg width="${thumbW}" height="${labelH}"><text x="4" y="24" font-family="sans-serif" font-size="13" font-weight="600" fill="#ece8ff">${safe}</text></svg>`;
  const label = await sharp(Buffer.from(labelSvg)).png().toBuffer();
  composites.push({ input: label, top: pad, left: x });
  composites.push({ input: resized, top: pad + labelH, left: x });
  x += thumbW + pad;
}

const sheetPath = path.join(art, 'style-options-2.png');
await sharp({
  create: { width: sheetW, height: sheetH, channels: 3, background: '#120e2e' },
})
  .composite(composites)
  .png()
  .toFile(sheetPath);

console.log('contact sheet →', sheetPath);
console.log('\nDescriptions:');
for (const row of VARIANTS) console.log(`- ${row[1]}: ${row[2]}`);