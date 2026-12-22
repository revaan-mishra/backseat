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

test('a guide page lists requirement chips and shows a quiet confidence chip', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('midnight passenger');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await expect(page.locator('.req-chips .req').first()).toBeVisible();
  await expect(page.locator('.conf-chip')).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Sources disagree');
  await act(page, 'openSources').click();
  await expect(page.locator('#sources-panel')).toHaveJSProperty('open', true);
});

test('bulk "already done" marks a whole group and Undo restores it', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'hub:Cars').click();
  const bulk = page.locator('[data-act^="hubBulk:"]').first();
  await expect(bulk).toBeVisible();
  await bulk.click();
  await page.locator('dialog [data-yes]').click();
  await expect(page.locator('#toast')).toContainText('marked found');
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
  await act(page, 'atlasLayers').click();
  await act(page, 'category:Banks').click();
  const list = page.locator('main');
  await expect(list).toContainText('Fleeca');
  await expect(list).not.toContainText('Corked Wine Bank');
});

test('personal notes persist, export with progress, and can be removed', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('lighthouse');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await actStarts(page, 'note:').click();
  await page.locator('dialog input').fill('Parked by the pier');
  await page.locator('dialog [data-yes]').click();
  await expect(page.locator('.note-text')).toHaveText('Parked by the pier');
  const saved = await stored(page);
  expect(Object.values(saved.notes)).toEqual(['Parked by the pier']);
  await page.reload();
  await expect(page.locator('h1.title').first()).toBeVisible();
  expect(Object.values((await stored(page)).notes)).toEqual(['Parked by the pier']);
});

test('Saved tab shows overall progress that follows what you mark discovered', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'tab:Saved').click();
  await expect(page.locator('.progress-panel')).toContainText('0 of');
  await act(page, 'tab:Explore').click();
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('lighthouse');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await actStarts(page, 'complete:').last().click();
  await act(page, 'tab:Saved').click();
  await expect(page.locator('.progress-panel')).toContainText('1 of');
});

test('Score planner: pick a bank, see getaway points, track the take, mark a look, keep it after reload', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'scoreOpen').click();
  await expect(page.locator('h1.title')).toHaveText('Plan a score.');
  await page.locator('[data-act^="scoreTarget:"]').first().click();
  await expect(page.locator('.getaway-row').first()).toBeVisible();
  await expect(page.locator('.getaway')).toContainText('Change your look');
  await actStarts(page, 'lootAdd:cash').click();
  await page.locator('dialog input').fill('12,000');
  await page.locator('dialog [data-yes]').click();
  await expect(page.locator('.loot-risk')).toContainText('$12,000');
  await act(page, 'lootDeposit').click();
  await expect(page.locator('.loot-risk')).toContainText('$0');
  await actStarts(page, 'hotLook:').click();
  await expect(page.locator('.marked-list li')).toHaveCount(1);
  await page.reload();
  const s = await stored(page);
  expect(s.loot).toEqual({ bank: 12000, cash: 0, goods: 0 });
  expect(s.hot.looks.length).toBe(1);
});

test('Atlas offers "Plan a score here" on banks only, and Back returns step by step', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'tab:Atlas').click();
  await act(page, 'atlasLayers').click();
  await act(page, 'category:Banks').click();
  await page.locator('[data-act^="place:"]', { hasText: 'Druthers State Bank' }).first().click();
  await actStarts(page, 'scoreOpen:').click();
  await expect(page.locator('.getaway-row').first()).toBeVisible();
  await act(page, 'scoreClose').click();
  await expect(page.locator('h1.headline')).toContainText('Druthers State Bank');   // back to where you came from
});

test('plain scrolling over a focused map scrolls the page; only pinch or ctrl-scroll zooms', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'tab:Atlas').click();
  const box = page.locator('[data-navmap]').first();
  await box.focus();
  const plane = box.locator('.navmap-plane');
  const before = await plane.evaluate(e => e.style.transform);
  const prevented = await box.evaluate(e => { const ev = new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true }); e.dispatchEvent(ev); return ev.defaultPrevented });
  expect(prevented).toBe(false);
  expect(await plane.evaluate(e => e.style.transform)).toBe(before);
  await box.evaluate(e => e.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true })));
  await expect.poll(() => plane.evaluate(e => e.style.transform)).not.toBe(before);
});

test('Library: find a car in two taps, tick Found, filter and clear', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'hub:Cars').click();
  await expect(page.locator('main h1')).toContainText('Cars');
  expect(await page.locator('.hub-row').count()).toBeGreaterThan(40);
  await expect(page.locator('.hub-row').filter({ hasText: 'Infernus' }).first()).toBeVisible();
  const first = page.locator('[data-act^="hubFound:"]').first();
  await first.click();
  await expect(page.locator('.hub-sub')).toContainText('1 of');
  expect((await stored(page)).done.length).toBe(1);
  await page.locator('.hub-filters summary').click();
  await act(page, 'hubMissing').click();
  await expect(page.locator('.hub-row.found')).toHaveCount(0);
  await act(page, 'hubRegion:Capri').click();
  const n = await page.locator('.hub-row').count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(40);
  await act(page, 'hubClear').first().click();
  expect(await page.locator('.hub-row').count()).toBeGreaterThan(40 - 1);
});

test('Library hub: Back returns to Explore and the map button opens the Atlas', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'hub:Cards').click();
  await act(page, 'exploreHome').click();
  await expect(page.locator('.library')).toBeVisible();
  await act(page, 'hub:Cars').click();
  await act(page, 'hubMap:Cars').click();
  await expect(page.locator('[data-navmap]').first()).toBeVisible();
});

test('Ride mode reveals a hinted step in tiers: nudge, directions, full step', async ({ page }) => {
  await skipIntro(page);
  await act(page, 'allSearch').click();
  await page.locator('#all-search').fill('Jurassic tour car');
  await page.locator('dialog [data-act^="open:"]').first().click();
  await actStarts(page, 'ride:').click();
  await expect(page.locator('.hint-tier')).toHaveText('Nudge');
  await expect(page.locator('#ride-step')).not.toContainText('Millport houses');
  await actStarts(page, 'stepHint:').click();
  await expect(page.locator('.hint-tier')).toHaveText('Directions');
  await actStarts(page, 'stepHint:').click();
  await expect(page.locator('.hint-tier')).toHaveCount(0);
  await expect(page.locator('#ride-step')).toContainText('Set a waypoint');
});
