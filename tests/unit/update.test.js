import { describe, it, expect, vi } from 'vitest';
import { checkOnReturn } from '../../src/lib/update.js';

const fakeDoc = () => { const t = new EventTarget(); t.visibilityState = 'visible'; return t; };
const show = (doc, state) => { doc.visibilityState = state; doc.dispatchEvent(new Event('visibilitychange')); };

describe('checkOnReturn', () => {
  it('asks for a new version each time the app comes back to the foreground', () => {
    const doc = fakeDoc(), registration = { update: vi.fn(() => Promise.resolve()) };
    checkOnReturn(registration, doc);
    show(doc, 'hidden');
    expect(registration.update).not.toHaveBeenCalled();
    show(doc, 'visible');
    show(doc, 'hidden');
    show(doc, 'visible');
    expect(registration.update).toHaveBeenCalledTimes(2);
  });
  it('survives being offline', async () => {
    const doc = fakeDoc(), registration = { update: vi.fn(() => Promise.reject(new Error('offline'))) };
    checkOnReturn(registration, doc);
    show(doc, 'visible');
    await Promise.resolve();
    expect(registration.update).toHaveBeenCalledOnce();
  });
  it('does nothing without a registration', () => {
    expect(() => checkOnReturn(undefined, fakeDoc())).not.toThrow();
  });
});
