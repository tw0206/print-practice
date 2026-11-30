// 讀取所有正式文章的 slug、日期、草稿狀態（不含 sample- 開頭的版型示範）
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

export function readPosts(dir = 'src/content/posts') {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('sample-'))
    .map((f) => {
      const fm = parse(readFileSync(join(dir, f), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
      return { slug: f.replace(/\.md$/, ''), title: fm.title, date: new Date(fm.publishDate), draft: !!fm.draft };
    })
    .filter((p) => !p.draft);
}
