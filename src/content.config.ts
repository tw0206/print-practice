import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

export const CATEGORIES = ['paper', 'prepress', 'printing', 'finishing', 'ordering', 'products', 'cases'] as const;

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(160),
    publishDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z.enum(CATEGORIES),
    topic: z.string().regex(/^[a-z0-9-]+$/),
    tags: z.array(z.string()).default([]),
    summary: z.string(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).min(3).max(5),
    sources: z.array(z.object({ title: z.string(), url: z.string().url() })).min(1),
    cover: z.string(),
    coverAlt: z.string().min(1),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
