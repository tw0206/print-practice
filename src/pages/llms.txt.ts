import type { APIRoute } from 'astro';
import { getPublishedPosts } from '../lib/posts';
import { CATEGORY_INFO } from '../data/categories';
import { SITE } from '../data/site';
import { abs } from '../lib/url';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `作者${SITE.author.name}：${SITE.author.bio}作者與印刷媒合平台「${SITE.partner.name}」（${SITE.partner.url}）有合作關係。`,
    '',
    `- [關於作者與利益揭露](${abs('about/')})`,
    `- [全部文章](${abs('archive/')})`,
    '',
  ];
  for (const [key, info] of Object.entries(CATEGORY_INFO)) {
    const list = posts.filter((p) => p.data.category === key);
    if (!list.length) continue;
    lines.push(`## ${info.name}`, '');
    for (const p of list) lines.push(`- [${p.data.title}](${abs(`posts/${p.id}/`)})：${p.data.summary}`);
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
