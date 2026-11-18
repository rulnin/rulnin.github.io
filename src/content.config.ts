import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    number: z.string().regex(/^\d{2}$/),
    title: z.string().min(1),
    category: z.string().min(1),
    summary: z.string().min(1),
    tags: z.array(z.string().min(1)).min(1),
    repository: z.url().startsWith('https://github.com/rulnin/'),
    revision: z.string().regex(/^[a-f0-9]{40}$/),
    reviewed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    flow: z.array(z.string().min(1)).length(4),
    highlight: z.string().min(1),
    dataset: z.string().min(1),
    outputs: z.string().min(1),
  }),
});

export const collections = { projects };
