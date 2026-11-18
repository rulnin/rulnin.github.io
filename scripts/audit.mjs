import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

const serverPort = await freePort();
const debugPort = await freePort();
const base = `http://127.0.0.1:${serverPort}`;
const server = spawn('python3', ['-m', 'http.server', String(serverPort), '--bind', '127.0.0.1', '--directory', 'dist'], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(base)).ok) break; } catch { /* Wait for the owned static server. */ }
    if (i === 49) throw new Error('Audit server did not start');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ args: [`--remote-debugging-port=${debugPort}`] });
  await mkdir('reports/lighthouse', { recursive: true });
  const summary = [];
  for (const [path, device] of [
    ['/', 'mobile'], ['/', 'desktop'],
    ['/projects/ecommerce-data-platform/', 'mobile'],
    ['/projects/transportation-data-lakehouse/', 'mobile'],
  ]) {
    const name = `${path === '/' ? 'home' : path.split('/')[2]}-${device}`;
    const result = await lighthouse(`${base}${path}`, {
      port: debugPort, output: ['html', 'json'], logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    }, device === 'desktop' ? desktopConfig : undefined);
    if (!result || result.lhr.runtimeError) throw new Error(`Lighthouse failed: ${name} ${result?.lhr.runtimeError?.message}`);
    await writeFile(`reports/lighthouse/${name}.html`, result.report[0]);
    await writeFile(`reports/lighthouse/${name}.json`, result.report[1]);
    const scores = Object.fromEntries(Object.entries(result.lhr.categories).map(([key, value]) => [key, Math.round(value.score * 100)]));
    const metrics = Object.fromEntries(['first-contentful-paint', 'largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time'].map(id => [id, result.lhr.audits[id].numericValue]));
    summary.push({ route: path, device, scores, metrics });
    console.log(name, JSON.stringify(scores));
  }
  await writeFile('reports/lighthouse/summary.json', JSON.stringify({ date: new Date().toISOString(), lighthouseVersion: (await import('lighthouse/package.json', { with: { type: 'json' } })).default.version, results: summary }, null, 2) + '\n');
  if (summary.some(({ scores }) => Object.values(scores).some(score => score < 90))) {
    throw new Error('An audit category scored below 90; inspect reports/lighthouse');
  }
} finally {
  await browser?.close();
  server.kill();
}
