import { describe, it, expect } from 'vitest';
// @ts-ignore 純 JS 模組
import { lintPost, lintAll } from '../scripts/lint-posts.mjs';

const filler = '印刷發包前要先確認紙張、尺寸、出血與色彩模式，才能避免重印。'.repeat(70); // 約 2000 字
const body = (extra = '') => `
## 真實案例
${filler}
## 原理圖解
![出血示意圖](/images/good-post/diagram.svg)
## 常見錯誤
說明
## 發包前檢查清單
- [ ] 一
## 總結
結尾，可以參考[印刷配](https://mvp.xying.tw/)。
${extra}`;
const fm = (o: Record<string, string> = {}) => `---
title: 測試
description: 測試描述
publishDate: ${o.date ?? '2026-12-08T09:30:00+08:00'}
category: prepress
tags: [出血]
summary: 一句話
faq:
${o.faq ?? '  - q: 一\n    a: 一\n  - q: 二\n    a: 二\n  - q: 三\n    a: 三'}
sources:
${o.sources ?? '  - title: 來源\n    url: https://example.com/'}
cover: /images/good-post/cover.svg
coverAlt: 封面
---`;

describe('lintPost', () => {
  it('合格文章回傳空陣列', () => { expect(lintPost(fm() + body(), 'good-post.md')).toEqual([]); });
  it('slug 不合格', () => { expect(lintPost(fm() + body(), '出血說明.md').join()).toContain('檔名'); });
  it('字數不足', () => { expect(lintPost(fm() + '## 真實案例\n短\n## 原理圖解\n## 常見錯誤\n## 發包前檢查清單\n## 總結', 'a.md').join()).toContain('字數'); });
  it('FAQ 少於 3 題', () => { expect(lintPost(fm({ faq: '  - q: 一\n    a: 一' }) + body(), 'a.md').join()).toContain('FAQ'); });
  it('FAQ 多於 5 題', () => {
    const six = Array.from({ length: 6 }, (_, i) => `  - q: ${i}\n    a: ${i}`).join('\n');
    expect(lintPost(fm({ faq: six }) + body(), 'a.md').join()).toContain('FAQ');
  });
  it('沒有出處', () => { expect(lintPost(fm({ sources: '  []' }).replace('sources:\n  []', 'sources: []') + body(), 'a.md').join()).toContain('出處'); });
  it('印刷配連結超過 2 次', () => {
    expect(lintPost(fm() + body('[印刷配](https://mvp.xying.tw/) [印刷配](https://mvp.xying.tw/)'), 'a.md').join()).toContain('印刷配');
  });
  it('圖片缺 alt', () => { expect(lintPost(fm() + body('![](/images/x.svg)'), 'a.md').join()).toContain('alt'); });
  it('缺少必要段落', () => { expect(lintPost(fm() + body().replace('## 常見錯誤', '## 其他'), 'a.md').join()).toContain('常見錯誤'); });
  it('發文時間不是週二或週四 09:30', () => {
    expect(lintPost(fm({ date: '2026-12-09T09:30:00+08:00' }) + body(), 'a.md').join()).toContain('週二');
    expect(lintPost(fm({ date: '2026-12-08T10:00:00+08:00' }) + body(), 'a.md').join()).toContain('09:30');
  });
});

describe('lintAll', () => {
  it('兩篇日期相同會報錯', () => {
    const errs = lintAll([{ name: 'a-post.md', text: fm() + body() }, { name: 'b-post.md', text: fm() + body() }], { checkFiles: false });
    expect(errs.join()).toContain('同一天');
  });
});
