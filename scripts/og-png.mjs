// 建置前把封面 SVG 轉成 PNG（社群分享與搜尋引擎的 og:image 需要點陣圖）
// public/og-default.svg → public/og-default.png；public/images/<slug>/cover.svg → cover.png
import sharp from 'sharp';
import { readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const targets = [['public/og-default.svg', 'public/og-default.png']];
const imgDir = 'public/images';
if (existsSync(imgDir)) {
  for (const slug of readdirSync(imgDir)) {
    const svg = join(imgDir, slug, 'cover.svg');
    if (existsSync(svg)) targets.push([svg, join(imgDir, slug, 'cover.png')]);
  }
}
let n = 0;
for (const [src, out] of targets) {
  if (!existsSync(src)) continue;
  if (existsSync(out) && statSync(out).mtimeMs > statSync(src).mtimeMs) continue;
  await sharp(src, { density: 144 }).resize(1200, 630).png().toFile(out);
  n++;
}
console.log(`og-png: 轉出 ${n} 張`);
