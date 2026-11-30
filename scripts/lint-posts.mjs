// 文章規格檢查器：npm run lint:posts
// 規則來自 docs/superpowers/specs/2026-11-30-print-knowledge-site-design.md §6.3
import { parse } from 'yaml';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REQUIRED_SECTIONS = ['真實案例', '原理圖解', '常見錯誤', '發包前檢查清單', '總結'];
export const MIN_CHARS = 1800;
export const MAX_PARTNER_LINKS = 2;

function split(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { fm: null, body: text };
  return { fm: parse(m[1]), body: m[2] };
}

/** 正文字數：去掉程式碼、HTML 標籤、圖片、連結網址、Markdown 符號與空白 */
export function countChars(body) {
  return body
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/[#>*_\-|[\]`]/g, '')
    .replace(/\s+/g, '').length;
}

/** 台灣時間的星期（0=日）與時分 */
function taipei(d) {
  const t = new Date(d.getTime() + 8 * 3600 * 1000);
  return { dow: t.getUTCDay(), hm: `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}` };
}

/** 檢查單篇文章，回傳中文錯誤訊息陣列（空陣列＝通過） */
export function lintPost(text, filename) {
  const errs = [];
  const slug = filename.replace(/\.md$/, '');
  if (!/^[a-z0-9-]+$/.test(slug)) errs.push(`檔名「${filename}」只能用小寫英文、數字和連字號（會變成網址）`);
  const { fm, body } = split(text);
  if (!fm) return [...errs, '缺少 frontmatter（開頭的 --- 區塊）'];

  const n = countChars(body);
  if (n < MIN_CHARS) errs.push(`正文字數 ${n}，少於 ${MIN_CHARS} 字`);

  const faq = Array.isArray(fm.faq) ? fm.faq.length : 0;
  if (faq < 3 || faq > 5) errs.push(`FAQ 有 ${faq} 題，需要 3～5 題`);

  if (!Array.isArray(fm.sources) || fm.sources.length === 0) errs.push('缺少出處（sources 至少 1 筆）');

  const partner = (text.match(/mvp\.xying\.tw/g) || []).length;
  if (partner > MAX_PARTNER_LINKS) errs.push(`印刷配連結出現 ${partner} 次，最多 ${MAX_PARTNER_LINKS} 次`);

  if (/!\[\s*\]\(/.test(body)) errs.push('有圖片缺少 alt 文字（![說明](路徑)）');
  if (/<img\b(?![^>]*alt="[^"]+")[^>]*>/.test(body)) errs.push('有 <img> 缺少 alt 文字');
  if (!fm.coverAlt) errs.push('缺少 coverAlt（封面圖說明）');

  const h2 = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]);
  for (const s of REQUIRED_SECTIONS) if (!h2.some((h) => h.includes(s))) errs.push(`缺少段落「## ${s}」`);

  const date = fm.publishDate ? new Date(fm.publishDate) : null;
  if (!date || isNaN(date.getTime())) errs.push('publishDate 格式錯誤');
  else {
    const { dow, hm } = taipei(date);
    if (dow !== 2 && dow !== 4) errs.push('發文日要是週二或週四（台灣時間）');
    if (hm !== '09:30') errs.push(`發文時間要是 09:30（台灣時間），目前是 ${hm}`);
  }
  return errs;
}

/** 檢查整批文章（含跨檔規則）。files: {name, text}[] */
export function lintAll(files, { checkFiles = true, publicDir = 'public' } = {}) {
  const out = [];
  const seen = new Map();
  for (const f of files) {
    if (f.name.startsWith('sample-')) continue; // 版型示範文章不檢查，上線前刪除
    for (const e of lintPost(f.text, f.name)) out.push(`${f.name}：${e}`);
    const { fm } = split(f.text);
    if (!fm) continue;
    const key = fm.publishDate ? new Date(fm.publishDate).toISOString() : '';
    if (key && seen.has(key)) out.push(`${f.name}：和 ${seen.get(key)} 排在同一天同一時間`);
    else if (key) seen.set(key, f.name);
    if (checkFiles) {
      const refs = [fm.cover, ...[...f.text.matchAll(/\]\((\/images\/[^)\s]+)\)/g)].map((m) => m[1])].filter(Boolean);
      for (const r of refs) if (!existsSync(join(publicDir, r))) out.push(`${f.name}：找不到圖片 public${r}`);
    }
  }
  return out;
}

// 直接執行時：檢查 src/content/posts 全部文章
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = 'src/content/posts';
  const files = readdirSync(dir).filter((f) => f.endsWith('.md')).map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));
  const errs = lintAll(files);
  if (errs.length) {
    console.error(`文章檢查未通過（${errs.length} 項）：\n- ` + errs.join('\n- '));
    process.exit(1);
  }
  console.log(`文章檢查通過（${files.length} 篇）`);
}
