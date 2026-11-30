import { describe, it, expect } from 'vitest';
import { isPublished, countQueued } from '../src/lib/schedule';

const pub = new Date('2026-12-08T09:30:00+08:00');

describe('isPublished', () => {
  it('台灣 09:30 發文，UTC 01:29 建置時還不能出現', () => {
    expect(isPublished(pub, new Date('2026-12-08T01:29:00Z'))).toBe(false);
  });
  it('UTC 01:30 以後建置時要出現', () => {
    expect(isPublished(pub, new Date('2026-12-08T01:30:00Z'))).toBe(true);
  });
  it('排程漏跑：三天前到期的文章下一次建置要補上', () => {
    expect(isPublished(pub, new Date('2026-12-11T05:00:00Z'))).toBe(true);
  });
});

describe('countQueued', () => {
  it('只算還沒到期的文章', () => {
    const now = new Date('2026-12-08T02:00:00Z');
    expect(countQueued([new Date('2026-12-01'), new Date('2026-12-10'), new Date('2026-12-15')], now)).toBe(2);
  });
});
