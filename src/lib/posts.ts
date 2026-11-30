import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished } from './schedule';

export type Post = CollectionEntry<'posts'>;

/** 已發布文章，新到舊。PREVIEW_ALL=1 連未來文章也輸出（看稿用）；INCLUDE_DRAFTS=1 連草稿也輸出（測試用）。 */
export async function getPublishedPosts(): Promise<Post[]> {
  const all = await getCollection('posts');
  const showAll = process.env.PREVIEW_ALL === '1';
  const drafts = process.env.INCLUDE_DRAFTS === '1';
  return all
    .filter((p) => drafts || !p.data.draft)
    .filter((p) => showAll || isPublished(p.data.publishDate))
    .sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime());
}
