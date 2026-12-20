// Merge content/ source files into the runtime catalogue (src/generated/catalogue.json).
import fs from 'node:fs';
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export function buildCatalogue(root = 'content') {
  const order = rd(`${root}/order.json`), stray = rd(`${root}/stray.json`), meta = rd(`${root}/meta.json`);
  const out = { routes: [], references: [], fits: rd(`${root}/fits.json`), scenes: rd(`${root}/scenes.json`),
    links: { ...stray.links }, trails: rd(`${root}/trails.json`), places: rd(`${root}/places.json`),
    anchors: { ...stray.anchors }, atlas: meta.atlas, questMaps: { ...stray.questMaps } };
  for (const group of ['routes', 'references']) for (const id of order[group]) {
    const e = rd(`${root}/guides/${id}.json`);
    out[group].push(e.guide);
    if (e.maps) out.questMaps[id] = e.maps;
    if (e.anchor) out.anchors[id] = e.anchor;
    if (e.links) out.links[id] = e.links;
  }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync('src/generated', { recursive: true });
  const c = buildCatalogue();
  fs.writeFileSync('src/generated/catalogue.json', JSON.stringify(c));
  console.log('catalogue built:', c.routes.length, 'guides,', c.references.length, 'leads,', c.places.length, 'places');
}
