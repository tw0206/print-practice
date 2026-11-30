import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist-test';
const read = (p: string) => readFileSync(join(DIST, p), 'utf8');
const SAMPLE = 'posts/sample-bleed/index.html';

function jsonld(html: string): any[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const v = JSON.parse(m[1]);
    return v['@graph'] ?? (Array.isArray(v) ? v : [v]);
  });
}

describe('給 AI 與搜尋引擎的訊號', () => {
  it('文章頁 JSON-LD 有 Article、FAQPage、BreadcrumbList', () => {
    const items = jsonld(read(SAMPLE));
    const art = items.find((i) => i['@type'] === 'Article');
    expect(art?.author?.name).toBe('阿墨');
    expect(art?.datePublished).toBeTruthy();
    const faq = items.find((i) => i['@type'] === 'FAQPage');
    expect(faq?.mainEntity).toHaveLength(3);
    expect(items.some((i) => i['@type'] === 'BreadcrumbList')).toBe(true);
  });
  it('關於頁有 Person', () => {
    expect(jsonld(read('about/index.html')).some((i) => i['@type'] === 'Person' && i.name === '阿墨')).toBe(true);
  });
  it('sitemap 存在', () => { expect(existsSync(join(DIST, 'sitemap-index.xml'))).toBe(true); });
  it('robots.txt 指向 sitemap 並允許 AI 爬蟲', () => {
    const r = read('robots.txt');
    expect(r).toContain('Sitemap: https://tw0206.github.io/print-practice/sitemap-index.xml');
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'Google-Extended', 'PerplexityBot', 'ClaudeBot', 'Bingbot']) {
      expect(r).toMatch(new RegExp(`User-agent: ${bot}\\s+Allow: /`));
    }
  });
  it('llms.txt 列出已發布文章', () => {
    const t = read('llms.txt');
    expect(t.startsWith('# 印刷實務室')).toBe(true);
    expect(t).toContain('https://tw0206.github.io/print-practice/posts/sample-bleed/');
    expect(t).toContain('出血是成品尺寸外多留的 3mm');
  });
  it('RSS 存在且含文章', () => { expect(read('rss.xml')).toContain('/print-practice/posts/sample-bleed/'); });
  it('每頁都有 canonical 與 og 標籤', () => {
    for (const p of ['index.html', SAMPLE, 'about/index.html']) {
      const s = read(p);
      for (const k of ['rel="canonical"', 'property="og:title"', 'property="og:description"', 'property="og:image"']) expect(s, `${p} ${k}`).toContain(k);
    }
  });
  it('og 圖片檔案真的存在（PNG）', () => {
    expect(existsSync(join(DIST, 'og-default.png'))).toBe(true);
    expect(existsSync(join(DIST, 'images/sample-bleed/cover.png'))).toBe(true);
  });
});
