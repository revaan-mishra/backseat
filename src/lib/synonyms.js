// Nicknames players actually type. Each group is symmetric: any word finds the others.
const GROUPS = [
 ['ghost', 'passenger', 'haunted', 'spirit', 'phantom'], ['alien', 'ufo', 'abduction', 'extraterrestrial'],
 ['heist', 'robbery', 'robberies', 'robbing', 'bank', 'vault'], ['bigfoot', 'skunk', 'cryptid', 'mangrove'],
 ['car', 'vehicle', 'ride'], ['boat', 'yacht', 'ship', 'vessel'], ['dive', 'diving', 'scuba', 'underwater', 'wreck'],
 ['shirt', 'tee', 'tshirt', 'top'], ['hat', 'cap', 'beanie'], ['gun', 'weapon', 'rifle', 'shotgun', 'smg', 'pistol'],
 ['cat', 'kitten', 'feline'], ['dog', 'puppy', 'pooch'], ['clown', 'jester'], ['secret', 'hidden', 'easter'],
 ['cheat', 'trick', 'tip'], ['mask', 'respirator'], ['cow', 'cattle'], ['plane', 'aircraft', 'airplane'],
];
export const SYNONYMS = {};
for (const g of GROUPS) for (const w of g) SYNONYMS[w] = g.filter(x => x !== w);
