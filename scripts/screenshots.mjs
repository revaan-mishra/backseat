// Regenerates docs/screens/*.png from the production build. Usage: npm run screenshots
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const server = spawn('npx', ['vite', 'preview', '--port', '4174', '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' });
const base = 'http://127.0.0.1:4174/';
const wait = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(base)).ok) break; } catch { /* still starting */ } await wait(250); }

const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
const act = name => page.locator(`[data-act="${name}"]`).first();
const startsWith = p => page.locator(`[data-act^="${p}"]`).first();
const shot = async name => { await wait(500); await page.screenshot({ path: `docs/screens/${name}.jpg`, type: 'jpeg', quality: 84 }); console.log('saved', name); };

try {
  await page.goto(base);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await wait(400);
  await shot('explore');
  await act('hub:Cars').click();
  await startsWith('hubFound:').click();
  await wait(300);
  await page.evaluate(() => document.querySelector('#toast')?.classList.remove('show'));
  await shot('cars');
  await act('exploreHome').click();

  await act('allSearch').click();
  await page.locator('#all-search').fill('midnight passenger');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await shot('guide');
  await startsWith('ride:').click();
  await page.locator('.ride-mode').scrollIntoViewIfNeeded();
  await shot('ride');

  await page.goto(base);
  await act('tab:Atlas').click();
  await act('category:Banks').click();
  await shot('atlas');

  await page.goto(base);
  await act('scoreOpen').click();
  await startsWith('scoreTarget:').click();
  await page.locator('.getaway').scrollIntoViewIfNeeded();
  await shot('score');

  await act('tab:Saved').click();
  await shot('progress');
} finally {
  await browser.close();
  server.kill();
}
