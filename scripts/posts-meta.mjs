// 讀取所有正式文章的 slug、標題、日期（草稿不算）
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

export function readPosts(dir = 'src/content/posts') {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const m = readFileSync(join(dir, f), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!m) throw new Error(`${f} 缺少 frontmatter`);
      const fm = parse(m[1]);
      return { slug: f.replace(/\.md$/, ''), title: fm.title, date: new Date(fm.publishDate), draft: !!fm.draft };
    })
    .filter((p) => !p.draft);
}
