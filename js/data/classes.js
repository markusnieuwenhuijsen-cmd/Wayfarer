/* Classes and abilities. subclass support: a class may later list subclasses: [...] with extra abilities. */
var WF = globalThis.WF = globalThis.WF || {};

/* Ability effects (fx), applied in order by the combat engine:
   dmg     {m, src:'phys'|'spell', el, hits, critBonus, pen, crit:'always', execute:{below,mult}, missingHp}
   status  {id, dur, ch, on:'enemy'|'self', pow}   pow = share of your power used for damage over time
   heal    {m (x spell power) | pct (of max health)}
   shield  {m (x spell power) | pct}
   momentum{n}     cleanse{on}
   Flags: interrupt, breaker (breaks Defensive Stance), defend:{type:'block'|'dodge', mult, bonus, counter},
   cost:{sta|mp}, cd (rounds), unlock (level), finisher (costs Momentum). */
/* There is no class choice. The weapon in your hand decides which school of skills you can use
   (WF.callingFor), your attribute points decide how good you are at it, and you pick which skills
   to learn with skill points. Bows, staves, daggers and totems are earned through calling quests (WF.STORY). */
WF.CLASSES = {
  wanderer: {
    n: 'Wanderer', color: '#a08a6a', emblem: 'guardian', from: 'bare hands',
    tag: 'An ordinary traveller. Fists, grit and a quick kick. Equip a weapon to take up a calling.',
    strong: 'Balanced, no weaknesses', weak: 'No real strengths either: find a weapon',
    weapons: ['sword1', 'sword2', 'axe', 'greataxe', 'mace', 'warhammer', 'dagger', 'bow', 'crossbow', 'staff', 'wand', 'totem', 'shield'], armour: ['cloth', 'leather', 'plate'],
    kit: [],
    abilities: ['jab', 'brace', 'low_kick', 'second_wind', 'grapple', 'iron_fist', 'unstoppable'], finisher: 'haymaker'
  },
  guardian: {
    n: 'Guardian', color: '#b08d57', emblem: 'guardian', from: 'swords, axes, maces, hammers and shields',
    tag: 'Heavy armour and shields. Blocks, counters and outlasts.',
    strong: 'Highest defence, strong blocks, counterattacks', weak: 'Low damage, poor evasion, little mana',
    weapons: ['sword1', 'sword2', 'axe', 'greataxe', 'mace', 'warhammer', 'shield'], armour: ['cloth', 'leather', 'plate'],
    kit: [['named', 'iron_longsword'], ['named', 'wooden_shield'], ['armour', 'plate', 'chest'], ['armour', 'plate', 'head']],
    abilities: ['shield_bash', 'shield_wall', 'sunder', 'roar', 'vengeful_strike', 'whirling_cleave', 'unbreakable'], finisher: 'shield_breaker'
  },
  ranger: {
    n: 'Ranger', color: '#6f9a4a', emblem: 'ranger', from: 'bows and crossbows',
    tag: 'Bows and precision. Critical hits, poison and evasion.',
    strong: 'High critical chance, poison, good dodges', weak: 'Lower health, struggles against guards',
    weapons: ['bow', 'crossbow', 'dagger', 'sword1', 'axe'], armour: ['cloth', 'leather'],
    kit: [['base', 'bow'], ['armour', 'leather', 'chest'], ['armour', 'leather', 'legs']],
    abilities: ['aimed_shot', 'poison_arrow', 'concussive_shot', 'evasive_roll', 'hunters_mark', 'arrow_rain', 'deadeye'], finisher: 'piercing_volley'
  },
  arcanist: {
    n: 'Arcanist', color: '#5a7fc8', emblem: 'arcanist', from: 'staves and wands',
    tag: 'Elemental magic, wards and control.',
    strong: 'Huge spell damage, shields, freezes and interrupts', weak: 'Fragile, hungry for mana',
    weapons: ['staff', 'wand', 'dagger'], armour: ['cloth'],
    kit: [['named', 'oak_staff'], ['armour', 'cloth', 'chest'], ['armour', 'cloth', 'head']],
    abilities: ['firebolt', 'arcane_ward', 'counterspell', 'frost_lance', 'storm_surge', 'chain_lightning', 'meteor'], finisher: 'arcane_collapse'
  },
  rogue: {
    n: 'Rogue', color: '#8a6aa8', emblem: 'rogue', from: 'daggers',
    tag: 'Daggers and shadows. Fast strikes, bleeding and stealth.',
    strong: 'Fast multi-hits, bleeding, stealth and executions', weak: 'Low defence, little room for error',
    weapons: ['dagger', 'sword1', 'crossbow'], armour: ['cloth', 'leather'],
    kit: [['base', 'dagger'], ['base', 'dagger', 'off'], ['armour', 'leather', 'chest']],
    abilities: ['twin_strike', 'lacerate', 'vanish', 'low_blow', 'dirty_trick', 'flurry', 'assassinate'], finisher: 'shadow_execution'
  },
  warden: {
    n: 'Warden', color: '#4f8a6a', emblem: 'warden', from: 'totems',
    tag: 'Nature magic. Heals, buffs and endures long fights.',
    strong: 'Healing, regeneration, damage reduction', weak: 'Slow to kill, little burst damage',
    weapons: ['totem', 'staff', 'mace', 'axe', 'shield'], armour: ['cloth', 'leather'],
    kit: [['named', 'oak_totem'], ['armour', 'leather', 'chest'], ['named', 'leather_boots']],
    abilities: ['thorn_lash', 'mending', 'entangle', 'barkskin', 'rejuvenation', 'wild_growth', 'wrath_of_the_wilds'], finisher: 'natures_renewal'
  }
};

