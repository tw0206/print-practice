// 新文章上線後通知 IndexNow（Bing、Yandex 等），讓 Bing／ChatGPT 搜尋更快收錄
import { readdirSync } from 'node:fs';
import { readPosts } from './posts-meta.mjs';
import { newlyPublished } from './queue-check.mjs';

const SITE = 'https://tw0206.github.io/print-practice/';
const keyFile = readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.log('IndexNow：找不到金鑰檔，略過'); process.exit(0); }
const key = keyFile.replace('.txt', '');

const slugs = newlyPublished(readPosts(), new Date(), 4);
const urlList = slugs.map((s) => `${SITE}posts/${s}/`);
if (!urlList.length) { console.log('IndexNow：最近沒有新文章'); process.exit(0); }
urlList.push(SITE, `${SITE}llms.txt`);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'tw0206.github.io', key, keyLocation: `${SITE}${keyFile}`, urlList }),
});
console.log(`IndexNow：送出 ${urlList.length} 個網址，回應 ${res.status}`);
