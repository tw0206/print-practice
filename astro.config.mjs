import { defineConfig } from 'astro/config';
import rehypeBase from './src/lib/rehype-base.mjs';

export default defineConfig({
  site: 'https://tw0206.github.io',
  base: '/print-practice',
  trailingSlash: 'always',
  markdown: { rehypePlugins: [[rehypeBase, { base: '/print-practice' }]] },
});
