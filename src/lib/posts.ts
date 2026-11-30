import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished } from './schedule';

export type Post = CollectionEntry<'posts'>;

/** 已發布文章，新到舊。PREVIEW_ALL=1 時連未來文章也輸出（看稿用）。 */
export async function getPublishedPosts(): Promise<Post[]> {
  const all = await getCollection('posts', ({ id }) => !id.startsWith('_') || import.meta.env.DEV || process.env.INCLUDE_SAMPLE === '1');
  const showAll = process.env.PREVIEW_ALL === '1';
  return all
    .filter((p) => showAll || isPublished(p.data.publishDate))
    .sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime());
}
