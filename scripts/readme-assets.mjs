// Generates the animated README art in docs/ from the real catalogue, so the numbers never go stale.
// Usage: npm run readme   (needs `npm run content` output; screenshots come from `npm run screenshots`)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const D = JSON.parse(fs.readFileSync('src/generated/catalogue.json', 'utf8'));
const C = { bg: '#101c20', bg2: '#1b3a3e', panel: '#18292d', border: '#31464a', ivory: '#fcf4e5', muted: '#aebdc0', accent: '#f7bd87', sun: '#ff835d', sea: '#b5e2d4' };
const SERIF = "Georgia, 'Times New Roman', serif", SANS = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const fmt = n => n.toLocaleString('en-US');
const write = (name, svg) => { fs.writeFileSync(`docs/${name}`, svg); console.log('wrote docs/' + name, Math.round(svg.length / 1024) + ' KB'); };

// ---- numbers ---------------------------------------------------------------
const status = x => x.verification?.status ?? (x.category === 'Flamingos' ? 'map-checked' : 'unchecked');
const count = list => list.reduce((m, x) => (m[status(x)] = (m[status(x)] || 0) + 1, m), {});
const g = count(D.routes), leads = count(D.references);
const N = { guides: D.routes.length, leads: D.references.length, pois: D.pois.length, places: D.places.length, fits: D.fits.length, scenes: D.scenes.length, verified: g.verified || 0 };

// ---- banner ----------------------------------------------------------------
const lines = ["Find what's worth doing next.", 'Plan a session. Follow a guide.', 'Know how sure each one is.', 'Built for the phone beside you.'];
const lineCss = lines.map((_, i) => `.l${i}{animation:cycle 16s ${i * 4}s infinite;opacity:0}`).join('');
write('banner.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 360" width="1200" height="360" role="img" aria-label="Backseat. Your second screen for GTA VI.">
<defs>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bg}"/><stop offset=".62" stop-color="#16303a"/><stop offset="1" stop-color="#23474a"/></linearGradient>
 <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${C.sun}" stop-opacity=".55"/><stop offset="1" stop-color="${C.sun}" stop-opacity="0"/></radialGradient>
 <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a4d"/><stop offset="1" stop-color="${C.bg}"/></linearGradient>
</defs>
<style>
 .t{font-family:${SERIF};fill:${C.ivory}}
 .s{font-family:${SANS};fill:${C.muted}}
 .flow{stroke-dasharray:6 10;animation:flow 6s linear infinite}
 .contour{fill:none;stroke:${C.border};stroke-width:1.2;opacity:.7;stroke-dasharray:3 9;animation:flow 14s linear infinite}
 .sun{animation:pulse 5s ease-in-out infinite;transform-origin:1010px 118px}
 .rise{animation:rise 1.6s ease-out both}
 .ring{animation:ring 2.6s ease-out infinite;transform-origin:1048px 262px}
 ${lineCss}
 @keyframes flow{to{stroke-dashoffset:-160}}
 @keyframes pulse{50%{transform:scale(1.06)}}
 @keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
 @keyframes ring{from{opacity:.9;transform:scale(.4)}to{opacity:0;transform:scale(2.4)}}
 @keyframes cycle{0%{opacity:0;transform:translateY(8px)}6%,22%{opacity:1;transform:none}28%,100%{opacity:0}}
 @media (prefers-reduced-motion:reduce){*{animation:none!important}.l0{opacity:1!important}}
</style>
<rect width="1200" height="360" fill="url(#sky)"/>
<circle class="sun" cx="1010" cy="118" r="150" fill="url(#glow)"/>
<circle class="sun" cx="1010" cy="118" r="44" fill="${C.sun}"/>
<path class="contour" d="M0 120 C180 70 300 170 520 110 S860 60 1200 130"/>
<path class="contour" d="M0 160 C200 110 330 210 540 150 S880 100 1200 170" style="animation-duration:18s"/>
<path class="contour" d="M0 200 C220 150 360 250 560 190 S900 140 1200 210" style="animation-duration:22s"/>
<path d="M0 262 C160 246 260 276 420 262 S720 240 900 262 S1100 276 1200 258 L1200 360 L0 360Z" fill="url(#sea)"/>
<path d="M740 262 L800 206 L846 240 L900 190 L968 262Z" fill="#1d3a40" opacity=".9"/>
<path id="route" class="flow" d="M70 330 C230 300 330 342 520 312 S800 300 1048 262" fill="none" stroke="${C.accent}" stroke-width="2.4" stroke-linecap="round"/>
<circle class="ring" cx="1048" cy="262" r="16" fill="none" stroke="${C.accent}" stroke-width="2"/>
<circle cx="1048" cy="262" r="6" fill="${C.sun}"/>
<circle r="5" fill="${C.ivory}"><animateMotion dur="7s" repeatCount="indefinite" rotate="auto"><mpath href="#route"/></animateMotion></circle>
<g class="rise">
 <text class="t" x="70" y="170" font-size="104" font-style="italic" font-weight="700" letter-spacing="-3">backseat<tspan fill="${C.sun}">.</tspan></text>
 <text class="s" x="76" y="212" font-size="22" letter-spacing="4">YOUR SECOND SCREEN FOR GTA VI</text>
