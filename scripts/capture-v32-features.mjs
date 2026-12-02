#!/usr/bin/env node
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8796;
const serveRoot = '/tmp/qt-v32-screens';
const appRoot = path.join(serveRoot, 'quit-tracker');
const out = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';
const VP = { width: 412, height: 915 };

fs.rmSync(serveRoot, { recursive: true, force: true });
fs.mkdirSync(appRoot, { recursive: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(repo, appRoot, {
  recursive: true,
  filter: (s) => !s.includes('/.git/') && !s.includes('node_modules'),
});

const srv = spawn('node', [path.join(repo, 'scripts/gh-pages-server.mjs'), serveRoot, String(port)], {
  stdio: 'pipe',
});
await new Promise((r) => setTimeout(r, 450));

const base = `http://127.0.0.1:${port}/quit-tracker/`;
const MS_D = 24 * 60 * 60 * 1000;
const seed = {
  version: 6,
  journalMigrationV32: true,
  profile: {
    displayName: 'Silvio',
    quitDate: new Date(Date.now() - 12 * MS_D).toISOString(),
    cigsPerDay: 15,
    cigsPerPack: 20,
    packPrice: 12,
    currency: 'USD',
  },
  reasons: [
    { id: '1', text: 'Breathe easier' },
    { id: '2', text: 'Save money for trips' },
  ],
  cravings: [
    { id: 'c1', at: new Date(Date.now() - 86400000).toISOString(), intensity: 4, trigger: 'Stress', beaten: true },
    { id: 'c2', at: new Date(Date.now() - 3600000).toISOString(), intensity: 3, trigger: 'Coffee', beaten: true },
  ],
  slips: [],
  seenAchievements: ['first-day', 'three-days', 'one-week'],
  seenRanks: ['rookie', 'fighter', 'survivor'],
  achievementUnlocks: {},
  badgeMigrationV9: true,
  celebrationMigrationV14: true,
  chipCelebrationMigrationV17: true,
  seenMilestoneCelebrations: ['chip:chip-24h', 'chip:chip-1w'],
  milestoneAlertsEnabled: false,
  weeklyBackupReminder: true,
  lastBackupAt: null,
  lastBackupReminderAt: null,
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VP, isMobile: true, locale: 'en-US', serviceWorkers: 'block' });
const page = await ctx.newPage();

async function seedPage() {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.evaluate((d) => localStorage.setItem('quit-tracker-data-v1', JSON.stringify(d)), seed);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open'));
    document.body.classList.remove('modal-open');
    document.getElementById('sos-overlay')?.classList.remove('open');
  });
}

await seedPage();
await page.waitForSelector('#btn-sos');
await page.screenshot({ path: path.join(out, 'v32-home.png'), fullPage: false });

await page.evaluate(() => {
  const { sosJumpToStep } = window;
});
await page.evaluate(async () => {
  const m = await import(new URL('js/sos-flow.js', window.location.href).href);
  m.sosJumpToStep('breathing');
});
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(out, 'v32-sos-breathing.png'), fullPage: false });

await page.evaluate(async () => {
  const m = await import(new URL('js/sos-flow.js', window.location.href).href);
  m.sosJumpToStep('game');
});
await page.waitForTimeout(450);
await page.screenshot({ path: path.join(out, 'v32-sos-game.png'), fullPage: false });

await page.evaluate(async () => {
  const m = await import(new URL('js/sos-flow.js', window.location.href).href);
  m.sosJumpToStep('reasons');
});
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v32-sos-reasons.png'), fullPage: false });

await page.evaluate(async () => {
  const m = await import(new URL('js/sos-flow.js', window.location.href).href);
  m.sosJumpToStep('checkin');
});
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v32-sos-checkin.png'), fullPage: false });

await page.evaluate(() => document.querySelector('#sos-close')?.click());
await page.locator('#btn-i-slipped').click();
await page.waitForSelector('#modal-slip.open');
await page.screenshot({ path: path.join(out, 'v32-slip.png'), fullPage: false });
await page.evaluate(() => document.querySelector('#modal-slip')?.classList.remove('open'));

await page.locator('[data-nav="more"]').click();
await page.waitForSelector('#reasons-editor');
await page.screenshot({ path: path.join(out, 'v32-reasons.png'), fullPage: false });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v32-backup.png'), fullPage: false });

await browser.close();
srv.kill();
console.log('saved v32 feature screenshots →', out);