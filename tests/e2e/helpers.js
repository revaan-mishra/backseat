import { test as base, expect } from '@playwright/test';

export { expect };
// Every test gets a clean origin and fails on any uncaught page error or console error.
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems = [];
    page.on('pageerror', e => problems.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push('console: ' + m.text()); });
    await use(page);
    expect(problems, 'unexpected browser errors').toEqual([]);
  },
});
export const act = (page, name) => page.locator(`[data-act="${name}"]`).first();
export const actStarts = (page, prefix) => page.locator(`[data-act^="${prefix}"]`).first();
export const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('backseat3') || 'null'));
export const openApp = async (page) => { await page.goto('/'); await expect(page.locator('h1.title').first()).toBeVisible(); };
