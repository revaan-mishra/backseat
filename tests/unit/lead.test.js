import { describe, it, expect } from 'vitest';
import { leadNotice } from '../../src/lib/lead.js';

const lead = status => ({ reference: true, verification: status ? { status } : undefined });

describe('leadNotice', () => {
  it('says nothing for an ordinary guide', () => {
    expect(leadNotice({ reference: false, verification: { status: 'verified' } }, false)).toBe('');
  });
  it('does not call a verified lead unreliable when only the pin is missing', () => {
    const text = leadNotice(lead('verified'), false);
    expect(text).toContain('agree');
    expect(text).toContain('no exact map pin');
    expect(text).not.toContain('Reference only');
  });
  it('says a verified lead with a pin is confirmed but still a short entry', () => {
    const text = leadNotice(lead('verified'), true);
    expect(text).toContain('agree');
    expect(text).not.toContain('no exact map pin');
  });
  it('keeps the warning for unverified leads', () => {
    for (const status of [null, 'single-source', 'unconfirmed', 'disputed']) {
      expect(leadNotice(lead(status), false)).toContain('may not be sufficient');
    }
  });
});
