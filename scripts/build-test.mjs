// 測試用建置：
// dist-test/：含草稿（sample-bleed 示範文章），給頁面與 SEO 測試用
// dist-prod-test/：不帶任何旗標，確認草稿不會出現在正式網站
import { execSync } from 'node:child_process';
execSync('node scripts/og-png.mjs', { stdio: 'inherit' });
execSync('npx astro build --outDir dist-test', { stdio: 'inherit', env: { ...process.env, INCLUDE_DRAFTS: '1' } });
const { INCLUDE_DRAFTS, PREVIEW_ALL, ...clean } = process.env;
execSync('npx astro build --outDir dist-prod-test', { stdio: 'inherit', env: clean });
