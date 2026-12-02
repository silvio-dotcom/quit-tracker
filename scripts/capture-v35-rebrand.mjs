#!/usr/bin/env node
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8799;
const serveRoot = '/tmp/qt-v35-screens';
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

const srv = spawn('node', [path.join(repo, 'scripts/gh-pages-server.mjs'), serveRoot, String(port)], { stdio: 'pipe' });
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
    quitDate: new Date(Date.now() - 48 * MS_D).toISOString(),
    cigsPerDay: 15,
    cigsPerPack: 20,
    packPrice: 12,
    currency: 'USD',
  },
  buddyName: 'Alex',
  moneyGoal: { active: { id: 'g1', title: 'Trip', amount: 2500, emoji: '✈️' }, history: [] },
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
    document.querySelectorAll('.modal.open button[data-close], .modal.open [data-close]').forEach((el) => el.click());
  });
  await page.waitForTimeout(200);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VP, isMobile: true, locale: 'en-US', serviceWorkers: 'block' });
const page = await ctx.newPage();
await load(page, seed);

await page.screenshot({ path: path.join(out, 'v35-home.png'), fullPage: false });
await page.evaluate(() => window.scrollTo(0, 360));
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v35-home-scroll.png'), fullPage: false });

await page.locator('#btn-sos').click();
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(out, 'v35-sos.png'), fullPage: false });
await page.locator('#sos-close').click();

await page.locator('#btn-insights-wins').click();
await page.waitForSelector('#insights-root');
await page.screenshot({ path: path.join(out, 'v35-insights.png'), fullPage: false });
await page.locator('#btn-insights-back').click();

await page.locator('[data-nav="more"]').click();
await page.evaluate(() => document.querySelector('.a11y-card')?.scrollIntoView({ block: 'center' }));
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v35-more-settings.png'), fullPage: false });

await page.locator('[data-nav="home"]').click();
await page.locator('#btn-daily-checkin').click();
await page.waitForSelector('#modal-daily-checkin.open');
await page.screenshot({ path: path.join(out, 'v35-checkin-daily.png'), fullPage: false });

const cardBlob = await page.evaluate(async () => {
  const { prepareShareContent } = await import(new URL('js/share-card.js', window.location.href).href);
  const state = JSON.parse(localStorage.getItem('quit-tracker-data-v1'));
  const blob = await prepareShareContent(state, Date.now(), 'progress').render();
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
});
fs.writeFileSync(path.join(out, 'v35-share-card.png'), Buffer.from(cardBlob, 'base64'));

await browser.close();
srv.kill();

const iconSrc = path.join(repo, 'icons/icon-512.png');
if (!fs.existsSync(iconSrc)) {
  throw new Error('missing icons/icon-512.png — run npm run icons first');
}
fs.copyFileSync(iconSrc, path.join(out, 'v35-icon.png'));
fs.copyFileSync(iconSrc, path.join(repo, 'store/icon-512.png'));
fs.copyFileSync(path.join(repo, 'store/feature-graphic-1024x500.png'), path.join(out, 'v35-feature-graphic.png'));

const widgetSrc = path.join(repo, 'android/app/src/main/res/drawable-nodpi/widget_preview.png');
if (fs.existsSync(widgetSrc)) fs.copyFileSync(widgetSrc, path.join(out, 'v35-widget.png'));

console.log('v35 captures →', out);