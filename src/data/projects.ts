import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>['data'];

export async function getProjects() {
  const entries = await getCollection('projects');
  const slugs = entries.map(entry => entry.data.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error('Project slugs must be unique');
  return entries.sort((a, b) => a.data.number.localeCompare(b.data.number));
}
