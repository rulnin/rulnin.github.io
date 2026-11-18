import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { profile } from './src/data/profile.ts';
import { experience } from './src/data/experience.ts';
import { validateProfile } from './scripts/validate-profile.mjs';
validateProfile(profile, experience, new URL('./public', import.meta.url).pathname);

export default defineConfig({
  site: 'https://rulnin.github.io',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: page => !page.endsWith('/404.html') })],
  vite: { plugins: [tailwindcss()] },
});
