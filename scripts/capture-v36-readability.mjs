#!/usr/bin/env node
import { chromium } from 'playwright';
import { spawn, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const scriptRepo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = process.env.QT_CAPTURE_REPO ? path.resolve(process.env.QT_CAPTURE_REPO) : scriptRepo;
const BEFORE_HEAD = process.env.QT_BEFORE_HEAD || '183e0fe';
const port = Number(process.env.QT_CAPTURE_PORT || 8816);
const serveRoot = `/tmp/qt-v36-screens-${port}-${Date.now()}`;
const appRoot = path.join(serveRoot, 'quit-tracker');
const out = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';
const PREFIX = process.env.CAPTURE_PREFIX || 'v36-after';
const VP = { width: 412, height: 915 };
const DPR = 2;
const MS_D = 24 * 60 * 60 * 1000;

const gitHead = execSync('git rev-parse HEAD', { cwd: repo }).toString().trim();
const shortHead = gitHead.slice(0, 7);
const sheetRef =
  PREFIX === 'v36-before'
    ? BEFORE_HEAD.slice(0, 7)
    : execSync('git rev-parse --short HEAD', { cwd: scriptRepo }).toString().trim();
console.log(`capture repo=${repo} head=${shortHead} prefix=${PREFIX} sheetRef=${sheetRef}`);

if (PREFIX === 'v36-before' && !gitHead.startsWith(BEFORE_HEAD)) {
  console.error(`Refusing v36-before capture: expected ${BEFORE_HEAD}, got ${gitHead}`);
  process.exit(1);
}
if (PREFIX === 'v36-after' && gitHead.startsWith(BEFORE_HEAD)) {
  console.error('Refusing v36-after capture on main 183e0fe — checkout v36 branch');
  process.exit(1);
}

for (const f of fs.readdirSync(out)) {
  if (f.startsWith(`${PREFIX}-`)) fs.unlinkSync(path.join(out, f));
}

fs.mkdirSync(serveRoot, { recursive: true });
fs.mkdirSync(appRoot, { recursive: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(repo, appRoot, {
  recursive: true,
  filter: (s) => !s.includes('/.git/') && !s.includes('node_modules') && !s.includes('/ios/'),
});

const meta = { prefix: PREFIX, gitHead, shortHead, sheetRef, port, capturedAt: new Date().toISOString() };
fs.writeFileSync(path.join(out, `${PREFIX}-capture-meta.json`), JSON.stringify(meta, null, 2));

const srv = spawn('node', [path.join(scriptRepo, 'scripts/gh-pages-server.mjs'), serveRoot, String(port)], {
  stdio: 'pipe',
});
await new Promise((r) => setTimeout(r, 550));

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

async function imageVariance(pngPath) {
  const { data, info } = await sharp(pngPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = info.width * info.height;
  if (pixels < 16) return 0;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  r /= pixels;
  g /= pixels;
  b /= pixels;
  let v = 0;
  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - r;
    const dg = data[i + 1] - g;
    const db = data[i + 2] - b;
    v += dr * dr + dg * dg + db * db;
  }
  return v / pixels;
}

async function assertNonBlank(pngPath, minVariance, label) {
  const v = await imageVariance(pngPath);
  if (v < minVariance) {
    throw new Error(`${label}: image variance ${v.toFixed(1)} < ${minVariance} (likely blank)`);
  }
  console.log(`${label}: variance OK (${v.toFixed(1)})`);
}

async function captureWidgetFrame(repoPath, outPath) {
  const widgetRel = 'artifacts/widget-v32-plataformas.png';
  let widgetPng = path.join(repoPath, widgetRel);
  if (!fs.existsSync(widgetPng)) {
    widgetPng = path.join(scriptRepo, widgetRel);
  }
  if (!fs.existsSync(widgetPng)) {
    execSync('node scripts/render-widget-mock.mjs', { cwd: scriptRepo, stdio: 'inherit' });
    widgetPng = path.join(scriptRepo, widgetRel);
  }
  await assertNonBlank(widgetPng, 120, 'widget source PNG');

  const phoneW = VP.width * DPR;
  const phoneH = VP.height * DPR;
  const targetW = Math.round(372 * DPR);
  const widgetBuf = await sharp(widgetPng).resize(targetW).png().toBuffer();
  const wm = await sharp(widgetBuf).metadata();
  const headerSvg = Buffer.from(
    `<svg width="${phoneW}" height="${80 * DPR}"><text x="${16 * DPR}" y="${48 * DPR}" font-family="system-ui,sans-serif" font-size="${18 * DPR}" font-weight="800" fill="#f8b800">Widget 4×2 (Nunito text)</text></svg>`
  );
  const top = 100 * DPR;
  const left = Math.round((phoneW - (wm.width || targetW)) / 2);
  await sharp({
    create: { width: phoneW, height: phoneH, channels: 3, background: { r: 92, g: 148, b: 252 } },
  })
    .composite([
      { input: headerSvg, left: 0, top: 0 },
      { input: widgetBuf, left, top },
    ])
    .png()
    .toFile(outPath);
  await assertNonBlank(outPath, 80, 'widget screenshot');
}

async function load(page, data) {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.evaluate((d) => localStorage.setItem('quit-tracker-data-v1', JSON.stringify(d)), data);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open'));
    document.body.classList.remove('modal-open');
    document.getElementById('sos-overlay')?.classList.remove('open');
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
  await page.waitForTimeout(280);
  const file = path.join(out, `${PREFIX}-${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  await assertNonBlank(file, 40, name);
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
await page.evaluate(async () => {
  const m = await import(new URL('js/sos-flow.js', window.location.href).href);
  m.sosJumpToStep('game');
});
await page.waitForSelector('#sos-overlay.open[data-step="game"]');
await page.waitForSelector('#sos-game-arena');
await page.waitForTimeout(600);
await shot('sos-minigame');

await page.evaluate(() => document.querySelector('#sos-close')?.click());
await page.waitForTimeout(200);
await page.locator('[data-nav="more"]').click();
await page.waitForTimeout(300);
await shot('settings');

await page.evaluate(() => {
  const h = [...document.querySelectorAll('h2.section-title')].find((el) => el.textContent.includes('Alerts'));
  h?.scrollIntoView({ block: 'start' });
});
await page.waitForTimeout(200);
await shot('settings-alerts');

await browser.close();
srv.kill();

const widgetDst = path.join(out, `${PREFIX}-widget.png`);
const widgetRepo = fs.existsSync(path.join(repo, 'artifacts/widget-v32-plataformas.png')) ? repo : scriptRepo;
await captureWidgetFrame(widgetRepo, widgetDst);
shots.push({ name: 'widget', file: widgetDst });
console.log('wrote', widgetDst);

try {
  fs.rmSync(serveRoot, { recursive: true, force: true });
} catch {
  /* ignore */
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
  const label = `${shots[i].name} @ ${sheetRef}`;
  const svg = Buffer.from(
    `<svg width="${thumbW}" height="${labelH}"><text x="0" y="20" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#1a2332">${label}</text></svg>`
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