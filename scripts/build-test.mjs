// 測試用建置：含草稿（sample-bleed 示範文章）輸出到 dist-test/，正式 dist/ 不受影響
import { execSync } from 'node:child_process';
execSync('node scripts/og-png.mjs && npx astro build --outDir dist-test', { stdio: 'inherit', env: { ...process.env, INCLUDE_DRAFTS: '1' } });
