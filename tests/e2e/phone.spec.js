// The phone layout goals, at the size Safari actually leaves visible on an iPhone.
import { test, expect, act, openApp } from './helpers.js';

test.use({ viewport: { width: 393, height: 660 } });

async function start(page) {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
}
// Screens fade in with a transform, which moves fixed elements until it ends.
const settled = page => page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));
const box = async locator => { await settled(locator.page()); return locator.first().boundingBox(); };
const navTop = async page => (await page.locator('#nav').boundingBox()).y;

test('Explore shows the first Library entry without scrolling', async ({ page }) => {
  await start(page);
  const entry = await box(page.locator('.library [data-act^="hub:"]'));
  expect(entry.y + entry.height).toBeLessThanOrEqual(await navTop(page));
});

test('Atlas shows at least 350px of map without scrolling', async ({ page }) => {
  await start(page);
  await act(page, 'tab:Atlas').click();
  const map = await box(page.locator('[data-navmap]'));
  expect(Math.min(map.y + map.height, await navTop(page)) - map.y).toBeGreaterThanOrEqual(350);
});

test('Atlas layer filters sit behind one button', async ({ page }) => {
  await start(page);
  await act(page, 'tab:Atlas').click();
  await expect(act(page, 'category:Banks')).toBeHidden();
  await act(page, 'atlasLayers').click();
  await act(page, 'category:Banks').click();
  await expect(page.locator('main')).toContainText('Fleeca');
  await expect(act(page, 'atlasLayers')).toContainText('Banks');
});

test('Wardrobe cards start within the top 250px', async ({ page }) => {
  await start(page);
  await act(page, 'tab:Wardrobe').click();
  expect((await box(page.locator('.fit-card'))).y).toBeLessThanOrEqual(250);
});

test('Scenes shows at least three scenes', async ({ page }) => {
  await start(page);
  await act(page, 'tab:Scenes').click();
  await settled(page);
  const third = await page.locator('.scene-card').nth(2).boundingBox();
  expect(third.y + third.height).toBeLessThanOrEqual(await navTop(page));
});

test('every letter in the A-Z strip can be tapped', async ({ page }) => {
  await start(page);
  await act(page, 'hub:Cars').click();
  await settled(page);
  const header = await page.locator('.app-header').boundingBox();
  const strip = await page.locator('.alpha-strip').evaluate(el => ({ clipped: el.scrollHeight - el.clientHeight, top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }));
  expect(strip.clipped).toBeLessThanOrEqual(1);
  expect(strip.top).toBeGreaterThanOrEqual(header.y + header.height);
  expect(strip.bottom).toBeLessThanOrEqual(await navTop(page));
});

test('Left to find starts as closed groups with counts', async ({ page }) => {
  await start(page);
  await act(page, 'hub:Left').click();
  const groups = page.locator('details.hub-group');
  expect(await groups.count()).toBeGreaterThan(5);
  await expect(page.locator('.hub-row:visible')).toHaveCount(0);
  await groups.first().locator('> summary').click();
  expect(await page.locator('.hub-row:visible').count()).toBeGreaterThan(0);
});

test('Ride mode clears the screen down to the step', async ({ page }) => {
  await start(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('lighthouse');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await page.locator('[data-act^="ride:"]').first().click();
  await expect(page.locator('#nav')).toBeHidden();
  await expect(page.locator('.app-header')).toBeHidden();
  const step = await box(page.locator('#ride-step'));
  expect(step.y + step.height).toBeLessThanOrEqual(660);
  await act(page, 'rideOff').click();
  await expect(page.locator('#nav')).toBeVisible();
});

test('map name labels are never cut off', async ({ page }) => {
  await start(page);
  await act(page, 'tab:Atlas').click();
  await expect(page.locator('.navmap-label').first()).toBeVisible();
  const cut = await page.locator('.navmap-label').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
  expect(cut).toEqual([]);
});

async function firstEntryVisible(page) {
  const entry = await box(page.locator('.library [data-act^="hub:"]'));
  expect(entry.y + entry.height).toBeLessThanOrEqual(await navTop(page));
}

test('Explore still shows the Library while a guide is in progress', async ({ page }) => {
  await start(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('lighthouse');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await page.locator('[data-act^="ride:"]').first().click();
  await act(page, 'rideOff').click();
  await act(page, 'tab:Explore').click();
  await expect(page.locator('.resume')).toBeVisible();
  await firstEntryVisible(page);
});

test('Explore still shows the Library while a play session is running', async ({ page }) => {
  await start(page);
  await act(page, 'sessionOpen').click();
  await act(page, 'sessionTime:60').click();
  await act(page, 'sessionGenerate').click();
  await act(page, 'sessionStart').click();
  await act(page, 'tab:Explore').click();
  await expect(page.locator('.session-entry')).toContainText('SESSION IN PROGRESS');
  await firstEntryVisible(page);
});
