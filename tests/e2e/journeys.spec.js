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
  await page.locator('#backup').setInputFiles(file);
  await page.locator('.ask-sheet [data-yes]').click();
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
const openCollections = page => page.locator('summary', { hasText: 'My collections' }).first().click();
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

test('typing in search never replaces the input (focus, caret and node survive)', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await actStarts(page, 'catalog:All').click();
  const box = page.locator('#search');
  await box.evaluate(el => { el.__mine = true; });
  await box.click();
  await page.keyboard.type('light', { delay: 40 });
  await expect(page.locator('.route-card').first()).toBeVisible();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('search');
  expect(await page.locator('#search').evaluate(el => el.__mine === true && el.value === 'light' && el.selectionStart === 5)).toBe(true);
  // same guarantee in the Atlas
  await act(page, 'tab:Atlas').click();
  const place = page.locator('#placeSearch');
  await place.evaluate(el => { el.__mine = true; });
  await place.click();
  await page.keyboard.type('hotel', { delay: 40 });
  await expect(page.locator('.atlas-browser-head')).toContainText('matching places');
  expect(await page.locator('#placeSearch').evaluate(el => el.__mine === true && document.activeElement === el && el.value === 'hotel')).toBe(true);
});

test('open sections stay open when their counts change', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Saved').click();
  const mine = () => page.locator('details', { has: page.locator(':scope > summary', { hasText: 'My collections' }) }).first();
  await mine().locator('> summary').click();
  await expect(mine()).toHaveJSProperty('open', true);
  await act(page, 'createList').click();
  await page.locator('.ask-sheet input').fill('Night drives');
  await page.locator('.ask-sheet [data-yes]').click();                              // summary text becomes "My collections · 1"
  await expect(mine().locator('> summary')).toContainText('My collections · 1');
  await expect(mine()).toHaveJSProperty('open', true);                // used to collapse: the key was the whole summary text
});

test('detail screens keep Back and the share/collection tools together', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await actStarts(page, 'catalog:Guided outings').click();
  await page.locator('.route-card [data-act^="open:"]').first().click();
  const bar = page.locator('.detail-wrap > .row.between').first();
  await expect(bar.locator('[data-act="back"]')).toBeVisible();
  await expect(bar.locator('[data-act^="shareItem:"]')).toBeVisible();
});

test('native alert/prompt/confirm are never used', async ({ page }) => {
  page.on('dialog', d => { throw new Error('native dialog: ' + d.type()); });
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Saved').click();
  await openCollections(page);
  await act(page, 'createList').click();
  await expect(page.locator('.ask-sheet')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ask-sheet')).toHaveCount(0);
});

test('collection names are validated in the sheet', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Saved').click();
  await openCollections(page);
  const make = async name => { await act(page, 'createList').click(); await page.locator('.ask-sheet input').fill(name); await page.locator('.ask-sheet [data-yes]').click(); };
  await make('Road trip');
  await act(page, 'createList').click();
  await page.locator('.ask-sheet [data-yes]').click();                       // empty
  await expect(page.locator('.ask-error')).toHaveText('Enter a name.');
  await page.locator('.ask-sheet input').fill('Road trip');
  await page.locator('.ask-sheet [data-yes]').click();                       // duplicate
  await expect(page.locator('.ask-error')).toContainText('already in use');
  await page.locator('.ask-sheet [data-no]').click();
  expect((await stored(page)).lists.map(l => l.name)).toEqual(['Road trip']);
});

test('ending a session asks first, cancel keeps it, and Undo brings it back', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'sessionOpen').click();
  await act(page, 'sessionTime:60').click();
  await act(page, 'sessionGenerate').click();
  await act(page, 'sessionStart').click();
  await act(page, 'sessionNew').click();
  await page.locator('.ask-sheet [data-no]').click();                        // cancel
  await expect(page.locator('.ask-sheet')).toHaveCount(0);
  expect((await stored(page)).session).not.toBeNull();
  await act(page, 'sessionNew').click();
  await page.locator('.ask-sheet [data-yes]').click();                       // confirm
  await expect.poll(async () => (await stored(page)).session).toBeNull();
  await act(page, 'undo19').click();
  await expect.poll(async () => (await stored(page)).session).not.toBeNull();
});

test('Undo is offered for destructive actions only', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await actStarts(page, 'catalog:Guided outings').click();
  await page.locator('.route-card [data-act^="open:"]').first().click();
  await actStarts(page, 'ride:').click();
  await actStarts(page, 'step:').click();                                    // tick a step
  await page.locator('.detail-wrap [data-act^="save:"]').first().click();    // bookmark
  await actStarts(page, 'complete:').last().click();                         // mark discovered
  await expect(page.locator('#undo19')).toBeHidden();
  await actStarts(page, 'complete:').last().click();                         // un-discover = destructive
  await expect(page.locator('#undo19')).toBeVisible();
  await act(page, 'undo19').click();
  expect((await stored(page)).done.length).toBe(1);
});

test('in-app Back and the browser Back button stay in step', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Atlas').click();
  await expect(page.locator('.eyebrow').first()).toContainText('Leonida atlas');
  await page.locator('.place-directory summary').click();
  await page.locator('.place-rows [data-act^="place:"]').first().click();
  await expect(act(page, 'clearPlace')).toBeVisible();                       // viewing a single place
  await act(page, 'clearPlace').click();                                     // in-app "← All locations"
  await expect(act(page, 'clearPlace')).toHaveCount(0);
  await page.goBack();                                                       // ONE browser back = previous screen
  await expect(page.locator('h1.title').first()).toHaveText('Explore Leonida.');
  await page.goForward();
  await expect(page.locator('.eyebrow').first()).toContainText('Leonida atlas');
});

test('browser Back leaves a guide, in-app Back leaves it too, with no stale entries', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await actStarts(page, 'catalog:Guided outings').click();
  await page.locator('.route-card [data-act^="open:"]').first().click();
  await act(page, 'back').first().click();
  await expect(page.locator('.route-card').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('.browse-heading')).toHaveCount(0);              // back on Explore home
  await expect(page.locator('h1.title').first()).toHaveText('Explore Leonida.');
});

test('wardrobe loads more looks in place and scenes filter by time of day', async ({ page }) => {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
  await act(page, 'tab:Wardrobe').click();
  const cards = page.locator('.wardrobe-grid .fit-card');
  await expect(cards).toHaveCount(12);
  await act(page, 'more:looks').click();
  await expect(cards).toHaveCount(24);
  await act(page, 'tab:Scenes').click();
  await expect(page.locator('.scene-card')).toHaveCount(14);
  await act(page, 'sceneClock:Night').click();
  const n = await page.locator('.scene-card').count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(14);
});
