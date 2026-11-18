// Rasterize the original code-native SVG for social crawlers that require PNG.
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(new URL('../public/images/social.svg', import.meta.url).href);
  await page.screenshot({ path: new URL('../public/images/social.png', import.meta.url).pathname });
} finally { await browser.close(); }
