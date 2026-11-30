/** 文章是否已到發布時間（以絕對時刻比較，時區由 publishDate 本身的 +08:00 決定）。 */
export function isPublished(publishDate: Date, now: Date = new Date()): boolean {
  return publishDate.getTime() <= now.getTime();
}

/** 還在排隊（未到期）的文章數。 */
export function countQueued(dates: Date[], now: Date = new Date()): number {
  return dates.filter((d) => !isPublished(d, now)).length;
}
