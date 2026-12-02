#!/usr/bin/env node
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const repo = process.env.QT_CAPTURE_REPO
  ? path.resolve(process.env.QT_CAPTURE_REPO)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.QT_CAPTURE_PORT || 8816);
const serveRoot = `/tmp/qt-v36-screens-${port}`;
const appRoot = path.join(serveRoot, 'quit-tracker');
const out = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';
const PREFIX = process.env.CAPTURE_PREFIX || 'v36-after';
const VP = { width: 412, height: 915 };
const DPR = 2;
const MS_D = 24 * 60 * 60 * 1000;

fs.rmSync(serveRoot, { recursive: true, force: true });
fs.mkdirSync(appRoot, { recursive: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(repo, appRoot, {
  recursive: true,
  filter: (s) => !s.includes('/.git/') && !s.includes('node_modules') && !s.includes('/ios/'),
});

const srv = spawn('node', [path.join(repo, 'scripts/gh-pages-server.mjs'), serveRoot, String(port)], {
  stdio: 'pipe',
});
await new Promise((r) => setTimeout(r, 450));

const base = `http://127.0.0.1:${port}/quit-tracker/`;
const seed = {
  version: 8,
  v34Migration: true,
  v33Migration: true,
  journalMigrationV32: true,
  badgeMigrationV9: true,
  profile: {
    displayName: 'Silvio',
    quitDate: new Date(Date.now() - 45 * MS_D).toISOString(),
    cigsPerDay: 15,
    cigsPerPack: 20,
    packPrice: 12,
    currency: 'USD',
  },
  buddyName: 'Alex',
  a11y: { reduceMotion: true, largerText: false },
  moneyGoal: { active: { id: 'g1', title: 'Trip to Cancun', amount: 255, emoji: '✈️' }, history: [] },
  missionLog: [{ id: 'm1', dateKey: new Date().toISOString().slice(0, 10), completedAt: new Date().toISOString() }],
  cravings: Array.from({ length: 8 }, (_, i) => ({
    id: `c${i}`,
    at: new Date(Date.now() - i * 9 * 60 * 60 * 1000).toISOString(),
    intensity: 3,
    trigger: 'Stress',
    beaten: true,
  })),
  seenAchievements: ['first-day', 'one-week', 'three-days'],
};

async function load(page, data) {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.evaluate((d) => localStorage.setItem('quit-tracker-data-v1', JSON.stringify(d)), data);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open'));
    document.body.classList.remove('modal-open');
  });
}

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: VP,
  deviceScaleFactor: DPR,
  isMobile: true,
  locale: 'en-US',
  serviceWorkers: 'block',
});
const page = await ctx.newPage();
await load(page, seed);

const shots = [];

async function shot(name, fn) {
  if (fn) await fn();
  await page.waitForTimeout(250);
  const file = path.join(out, `${PREFIX}-${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  shots.push({ name, file });
  console.log('wrote', file);
}

await shot('home', async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
});

await shot('daily-mission', async () => {
  await page.locator('#daily-mission-card').scrollIntoViewIfNeeded();
});

await page.locator('[data-nav="rank"]').click();
await page.waitForTimeout(400);
await shot('stats-rank');

await page.locator('[data-nav="badges"]').click();
await page.waitForSelector('#badge-sections');
await shot('badges');

await page.locator('[data-nav="home"]').click();
await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('[data-view="home"] #btn-insights-wins')?.click());
await page.waitForSelector('[data-view="insights"]:not(.hidden)');
await shot('journal-insights');

await page.locator('[data-nav="home"]').click();
await page.waitForTimeout(200);
await page.locator('#btn-sos').click();
await page.waitForTimeout(500);
await shot('sos-minigame');

await page.locator('#sos-close').click({ force: true });
await page.waitForTimeout(200);
await page.locator('[data-nav="more"]').click();
await page.waitForTimeout(300);
await shot('settings');

await browser.close();
srv.kill();

const widgetSrc = path.join(repo, 'artifacts/widget-v32-plataformas.png');
const widgetDst = path.join(out, `${PREFIX}-widget.png`);
if (fs.existsSync(widgetSrc)) {
  fs.copyFileSync(widgetSrc, widgetDst);
  shots.push({ name: 'widget', file: widgetDst });
  console.log('wrote', widgetDst);
}

const thumbW = 260;
const thumbH = Math.round((VP.height * thumbW) / VP.width);
const pad = 16;
const labelH = 28;
const cols = 3;
const rows = Math.ceil(shots.length / cols);
const sheetW = pad * 2 + cols * thumbW + (cols - 1) * pad;
const sheetH = pad * 2 + rows * (thumbH + labelH) + (rows - 1) * pad;
const composites = [];
for (let i = 0; i < shots.length; i += 1) {
  const c = i % cols;
  const r = Math.floor(i / cols);
  const left = pad + c * (thumbW + pad);
  const top = pad + r * (thumbH + labelH + pad) + labelH;
  const thumb = await sharp(shots[i].file).resize(thumbW, thumbH, { fit: 'cover' }).png().toBuffer();
  composites.push({ input: thumb, left, top });
  const label = shots[i].name.replace(/-/g, ' ');
  const svg = Buffer.from(
    `<svg width="${thumbW}" height="${labelH}"><text x="0" y="20" font-family="system-ui,sans-serif" font-size="14" font-weight="600" fill="#1a2332">${label}</text></svg>`
  );
  composites.push({ input: svg, left, top: top - labelH });
}
const contact = path.join(out, `${PREFIX}-contact.jpg`);
await sharp({
  create: {
    width: sheetW,
    height: sheetH,
    channels: 3,
    background: { r: 228, g: 236, b: 248 },
  },
})
  .composite(composites)
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(contact);
console.log('wrote', contact);