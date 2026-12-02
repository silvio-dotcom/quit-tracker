#!/usr/bin/env node
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8798;
const serveRoot = '/tmp/qt-v34-screens';
const appRoot = path.join(serveRoot, 'quit-tracker');
const out = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';
const VP = { width: 412, height: 915 };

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
const MS_D = 24 * 60 * 60 * 1000;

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
  a11y: { reduceMotion: null, largerText: false },
  moneyGoal: { active: { id: 'g1', title: 'Trip to Cancun', amount: 255, emoji: '✈️' }, history: [] },
  missionLog: [],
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
const ctx = await browser.newContext({ viewport: VP, isMobile: true, locale: 'en-US', serviceWorkers: 'block' });
const page = await ctx.newPage();
await load(page, seed);

await page.evaluate(() => window.scrollTo(0, 320));
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v34-home-scroll.png'), fullPage: false });

await page.locator('#btn-share-progress').click();
await page.waitForSelector('#modal-share-preview.open');
await page.screenshot({ path: path.join(out, 'v34-share-button.png'), fullPage: false });

const cardBlob = await page.evaluate(async () => {
  const { prepareShareContent } = await import(new URL('js/share-card.js', window.location.href).href);
  const raw = localStorage.getItem('quit-tracker-data-v1');
  const state = JSON.parse(raw);
  const { render } = prepareShareContent(state, Date.now(), 'progress');
  const blob = await render();
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
});
fs.writeFileSync(path.join(out, 'v34-share-card.png'), Buffer.from(cardBlob, 'base64'));

await page.evaluate(() => document.querySelector('#modal-share-preview')?.classList.remove('open'));

await page.locator('[data-nav="more"]').click();
await page.evaluate(() => document.querySelector('.buddy-card')?.scrollIntoView({ block: 'center' }));
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v34-buddy.png'), fullPage: false });
await page.evaluate(() => document.querySelector('.a11y-card')?.scrollIntoView({ block: 'center' }));
await page.screenshot({ path: path.join(out, 'v34-a11y-settings.png'), fullPage: false });

await page.locator('#btn-open-insights').click();
await page.waitForSelector('#insights-root');
await page.screenshot({ path: path.join(out, 'v34-insights.png'), fullPage: false });
await page.locator('#btn-insights-back').click();
await page.locator('[data-nav="home"]').click();
await page.locator('#btn-daily-checkin').click();
await page.waitForSelector('#modal-daily-checkin.open');
await page.screenshot({ path: path.join(out, 'v34-checkin-daily.png'), fullPage: false });
await page.evaluate(() => {
  document.querySelector('#modal-daily-checkin')?.classList.remove('open');
  document.body.classList.remove('modal-open');
});

await page.locator('[data-nav="badges"]').click();
await page.waitForSelector('#badge-sections');
await page.screenshot({ path: path.join(out, 'v34-badges.png'), fullPage: false });

await page.locator('[data-nav="home"]').click();
await page.waitForTimeout(300);
await page.locator('#btn-sos').click();
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(out, 'v34-sos.png'), fullPage: false });
await page.locator('#sos-close').click();

await browser.close();
srv.kill();
console.log('v34 captures →', out);