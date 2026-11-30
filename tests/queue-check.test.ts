import { describe, it, expect } from 'vitest';
// @ts-ignore 純 JS 模組
import { decideReminder, newlyPublished, REMIND_AT } from '../scripts/queue-check.mjs';

describe('decideReminder', () => {
  it('剩 4 篇且沒有未關閉提醒 → 開提醒', () => { expect(decideReminder(4, false)).toBe('open'); });
  it('剩 5 篇 → 不提醒', () => { expect(decideReminder(5, false)).toBe('none'); });
  it('已有未關閉提醒 → 不重複開', () => { expect(decideReminder(2, true)).toBe('none'); });
  it('門檻是 4', () => { expect(REMIND_AT).toBe(4); });
});

describe('newlyPublished', () => {
  const now = new Date('2026-12-10T01:35:00Z');
  const posts = [
    { slug: 'old', date: new Date('2026-12-01T01:30:00Z') },
    { slug: 'tue', date: new Date('2026-12-08T01:30:00Z') },
    { slug: 'thu', date: new Date('2026-12-10T01:30:00Z') },
    { slug: 'future', date: new Date('2026-12-15T01:30:00Z') },
  ];
  it('回傳最近 4 天內上線的文章（含剛好到期），不含未來與太舊的', () => {
    expect(newlyPublished(posts, now, 4)).toEqual(['tue', 'thu']);
  });
  it('剛好等於現在也算', () => {
    expect(newlyPublished([{ slug: 'x', date: now }], now, 4)).toEqual(['x']);
  });
});
