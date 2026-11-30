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

function select(id: string, label: string, opts: [string, string][]) {
  return `<label class="tf" for="${id}"><span>${label}</span><span class="tf-in"><select id="${id}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></span></label>`;
}
function numField(id: string, label: string, value: number, unit: string, step = '1') {
  return field(id, label, value, unit).replace('step="0.5"', `step="${step}"`);
}

/** 磅數與克重換算：令重（磅）× 453.6 ÷（500 × 全開面積 m²） */
const SHEET_M2: Record<string, number> = { '46': 0.787 * 1.092, kiku: 0.635 * 0.889 };
const paperWeight: Tool = (root) => {
  const ui = document.createElement('div');
  ui.className = 'tool-ui';
  ui.innerHTML = `
    <div class="tool-h">磅數與克重換算</div>
    <div class="tool-row tool-row-3">${select('pw-size', '全開規格', [['46', '四六版（31×43 吋）'], ['kiku', '菊版（25×35 吋）']])}${numField('pw-lb', '磅數', 150, '磅')}${numField('pw-g', '克重', 158, 'g/m²')}</div>
    <div class="tool-out" aria-live="polite">
      <div><small>換算結果</small><b id="pw-out">—</b></div>
      <div><small>這個規格 1 磅約等於</small><b id="pw-k">—</b></div>
    </div>
    <p class="tool-err" id="pw-err" hidden>請輸入大於 0 的數字。</p>`;
  root.prepend(ui);
  const $ = <T extends HTMLElement>(id: string) => ui.querySelector<T>(`#${id}`)!;
  const k = () => 453.6 / (500 * SHEET_M2[$<HTMLSelectElement>('pw-size').value]);
  const show = (lb: number, g: number) => {
    $('pw-out').textContent = `${fmt(lb)} 磅 ≈ ${fmt(g)} g/m²`;
    $('pw-k').textContent = `${k().toFixed(2)} g/m²`;
  };
  const fromLb = () => {
    const lb = num($<HTMLInputElement>('pw-lb').value);
    const bad = !(lb > 0);
    $('pw-err').toggleAttribute('hidden', !bad);
    if (bad) return;
    const g = Math.round(lb * k());
    $<HTMLInputElement>('pw-g').value = String(g);
    show(lb, g);
  };
  const fromG = () => {
    const g = num($<HTMLInputElement>('pw-g').value);
    const bad = !(g > 0);
    $('pw-err').toggleAttribute('hidden', !bad);
    if (bad) return;
    const lb = Math.round(g / k());
    $<HTMLInputElement>('pw-lb').value = String(lb);
    show(lb, g);
  };
  $('pw-lb').addEventListener('input', fromLb);
  $('pw-g').addEventListener('input', fromG);
  $('pw-size').addEventListener('change', fromLb);
  fromLb();
};

/** 印量單價試算：單價＝（固定成本＋每張成本×數量）÷數量 */
const QTYS = [100, 300, 500, 1000, 2000, 5000];
const unitPrice: Tool = (root) => {
  const ui = document.createElement('div');
  ui.className = 'tool-ui';
  ui.innerHTML = `
    <div class="tool-h">印量單價試算</div>
    <div class="tool-row tool-row-3">${numField('up-fix', '固定成本', 1500, '元', '100')}${numField('up-var', '每張成本', 0.8, '元', '0.1')}${numField('up-q', '你的數量', 1000, '張', '100')}</div>
    <div class="tool-out" aria-live="polite">
      <div><small>總價</small><b id="up-total">—</b></div>
      <div><small>每張單價</small><b id="up-unit">—</b></div>
    </div>
    <div class="tool-bars" id="up-bars" aria-hidden="true"></div>
    <p class="tool-err" id="up-err" hidden>請輸入 0 以上的數字，數量要大於 0。</p>`;
  root.prepend(ui);
  const $ = <T extends HTMLElement>(id: string) => ui.querySelector<T>(`#${id}`)!;
  const money = (n: number) => (n >= 100 ? Math.round(n).toLocaleString('zh-TW') : n.toFixed(2).replace(/\.?0+$/, ''));
  const calc = () => {
    const f = num($<HTMLInputElement>('up-fix').value), v = num($<HTMLInputElement>('up-var').value), q = num($<HTMLInputElement>('up-q').value);
    const bad = [f, v, q].some(Number.isNaN) || q === 0;
    $('up-err').toggleAttribute('hidden', !bad);
    if (bad) return;
    $('up-total').textContent = `${money(f + v * q)} 元`;
    $('up-unit').textContent = `${money((f + v * q) / q)} 元`;
    const qs = [...new Set([...QTYS, q])].sort((a, b) => a - b);
    const units = qs.map((n) => (f + v * n) / n);
    const max = Math.max(...units);
    $('up-bars').innerHTML = qs.map((n, i) => `<div class="tb${n === q ? ' on' : ''}"><i style="height:${Math.max(4, (units[i] / max) * 100)}%"></i><em>${money(units[i])}</em><span>${n.toLocaleString('zh-TW')}</span></div>`).join('');
  };
  ui.addEventListener('input', calc);
  calc();
};

