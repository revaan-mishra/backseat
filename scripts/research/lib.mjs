// Shared helpers for the research pipeline. The publishing rules live here, in code, not in anyone's memory.
import fs from 'node:fs';
export const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export const wr = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
export const today = () => new Date().toISOString().slice(0, 10);
export const host = u => new URL(u).hostname.replace(/^www\./, '');
export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const blocked = rd('research/blocked-hosts.json');
export const isBlocked = h => [...blocked.blocked, ...blocked.navigation_only].some(b => h === b || h.endsWith('.' + b));

export function loadPlaces() {
  const rows = fs.readFileSync('research/places.tsv', 'utf8').trim().split('\n').slice(1).map(l => l.split('\t'));
  return new Map(rows.map(([id, name, area]) => [id, { name, area }]));
}
const https = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

// Status is derived from the evidence, never typed by the researcher.
// verified: a host appears in BOTH the location and the trigger evidence, for 2+ different hosts, with no shared origin.
export function computeVerification(rec, problems) {
  const v = rec.verification || {}, ev = rec.evidence || {};
  const read = [...new Set(v.read || [])], unreadable = [...new Set(v.unreadable || [])];
  for (const u of [...read, ...unreadable]) if (!https(u)) problems.push('not an https URL: ' + u);
  rec.sources = [...new Set([...(rec.sources || []), ...read.filter(https), ...unreadable.filter(https)])]; // read/tried pages are sources by definition
  const sources = new Set(rec.sources);
  for (const u of [...(ev.location?.urls || []), ...(ev.trigger?.urls || [])]) if (https(u) && !sources.has(u)) problems.push('evidence cites a page that was never read or tried: ' + u);
  const readSet = new Set(read);
  for (const k of ['location', 'trigger']) for (const u of ev[k]?.urls || []) if (!readSet.has(u)) problems.push(`evidence.${k} cites a page not in read: ${u}`);
  for (const u of read) if (https(u) && isBlocked(host(u))) problems.push('claims to have read a blocked/navigation-only host: ' + u);
  const hosts = urls => new Set((urls || []).filter(https).map(host));
  const loc = hosts(ev.location?.urls), trg = hosts(ev.trigger?.urls), both = [...loc].filter(h => trg.has(h));
  let status = 'single-source', independent = 1;
  if (both.length >= 2) { status = v.sharedOrigin ? 'agreed' : 'verified'; independent = v.sharedOrigin ? 1 : both.length; }
  // Nothing readable backs both claims: record that honestly instead of dropping the whole patch.
  if (both.length === 0) { status = 'unconfirmed'; independent = 0; }
  independent = status === 'unconfirmed' ? 0 : Math.min(independent, Math.max(1, read.length));
  const conflicts = (v.conflicts || []).filter(c => typeof c === 'string' && c.trim().length > 8);
  return { status, independent, checked: today(), read, unreadable, conflicts, ...(v.note ? { note: v.note } : {}) };
}