</g>
${lines.map((t, i) => `<text class="t l${i}" x="76" y="262" font-size="30" font-style="italic">${t}</text>`).join('\n')}
</svg>
`);

// ---- stats strip -----------------------------------------------------------
const tiles = [
  [N.guides, 'GUIDES'], [N.leads, 'LEADS'], [N.pois, 'MAP STOPS'], [N.places, 'ATLAS PLACES'], [N.fits, 'OUTFIT RECIPES'], [N.verified, 'VERIFIED GUIDES'],
];
write('stats.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 170" width="1200" height="170" role="img" aria-label="Catalogue size: ${tiles.map(([n, l]) => n + ' ' + l.toLowerCase()).join(', ')}">
<style>
 .n{font-family:${SERIF};fill:${C.ivory};font-size:50px}
 .k{font-family:${SANS};fill:${C.muted};font-size:12px;letter-spacing:2.2px}
 .tile{animation:up .7s ease-out both}
 .bar{transform-origin:left;animation:grow 1.2s ease-out both}
 @keyframes up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
 @keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
 @media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${tiles.map(([n, label], i) => { const x = i * 204; return `<g transform="translate(${x},0)"><g class="tile" style="animation-delay:${i * 0.12}s">
 <rect x="0" y="0" width="192" height="150" rx="18" fill="${C.panel}" stroke="${C.border}"/>
 <text class="n" x="22" y="84">${fmt(n)}</text>
 <text class="k" x="22" y="112">${label}</text>
 <rect class="bar" style="animation-delay:${0.4 + i * 0.12}s" x="22" y="126" width="${i === 5 ? 148 : 48}" height="4" rx="2" fill="${i === 5 ? C.sea : C.accent}"/></g></g>`; }).join('\n')}
</svg>
`);

// ---- verification bar ------------------------------------------------------
const segs = [
  ['verified', 'Verified', C.sea], ['agreed', 'Agreed', '#7fb8c4'], ['single-source', 'Single source', C.accent],
  ['unconfirmed', 'Unconfirmed', C.sun], ['map-checked', 'Checked on the map', '#6f8f94'], ['unchecked', 'Unchecked', '#46585c'],
].map(([k, label, color]) => ({ label, color, n: g[k] || 0 })).filter(s => s.n > 0);
let acc = 0; const W = 1100;
write('verification.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 220" width="1200" height="220" role="img" aria-label="How well the ${N.guides} guides are confirmed: ${segs.map(s => s.n + ' ' + s.label.toLowerCase()).join(', ')}">
<style>
 .t{font-family:${SERIF};fill:${C.ivory};font-size:26px;font-style:italic}
 .k{font-family:${SANS};fill:${C.muted};font-size:14px}
 .v{font-family:${SANS};fill:${C.ivory};font-size:14px;font-weight:700}
 .seg{transform-box:fill-box;transform-origin:left;animation:grow 1.1s ease-out both}
 @keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
 @media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1200" height="220" rx="20" fill="${C.panel}" stroke="${C.border}"/>
<text class="t" x="50" y="56">How sure are we? ${N.guides} guides, checked against the pages they cite.</text>
<g transform="translate(50,84)">
${segs.map((s, i) => { const w = Math.max(6, Math.round(s.n / N.guides * W)), x = acc; acc += w; return `<rect class="seg" style="animation-delay:${i * .15}s" x="${x}" y="0" width="${Math.max(w - 3, 3)}" height="30" rx="6" fill="${s.color}"/>`; }).join('\n')}
</g>
<g transform="translate(50,152)">
${segs.map((s, i) => `<g transform="translate(${(i % 3) * 360},${Math.floor(i / 3) * 30})"><circle cx="7" cy="-5" r="6" fill="${s.color}"/><text class="v" x="22" y="0">${s.n}</text><text class="k" x="${22 + String(s.n).length * 9 + 8}" y="0">${s.label}</text></g>`).join('\n')}
</g>
</svg>
`);

// ---- feature cards ---------------------------------------------------------
const ICON = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M16 16l6 6"/>',
  route: '<circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="5" r="2.5"/><path d="M7 18c8 0 2-12 10-12" stroke-dasharray="3 3"/>',
  check: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M8 12l3 3 5-6"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  shirt: '<path d="M8 3l-5 4 3 3 2-1v12h8V9l2 1 3-3-5-4a4 4 0 0 1-8 0z"/>',
  bag: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M4 14h16"/>',
};
const cards = [
  ['search', 'Find something to do', 'Nickname and typo friendly search. Five plain starting points instead of a wall of filters.'],
  ['route', 'Plan a session', 'Pick your time, a start point and a mood. Up to three nearby stops you can swap or skip.'],
  ['check', 'Trust what you read', 'Every guide says how well it is confirmed, and where the sources disagree.'],
  ['map', 'Use the map', `${fmt(N.places)} places with layers for guides, shops and banks, nearest first.`],
  ['shirt', 'Dress the part', `${N.fits} outfit recipes with pieces, shops and prices, plus cinematic scenes.`],
  ['bag', 'Plan a score', 'Pick a bank or store, see where to change your look and lie low, and track the take.'],
];
write('features.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" width="1200" height="400" role="img" aria-label="Features: ${cards.map(c => c[1]).join(', ')}">
<style>
 .h{font-family:${SERIF};fill:${C.ivory};font-size:25px;font-style:italic}
 .p{font-family:${SANS};fill:${C.muted};font-size:15px}
 .card{animation:up .7s ease-out both}
 .ic{fill:none;stroke:${C.accent};stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
 .glow{animation:glow 4s ease-in-out infinite}
 @keyframes up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
 @keyframes glow{50%{opacity:.35}}
 @media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${cards.map(([icon, title, text], i) => {
  const x = (i % 3) * 400, y = Math.floor(i / 3) * 200, words = text.split(' '); const rows = []; let row = '';
  for (const w of words) { if ((row + ' ' + w).trim().length > 38) { rows.push(row.trim()); row = w; } else row += ' ' + w; } rows.push(row.trim());
  return `<g transform="translate(${x},${y})"><g class="card" style="animation-delay:${i * .1}s">
 <rect x="0" y="0" width="384" height="184" rx="20" fill="${C.panel}" stroke="${C.border}"/>
 <circle class="glow" cx="46" cy="50" r="26" fill="${C.sun}" opacity=".18" style="animation-delay:${i * .5}s"/>
 <g transform="translate(34,38) scale(1)" class="ic">${ICON[icon]}</g>
 <text class="h" x="28" y="104">${title}</text>
 ${rows.map((r, k) => `<text class="p" x="28" y="${132 + k * 22}">${r.replace(/&/g, '&amp;')}</text>`).join('\n ')}
</g></g>`;
}).join('\n')}
</svg>
`);