/** 書背厚度計算機：頁數補到 4 的倍數 → 張數 × 紙厚 ＋ 封面 × 2 */
const spineCalc: Tool = (root) => {
  const ui = document.createElement('div');
  ui.className = 'tool-ui';
  ui.innerHTML = `
    <div class="tool-h">書背厚度計算機</div>
    <div class="tool-row tool-row-3">${numField('sc-p', '內頁頁數', 120, '頁', '4')}${select('sc-paper', '內頁紙張（參考紙厚）', [['0.1', '道林紙 80 磅（約 0.10mm）'], ['0.09', '道林紙 70 磅（約 0.09mm）'], ['0.13', '道林紙 100 磅（約 0.13mm）'], ['0.09', '銅版紙 100 磅（約 0.09mm）'], ['0.13', '銅版紙 150 磅（約 0.13mm）'], ['custom', '自己輸入紙厚']])}${numField('sc-t', '每張紙厚', 0.1, 'mm', '0.01')}</div>
    <div class="tool-row tool-row-3">${numField('sc-c', '封面紙厚', 0.3, 'mm', '0.05')}</div>
    <div class="tool-out" aria-live="polite">
      <div><small>書背厚度</small><b id="sc-out">—</b></div>
      <div><small>建議裝訂</small><b id="sc-bind">—</b></div>
    </div>
    <p class="tool-note" id="sc-note"></p>
    <p class="tool-err" id="sc-err" hidden>請輸入大於 0 的頁數與紙厚。</p>`;
  root.prepend(ui);
  const $ = <T extends HTMLElement>(id: string) => ui.querySelector<T>(`#${id}`)!;
  const sel = $<HTMLSelectElement>('sc-paper'), t = $<HTMLInputElement>('sc-t');
  sel.addEventListener('change', () => { if (sel.value !== 'custom') t.value = sel.value; calc(); });
  t.addEventListener('input', () => { sel.value = 'custom'; });
  const calc = () => {
    const p = num($<HTMLInputElement>('sc-p').value), th = num(t.value), c = num($<HTMLInputElement>('sc-c').value);
    const bad = !(p > 0) || !(th > 0) || Number.isNaN(c);
    $('sc-err').toggleAttribute('hidden', !bad);
    if (bad) return;
    const pages = Math.ceil(p / 4) * 4;
    const mm = (pages / 2) * th + c * 2;
    $('sc-out').textContent = `${mm.toFixed(1)} mm`;
    // 騎馬釘含封面約 64 頁以內；膠裝內頁約 48 頁以上
    $('sc-bind').textContent = pages < 48 ? '騎馬釘' : pages + 4 <= 64 ? '騎馬釘或膠裝' : '膠裝或穿線膠裝';
    $('sc-note').textContent = `頁數以 ${pages} 頁計算（補到 4 的倍數），共 ${pages / 2} 張內頁。紙厚只是參考值，完稿前請向印刷廠確認實際紙厚。`;
  };
  ui.addEventListener('input', calc);
  calc();
};