WF.CALLING = { sword1: 'guardian', sword2: 'guardian', axe: 'guardian', greataxe: 'guardian', mace: 'guardian', warhammer: 'guardian', shield: 'guardian',
  bow: 'ranger', crossbow: 'ranger', staff: 'arcanist', wand: 'arcanist', dagger: 'rogue', totem: 'warden' };
WF.callingFor = eq => (eq.main && WF.CALLING[eq.main.base]) || (eq.off && WF.CALLING[eq.off.base]) || 'wanderer';

WF.ABILITIES = {
  /* top tiers (levels 12 and 18) */
  whirling_cleave: { n: 'Whirling Cleave', cost: { sta: 18 }, cd: 3, unlock: 12, d: 'Two sweeping blows. Each may cause Bleeding.', fx: [{ t: 'dmg', m: .9, hits: 2, el: 'slash' }, { t: 'status', id: 'bleeding', dur: 2, ch: .5, pow: .3 }] },
  unbreakable: { n: 'Unbreakable', cost: { sta: 20 }, cd: 5, unlock: 18, defend: { type: 'block', mult: 1, counter: 1.2 }, d: 'Block all physical damage, counter hard and become Fortified for 2 rounds.', fx: [{ t: 'status', id: 'fortified', dur: 2, on: 'self' }] },
  arrow_rain: { n: 'Arrow Rain', cost: { sta: 18 }, cd: 3, unlock: 12, d: 'Four arrows from above, each with +10% critical chance.', fx: [{ t: 'dmg', m: .55, hits: 4, critBonus: 10 }] },
  deadeye: { n: 'Deadeye', cost: { sta: 24 }, cd: 5, unlock: 18, d: 'A perfect shot: always critical, ignores 30% of armour.', fx: [{ t: 'dmg', m: 2.3, crit: 'always', pen: .3 }] },
  chain_lightning: { n: 'Chain Lightning', cost: { mp: 24 }, cd: 3, unlock: 12, d: 'Lightning that strikes twice. 25% chance to stun.', fx: [{ t: 'dmg', m: 1.05, hits: 2, src: 'spell', el: 'storm' }, { t: 'status', id: 'stunned', dur: 1, ch: .25 }] },
  meteor: { n: 'Meteor', cost: { mp: 36 }, cd: 5, unlock: 18, d: 'Calls down a burning star: huge fire damage and Burning for 3 rounds.', fx: [{ t: 'dmg', m: 3, src: 'spell', el: 'fire' }, { t: 'status', id: 'burning', dur: 3, pow: .4 }] },
  flurry: { n: 'Flurry', cost: { sta: 18 }, cd: 3, unlock: 12, d: 'Five lightning-fast cuts.', fx: [{ t: 'dmg', m: .45, hits: 5, el: 'slash' }] },
  assassinate: { n: 'Assassinate', cost: { sta: 22 }, cd: 5, unlock: 18, d: 'Always critical. Almost double damage below 50% health.', fx: [{ t: 'dmg', m: 1.7, crit: 'always', execute: { below: .5, mult: 1.8 } }] },
  wild_growth: { n: 'Wild Growth', cost: { mp: 26 }, cd: 4, unlock: 12, d: 'A great heal and a shield of living bark.', fx: [{ t: 'heal', m: 2.2 }, { t: 'shield', m: 1 }] },
  wrath_of_the_wilds: { n: 'Wrath of the Wilds', cost: { mp: 32 }, cd: 4, unlock: 18, d: 'The forest strikes back: heavy nature damage, Poison and Weakened.', fx: [{ t: 'dmg', m: 2.5, src: 'spell', el: 'nature' }, { t: 'status', id: 'poison', dur: 3, pow: .5 }, { t: 'status', id: 'weakened', dur: 2 }] },
  iron_fist: { n: 'Iron Fist', cost: { sta: 16 }, cd: 3, unlock: 12, d: 'A crushing punch that leaves the foe Exposed for 2 rounds.', fx: [{ t: 'dmg', m: 1.6, el: 'blunt' }, { t: 'status', id: 'exposed', dur: 2 }] },
  unstoppable: { n: 'Unstoppable', cost: { sta: 14 }, cd: 5, unlock: 18, d: 'Shake it all off: cleanse, heal 25% and gain 2 Momentum.', fx: [{ t: 'cleanse', on: 'self' }, { t: 'heal', pct: .25 }, { t: 'momentum', n: 2 }] },
  /* Wanderer (no weapon) */
  jab: { n: 'Quick Jabs', cost: { sta: 8 }, cd: 0, unlock: 1, d: 'Two fast punches.', fx: [{ t: 'dmg', m: .6, hits: 2, el: 'blunt' }] },
  brace: { n: 'Brace', cost: { sta: 8 }, cd: 3, unlock: 1, defend: { type: 'block', mult: .75 }, d: 'Block 75% of physical damage this round.', fx: [{ t: 'momentum', n: 1 }] },
  low_kick: { n: 'Low Kick', cost: { sta: 10 }, cd: 3, unlock: 3, interrupt: 1, d: 'Interrupts spells, heals and wind-ups and weakens the foe for 1 round.', fx: [{ t: 'dmg', m: .7, el: 'blunt' }, { t: 'status', id: 'weakened', dur: 1 }] },
  second_wind: { n: 'Second Wind', cost: { sta: 6 }, cd: 4, unlock: 5, d: 'Catch your breath: heal 18% of your health and gain 1 Momentum.', fx: [{ t: 'heal', pct: .18 }, { t: 'momentum', n: 1 }] },
  grapple: { n: 'Grapple', cost: { sta: 14 }, cd: 3, unlock: 8, d: 'Wrestle the foe: 40% chance to stun.', fx: [{ t: 'dmg', m: .9, el: 'blunt' }, { t: 'status', id: 'stunned', dur: 1, ch: .4 }] },
  haymaker: { n: 'Haymaker', finisher: 1, unlock: 3, breaker: 1, d: 'A wild swing that breaks guards and stuns.', fx: [{ t: 'dmg', m: 2.2, el: 'blunt' }, { t: 'status', id: 'stunned', dur: 1 }] },
  /* Guardian */
  shield_bash: { n: 'Shield Bash', cost: { sta: 12 }, cd: 2, unlock: 1, interrupt: 1, d: 'Light blunt hit that interrupts spells, heals and wind-ups. 30% chance to stun.', fx: [{ t: 'dmg', m: .8, el: 'blunt' }, { t: 'status', id: 'stunned', dur: 1, ch: .3 }] },
  shield_wall: { n: 'Shield Wall', cost: { sta: 10 }, cd: 3, unlock: 1, defend: { type: 'block', mult: .9, counter: .7 }, d: 'Block 90% of physical damage this round and counter the attacker.', fx: [] },
  sunder: { n: 'Sunder', cost: { sta: 15 }, cd: 2, unlock: 3, breaker: 1, d: 'Breaks a Defensive Stance and leaves the enemy Exposed for 2 rounds.', fx: [{ t: 'dmg', m: 1.1 }, { t: 'status', id: 'exposed', dur: 2 }] },
  roar: { n: 'Intimidating Roar', cost: { sta: 10 }, cd: 4, unlock: 5, d: 'Weakens the enemy for 2 rounds and gains 1 Momentum.', fx: [{ t: 'status', id: 'weakened', dur: 2 }, { t: 'momentum', n: 1 }] },
  vengeful_strike: { n: 'Vengeful Strike', cost: { sta: 14 }, cd: 3, unlock: 8, d: 'Hits harder the more health you have lost: up to double damage.', fx: [{ t: 'dmg', m: 1.1, missingHp: 1 }] },
  shield_breaker: { n: 'Shield Breaker', finisher: 1, unlock: 3, breaker: 1, d: 'Massive blow that breaks guards, stuns and exposes.', fx: [{ t: 'dmg', m: 2.3, el: 'blunt' }, { t: 'status', id: 'stunned', dur: 1 }, { t: 'status', id: 'exposed', dur: 2 }] },
  /* Ranger */
  aimed_shot: { n: 'Aimed Shot', cost: { sta: 12 }, cd: 2, unlock: 1, d: 'A careful shot: 150% damage and +25% critical chance.', fx: [{ t: 'dmg', m: 1.5, critBonus: 25 }] },
  poison_arrow: { n: 'Poison Arrow', cost: { sta: 10 }, cd: 2, unlock: 1, d: 'Poisons the target for 3 rounds.', fx: [{ t: 'dmg', m: .7 }, { t: 'status', id: 'poison', dur: 3, pow: .35 }] },
  concussive_shot: { n: 'Concussive Shot', cost: { sta: 12 }, cd: 3, unlock: 3, interrupt: 1, d: 'Interrupts spells, heals and wind-ups and weakens the target.', fx: [{ t: 'dmg', m: .6 }, { t: 'status', id: 'weakened', dur: 1 }] },
  evasive_roll: { n: 'Evasive Roll', cost: { sta: 8 }, cd: 2, unlock: 5, defend: { type: 'dodge', bonus: 25, momentum: 1 }, d: 'Dodge with +25% chance. A successful roll gives 1 extra Momentum.', fx: [] },
  hunters_mark: { n: 'Hunter’s Mark', cost: { sta: 8 }, cd: 4, unlock: 8, d: 'Exposes the target for 3 rounds and gains 1 Momentum.', fx: [{ t: 'status', id: 'exposed', dur: 3 }, { t: 'momentum', n: 1 }] },
  piercing_volley: { n: 'Piercing Volley', finisher: 1, unlock: 3, breaker: 1, d: 'Three arrows that pierce guards and half of all armour.', fx: [{ t: 'dmg', m: .9, hits: 3, pen: .5 }] },
  /* Arcanist */
  firebolt: { n: 'Firebolt', cost: { mp: 10 }, cd: 0, unlock: 1, d: 'Fire spell with a 50% chance to set the target Burning.', fx: [{ t: 'dmg', m: 1.15, src: 'spell', el: 'fire' }, { t: 'status', id: 'burning', dur: 2, ch: .5, pow: .3 }] },
  arcane_ward: { n: 'Arcane Ward', cost: { mp: 14 }, cd: 3, unlock: 1, d: 'Raises a shield of force that absorbs damage.', fx: [{ t: 'shield', m: 1.7 }] },
  counterspell: { n: 'Counterspell', cost: { mp: 8 }, cd: 3, unlock: 3, interrupt: 1, spellBonus: 1, d: 'Interrupts. Interrupting a spell gives 1 extra Momentum.', fx: [{ t: 'dmg', m: .5, src: 'spell', el: 'arcane' }] },
  frost_lance: { n: 'Frost Lance', cost: { mp: 14 }, cd: 2, unlock: 5, d: 'Frost spell with a 50% chance to freeze the target.', fx: [{ t: 'dmg', m: 1, src: 'spell', el: 'frost' }, { t: 'status', id: 'frozen', dur: 1, ch: .5 }] },
  storm_surge: { n: 'Storm Surge', cost: { mp: 22 }, cd: 3, unlock: 8, d: 'A crushing bolt of lightning.', fx: [{ t: 'dmg', m: 1.9, src: 'spell', el: 'storm' }] },
  arcane_collapse: { n: 'Arcane Collapse', finisher: 1, unlock: 3, d: 'Implodes raw magic: ignores half of magic resistance and exposes.', fx: [{ t: 'dmg', m: 2.6, src: 'spell', el: 'arcane', pen: .5 }, { t: 'status', id: 'exposed', dur: 2 }] },
  /* Rogue */
  twin_strike: { n: 'Twin Strike', cost: { sta: 10 }, cd: 0, unlock: 1, d: 'Two quick strikes.', fx: [{ t: 'dmg', m: .62, hits: 2 }] },
  lacerate: { n: 'Lacerate', cost: { sta: 12 }, cd: 2, unlock: 1, d: 'A deep cut that bleeds for 3 rounds.', fx: [{ t: 'dmg', m: .8, el: 'slash' }, { t: 'status', id: 'bleeding', dur: 3, pow: .4 }] },
  vanish: { n: 'Vanish', cost: { sta: 12 }, cd: 4, unlock: 3, defend: { type: 'dodge', bonus: 40 }, d: 'Dodge with +40% chance and enter Stealth: your next attack is a critical hit.', fx: [{ t: 'status', id: 'stealth', dur: 2, on: 'self' }] },
  low_blow: { n: 'Low Blow', cost: { sta: 14 }, cd: 3, unlock: 5, interrupt: 1, d: 'Interrupts and has a 40% chance to stun.', fx: [{ t: 'dmg', m: .7, el: 'blunt' }, { t: 'status', id: 'stunned', dur: 1, ch: .4 }] },
  dirty_trick: { n: 'Dirty Trick', cost: { sta: 8 }, cd: 3, unlock: 8, d: 'Sand in the eyes: Weakened for 2 rounds and Exposed for 1.', fx: [{ t: 'status', id: 'weakened', dur: 2 }, { t: 'status', id: 'exposed', dur: 1 }] },
  shadow_execution: { n: 'Shadow Execution', finisher: 1, unlock: 3, d: 'A guaranteed critical hit. Double damage below 35% health.', fx: [{ t: 'dmg', m: 1.9, crit: 'always', execute: { below: .35, mult: 2 } }] },
  /* Warden */
  thorn_lash: { n: 'Thorn Lash', cost: { mp: 8 }, cd: 0, unlock: 1, d: 'Poisoned thorns. 60% chance to Poison, which also halves enemy healing.', fx: [{ t: 'dmg', m: 1.7, src: 'spell', el: 'nature' }, { t: 'status', id: 'poison', dur: 3, ch: .6, pow: .3 }] },
  mending: { n: 'Mending', cost: { mp: 14 }, cd: 2, unlock: 1, d: 'Heals you based on your spell power.', fx: [{ t: 'heal', m: 1.5 }] },
  entangle: { n: 'Entangle', cost: { mp: 10 }, cd: 3, unlock: 3, interrupt: 1, d: 'Roots that interrupt the enemy and weaken it for 2 rounds.', fx: [{ t: 'dmg', m: .8, src: 'spell', el: 'nature' }, { t: 'status', id: 'weakened', dur: 2 }] },
  barkskin: { n: 'Barkskin', cost: { mp: 12 }, cd: 4, unlock: 5, d: 'Fortified for 2 rounds plus a small shield.', fx: [{ t: 'status', id: 'fortified', dur: 2, on: 'self' }, { t: 'shield', m: .8 }] },
  rejuvenation: { n: 'Rejuvenation', cost: { mp: 12 }, cd: 4, unlock: 8, d: 'Regeneration for 4 rounds and removes your ailments.', fx: [{ t: 'cleanse', on: 'self' }, { t: 'status', id: 'regeneration', dur: 4, on: 'self' }] },
  natures_renewal: { n: 'Nature’s Renewal', finisher: 1, unlock: 3, d: 'Heals 40% of your health, cleanses you, grants Regeneration and strikes with nature.', fx: [{ t: 'cleanse', on: 'self' }, { t: 'heal', pct: .4 }, { t: 'status', id: 'regeneration', dur: 3, on: 'self' }, { t: 'dmg', m: 1.3, src: 'spell', el: 'nature' }] }
};
