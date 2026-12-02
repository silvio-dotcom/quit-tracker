#!/usr/bin/env node
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8797;
const serveRoot = '/tmp/qt-v33-screens';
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
const MS_H = 60 * 60 * 1000;
const MS_D = 24 * MS_H;

function makeCravings(now) {
  const triggers = ['Stress', 'Coffee', 'Alcohol', 'Boredom', 'Driving'];
  return Array.from({ length: 12 }, (_, i) => ({
    id: `c${i}`,
    at: new Date(now - (i * 7 + 3) * MS_H).toISOString(),
    intensity: 2 + (i % 4),
    trigger: triggers[i % triggers.length],
    beaten: i % 3 !== 1,
  }));
}

function baseSeed(now) {
  return {
    version: 7,
    v33Migration: true,
    journalMigrationV32: true,
    badgeMigrationV9: true,
    celebrationMigrationV14: true,
    chipCelebrationMigrationV17: true,
    profile: {
      displayName: 'Silvio',
      quitDate: new Date(now - 45 * MS_D).toISOString(),
      cigsPerDay: 15,
      cigsPerPack: 20,
      packPrice: 12,
      currency: 'USD',
    },
    reasons: [
      { id: '1', text: 'Breathe easier' },
      { id: '2', text: 'Save money for trips' },
    ],
    slips: [{ id: 's1', at: new Date(now - 20 * MS_D).toISOString(), count: 1 }],
    seenAchievements: ['first-day', 'three-days', 'one-week'],
    seenRanks: ['rookie', 'fighter', 'survivor'],
    achievementUnlocks: {},
    seenMilestoneCelebrations: ['chip:chip-24h', 'chip:chip-1w'],
    milestoneAlertsEnabled: false,
    weeklyBackupReminder: true,
    lastBackupAt: null,
    lastBackupReminderAt: null,
    dailyCheckIns: [{ id: 'dc1', date: new Date(now).toISOString().slice(0, 10), mood: 4, cravingsToday: 2 }],
    missionLog: [],
    missionStreak: 0,
    reminders: {
      dailyMission: { enabled: true, time: '09:00' },
      dailyCheckIn: { enabled: true, time: '20:00' },
      riskyTime: { enabled: true },
    },
    moneyGoal: {
      active: { id: 'g1', title: 'Trip to Cancun', amount: 255, emoji: '✈️' },
      history: [],
    },
  };
}

async function loadSeed(page, data, { keepModals = false } = {}) {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.evaluate((d) => localStorage.setItem('quit-tracker-data-v1', JSON.stringify(d)), data);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  if (!keepModals) {
    await page.evaluate(() => {
      document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open'));
      document.body.classList.remove('modal-open');
      document.getElementById('sos-overlay')?.classList.remove('open');
    });
  }
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VP, isMobile: true, locale: 'en-US', serviceWorkers: 'block' });
const page = await ctx.newPage();
const now = Date.now();

const rich = { ...baseSeed(now), cravings: makeCravings(now) };
await loadSeed(page, rich);
await page.waitForSelector('#daily-mission-card');
await page.screenshot({ path: path.join(out, 'v33-home.png'), fullPage: false });
await page.evaluate(() => window.scrollTo(0, 280));
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v33-home-scroll.png'), fullPage: false });

await page.locator('#btn-insights-wins').click();
await page.waitForSelector('#insights-root');
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(out, 'v33-insights.png'), fullPage: false });
await page.locator('#btn-insights-back').click();
await page.waitForTimeout(200);

const empty = { ...baseSeed(now), cravings: [], slips: [], dailyCheckIns: [] };
await loadSeed(page, empty);
await page.locator('#btn-insights-wins').click();
await page.waitForSelector('#insights-root');
await page.screenshot({ path: path.join(out, 'v33-insights-empty.png'), fullPage: false });
await page.locator('#btn-insights-back').click();

await loadSeed(page, rich);
await page.locator('#btn-mission-done').click();
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(out, 'v33-mission-done.png'), fullPage: false });

await page.locator('#btn-daily-checkin').click();
await page.waitForSelector('#modal-daily-checkin.open');
await page.screenshot({ path: path.join(out, 'v33-checkin-daily.png'), fullPage: false });
await page.evaluate(() => document.querySelector('#modal-daily-checkin')?.classList.remove('open'));

await page.locator('#btn-goal-edit').click();
await page.waitForSelector('#modal-goal-setup.open');
await page.screenshot({ path: path.join(out, 'v33-goal-setup.png'), fullPage: false });
await page.evaluate(() => document.querySelector('#modal-goal-setup')?.classList.remove('open'));

const reachedSeed = {
  ...baseSeed(now),
  cravings: makeCravings(now),
  moneyGoal: {
    active: { id: 'g-low', title: 'Nice dinner', amount: 5, emoji: '🍽️' },
    history: [],
  },
};
await loadSeed(page, reachedSeed, { keepModals: true });
await page.waitForSelector('#modal-goal-reached.open', { timeout: 8000 });
await page.screenshot({ path: path.join(out, 'v33-goal-reached.png'), fullPage: false });
await page.evaluate(() => document.querySelector('#modal-goal-reached')?.classList.remove('open'));

await loadSeed(page, { ...rich, weeklyBackupReminder: true, lastBackupAt: null });
await page.locator('[data-nav="more"]').click();
await page.waitForSelector('.reminders-card');
await page.evaluate(() => document.querySelector('.reminders-card')?.scrollIntoView({ block: 'start' }));
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(out, 'v33-reminders-settings.png'), fullPage: false });
await page.waitForTimeout(150);

await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(250);
await page.screenshot({ path: path.join(out, 'v33-backup.png'), fullPage: false });

await browser.close();
srv.kill();
console.log('saved v33 feature screenshots →', out);