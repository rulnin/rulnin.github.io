# Fakhrul Mu’minin — Data Engineer

A static, dark-themed portfolio for GitHub Pages. Built with Astro, strict TypeScript, Tailwind CSS, Markdown case studies, and Lucide icons. No backend, API keys, external font requests, analytics, or paid hosting.

## Develop

Use Node.js 24 LTS (`nvm use` if nvm is installed), npm, and Python 3 for the static-link check.

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro. Production checks:

```sh
npm run verify
npx playwright install --with-deps chromium firefox
npm run test:browser
npm run audit
npm run check:external
```

`verify` runs profile validation tests and Astro/TypeScript checks, builds static output, and validates internal references, fragments, images, and metadata. Browser tests check mobile/desktop overflow, menu keyboard operation and touch targets, navigation from both case studies, focus transfer, reduced motion, hidden unconfirmed contact channels, JavaScript-disabled mobile navigation, and WCAG A/AA rules using axe. Viewport coverage is 320, 375, 600, 768, and 1280 pixels. Screenshots are written to ignored `test-results/` folders. Browser checks run in Chromium and Firefox. `audit` writes local Lighthouse HTML/JSON reports to `reports/lighthouse/`. `check:external` checks remote HTTPS links and may fail on remote outages/rate limits; it is not required by CI.

## Structure

- `src/pages/index.astro`: composes the homepage, selected work, and engineering approach.
- `src/components/`: shared navbar, hero, about, skills, contact, footer, and project card.
- `src/data/skills.ts`: selected tools used in professional roles and portfolio projects.
- `src/content/projects/*.md`: source-backed case studies and shared project metadata.
- `src/content.config.ts`: schema-validated Astro content collection.
- `src/data/projects.ts`: typed collection query, ordered for homepage and case studies.
- `src/pages/projects/[slug].astro`: static case-study routes.
- `src/data/profile.ts`: verified identity and optional contact fields.
- `src/styles/global.css`: responsive styles, design tokens, reduced-motion behavior.
- `.github/workflows/deploy.yml`: artifact validation, cross-browser checks, Lighthouse, and GitHub Pages deployment; pull requests cannot deploy.

Update contact links in `src/data/profile.ts` and selected roles in `src/data/experience.ts`. Profile tests validate contact links, employment dates, and any résumé PDF configured under `public/`.

To publish, set the repository’s GitHub Pages source to **GitHub Actions** under **Settings → Pages**. Push to `main` and check the **Check and deploy portfolio** workflow.