/** 解析度計算機：需要像素＝mm ÷ 25.4 × dpi；實際 dpi＝像素 ÷ mm × 25.4 */
const SIZES: [string, string][] = [['90x54', '名片 90×54mm'], ['148x100', '明信片 148×100mm'], ['148x210', 'A5 148×210mm'], ['210x297', 'A4 210×297mm'], ['297x420', 'A3 297×420mm'], ['420x594', 'A2 420×594mm'], ['custom', '自己輸入尺寸']];
const resolutionCalc: Tool = (root) => {
  const ui = document.createElement('div');
  ui.className = 'tool-ui';
  ui.innerHTML = `
    <div class="tool-h">解析度計算機</div>
    <div class="tool-row tool-row-3">${select('rc-size', '印刷品', SIZES)}${numField('rc-w', '印刷寬', 210, 'mm')}${numField('rc-h', '印刷高', 297, 'mm')}</div>
    <div class="tool-row tool-row-3">${numField('rc-pw', '圖片寬', 1200, 'px', '10')}${numField('rc-ph', '圖片高', 800, 'px', '10')}${select('rc-dpi', '標準', [['300', '300dpi（近看：名片、DM）'], ['200', '200dpi（海報）'], ['150', '150dpi（遠看：大型海報）']])}</div>
    <div class="tool-out" aria-live="polite">
      <div><small>這個尺寸需要的像素</small><b id="rc-need">—</b></div>
      <div><small>你的圖片印出來約</small><b id="rc-dpi-out">—</b></div>
    </div>
    <p class="tool-verdict" id="rc-verdict"></p>
    <p class="tool-err" id="rc-err" hidden>請輸入大於 0 的數字。</p>`;
  root.prepend(ui);
  const $ = <T extends HTMLElement>(id: string) => ui.querySelector<T>(`#${id}`)!;
  const size = $<HTMLSelectElement>('rc-size');
  size.value = '210x297';
  size.addEventListener('change', () => {
    if (size.value === 'custom') return;
    const [w, h] = size.value.split('x');
    $<HTMLInputElement>('rc-w').value = w; $<HTMLInputElement>('rc-h').value = h;
    calc();
  });
  ['rc-w', 'rc-h'].forEach((id) => $(id).addEventListener('input', () => { size.value = 'custom'; }));
  const calc = () => {
    const w = num($<HTMLInputElement>('rc-w').value), h = num($<HTMLInputElement>('rc-h').value);
    const pw = num($<HTMLInputElement>('rc-pw').value), ph = num($<HTMLInputElement>('rc-ph').value);
    const target = Number($<HTMLSelectElement>('rc-dpi').value);
    const bad = ![w, h, pw, ph].every((n) => n > 0);
    $('rc-err').toggleAttribute('hidden', !bad);
    if (bad) return;
    $('rc-need').textContent = `${Math.round((w / 25.4) * target)} × ${Math.round((h / 25.4) * target)} px`;
    // 圖片和版面方向不同時，取兩種擺法中較好的一種
    const fit = (a: number, b: number) => Math.min(a / (w / 25.4), b / (h / 25.4));
    const dpi = Math.round(Math.max(fit(pw, ph), fit(ph, pw)));
    $('rc-dpi-out').textContent = `${dpi} dpi`;
    const v = $('rc-verdict');
    const ok = dpi >= target, near = dpi >= target * 0.8;
    v.dataset.level = ok ? 'ok' : near ? 'warn' : 'bad';
    v.textContent = ok ? '✓ 夠清楚，可以直接使用。' : near ? '△ 略低於標準，遠看還可以，近看可能稍微不銳利。' : `✗ 解析度不足，印出來會模糊。這張圖以 ${target}dpi 只能印約 ${((pw / target) * 2.54).toFixed(1)}×${((ph / target) * 2.54).toFixed(1)} 公分。`;
  };
  ui.addEventListener('input', calc);
  ui.addEventListener('change', calc);
  calc();
};

const TOOLS: Record<string, Tool> = { 'bleed-calc': bleedCalc, 'paper-weight': paperWeight, 'unit-price': unitPrice, 'spine-calc': spineCalc, 'resolution-calc': resolutionCalc };

export function mountTools(doc: Document) {
  doc.querySelectorAll<HTMLElement>('.tool[data-tool]').forEach((el) => {
    const t = TOOLS[el.dataset.tool!];
    if (t && !el.dataset.mounted) { t(el); el.dataset.mounted = '1'; }
  });
}
