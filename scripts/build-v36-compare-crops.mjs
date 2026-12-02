#!/usr/bin/env node
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const out = process.env.QT_ARTIFACTS_DIR || '/opt/cursor/artifacts';
const DPR = 2;
const BEFORE_HEAD = '183e0fe';

async function buildSideBySideCrops(beforePrefix, afterPrefix, artifactDir) {
  const pairs = [
    {
      outName: 'font-compare-home',
      before: `${beforePrefix}-home.png`,
      after: `${afterPrefix}-home.png`,
      css: { left: 0, top: 0, width: 412, height: 240 },
    },
    {
      outName: 'font-compare-settings',
      before: `${beforePrefix}-settings-alerts.png`,
      after: `${afterPrefix}-settings-alerts.png`,
      css: { left: 0, top: 0, width: 412, height: 320 },
    },
  ];
  for (const p of pairs) {
    const beforePath = path.join(artifactDir, p.before);
    const afterPath = path.join(artifactDir, p.after);
    if (!fs.existsSync(beforePath) || !fs.existsSync(afterPath)) {
      console.error('missing', beforePath, afterPath);
      process.exit(1);
    }
    const region = {
      left: p.css.left * DPR,
      top: p.css.top * DPR,
      width: p.css.width * DPR,
      height: p.css.height * DPR,
    };
    const beforeCrop = await sharp(beforePath).extract(region).png().toBuffer();
    const afterCrop = await sharp(afterPath).extract(region).png().toBuffer();
    const { width: w, height: h } = region;
    const labelH = 44 * DPR;
    const gap = 12 * DPR;
    const pad = 16 * DPR;
    const outW = pad * 2 + w * 2 + gap;
    const outH = pad * 2 + labelH + h;
    const leftLabel = Buffer.from(
      `<svg width="${w}" height="${labelH}"><text x="4" y="${28 * DPR}" font-size="${18 * DPR}" font-weight="700" font-family="system-ui" fill="#1f3c8c">Before (main ${BEFORE_HEAD.slice(0, 7)})</text></svg>`
    );
    const rightLabel = Buffer.from(
      `<svg width="${w}" height="${labelH}"><text x="4" y="${28 * DPR}" font-size="${18 * DPR}" font-weight="700" font-family="system-ui" fill="#1f3c8c">After (v36 Nunito)</text></svg>`
    );
    const dest = path.join(artifactDir, `v36-${p.outName}-2x.png`);
    await sharp({
      create: { width: outW, height: outH, channels: 3, background: { r: 245, g: 248, b: 252 } },
    })
      .composite([
        { input: leftLabel, left: pad, top: pad },
        { input: rightLabel, left: pad + w + gap, top: pad },
        { input: beforeCrop, left: pad, top: pad + labelH },
        { input: afterCrop, left: pad + w + gap, top: pad + labelH },
      ])
      .png()
      .toFile(dest);
    console.log('wrote', dest);
  }
}

await buildSideBySideCrops('v36-before', 'v36-after', out);
execSync(
  `sha256sum ${path.join(out, 'v36-before-contact.jpg')} ${path.join(out, 'v36-after-contact.jpg')}`,
  { stdio: 'inherit' }
);