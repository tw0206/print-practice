// 存稿檢查：GitHub Actions 每次發布後執行
// 未來文章 ≤ REMIND_AT 篇、且沒有未關閉的「存稿提醒」Issue 時，開一則 Issue（GitHub 會寄信通知）
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readPosts } from './posts-meta.mjs';

export const REMIND_AT = 4;
export const LABEL = '存稿提醒';

export function decideReminder(queued, hasOpenIssue) {
  return queued <= REMIND_AT && !hasOpenIssue ? 'open' : 'none';
}

/** 最近 windowDays 天內（含現在）上線的文章 slug */
export function newlyPublished(posts, now, windowDays = 4) {
  const from = now.getTime() - windowDays * 86400000;
  return posts.filter((p) => p.date.getTime() > from && p.date.getTime() <= now.getTime()).map((p) => p.slug);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const now = new Date();
  const posts = readPosts();
  const future = posts.filter((p) => p.date > now).sort((a, b) => a.date - b.date);
  const last = future.at(-1);
  console.log(`存稿：${future.length} 篇${last ? `，最後一篇 ${last.date.toISOString()}` : ''}`);
  const sh = (cmd) => execSync(cmd, { encoding: 'utf8' }).trim();
  if (posts.length === 0) { console.log('還沒有任何正式文章，略過提醒'); process.exit(0); }
  const open = JSON.parse(sh(`gh issue list --label "${LABEL}" --state open --json number`));
  if (decideReminder(future.length, open.length > 0) === 'open') {
    sh(`gh label create "${LABEL}" --color FF6FAE --description "印刷實務室存稿快用完" --force`);
    const lastDay = last ? new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'long' }).format(last.date) : '已經沒有存稿';
    const body = [
      `@tw0206 印刷實務室的存稿剩 **${future.length} 篇**，最後一篇預定 ${lastDay} 上線。`,
      '',
      '請打開 Claude，說「做下一批印刷實務室文章」，流程是：',
      '1. Claude 提出 12 個主題給你確認',
      '2. Claude 寫好文章與圖解，產生看稿頁',
      '3. 你看稿、回覆意見，確認後推上 GitHub 排隊',
      '',
      '下一批推上去之後，把這則 Issue 關掉即可。',
    ].join('\n');
    const title = `印刷實務室存稿剩 ${future.length} 篇，該做下一批了`;
    execSync(`gh issue create --title "${title}" --label "${LABEL}" --body-file -`, { input: body, stdio: ['pipe', 'inherit', 'inherit'] });
    console.log('已開提醒 Issue');
  }
}
