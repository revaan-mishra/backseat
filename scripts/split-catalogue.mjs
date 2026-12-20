// One-off: split the legacy catalogue.js into content/ source files. Safe to re-run.
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2] ?? 'catalogue.js', 'utf8');
const D = JSON.parse(src.split('const BACKSEAT_DATA=')[1].trim().replace(/;$/, ''));
const write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
fs.rmSync('content', { recursive: true, force: true });
fs.mkdirSync('content/guides', { recursive: true });
const order = { routes: [], references: [] };
for (const [group, list] of [['routes', D.routes], ['references', D.references]]) {
  for (const r of list) {
    order[group].push(r.id);
    write(`content/guides/${r.id}.json`, {
      group, guide: r,
      maps: D.questMaps[r.id] ?? null,
      anchor: D.anchors[r.id] ?? null,
      links: D.links[r.id] ?? null,
    });
  }
}
write('content/order.json', order);
for (const k of ['places', 'fits', 'scenes', 'trails']) write(`content/${k}.json`, D[k]);
write('content/meta.json', { atlas: D.atlas, schema: 1 });
// Anything not attached to a guide id (e.g. links keyed by non-guide ids) is kept verbatim.
const guideIds = new Set([...order.routes, ...order.references]);
const strayLinks = Object.fromEntries(Object.entries(D.links).filter(([k]) => !guideIds.has(k)));
const strayAnchors = Object.fromEntries(Object.entries(D.anchors).filter(([k]) => !guideIds.has(k)));
const strayMaps = Object.fromEntries(Object.entries(D.questMaps).filter(([k]) => !guideIds.has(k)));
write('content/stray.json', { links: strayLinks, anchors: strayAnchors, questMaps: strayMaps });
console.log('split', guideIds.size, 'guides; stray', Object.keys(strayLinks).length, Object.keys(strayAnchors).length, Object.keys(strayMaps).length);
