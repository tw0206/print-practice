export const CATEGORY_INFO = {
  paper: { name: '紙張與材質', desc: '紙種、磅數、厚度與手感，選紙前先看這裡。', color: 'var(--c-paper)' },
  prepress: { name: '完稿與檔案', desc: '出血、色彩模式、解析度與檔案格式，送印前的檢查重點。', color: 'var(--c-prepress)' },
  printing: { name: '印刷工法', desc: '數位印刷、平版印刷、網版印刷的差別與適用情況。', color: 'var(--c-printing)' },
  finishing: { name: '加工', desc: '燙金、上光、模切、打凸等加工的效果與注意事項。', color: 'var(--c-finishing)' },
  ordering: { name: '報價與發包', desc: '怎麼估價、怎麼比價、找誰印，以及發包流程。', color: 'var(--c-ordering)' },
  products: { name: '常見印刷品', desc: '名片、DM、海報、貼紙、包裝盒等印刷品的規格整理。', color: 'var(--c-products)' },
  cases: { name: '踩雷案例', desc: '真實發生過的退件、重印與糾紛，以及怎麼避免。', color: 'var(--c-cases)' },
} as const;
export type CategoryKey = keyof typeof CATEGORY_INFO;
