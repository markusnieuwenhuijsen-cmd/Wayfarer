/* Statistic and status-effect definitions. */
var WF = globalThis.WF = globalThis.WF || {};

WF.ATTRS = [
  { id: 'str', n: 'Strength', d: 'Physical power with heavy and bladed weapons. Adds a little stamina.' },
  { id: 'dex', n: 'Dexterity', d: 'Power with daggers and bows. Raises critical chance, accuracy and evasion.' },
  { id: 'int', n: 'Intelligence', d: 'Spell power and mana. Adds a little magic resistance.' },
  { id: 'vit', n: 'Vitality', d: 'Health, defence and magic resistance.' }
];

/* Derived statistics, in display order. pct = shown as a percentage. */
WF.STATS = [
  { id: 'hp', n: 'Health', d: 'When it reaches 0 you fall in battle.' },
  { id: 'sta', n: 'Stamina', d: 'Spent on physical abilities.' },
  { id: 'mp', n: 'Mana', d: 'Spent on spells.' },
  { id: 'str', n: 'Strength', d: WF.ATTRS[0].d },
  { id: 'dex', n: 'Dexterity', d: WF.ATTRS[1].d },
  { id: 'int', n: 'Intelligence', d: WF.ATTRS[2].d },
  { id: 'vit', n: 'Vitality', d: WF.ATTRS[3].d },
  { id: 'def', n: 'Defence', d: 'Reduces physical damage taken.' },
  { id: 'mres', n: 'Magic Resistance', d: 'Reduces magical damage taken.' },
  { id: 'crit', n: 'Critical Chance', d: 'Chance for an attack to be a critical hit.', pct: 1 },
  { id: 'critDmg', n: 'Critical Damage', d: 'Damage of a critical hit compared with a normal hit.', pct: 1 },
  { id: 'acc', n: 'Accuracy', d: 'Makes your attacks harder to evade.' },
  { id: 'eva', n: 'Evasion', d: 'Chance that attacks miss you, and better dodges.' },
  { id: 'pPow', n: 'Weapon Power', d: 'Base damage of weapon attacks.' },
  { id: 'sPow', n: 'Spell Power', d: 'Base strength of spells and healing.' }
];

/* Status effects. Engine behaviour is driven by these fields:
   dot: damage at end of round (value stored on apply); hot: heal share of max HP per round;
   cc: skips the next action; dealt/taken: damage multipliers; healMult: healing received. */
WF.STATUS = {
  bleeding: { n: 'Bleeding', bad: 1, dot: 'phys', color: '#b3261e', icon: 'drop', d: 'Takes damage every round.' },
  poison: { n: 'Poison', bad: 1, dot: 'nature', healMult: .5, color: '#6aa84f', icon: 'flask', d: 'Takes damage every round and receives half healing.' },
  burning: { n: 'Burning', bad: 1, dot: 'fire', color: '#e0782f', icon: 'flame', d: 'Takes fire damage every round. Frost puts it out.' },
  frozen: { n: 'Frozen', bad: 1, cc: 1, color: '#7fc7e8', icon: 'flake', d: 'Cannot act. Fire damage thaws it.' },
  stunned: { n: 'Stunned', bad: 1, cc: 1, color: '#e3c14a', icon: 'star', d: 'Cannot act.' },
  weakened: { n: 'Weakened', bad: 1, dealt: .75, color: '#8f7aa8', icon: 'down', d: 'Deals 25% less damage.' },
  exposed: { n: 'Exposed', bad: 1, taken: 1.25, color: '#d9763c', icon: 'target', d: 'Takes 25% more damage.' },
  regeneration: { n: 'Regeneration', hot: .06, color: '#5fbf6a', icon: 'leaf', d: 'Heals 6% of max health every round.' },
  shield: { n: 'Shield', color: '#7aa6d8', icon: 'shield', d: 'Absorbs damage until broken.' },
  fortified: { n: 'Fortified', taken: .7, color: '#b08d57', icon: 'tower', d: 'Takes 30% less damage.' },
  stealth: { n: 'Stealth', color: '#6c6f86', icon: 'eye', d: 'Your next attack is a critical hit, and enemies find you hard to hit.' },
  resolve: { n: 'Resolve', color: '#c9b37e', icon: 'crown', d: 'Immune to Stunned and Frozen.' },
  minion: { n: 'Summoned Shade', color: '#5b4a7a', icon: 'skull', d: 'A summoned shade strikes the opponent every round.' }
};