// ---- phone carousel (screenshots embedded, since SVG images cannot load external files) ----
const shots = [['explore', 'Find something to do'], ['guide', 'Know what it needs'], ['ride', 'One step at a time'], ['atlas', 'Browse the map'], ['score', 'Plan the getaway'], ['progress', 'Keep track']];
const embedded = shots.map(([name, caption]) => {
  const src = `docs/screens/${name}.jpg`, tmp = `docs/screens/.tmp-${name}.jpg`;
  execFileSync('sips', ['-Z', '844', '-s', 'format', 'jpeg', '-s', 'formatOptions', '66', src, '--out', tmp], { stdio: 'ignore' });
  const b64 = fs.readFileSync(tmp).toString('base64'); fs.unlinkSync(tmp);
  return { name, caption, b64 };
});
const per = 4, total = per * embedded.length;
const frames = embedded.map((s, i) => `.f${i}{animation:show ${total}s ${i * per}s infinite;opacity:0}`).join('');
write('phone.svg', `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 380 800" width="380" height="800" role="img" aria-label="Backseat on a phone: ${shots.map(s => s[1]).join(', ')}">
<defs><clipPath id="screen"><rect x="30" y="28" width="320" height="692" rx="34"/></clipPath>
<filter id="shadow" x="-20%" y="-10%" width="140%" height="130%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#000" flood-opacity=".45"/></filter></defs>
<style>
 .c{font-family:${SERIF};font-style:italic;fill:${C.ivory};font-size:22px;text-anchor:middle}
 ${frames}
 @keyframes show{0%{opacity:0}3%,${(100 / embedded.length - 3).toFixed(1)}%{opacity:1}${(100 / embedded.length).toFixed(1)}%,100%{opacity:0}}
 @media (prefers-reduced-motion:reduce){*{animation:none!important}.f0{opacity:1!important}}
</style>
<rect x="16" y="14" width="348" height="720" rx="46" fill="#0b1417" stroke="${C.border}" stroke-width="3" filter="url(#shadow)"/>
<g clip-path="url(#screen)">
${embedded.map((s, i) => `<image class="f${i}" x="30" y="28" width="320" height="692" preserveAspectRatio="xMidYMin slice" xlink:href="data:image/jpeg;base64,${s.b64}"/>`).join('\n')}
</g>
<rect x="150" y="38" width="80" height="20" rx="10" fill="#0b1417"/>
${embedded.map((s, i) => `<text class="c f${i}" x="190" y="772">${s.caption}</text>`).join('\n')}
</svg>
`);

// ---- text numbers for the README table (between markers) --------------------
const readme = fs.readFileSync('README.md', 'utf8');
const block = `<!-- stats:start -->\n${fmt(N.guides)} guides · ${fmt(N.leads)} leads · ${fmt(N.pois)} map stops · ${fmt(N.places)} places · ${N.fits} outfits · ${N.scenes} scenes · ${N.verified} verified guides\n<!-- stats:end -->`;
if (readme.includes('<!-- stats:start -->')) fs.writeFileSync('README.md', readme.replace(/<!-- stats:start -->[\s\S]*?<!-- stats:end -->/, block));
console.log('numbers', JSON.stringify(N), JSON.stringify(g), JSON.stringify(leads));
