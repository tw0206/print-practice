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
topic: bleed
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

describe('lintPost 其他規則', () => {
  it('publishDate 沒寫時區會報錯', () => {
    expect(lintPost(fm({ date: '2026-12-08T09:30:00' }) + body(), 'a.md').join()).toContain('+08:00');
  });
  it('粗體結尾緊接中文會報錯（Markdown 不會變粗體）', () => {
    expect(lintPost(fm() + body('**重點：**這樣不會變粗體'), 'a.md').join()).toContain('粗體');
  });
  it('第一段可以用「常見情境」取代「真實案例」', () => {
    expect(lintPost(fm() + body().replace('## 真實案例', '## 常見情境'), 'good-post.md')).toEqual([]);
    expect(lintPost(fm() + body().replace('## 真實案例', '## 前言'), 'good-post.md').join()).toContain('常見情境');
  });
  it('標點後面接粗體開頭是正常寫法，不報錯', () => {
    expect(lintPost(fm() + body('說明：**這是重點**。\n**數位印刷**：原理，**不需要製版**。'), 'good-post.md')).toEqual([]);
  });
  it('缺 topic 會報錯', () => {
    expect(lintPost(fm().replace(/topic: bleed\r?\n/, '') + body(), 'a.md').join()).toContain('topic');
  });
});

describe('lintAll 重複檢查', () => {
  const mk = (name: string, date: string, topic: string, title: string, summary = '一句話') =>
    ({ name, text: fm({ date }).replace('topic: bleed', `topic: ${topic}`).replace('title: 測試', `title: ${title}`).replace('summary: 一句話', `summary: ${summary}`) + body() });
  it('同一主題 8 週內出現兩次會報錯', () => {
    const errs = lintAll([mk('a-post.md', '2026-12-08T09:30:00+08:00', 'bleed', '出血是什麼'), mk('b-post.md', '2026-12-29T09:30:00+08:00', 'bleed', '包裝盒出血要留多少')], { checkFiles: false });
    expect(errs.join()).toContain('8 週');
  });
  it('同一主題隔 8 週以上可以', () => {
    const errs = lintAll([mk('a-post.md', '2026-12-08T09:30:00+08:00', 'bleed', '出血是什麼'), mk('b-post.md', '2027-02-04T09:30:00+08:00', 'bleed', '包裝盒出血要留多少')], { checkFiles: false });
    expect(errs.join()).not.toContain('8 週');
  });
  it('標題與結論太像會報錯（即使主題不同）', () => {
    const errs = lintAll([
      mk('a-post.md', '2026-12-08T09:30:00+08:00', 'bleed', '名片紙張怎麼選才不會軟', '名片要選 400 磅以上的紙才不會軟'),
      mk('b-post.md', '2027-03-04T09:30:00+08:00', 'card-paper', '名片紙張怎麼選才不會太軟', '名片要選 400 磅以上的紙才不會太軟'),
    ], { checkFiles: false });
    expect(errs.join()).toContain('太像');
  });
  it('草稿不檢查', () => {
    const d = { name: 'x.md', text: fm().replace('topic: bleed', 'topic: bleed\ndraft: true') + '短' };
    expect(lintAll([d], { checkFiles: false })).toEqual([]);
  });
});

describe('lintAll', () => {
  it('兩篇日期相同會報錯', () => {
    const errs = lintAll([{ name: 'a-post.md', text: fm() + body() }, { name: 'b-post.md', text: fm() + body() }], { checkFiles: false });
    expect(errs.join()).toContain('同一天');
  });
});
