import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const blendDir = join(root, 'mockups', 'mission-blend');
const outDir = '/opt/cursor/artifacts';
mkdirSync(outDir, { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    const rel = decodeURIComponent(path.replace(/^\//, '') || 'mockups/mission-blend/light-home.html');
    const file = join(root, rel);
    if (!file.startsWith(root) || !existsSync(file)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    const ext = extname(file);
    if (ext === '.html' || ext === '.css') {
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
  { file: 'mockups/mission-blend/light-home.html', name: 'mission-light-home.png' },
  { file: 'mockups/mission-blend/light-insights.html', name: 'mission-light-insights.png' },
  { file: 'mockups/mission-blend/light-sos.html', name: 'mission-light-sos.png' },
  { file: 'mockups/mission-blend/strong-home.html', name: 'mission-strong-home.png' },
  { file: 'mockups/mission-blend/strong-insights.html', name: 'mission-strong-insights.png' },
  { file: 'mockups/mission-blend/strong-sos.html', name: 'mission-strong-sos.png' },
];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 412, height: 952 },
  deviceScaleFactor: 2,
});

const paths = [];
for (const { file, name } of shots) {
  const url = `http://127.0.0.1:${port}/${file}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.waitForTimeout(400);
  const outPath = join(outDir, name);
  await page.screenshot({ path: outPath, fullPage: false });
  paths.push({ outPath, name });
  console.log('wrote', outPath);
}

await browser.close();
server.close();

// Contact sheet: 3 columns (Home | Insights | SOS) × 2 rows (Light | Strong)
const cellW = 412 * 2;
const cellH = 952 * 2;
const pad = 24;
const labelH = 56;
const cols = 3;
const rows = 2;
const sheetW = pad * 2 + cols * cellW + (cols - 1) * pad;
const sheetH = pad * 2 + rows * (cellH + labelH) + (rows - 1) * pad;

const composites = [];
const rowLabels = ['Light blend (v34 base + subtle mission)', 'Strong blend (deeper HUD + mission)'];
const colLabels = ['Home', 'Insights', 'SOS'];

for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const idx = r * 3 + c;
    const left = pad + c * (cellW + pad);
    const top = pad + r * (cellH + labelH + pad) + labelH;
    composites.push({ input: paths[idx].outPath, left, top });
    const label = `${rowLabels[r]} · ${colLabels[c]}`;
    const svg = Buffer.from(
      `<svg width="${cellW}" height="${labelH}"><text x="0" y="36" font-family="system-ui,sans-serif" font-size="28" font-weight="600" fill="#1a2332">${label.replace(/&/g, '&amp;')}</text></svg>`
    );
    composites.push({ input: svg, left, top: top - labelH });
  }
}

const contactPath = join(outDir, 'mission-blend-contact.png');
await sharp({
  create: {
    width: sheetW,
    height: sheetH,
    channels: 4,
    background: { r: 232, g: 240, b: 248, alpha: 1 },
  },
})
  .composite(composites)
  .png()
  .toFile(contactPath);

console.log('wrote', contactPath);