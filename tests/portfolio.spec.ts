import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320, 375, 768, 1280]) {
  test(`homepage navigation and layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Data Engineer');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width <= 600) await page.getByText('Menu', { exact: true }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Projects', exact: true }).click();
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.getByRole('heading', { name: 'Selected projects' })).toBeInViewport();
    await page.getByRole('link', { name: 'Read case study' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('E-Commerce Data Platform');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('link', { name: 'Back to selected work' }).click();
    await expect(page).toHaveURL(/\/#projects$/);
  });
}

for (const path of ['/', '/projects/ecommerce-data-platform/', '/projects/transportation-data-lakehouse/', '/404.html']) {
  test(`accessible static page ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
    expect(errors).toEqual([]);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator('main')).toBeFocused();
  });
}

for (const width of [320, 375, 600, 768, 1280]) {
  test(`Phase 2 layout and contact boundaries at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Data Engineer');
    await expect(page.locator('.hero-copy')).toContainText("Fakhrul Mu'minin");
    await expect(page.getByRole('link', { name: 'View projects', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Connect on LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/fakhrulm/');
    await expect(page.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', 'mailto:fakhrul.data@gmail.com');
    await expect(page.getByRole('link', { name: /Download resume|WhatsApp/ })).toHaveCount(0);
    if (width <= 600) {
      const menu = page.locator('.mobile-nav');
      const summary = menu.locator('summary');
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(menu).toHaveAttribute('open', '');
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(results.violations).toEqual([]);
      for (const link of await menu.getByRole('link').all()) {
        const bounds = await link.boundingBox();
        expect(bounds!.height).toBeGreaterThanOrEqual(44);
      }
      await page.keyboard.press('Enter');
      await expect(menu).not.toHaveAttribute('open');
    }
    await page.screenshot({ path: testInfo.outputPath(`homepage-${width}.png`), fullPage: true });
    for (const route of ['/projects/ecommerce-data-platform/', '/projects/transportation-data-lakehouse/']) {
      await page.goto(route);
      if (width === 320) {
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        expect(results.violations).toEqual([]);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (width <= 600) await page.getByText('Menu', { exact: true }).click();
      await page.getByRole('navigation').getByRole('link', { name: 'About', exact: true }).click();
      await expect(page).toHaveURL(/\/#about$/);
      await expect(page.getByRole('heading', { name: 'About me' })).toBeInViewport();
    }
  });
}

test('mobile menu and section navigation work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 900 } });
  const page = await context.newPage();
  try {
    await page.goto('/');
    await page.getByText('Menu', { exact: true }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Skills', exact: true }).click();
    await expect(page).toHaveURL(/#skills$/);
    await expect(page.getByRole('heading', { name: 'The tools behind the work.' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  } finally { await context.close(); }
});

test('reduced motion preference disables smooth scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
});

for (const slug of ['ecommerce-data-platform', 'transportation-data-lakehouse']) {
  test(`case study sections and evidence for ${slug}`, async ({ page }, testInfo) => {
    await page.goto(`/projects/${slug}/`);
    const toc = page.getByRole('navigation', { name: 'Case study sections' });
    await toc.getByRole('link', { name: 'Architecture', exact: true }).click();
    await expect(page).toHaveURL(/#architecture$/);
    await expect(page.getByRole('heading', { name: 'Architecture', exact: true })).toBeInViewport();
    await expect(page.locator('.architecture-stages > li')).toHaveCount(6);
    await page.locator('.architecture-flow').screenshot({ path: testInfo.outputPath(`${slug}-architecture.png`) });
    await expect(page.locator('.source-note a')).toHaveAttribute('href', /\/tree\/[a-f0-9]{40}$/);
    const headings = ['Overview', 'The problem', 'Architecture', 'Technology stack', 'Data flow', 'Data quality and testing', 'Monitoring and operations', 'Engineering challenges', 'Results and lessons learned', 'Scope and limitations', 'Explore the implementation'];
    for (const heading of headings) await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    const next = page.locator('.case-end').getByRole('link', { name: /^Next:/ });
    await next.click();
    await expect(page).not.toHaveURL(new RegExp(`/projects/${slug}/`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
}

test('SEO assets and selected experience are present', async ({ page }) => {
  await page.goto('/');
  const experience = page.locator('#projects + #experience');
  await expect(experience.getByRole('heading', { name: 'Selected experience' })).toBeVisible();
  for (const company of ['Jatis Mobile', 'Kimia Farma', 'PT Pukka Indonusa']) {
    await expect(experience.getByText(company, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Experience', exact: true })).toHaveAttribute('href', '/#experience');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://rulnin.github.io/');
  const social = page.locator('meta[property="og:image"]');
  await expect(social).toHaveAttribute('content', 'https://rulnin.github.io/images/social.png');
  const image = await page.request.get('/images/social.png');
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toContain('image/png');
  const metadata = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '{}');
  expect(metadata.name).toBe("Fakhrul Mu'minin");
  expect(metadata.sameAs).toEqual(['https://github.com/rulnin', 'https://www.linkedin.com/in/fakhrulm/']);
  await page.goto('/404.html');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
});

test('mobile layout reflows at doubled text size', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  for (const path of ['/', '/projects/ecommerce-data-platform/', '/projects/transportation-data-lakehouse/']) {
    await page.goto(path);
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
