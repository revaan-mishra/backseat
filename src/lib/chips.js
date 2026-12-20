// Turns a guide's free-text "prep" (phrases split by •) into labelled requirement chips.
const RULES = [
  ['Chapter', /\bchapter\s*\d|\bearly game\b|\bpost-?game\b|\bafter (?:the )?(?:story|ending)\b|\bstory (?:mission|progress)\b/i],
  ['Time', /\b(?:night|midnight|dawn|dusk|sunrise|sunset|daytime|morning|evening)\b|\b\d{1,2}:\d{2}\b|\bafter \d{1,2}(?::\d{2})?\b/i],
  ['Who', /\b(?:jason|lucia|alone|solo|nobody riding|split up|duo|together)\b/i],
  ['Weather', /\b(?:rain|storm|fog|thunder|clear skies|sunny|overcast|heatwave)\b/i],
  ['Gear', /\b(?:car|truck|boat|jet ?ski|bike|motorcycle|helicopter|plane|binoculars|scuba|camera|phone|headphones|rifle|shotgun|pistol|mask|outfit|rod|bait|drone|flashlight|torch|vehicle|wetsuit)\b/i],
  ['Condition', /\b(?:no wanted|wanted level|sober|armed|unarmed|full health|before|first|finish|complete|unlock)\b/i],
];
const MISSABLE = /\b(?:missable|can(?:no|')t be repeated|one[- ]time|only once|point of no return|permanently)\b/i;

export function prepChips(prep) {
  const out = [];
  for (const raw of String(prep ?? '').split(/\s*[•·]\s*|\s*;\s*/)) {
    const text = raw.trim().replace(/[.\s]+$/, '');
    if (!text || text.length > 80) continue;
    const rule = RULES.find(([, rx]) => rx.test(text));
    if (rule) out.push({ kind: rule[0], text });
  }
  if (MISSABLE.test(String(prep ?? ''))) out.unshift({ kind: 'Warning', text: 'Can be missed' });
  return out.slice(0, 6);
}

// Short phrases first (Time, Who, Chapter) so the row reads like requirements, not sentences.
export const chipOrder = ['Warning', 'Chapter', 'Who', 'Time', 'Weather', 'Gear', 'Condition'];
export const sortChips = chips => [...chips].sort((a, b) => chipOrder.indexOf(a.kind) - chipOrder.indexOf(b.kind));
