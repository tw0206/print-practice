// 文章規格檢查器：npm run lint:posts
// 規則來自 docs/superpowers/specs/2026-11-30-print-knowledge-site-design.md §6.3
import { parse } from 'yaml';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// 第一段：有可查證的真實事件寫「真實案例」，整理自製稿須知等通則的寫「常見情境」，不可把情境寫成真實案例
export const REQUIRED_SECTIONS = [['真實案例', '常見情境'], '原理圖解', '常見錯誤', '發包前檢查清單', '總結'];
export const MIN_CHARS = 1800;
export const MAX_PARTNER_LINKS = 2;
export const TOPIC_GAP_DAYS = 56;      // 同一主題至少間隔 8 週
export const SIMILARITY_LIMIT = 0.6;   // 標題＋結論相似度上限

/** 中文字元二元組的 Jaccard 相似度（0～1） */
export function similarity(a, b) {
  const grams = (s) => {
    const t = s.replace(/[\s\p{P}\p{S}]/gu, '');
    const g = new Set();
    for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2));
    return g;
  };
  const A = grams(a), B = grams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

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

  // 成對比對粗體，結尾是標點、後面又緊接文字（非空白、非標點）時，Markdown 不會把它變粗體
  if ([...body.matchAll(/\*\*([^*\n]+)\*\*/gu)].some((m) => /\p{P}$/u.test(m[1]) && /^[^\s\p{P}*]/u.test(body.slice(m.index + m[0].length)))) errs.push('粗體寫法「**重點：**文字」不會變粗體，請改成「**重點**：文字」');
  if (/!\[\s*\]\(/.test(body)) errs.push('有圖片缺少 alt 文字（![說明](路徑)）');
  if (/<img\b(?![^>]*alt="[^"]+")[^>]*>/.test(body)) errs.push('有 <img> 缺少 alt 文字');
  if (!fm.coverAlt) errs.push('缺少 coverAlt（封面圖說明）');

  const h2 = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]);
  for (const s of REQUIRED_SECTIONS) {
    const alts = [s].flat();
    if (!h2.some((h) => alts.some((a) => h.includes(a)))) errs.push(`缺少段落「## ${alts.join('」或「## ')}」`);
  }

  if (!fm.topic || !/^[a-z0-9-]+$/.test(fm.topic)) errs.push('缺少 topic（主題代稱，小寫英文，例如 bleed），用來檢查主題重複');
  const rawDate = text.match(/^publishDate:\s*(\S+)/m)?.[1] ?? '';
  if (rawDate && !/([+-]\d\d:\d\d|Z)$/.test(rawDate)) errs.push('publishDate 要寫時區，例如 2026-12-08T09:30:00+08:00');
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
/** src/scripts/tools.ts 裡 TOOLS 登記的小工具名稱 */
function knownTools() {
  const src = existsSync('src/scripts/tools.ts') ? readFileSync('src/scripts/tools.ts', 'utf8') : '';
  const body = src.match(/const TOOLS[^{]*\{([^}]*)\}/)?.[1] ?? '';
  return new Set([...body.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]));
}

export function lintAll(files, { checkFiles = true, publicDir = 'public' } = {}) {
  const out = [];
  const seen = new Map();
  for (const f of files) {
    const { fm } = split(f.text);
    if (fm?.draft === true) continue; // 草稿（含版型示範）不檢查、不會上線
    for (const e of lintPost(f.text, f.name)) out.push(`${f.name}：${e}`);
    if (!fm) continue;
    const key = fm.publishDate ? new Date(fm.publishDate).toISOString() : '';
    if (key && seen.has(key)) out.push(`${f.name}：和 ${seen.get(key)} 排在同一天同一時間`);
    else if (key) seen.set(key, f.name);
    if (checkFiles) {
      const refs = [fm.cover, ...[...f.text.matchAll(/\]\((\/images\/[^)\s]+)\)/g)].map((m) => m[1])].filter(Boolean);
      for (const r of refs) if (!existsSync(join(publicDir, r))) out.push(`${f.name}：找不到圖片 public${r}`);
      const known = knownTools();
      for (const m of f.text.matchAll(/data-tool="([^"]+)"/g)) if (!known.has(m[1])) out.push(`${f.name}：小工具「${m[1]}」不存在，請先在 src/scripts/tools.ts 的 TOOLS 加上`);
    }
  }
  // 跨篇重複檢查
  const metas = files
    .map((f) => ({ name: f.name, fm: split(f.text).fm }))
    .filter((m) => m.fm && m.fm.draft !== true && m.fm.publishDate)
    .map((m) => ({ name: m.name, topic: m.fm.topic, date: new Date(m.fm.publishDate), text: `${m.fm.title ?? ''}${m.fm.summary ?? ''}` }))
    .sort((a, b) => a.date - b.date);
  for (let i = 0; i < metas.length; i++) {
    for (let j = i + 1; j < metas.length; j++) {
      const a = metas[i], b = metas[j];
      const gap = (b.date - a.date) / 86400000;
      if (a.topic && a.topic === b.topic && gap < TOPIC_GAP_DAYS) out.push(`${b.name}：和 ${a.name} 是同一主題「${a.topic}」，只隔 ${Math.round(gap)} 天（至少要隔 8 週）`);
      const sim = similarity(a.text, b.text);
      if (sim >= SIMILARITY_LIMIT) out.push(`${b.name}：標題與結論和 ${a.name} 太像（相似度 ${Math.round(sim * 100)}%），請換角度或換案例`);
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
