#!/usr/bin/env node
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'url';
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const outDir = '/opt/cursor/artifacts';
mkdirSync(outDir, { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    const rel = decodeURIComponent(path.replace(/^\//, '') || 'mockups/gbc-journey/home.html');
    const file = join(root, rel);
    if (!file.startsWith(root) || !existsSync(file)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    const ext = extname(file);
    if (ext === '.html' || ext === '.css' || ext === '.js') {
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      res.end(body);
    } else {
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      createReadStream(file).pipe(res);
    }
  } catch (e) {
    res.writeHead(500);
    res.end(String(e));
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();

const shots = [
  { file: 'mockups/gbc-journey/home.html', name: 'gbc-journey-home.png' },
  { file: 'mockups/gbc-journey/milestone-dialog.html', name: 'gbc-journey-milestone-dialog.png' },
  { file: 'mockups/gbc-journey/companion-evolution.html', name: 'gbc-journey-companion-evolution.png' },
  { file: 'mockups/gbc-journey/sos-dialog.html', name: 'gbc-journey-sos-dialog.png' },
];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 412, height: 952 },
  deviceScaleFactor: 2,
});

const paths = [];
for (const { file, name } of shots) {
  await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.waitForTimeout(500);
  const outPath = join(outDir, name);
  await page.screenshot({ path: outPath, fullPage: false });
  paths.push({ name: name.replace('.png', '').replace('gbc-journey-', ''), outPath });
  console.log('wrote', outPath);
}

await browser.close();
server.close();

const thumbW = 260;
const thumbH = Math.round((952 * thumbW) / 412);
const pad = 16;
const labelH = 28;
const cols = 2;
const rows = Math.ceil(paths.length / cols);
const sheetW = pad * 2 + cols * thumbW + (cols - 1) * pad;
const sheetH = pad * 2 + rows * (thumbH + labelH) + (rows - 1) * pad;
const composites = [];
for (let i = 0; i < paths.length; i += 1) {
  const c = i % cols;
  const r = Math.floor(i / cols);
  const left = pad + c * (thumbW + pad);
  const top = pad + r * (thumbH + labelH + pad) + labelH;
  const thumb = await sharp(paths[i].outPath).resize(thumbW, thumbH, { fit: 'cover' }).jpeg({ quality: 92 }).toBuffer();
  composites.push({ input: thumb, left, top });
  const label = paths[i].name;
  const svg = Buffer.from(
    `<svg width="${thumbW}" height="${labelH}"><text x="0" y="20" font-family="system-ui,sans-serif" font-size="13" font-weight="600" fill="#1a2332">${label}</text></svg>`
  );
  composites.push({ input: svg, left, top: top - labelH });
}
const contact = join(outDir, 'gbc-journey-contact.jpg');
await sharp({
  create: { width: sheetW, height: sheetH, channels: 3, background: { r: 228, g: 236, b: 248 } },
})
  .composite(composites)
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(contact);
console.log('wrote', contact, `(${Math.round(statSync(contact).size / 1024)} KB)`);