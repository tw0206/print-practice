// 產生文章封面 SVG（1200×630，立體插畫風格）
// 用法：node scripts/make-covers.mjs            → 只產生還沒有的封面
//       node scripts/make-covers.mjs --force    → 全部重新產生
// 新文章：在 COVERS 加一筆即可。lines 每行建議 9 個字以內；badge 是右側立體卡片上的大字（2～4 字）。
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';

const COLORS = {
  paper: '#0e9f6e', prepress: '#2747c9', printing: '#d6336c', finishing: '#c98a0b',
  ordering: '#7048e8', products: '#0b8ea6', cases: '#e8590c',
};
const CAT_NAME = {
  paper: '紙張與材質', prepress: '完稿與檔案', printing: '印刷工法', finishing: '加工',
  ordering: '報價與發包', products: '常見印刷品', cases: '踩雷案例',
};

export const COVERS = [
  { slug: 'bleed-3mm-why', cat: 'prepress', lines: ['出血 3mm', '為什麼不能省？'], badge: '3mm', plates: 1 },
  { slug: 'paper-weight-pound-vs-gsm', cat: 'paper', lines: ['紙張的磅和克', '差在哪？'], badge: '磅 / g', plates: 5 },
  { slug: 'rgb-vs-cmyk-color-shift', cat: 'printing', lines: ['螢幕很鮮豔', '印出來卻灰灰的'], badge: 'CMYK', plates: 2 },
  { slug: 'print-quote-quantity-price', cat: 'ordering', lines: ['印越多', '為什麼越便宜？'], badge: '$ ↓', plates: 4 },
  { slug: 'lamination-gloss-matte-spot-uv', cat: 'finishing', lines: ['亮膜、霧膜', '局部上光怎麼選'], badge: '上膜', plates: 2 },
  { slug: 'business-card-quality-guide', cat: 'products', lines: ['有質感的名片', '怎麼做？'], badge: '90×54', plates: 3 },
  { slug: 'publishing-print-mishaps', cat: 'cases', lines: ['出版社編輯', '遇過的印刷事故'], badge: '！', plates: 4 },
  { slug: 'font-outline-before-print', cat: 'prepress', lines: ['字體沒轉外框', '印出來跑掉了'], badge: 'Aa', plates: 1 },
  { slug: 'booklet-binding-guide', cat: 'products', lines: ['騎馬釘、膠裝', '穿線膠裝怎麼選'], badge: '裝訂', plates: 5 },
  { slug: 'coated-vs-woodfree-paper', cat: 'paper', lines: ['銅版紙、道林紙', '模造紙差在哪'], badge: '紙種', plates: 3 },
  { slug: 'digital-vs-offset-printing', cat: 'printing', lines: ['數位印刷', '還是平版印刷？'], badge: '少量', plates: 3 },
  { slug: 'image-resolution-300dpi', cat: 'prepress', lines: ['圖片解析度不夠', '印出來會糊嗎？'], badge: '300dpi', plates: 2 },
  { slug: 'qr-code-print-guide', cat: 'prepress', lines: ['QR Code 印出來', '為什麼掃不到？'], badge: 'QR', plates: 2 },
  { slug: 'hot-foil-emboss-die-cut', cat: 'finishing', lines: ['燙金、打凸、模切', '加工完稿要注意'], badge: '燙金', plates: 3 },
  { slug: 'first-print-order-checklist', cat: 'ordering', lines: ['第一次發包', '要準備什麼？'], badge: '✓ 清單', plates: 2 },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function coverSvg({ cat, lines, badge, plates = 3 }) {
  const c = COLORS[cat];
  // 立體紙疊：每片是一個菱形頂面＋兩側面
  let stack = '';
  for (let i = 0; i < plates; i++) {
    const y = 360 - i * 26;
    const top = i === plates - 1 ? 'url(#top)' : (i % 2 ? '#f4f6ff' : '#ffffff');
    stack += `
  <path d="M500 ${y} L780 ${y - 140} L1060 ${y} L780 ${y + 140} Z" fill="${top}"/>
  <path d="M500 ${y} L780 ${y + 140} L780 ${y + 160} L500 ${y + 20} Z" fill="url(#l)"/>
  <path d="M1060 ${y} L780 ${y + 140} L780 ${y + 160} L1060 ${y + 20} Z" fill="url(#r)"/>`;
  }
  const ty = 360 - (plates - 1) * 26;
  const size = lines.some((l) => l.length > 7) ? 54 : 58;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" font-family="Noto Sans TC, Noto Sans CJK TC, Microsoft JhengHei, sans-serif">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#ffe9f3"/></linearGradient>
    <linearGradient id="top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e7edff"/></linearGradient>
    <linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb4ff"/><stop offset="1" stop-color="#6d86f0"/></linearGradient>
    <linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d95fa"/><stop offset="1" stop-color="#4b63d6"/></linearGradient>
    <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#ff6fae"/></linearGradient>
    <radialGradient id="sh"><stop offset="0" stop-color="#2747c9" stop-opacity=".25"/><stop offset="1" stop-color="#2747c9" stop-opacity="0"/></radialGradient>
    <filter id="ds" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#2747c9" flood-opacity=".22"/></filter>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1120" cy="80" r="120" fill="#ff6fae" opacity=".10"/>
  <circle cx="420" cy="590" r="90" fill="#3a5ae0" opacity=".08"/>
  <ellipse cx="780" cy="530" rx="330" ry="56" fill="url(#sh)"/>${stack}
  <path d="M600 ${ty} L780 ${ty - 90} L960 ${ty} L780 ${ty + 90} Z" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="12 9" opacity=".8"/>
  <g filter="url(#ds)" transform="translate(860 ${Math.max(60, ty - 230)}) rotate(-6)">
    <rect width="250" height="150" rx="26" fill="url(#badge)"/>
    <text x="125" y="98" text-anchor="middle" font-size="${badge.length > 4 ? 46 : 60}" font-weight="900" fill="#ffffff">${esc(badge)}</text>
  </g>
  <rect x="80" y="104" width="${CAT_NAME[cat].length * 28 + 36}" height="46" rx="23" fill="${c}" opacity=".12"/>
  <text x="98" y="136" font-size="26" font-weight="700" fill="${c}">${CAT_NAME[cat]}</text>
  <text x="80" y="232" font-size="${size}" font-weight="900" fill="#13204a">${esc(lines[0])}</text>
  <text x="80" y="${232 + size + 22}" font-size="${size}" font-weight="900" fill="#13204a">${esc(lines[1] ?? '')}</text>
  <text x="80" y="560" font-size="26" fill="#5f6a8a">印刷實務室</text>
</svg>
`;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('make-covers.mjs')) {
  const force = process.argv.includes('--force');
  let n = 0;
  for (const c of COVERS) {
    const dir = `public/images/${c.slug}`;
    const out = `${dir}/cover.svg`;
    if (existsSync(out) && !force) continue;
    mkdirSync(dir, { recursive: true });
    writeFileSync(out, coverSvg(c));
    n++;
  }
  console.log(`make-covers: 產生 ${n} 張封面`);
}
