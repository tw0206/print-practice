const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
/** 站內路徑加上 base，例如 u('posts/a/') → /print-practice/posts/a/ */
export function u(path = ''): string {
  return BASE + path.replace(/^\//, '');
}
/** 完整網址（canonical、JSON-LD 用） */
export function abs(path = ''): string {
  return new URL(u(path), import.meta.env.SITE).href;
}
/** 中文閱讀時間：約每分鐘 500 字 */
export function readingMinutes(text: string): number {
  const chars = text.replace(/<[^>]+>/g, '').replace(/\s+/g, '').length;
  return Math.max(1, Math.round(chars / 500));
}
export function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(d);
}
