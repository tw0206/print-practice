// 1) Markdown 裡寫的 /images/... 自動加上 base（/print-practice）
// 2) 表格外包一層 .table-wrap，手機上可以左右捲動
export default function rehypeBase({ base }) {
  const b = base.replace(/\/$/, '');
  const fix = (v) => (typeof v === 'string' && v.startsWith('/') && !v.startsWith(b + '/') ? b + v : v);
  const isWrap = (n) => n.type === 'element' && n.tagName === 'div' && (n.properties?.className || []).includes('table-wrap');
  const walk = (n) => {
    if (n.type === 'element' && n.properties) {
      if (n.properties.src) n.properties.src = fix(n.properties.src);
      if (n.properties.href) n.properties.href = fix(n.properties.href);
    }
    if (n.children) {
      n.children = n.children.map((c) =>
        c.type === 'element' && c.tagName === 'table' && !isWrap(n)
          ? { type: 'element', tagName: 'div', properties: { className: ['table-wrap'] }, children: [c] }
          : c);
      n.children.forEach(walk);
    }
  };
  return (tree) => walk(tree);
}
