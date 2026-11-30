// 全站互動：閱讀進度條、目錄高亮、解說圖進場動畫、可記憶的檢查清單、回到頂端、文章內小工具
import { mountTools } from './tools';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* 無痕模式等情況忽略 */ } },
};

// 1) 閱讀進度條
const bar = document.getElementById('read-progress');
const article = document.querySelector<HTMLElement>('.art article');
if (bar && article) {
  const update = () => {
    const r = article.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
    bar.style.transform = `scaleX(${p})`;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}

// 2) 目錄跟著閱讀位置亮起
const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('.toc a')];
if (tocLinks.length && 'IntersectionObserver' in window) {
  const map = new Map(tocLinks.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
  const heads = [...map.keys()].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      tocLinks.forEach((a) => a.classList.remove('active'));
      map.get(e.target.id)?.classList.add('active');
    }
  }, { rootMargin: '-15% 0px -70% 0px' });
  heads.forEach((h) => io.observe(h));
}

// 3) 解說圖、卡片捲到畫面時進場（沒有 JS 或要求減少動態時，內容維持原樣完整顯示）
if (!reduce && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('anim');
  const targets = document.querySelectorAll('.prose figure.diagram, .reveal');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
  }, { threshold: 0.25 });
  targets.forEach((t) => io.observe(t));
  // 已經在畫面內的直接播放
  requestAnimationFrame(() => targets.forEach((t) => { if (t.getBoundingClientRect().top < innerHeight) t.classList.add('in-view'); }));
}

// 4) 檢查清單可以打勾，下次回來還記得
const checks = [...document.querySelectorAll<HTMLInputElement>('.prose .task-list-item input[type=checkbox]')];
checks.forEach((c, i) => {
  const key = `pp:check:${location.pathname}:${i}`;
  c.disabled = false;
  c.checked = store.get(key) === '1';
  c.closest('li')?.classList.toggle('done', c.checked);
  c.addEventListener('change', () => {
    store.set(key, c.checked ? '1' : '0');
    c.closest('li')?.classList.toggle('done', c.checked);
  });
});

// 5) 回到頂端
const top = document.getElementById('to-top');
if (top) {
  addEventListener('scroll', () => top.classList.toggle('show', scrollY > 900), { passive: true });
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
}

// 6) 顯示模式：系統／日間／夜間（存在 localStorage，head 裡的小腳本會在畫面出現前先套用）
const themeBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-theme-set]')];
const applyTheme = (t: string) => {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  themeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === (t === 'light' || t === 'dark' ? t : 'system'))));
};
applyTheme(store.get('pp:theme') ?? 'system');
themeBtns.forEach((b) => b.addEventListener('click', () => {
  const t = b.dataset.themeSet!;
  store.set('pp:theme', t);
  applyTheme(t);
}));

// 7) 文章內小工具
mountTools(document);
