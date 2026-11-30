import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist-test';
function walk(d: string): string[] {
  return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
}
const html = existsSync(DIST) ? walk(DIST).filter((f) => f.endsWith('.html')) : [];
const read = (p: string) => readFileSync(p, 'utf8');
const SAMPLE = join(DIST, 'posts', 'sample-bleed', 'index.html');

describe('正式建置（不含草稿）', () => {
  const PROD = 'dist-prod-test';
  it('示範草稿不會出現在正式網站', () => {
    expect(existsSync(join(PROD, 'index.html'))).toBe(true);
    expect(existsSync(join(PROD, 'posts', 'sample-bleed'))).toBe(false);
    for (const f of ['llms.txt', 'rss.xml', 'sitemap-0.xml']) {
      if (existsSync(join(PROD, f))) expect(readFileSync(join(PROD, f), 'utf8'), f).not.toContain('sample-bleed');
    }
  });
});

describe('建置結果', () => {
  it('有產生示範文章頁', () => { expect(existsSync(SAMPLE)).toBe(true); });
  it('文章頁有摘要框、FAQ、出處、作者卡', () => {
    const s = read(SAMPLE);
    expect(s).toContain('class="summary-box"');
    expect((s.match(/<details/g) || []).length).toBe(3);
    expect(s).toContain('id="sources"');
    expect(s).toMatch(/class="author-card"[\s\S]*阿墨/);
  });
  it('文章內文有正確渲染（段落標題、表格外框、圖片 base）', () => {
    const s = read(SAMPLE);
    expect(s).toContain('id="原理圖解"');
    expect(s).toMatch(/<div class="table-wrap"><table>/);
    expect(s).toContain('src="/print-practice/images/sample-bleed/cover.svg"');
    expect(s).not.toContain('**');
  });
  it('文章頁有閱讀進度條', () => { expect(read(SAMPLE)).toContain('id="read-progress"'); });
  it('文章內的 SVG 解說圖會內嵌（AI 讀得到圖中文字），並有圖說', () => {
    const s = read(SAMPLE);
    expect(s).toMatch(/<figure class="diagram"[^>]*>\s*<svg[\s\S]*?有留出血[\s\S]*?<\/svg>\s*<figcaption>有留出血與沒留出血的裁切結果比較<\/figcaption>/);
    expect(s).toMatch(/<svg[^>]*role="img"[^>]*aria-label="有留出血與沒留出血的裁切結果比較"/);
  });
  it('多張內嵌 SVG 的 id 不會互相衝突', () => {
    const ids = [...read(SAMPLE).matchAll(/<svg[\s\S]*?<\/svg>/g)].flatMap((m) => [...m[0].matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('小工具有不需要 JavaScript 也看得懂的說明', () => {
    expect(read(SAMPLE)).toMatch(/data-tool="bleed-calc"[\s\S]*?完稿尺寸＝成品尺寸＋出血×2/);
  });
  it('必要頁面都存在', () => {
    for (const p of ['index.html', 'about/index.html', 'archive/index.html', 'category/prepress/index.html', '404.html']) {
      expect(existsSync(join(DIST, p)), p).toBe(true);
    }
  });
  it('所有站內連結都以 /print-practice/ 開頭', () => {
    const bad: string[] = [];
    for (const f of html) for (const m of read(f).matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      if (!m[1].startsWith('/print-practice/')) bad.push(`${f}: ${m[1]}`);
    }
    expect(bad).toEqual([]);
  });
  it('每個 img 都有非空 alt', () => {
    const bad: string[] = [];
    for (const f of html) for (const m of read(f).matchAll(/<img\b[^>]*>/g)) if (!/alt="[^"]+"/.test(m[0])) bad.push(`${f}: ${m[0]}`);
    expect(bad).toEqual([]);
  });
  it('html lang 是 zh-Hant-TW', () => { expect(read(join(DIST, 'index.html'))).toContain('lang="zh-Hant-TW"'); });
});
