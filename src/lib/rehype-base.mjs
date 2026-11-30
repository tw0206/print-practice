// Markdown 輸出的後處理：
// 1) /images/... 自動加上 base（/print-practice）
// 2) 表格外包 .table-wrap，手機上可以左右捲動
// 3) 獨立一段的 SVG 解說圖改成「內嵌 SVG＋圖說」：
//    - 圖裡的文字變成網頁文字，AI 與搜尋引擎讀得到
//    - 捲動到畫面時可以播放 SVG 內的動畫（見 global.css 的 .a-* 動畫類別）
//    - 每張圖的 id 加上前綴，避免同頁多張圖的漸層 id 互相衝突
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

let counter = 0;

export function inlineSvg(svg, alt, prefix) {
  let s = svg.replace(/<\?xml[^>]*>/, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of ids) {
    const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s
      .replace(new RegExp(`\\sid="${esc}"`, 'g'), ` id="${prefix}-${id}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${prefix}-${id})`)
      .replace(new RegExp(`href="#${esc}"`, 'g'), `href="#${prefix}-${id}"`);
  }
  const safeAlt = alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  s = s.replace(/<svg\b([^>]*)>/, (m, attrs) => {
    const cleaned = attrs.replace(/\s(width|height|role|aria-label)="[^"]*"/g, '');
    return `<svg${cleaned} role="img" aria-label="${safeAlt}">`;
  });
  return s;
}

export default function rehypeBase({ base, publicDir = 'public' }) {
  const b = base.replace(/\/$/, '');
  const fix = (v) => (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !v.startsWith(b + '/') ? b + v : v);
  const isWrap = (n) => n.type === 'element' && n.tagName === 'div' && (n.properties?.className || []).includes('table-wrap');

  const asDiagram = (n) => {
    // <p><img src="/images/x.svg" alt="..."></p> → <figure class="diagram">內嵌 svg＋figcaption</figure>
    if (n.type !== 'element' || n.tagName !== 'p') return null;
    const kids = (n.children || []).filter((c) => !(c.type === 'text' && !c.value.trim()));
    if (kids.length !== 1 || kids[0].tagName !== 'img') return null;
    const src = String(kids[0].properties?.src || '');
    const alt = String(kids[0].properties?.alt || '');
    const rel = src.startsWith(b + '/') ? src.slice(b.length) : src;
    if (!/^\/images\/.+\.svg$/.test(rel)) return null;
    const file = join(publicDir, rel);
    if (!existsSync(file)) return null;
    const svg = inlineSvg(readFileSync(file, 'utf8'), alt, `d${++counter}`);
    return {
      type: 'element', tagName: 'figure', properties: { className: ['diagram'] },
      children: [{ type: 'raw', value: svg }, { type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: alt }] }],
    };
  };

  const walk = (n) => {
    if (n.type === 'element' && n.properties) {
      if (n.properties.src) n.properties.src = fix(n.properties.src);
      if (n.properties.href) n.properties.href = fix(n.properties.href);
    }
    if (n.children) {
      n.children = n.children.map((c) => {
        if (c.type === 'element' && c.tagName === 'table' && !isWrap(n)) {
          return { type: 'element', tagName: 'div', properties: { className: ['table-wrap'] }, children: [c] };
        }
        if (c.type === 'element' && c.tagName === 'p') {
          // 先修正 src，再判斷是不是解說圖
          (c.children || []).forEach((k) => { if (k.properties?.src) k.properties.src = fix(k.properties.src); });
          return asDiagram(c) ?? c;
        }
        return c;
      });
      n.children.forEach(walk);
    }
  };
  return (tree) => walk(tree);
}
