import { test, expect, act, actStarts, stored, openApp } from './helpers.js';
import fs from 'node:fs';

test('first load: intro appears once, then Explore home', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#firstRide')).toBeVisible();
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await expect(page.locator('h1.title').first()).toHaveText('Explore Leonida.');
  await page.reload();
  await expect(page.locator('#firstRide')).toBeHidden();          // remembered
});

test('search → guide → Ride → discovered → appears under Discovered', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('lighthouse');
  const hit = page.locator('dialog [data-act^="open:"]').first();
  await expect(hit).toBeVisible();
  await hit.click();
  await expect(page.locator('#routeMap .navmap')).toBeVisible();
  await actStarts(page, 'ride:').click();
  await expect(page.locator('.ride-mode')).toContainText('Step 1 of');
  await actStarts(page, 'step:').click();
  await expect(page.locator('.ride-mode')).toContainText('Step 2 of');
  await actStarts(page, 'complete:').click();
  const s = await stored(page);
  expect(s.done.length).toBe(1);
  await act(page, 'tab:Saved').click();
  await act(page, 'shelf:Discovered').click();
  await expect(page.locator('.route-card')).toHaveCount(1);
});

test('play session: plan → start → swap → skip, and it survives a reload', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'sessionOpen').click();
  await act(page, 'sessionTime:60').click();
  await act(page, 'sessionGenerate').click();
  await expect(page.locator('[data-act^="pickPlan:"]')).toHaveCount(3);
  await act(page, 'sessionStart').click();
  await expect(page.locator('.session-stat')).toContainText('discovered');
  await act(page, 'sessionSwap').click();
  await act(page, 'sessionSkip').click();
  const before = (await stored(page)).session.stops.map(x => x.status);
  expect(before[0]).toBe('skipped');
  await page.reload();
  expect((await stored(page)).session.stops.map(x => x.status)).toEqual(before);
});

test('atlas: search a store, open it, plan from there', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Atlas').click();
  await page.locator('#placeSearch').fill('whs');
  await expect(page.locator('.atlas-browser-head')).toContainText('matching places');
  // NOTE: search currently ranks closed/unconfirmed places first (tracked for Phase 5), so pick a usable one.
  await page.locator('.place-rows .placeLine:not(:has(.atlas-place-status))').first().evaluate(el => el.click());
  await expect(page.locator('.navmap').first()).toBeVisible();
  await actStarts(page, 'sessionFrom:').click();
  await expect(page.locator('h1.title')).toHaveText('Plan a play session.');
  await expect(page.locator('.starting-pin')).toBeVisible();
});

test('wardrobe: save a look and build a store run', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Wardrobe').click();
  await page.locator('.fit-card [data-act^="save:"]').first().click();
  await act(page, 'plan').click();
  await expect(page.locator('h1.title')).toHaveText('Store run');
  await expect(page.locator('.panel .item-row').first()).toBeVisible();
});

test('export then import restores progress exactly', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Wardrobe').click();
  await page.locator('.fit-card [data-act^="save:"]').first().click();
  const original = await stored(page);
  await act(page, 'settings').click();
  const [download] = await Promise.all([page.waitForEvent('download'), act(page, 'export').click()]);
  const file = await download.path();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  expect((await stored(page))?.saved ?? []).toEqual([]);
  await act(page, 'settings').click();
  page.once('dialog', d => d.accept());
  await page.locator('#backup').setInputFiles(file);
  await expect.poll(async () => (await stored(page))?.saved).toEqual(original.saved);
  expect(JSON.parse(fs.readFileSync(file, 'utf8')).version).toBe(3);
});

test('works offline after the first visit', async ({ page, context }) => {
  await openApp(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 15000 }).toBe(true).catch(async () => { await page.reload(); });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1.title').first()).toBeVisible();
  await act(page, 'tab:Atlas').click();
  await expect(page.locator('.navmap').first()).toBeVisible();
  await context.setOffline(false);
});

// 1x1 PNG, drawn onto a canvas by the app and re-encoded as JPEG.
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const idbPhotos = page => page.evaluate(() => new Promise(res => {
  const r = indexedDB.open('backseat-photos', 1);
  r.onsuccess = () => { const t = r.result.transaction('photos'), q = t.objectStore('photos').getAllKeys(); q.onsuccess = () => res(q.result); };
  r.onerror = () => res(null);
}));

test('personal photos live in IndexedDB, not localStorage', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Wardrobe').click();
  await page.locator('.fit-card [data-act^="open:"]').first().click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), actStarts(page, 'personal:').click()]);
  await chooser.setFiles({ name: 'look.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(page.locator('#toast')).toContainText('stored locally');
  await expect.poll(() => idbPhotos(page)).toHaveLength(1);
  expect(await page.evaluate(() => localStorage.getItem('backseat3-personal-photos'))).toBeNull();
  await page.reload();                                                   // survives a restart
  await expect.poll(() => idbPhotos(page)).toHaveLength(1);
  await act(page, 'tab:Wardrobe').click();
  await page.locator('.fit-card [data-act^="open:"]').first().click();
  await expect(page.locator('img[alt$="your photo"]').first()).toBeVisible();
  await actStarts(page, 'removePhoto:').click();
  await expect.poll(() => idbPhotos(page)).toHaveLength(0);
});

test('photos saved by older versions are migrated, then cleared from localStorage', async ({ page }) => {
  const url = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
  await page.addInitScript(u => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('backseat3-personal-photos', JSON.stringify({ f0: u })); } }, url);
  await openApp(page);
  await expect.poll(() => idbPhotos(page)).toEqual(['f0']);
  expect(await page.evaluate(() => localStorage.getItem('backseat3-personal-photos'))).toBeNull();
});
