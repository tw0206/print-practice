// 文章內小工具：Markdown 裡寫 <div class="tool" data-tool="名稱">說明文字</div>
// 說明文字會保留在工具下方（沒有 JavaScript 或 AI 讀取時也看得懂），這裡只負責把互動介面接上去。
type Tool = (root: HTMLElement) => void;

const num = (v: string) => { const n = parseFloat(v); return Number.isFinite(n) && n >= 0 ? n : NaN; };
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function field(id: string, label: string, value: number, unit = 'mm') {
  return `<label class="tf" for="${id}"><span>${label}</span><span class="tf-in"><input id="${id}" type="number" inputmode="decimal" min="0" step="0.5" value="${value}"><em>${unit}</em></span></label>`;
}

/** 出血尺寸計算機：成品尺寸＋出血 → 完稿尺寸、安全範圍 */
const bleedCalc: Tool = (root) => {
  const ui = document.createElement('div');
  ui.className = 'tool-ui';
  ui.innerHTML = `
    <div class="tool-h">出血尺寸計算機</div>
    <div class="tool-row">${field('bc-w', '成品寬', 90)}${field('bc-h', '成品高', 54)}${field('bc-b', '出血', 3)}${field('bc-s', '安全距離', 3)}</div>
    <div class="tool-out" aria-live="polite">
      <div><small>完稿尺寸（含出血）</small><b id="bc-doc">—</b></div>
      <div><small>文字安全範圍</small><b id="bc-safe">—</b></div>
    </div>
    <svg class="tool-vis" viewBox="0 0 300 190" aria-hidden="true">
      <rect id="bc-v-doc" fill="#ffd3e8" stroke="#ff6fae" stroke-dasharray="5 4"/>
      <rect id="bc-v-trim" fill="#2747c9"/>
      <rect id="bc-v-safe" fill="none" stroke="#fff" stroke-dasharray="3 3"/>
    </svg>
    <p class="tool-err" id="bc-err" hidden>請輸入 0 以上的數字。</p>`;
  root.prepend(ui);
  const $ = (id: string) => ui.querySelector<HTMLInputElement>(`#${id}`)!;
  const setRect = (id: string, x: number, y: number, w: number, h: number) => {
    const r = ui.querySelector(`#${id}`)!;
    r.setAttribute('x', String(x)); r.setAttribute('y', String(y));
    r.setAttribute('width', String(Math.max(0, w))); r.setAttribute('height', String(Math.max(0, h)));
  };
  const calc = () => {
    const w = num($('bc-w').value), h = num($('bc-h').value), b = num($('bc-b').value), s = num($('bc-s').value);
    const bad = [w, h, b, s].some(Number.isNaN) || w === 0 || h === 0;
    ui.querySelector('#bc-err')!.toggleAttribute('hidden', !bad);
    if (bad) return;
    ui.querySelector('#bc-doc')!.textContent = `${fmt(w + b * 2)} × ${fmt(h + b * 2)} mm`;
    const sw = w - s * 2, sh = h - s * 2;
    ui.querySelector('#bc-safe')!.textContent = sw > 0 && sh > 0 ? `${fmt(sw)} × ${fmt(sh)} mm` : '安全距離太大';
    // 示意圖：等比縮放到 300×190 的框內
    const k = Math.min(280 / (w + b * 2), 170 / (h + b * 2));
    const ox = (300 - (w + b * 2) * k) / 2, oy = (190 - (h + b * 2) * k) / 2;
    setRect('bc-v-doc', ox, oy, (w + b * 2) * k, (h + b * 2) * k);
    setRect('bc-v-trim', ox + b * k, oy + b * k, w * k, h * k);
    setRect('bc-v-safe', ox + (b + s) * k, oy + (b + s) * k, sw * k, sh * k);
  };
  ui.addEventListener('input', calc);
  calc();
};

const TOOLS: Record<string, Tool> = { 'bleed-calc': bleedCalc };

export function mountTools(doc: Document) {
  doc.querySelectorAll<HTMLElement>('.tool[data-tool]').forEach((el) => {
    const t = TOOLS[el.dataset.tool!];
    if (t && !el.dataset.mounted) { t(el); el.dataset.mounted = '1'; }
  });
}
