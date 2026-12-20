import { test, expect, act, actStarts, stored, openApp } from './helpers.js';

async function skipIntro(page) {
  await openApp(page);
  await page.locator('#firstRide [data-act="intro:skip"]').first().click();
}

test('search understands nicknames and small typos', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('ghost');
  await expect(page.locator('dialog #matches')).toContainText('midnight passenger');   // ghost -> passenger
  await page.locator('#all-search').fill('alein');
  await expect(page.locator('dialog #matches')).toContainText('Showing close matches');
  await expect(page.locator('dialog #matches')).toContainText('alien');
});

test('a guide page lists requirement chips and flags disagreeing sources', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('midnight passenger');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await expect(page.locator('.req-chips .req').first()).toBeVisible();
  await expect(page.locator('.conflict-line')).toContainText('Sources disagree');
  await act(page, 'openSources').click();
  await expect(page.locator('#sources-panel')).toHaveJSProperty('open', true);
});

test('bulk "already done" marks a whole group and Undo restores it', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'catalog:Collectibles').click();
  const bulk = page.locator('[data-act^="bulkDone:"]').first();
  await expect(bulk).toBeVisible();
  await bulk.click();
  await page.locator('dialog [data-yes]').click();
  await expect(page.locator('#toast')).toContainText('marked done');
  expect((await stored(page)).done.length).toBeGreaterThan(5);
  await act(page, 'undo19').click();
  expect((await stored(page)).done.length).toBe(0);
});

test('Ride mode offers read-aloud and survives without wake-lock support', async ({ page }) => {
  await page.addInitScript(() => { delete Navigator.prototype.wakeLock; });
  await skipIntro(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('lighthouse');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await actStarts(page, 'ride:').click();
  await expect(page.locator('#ride-step')).toBeVisible();
  await act(page, 'rideSpeak').click();
  await expect(act(page, 'rideSpeak')).toContainText('on');
  await actStarts(page, 'step:').click();
  await expect(page.locator('.ride-mode')).toContainText('Step 2 of');
});

test('Atlas Banks layer lists real banks only', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'tab:Atlas').click();
  await act(page, 'category:Banks').click();
  const list = page.locator('main');
  await expect(list).toContainText('Fleeca');
  await expect(list).not.toContainText('Corked Wine Bank');
});
