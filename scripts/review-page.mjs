// 看稿頁：npm run review
// 1) 用 PREVIEW_ALL=1 把未來文章也建置到 .review-build/
// 2) 把每篇「還沒上線」的文章抽出來，CSS 與圖片內嵌，合成一個單檔 review/index.html
//    這個檔案可以直接用瀏覽器打開，或發布成 Artifact 給使用者看稿
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { readPosts } from './posts-meta.mjs';

const OUT = '.review-build';
const BASE = '/print-practice';
const now = new Date();

if (!process.env.REVIEW_SKIP_BUILD) execSync(`npx astro build --outDir ${OUT}`, { stdio: 'inherit', env: { ...process.env, PREVIEW_ALL: '1' } });

const dir = 'src/content/posts';
// REVIEW_ONLY=slug1,slug2 只看指定文章（例如補發當天、時間已過的文章）
const only = process.env.REVIEW_ONLY?.split(',').map((s) => s.trim()).filter(Boolean);
const queued = readPosts(dir)
  .filter((p) => (only ? only.includes(p.slug) : p.date > now))
  .sort((a, b) => a.date - b.date);

const mime = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const inlineImg = (html) =>
  html.replace(/src="\/print-practice(\/[^"]+)"/g, (m, p) => {
    const f = join('public', p);
    if (!existsSync(f)) return m;
    const ext = p.split('.').pop().toLowerCase();
    return `src="data:${mime[ext] ?? 'application/octet-stream'};base64,${readFileSync(f).toString('base64')}"`;
  });

let css = '';
const sampleHtml = queued[0] ? readFileSync(join(OUT, 'posts', queued[0].slug, 'index.html'), 'utf8') : '';
for (const m of sampleHtml.matchAll(/<link rel="stylesheet" href="\/print-practice(\/_astro\/[^"]+\.css)"/g)) css += readFileSync(join(OUT, m[1]), 'utf8');
for (const m of sampleHtml.matchAll(/<style>([\s\S]*?)<\/style>/g)) css += m[1];
// 全站互動腳本（小工具、解說圖動畫、檢查清單）也內嵌，看稿時才能實際操作
let js = '';
for (const m of sampleHtml.matchAll(/<script type="module" src="\/print-practice(\/_astro\/[^"]+\.js)"/g)) js += readFileSync(join(OUT, m[1]), 'utf8');

const fmt = (d) => new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', weekday: 'short' }).format(d);
const sections = queued.map((p, i) => {
  const html = readFileSync(join(OUT, 'posts', p.slug, 'index.html'), 'utf8');
  const art = html.match(/<article>[\s\S]*?<\/article>/)?.[0] ?? '<p>（找不到內文）</p>';
  return `<section class="rv" id="p${i + 1}"><div class="rv-tag">第 ${i + 1} 篇・預定 ${fmt(p.date)} 09:30 上線・${p.slug}</div>${inlineImg(art).replace(/href="\/print-practice[^"]*"/g, 'href="#"')}</section>`;
});

const page = `<title>印刷實務室看稿</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<style>${css}
body{padding-block:24px}
.rv-wrap{max-width:900px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.rv-head h1{font-size:1.6rem;margin:0 0 4px}
.rv-head p{margin:0;color:var(--mute)}
.rv-toc{margin:18px 0 0;padding:16px 20px;background:var(--card);border-radius:16px;box-shadow:var(--shadow-sm);display:grid;gap:4px;font-size:.92rem}
.rv-toc a{color:var(--accent)}
.rv{margin-top:56px;padding-top:28px;border-top:3px dashed var(--line)}
.rv-tag{display:inline-block;font-size:.8rem;font-weight:700;color:#fff;background:linear-gradient(135deg,#3a5ae0,#2747c9);padding:4px 12px;border-radius:99px;margin-bottom:12px}
</style>
<div class="rv-wrap">
  <header class="rv-head"><h1>印刷實務室看稿（${queued.length} 篇）</h1><p>依上線順序排列。每篇看完回覆「第 N 篇可以」或要改的地方即可。</p>
  <nav class="rv-toc">${queued.map((p, i) => `<a href="#p${i + 1}">第 ${i + 1} 篇｜${fmt(p.date)}｜${p.title}</a>`).join('')}</nav></header>
  ${sections.join('\n')}
</div>
${js ? `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>` : ''}`;

mkdirSync('review', { recursive: true });
writeFileSync('review/index.html', page);
console.log(`看稿頁：review/index.html（${queued.length} 篇未上線文章）`);
