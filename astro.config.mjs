import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeBase from './src/lib/rehype-base.mjs';

export default defineConfig({
  site: 'https://tw0206.github.io',
  base: '/print-practice',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
  markdown: { rehypePlugins: [[rehypeBase, { base: '/print-practice' }]] },
});
