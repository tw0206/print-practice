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
  // 同一個段落可能有兩份目錄連結（電腦版右側欄、手機版滑出面板）
  const map = new Map<string, HTMLAnchorElement[]>();
  tocLinks.forEach((a) => { const id = decodeURIComponent(a.hash.slice(1)); map.set(id, [...(map.get(id) ?? []), a]); });
  const heads = [...map.keys()].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      tocLinks.forEach((a) => a.classList.remove('active'));
      map.get(e.target.id)?.forEach((a) => a.classList.add('active'));
    }
  }, { rootMargin: '-15% 0px -70% 0px' });
  heads.forEach((h) => io.observe(h));
}

// 2b) 手機版：右下角「目錄」按鈕，點了從下方滑出目錄
const fab = document.getElementById('toc-fab');
const sheet = document.getElementById('toc-sheet') as HTMLDialogElement | null;
if (fab && sheet && typeof sheet.showModal === 'function') {
  const close = () => { if (sheet.open) sheet.close(); };
  fab.addEventListener('click', () => {
    sheet.showModal();
    sheet.querySelector<HTMLAnchorElement>('a.active')?.scrollIntoView({ block: 'center' });
  });
  sheet.querySelector('.sheet-close')?.addEventListener('click', close);
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) close(); // 點背景關閉
    if ((e.target as HTMLElement).closest('a')) close(); // 點段落後收起，瀏覽器照常跳過去
  });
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
// 切換時的轉場：支援 View Transitions 的瀏覽器，新配色從按下的按鈕以圓形擴散開來；
// 其他瀏覽器改用顏色漸變；要求減少動態時直接切換
type VT = { ready: Promise<void>; finished: Promise<void> };
const startVT = (document as Document & { startViewTransition?: (cb: () => void) => VT }).startViewTransition?.bind(document);
themeBtns.forEach((b) => b.addEventListener('click', () => {
  const t = b.dataset.themeSet!;
  store.set('pp:theme', t);
  const root = document.documentElement;
  if (reduce) return applyTheme(t);
  if (startVT) {
    const r = b.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-vt');
    const vt = startVT(() => applyTheme(t));
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
    // 整個轉場結束、快照拆掉之後才移除 class；太早移除會讓瀏覽器內建的淡入淡出重新跑一次，舊配色閃回來
    vt.finished.finally(() => root.classList.remove('theme-vt'));
  } else {
    root.classList.add('theme-fade');
    applyTheme(t);
    setTimeout(() => root.classList.remove('theme-fade'), 600);
  }
}));

// 7) 文章內小工具
mountTools(document);
