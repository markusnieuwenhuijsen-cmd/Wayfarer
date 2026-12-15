/* Equipment, consumables and materials. Add content by adding entries. */
var WF = globalThis.WF = globalThis.WF || {};

WF.SLOTS = [
  { id: 'head', n: 'Head', accepts: 'head' }, { id: 'chest', n: 'Chest', accepts: 'chest' },
  { id: 'legs', n: 'Legs', accepts: 'legs' }, { id: 'hands', n: 'Hands', accepts: 'hands' },
  { id: 'feet', n: 'Feet', accepts: 'feet' }, { id: 'back', n: 'Back', accepts: 'back' },
  { id: 'main', n: 'Main Hand', accepts: 'main' }, { id: 'off', n: 'Off Hand', accepts: 'off' },
  { id: 'amulet', n: 'Amulet', accepts: 'amulet' }, { id: 'ring1', n: 'Ring 1', accepts: 'ring' },
  { id: 'ring2', n: 'Ring 2', accepts: 'ring' }
];

WF.RARITY = {
  common: { n: 'Common', color: '#9d9d9d', mult: 1, affixes: 0, value: 6 },
  uncommon: { n: 'Uncommon', color: '#45b35f', mult: 1.12, affixes: 1, value: 14 },
  rare: { n: 'Rare', color: '#3f8fe0', mult: 1.25, affixes: 2, value: 32 },
  epic: { n: 'Epic', color: '#a463e0', mult: 1.4, affixes: 3, value: 80, passive: 1 }
};
WF.RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic'];
WF.ilvlMult = l => 1 + .14 * (l - 1);

/* Weapon types. dmg/spell are level-1 values. scale: attribute that adds to weapon power.
   crit/critDmg/acc: bonuses. follow: chance of a free follow-up strike (speed).
   pen: share of armour ignored. breaker: basic attacks break a Defensive Stance. */
WF.WEAPONS = {
  sword1: { n: 'One-Handed Sword', noun: 'Longsword', mat: 'metal', hands: 1, dmg: 8, scale: 'str', el: 'slash', crit: 3, acc: 3, follow: .1, icon: 'sword' },
  sword2: { n: 'Two-Handed Sword', noun: 'Greatsword', mat: 'metal', hands: 2, dmg: 14, scale: 'str', el: 'slash', crit: 4, follow: .05, icon: 'greatsword' },
  axe: { n: 'Axe', noun: 'Axe', mat: 'metal', hands: 1, dmg: 9, scale: 'str', el: 'slash', crit: 5, bleed: .15, icon: 'axe' },
  greataxe: { n: 'Great Axe', noun: 'Great Axe', mat: 'metal', hands: 2, dmg: 15, scale: 'str', el: 'slash', crit: 6, acc: -3, bleed: .25, icon: 'greataxe' },
  mace: { n: 'Mace', noun: 'Mace', mat: 'metal', hands: 1, dmg: 8, scale: 'str', el: 'blunt', pen: .15, acc: 2, icon: 'mace' },
  warhammer: { n: 'Warhammer', noun: 'Warhammer', mat: 'metal', hands: 2, dmg: 15, scale: 'str', el: 'blunt', pen: .35, acc: -4, breaker: 1, icon: 'hammer' },
  dagger: { n: 'Dagger', noun: 'Dagger', mat: 'metal', hands: 1, offOk: 1, dmg: 6, scale: 'dex', el: 'pierce', crit: 10, critDmg: 20, acc: 6, follow: .3, icon: 'dagger' },
  bow: { n: 'Bow', noun: 'Bow', mat: 'wood', hands: 2, dmg: 11, scale: 'dex', el: 'pierce', crit: 6, acc: 6, icon: 'bow' },
  crossbow: { n: 'Crossbow', noun: 'Crossbow', mat: 'wood', hands: 2, dmg: 13, scale: 'dex', el: 'pierce', pen: .25, crit: 3, acc: 3, icon: 'crossbow' },
  staff: { n: 'Staff', noun: 'Staff', mat: 'wood', hands: 2, dmg: 5, scale: 'str', el: 'blunt', spell: 10, mp: 15, icon: 'staff' },
  wand: { n: 'Wand', noun: 'Wand', mat: 'wood', hands: 1, dmg: 3, scale: 'int', el: 'arcane', spell: 7, crit: 3, icon: 'wand' },
  totem: { n: 'Totem', noun: 'Totem', mat: 'wood', hands: 1, dmg: 4, scale: 'int', el: 'nature', spell: 8, mp: 10, icon: 'wand' },
  shield: { n: 'Shield', noun: 'Shield', mat: 'shield', off: 1, def: 6, block: .15, icon: 'shield' }
};

/* Armour: weight sets the stat profile, slot sets the share. */
WF.ARMOUR = {
  weights: {
    cloth: { n: 'Cloth', def: 2, mres: 4, mp: 4, nouns: { head: 'Hood', chest: 'Robes', legs: 'Leggings', hands: 'Gloves', feet: 'Slippers' }, mat: 'cloth' },
    leather: { n: 'Leather', def: 4, mres: 2, eva: 1.5, nouns: { head: 'Cap', chest: 'Jerkin', legs: 'Trousers', hands: 'Bracers', feet: 'Boots' }, mat: 'leather' },
    plate: { n: 'Plate', def: 8, mres: 1, eva: -1.5, nouns: { head: 'Helm', chest: 'Breastplate', legs: 'Greaves', hands: 'Gauntlets', feet: 'Sabatons' }, mat: 'metal' }
  },
  share: { chest: 1, legs: .7, head: .5, hands: .35, feet: .35 },
  icons: { head: 'helm', chest: 'chest', legs: 'legs', hands: 'glove', feet: 'boot' }
};
/* Cloaks and jewellery: anyone can wear them. */
WF.TRINKETS = {
  back: { n: 'Cloak', noun: 'Cloak', icon: 'cloak', base: { def: 1.5, eva: 1 }, mat: 'cloth' },
  amulet: { n: 'Amulet', noun: 'Amulet', icon: 'amulet', base: { mres: 2 }, mat: 'jewel' },
  ring: { n: 'Ring', noun: 'Ring', icon: 'ring', base: {}, mat: 'jewel' }
};

/* Material words by item level, for generated names. */
WF.MATERIALS = {
  metal: ['Iron', 'Steel', 'Darksteel', 'Starsteel'],
  wood: ['Oak', 'Ash', 'Ironbark', 'Elderwood'],
  cloth: ['Linen', 'Wool', 'Moonweave', 'Starweave'],
  leather: ['Hide', 'Leather', 'Boarhide', 'Drakehide'],
  shield: ['Wooden', 'Iron', 'Steel', 'Runed'],
  jewel: ['Copper', 'Silver', 'Gold', 'Moonstone']
};

/* Bonus attributes. v = level-1 range, grows with item level. */
WF.AFFIXES = [
  { stat: 'str', v: [2, 4], sfx: 'of the Bear' }, { stat: 'dex', v: [2, 4], sfx: 'of the Fox' },
  { stat: 'int', v: [2, 4], sfx: 'of the Owl' }, { stat: 'vit', v: [2, 4], sfx: 'of the Oak' },
  { stat: 'hp', v: [8, 16], sfx: 'of Vigour' }, { stat: 'sta', v: [5, 10], sfx: 'of Endurance' },
  { stat: 'mp', v: [6, 12], sfx: 'of the Wellspring' }, { stat: 'def', v: [2, 4], sfx: 'of Warding' },
  { stat: 'mres', v: [2, 4], sfx: 'of the Veil' }, { stat: 'crit', v: [1, 3], flat: 1, sfx: 'of Precision' },
  { stat: 'critDmg', v: [5, 12], flat: 1, sfx: 'of Ruin' }, { stat: 'acc', v: [2, 4], sfx: 'of the Hawk' },
  { stat: 'eva', v: [2, 4], sfx: 'of Shadows' }
];

/* Unique passives. Engine hooks: start, block, hit, crit, heal, dmgVs. */
WF.PASSIVES = {
  oath: { n: 'Oath of the Bulwark', d: 'Every successful block restores 6% of your max health.' },
  dawn: { n: 'Dawnbreak', d: 'Deals 40% more damage to the undead, and your first attack in each battle is a critical hit.' },
  elderheart: { n: 'Living Heart', d: 'Start each battle with 3 rounds of Regeneration. Healing you receive is 20% stronger.' },
  venomcrit: { n: 'Weaver’s Venom', d: 'Critical hits poison the target for 3 rounds.' },
  thunder: { n: 'Thunderclap', d: 'Hits have a 15% chance to stun.' },
  hollowcrown: { n: 'Hollow Majesty', d: 'Start each battle with 1 Momentum.' },
  lifesteal: { n: 'Bloodthirst', d: 'Heal for 6% of the damage you deal.', random: 1 },
  thorns: { n: 'Thorned', d: 'Reflect 15% of physical damage you take back at the attacker.', random: 1 },
  vigil: { n: 'Vigilance', d: 'Start each battle with a shield worth 10% of your max health.', random: 1 },
  momentum: { n: 'Battle Rhythm', d: 'Every critical hit grants 1 Momentum (once per round).', random: 1 }
};

/* Named items. stats added on top of the base; scale with item level. minL = earliest drop level. */
WF.NAMED = [
  { id: 'iron_longsword', n: 'Iron Longsword', r: 'common', base: 'sword1', minL: 1 },
  { id: 'oak_staff', n: 'Oak Staff', r: 'common', base: 'staff', minL: 1 },
  /* starter and calling-quest weapons (never dropped as loot) */
  { id: 'rusty_sword', n: 'Rusty Sword', r: 'common', base: 'sword1', minL: 1, mult: .75, noDrop: 1 },
  { id: 'apprentice_staff', n: 'Apprentice’s Staff', r: 'uncommon', base: 'staff', minL: 1, aff: [['int', 3]], noDrop: 1 },
  { id: 'outlaw_bow', n: 'Outlaw’s Shortbow', r: 'uncommon', base: 'bow', minL: 1, aff: [['dex', 3]], noDrop: 1 },
  { id: 'cutthroat_knife', n: 'Cutthroat’s Knife', r: 'uncommon', base: 'dagger', minL: 1, aff: [['crit', 2]], noDrop: 1 },
  { id: 'oak_totem', n: 'Oak Totem', r: 'uncommon', base: 'totem', minL: 1, aff: [['vit', 3]], noDrop: 1 },
  { id: 'leather_boots', n: 'Leather Boots', r: 'common', base: 'leather:feet', minL: 1 },
  { id: 'wooden_shield', n: 'Wooden Shield', r: 'common', base: 'shield', minL: 1 },
  { id: 'ironbark_bow', n: 'Ironbark Bow', r: 'uncommon', base: 'bow', minL: 4, aff: [['dex', 3]] },
  { id: 'reinforced_chainmail', n: 'Reinforced Chainmail', r: 'uncommon', base: 'plate:chest', minL: 4, aff: [['vit', 3]] },
  { id: 'hunters_dagger', n: 'Hunter’s Dagger', r: 'uncommon', base: 'dagger', minL: 4, aff: [['crit', 2]] },
  { id: 'silverwood_staff', n: 'Silverwood Staff', r: 'uncommon', base: 'staff', minL: 4, aff: [['int', 3]] },
  { id: 'frostveil_blade', n: 'Frostveil Blade', r: 'rare', base: 'sword1', minL: 9, el: 'frost', aff: [['int', 3], ['crit', 2]] },
  { id: 'ashwood_longbow', n: 'Ashwood Longbow', r: 'rare', base: 'bow', minL: 9, aff: [['dex', 4], ['critDmg', 10]] },
  { id: 'stoneguard_shield', n: 'Stoneguard Shield', r: 'rare', base: 'shield', minL: 9, aff: [['def', 4], ['vit', 3]] },
  { id: 'emberweave_robes', n: 'Emberweave Robes', r: 'rare', base: 'cloth:chest', minL: 9, aff: [['int', 4], ['mres', 4]] },
  { id: 'oathkeepers_bulwark', n: 'Oathkeeper’s Bulwark', r: 'epic', base: 'shield', minL: 18, passive: 'oath', aff: [['def', 5], ['vit', 4], ['hp', 16]] },
  { id: 'dawnsever', n: 'Dawnsever', r: 'epic', base: 'sword2', minL: 18, passive: 'dawn', el: 'holy', aff: [['str', 5], ['crit', 3], ['critDmg', 12]] },
  { id: 'heart_elderwood', n: 'Heart of the Elderwood', r: 'epic', base: 'amulet', minL: 18, passive: 'elderheart', aff: [['vit', 5], ['int', 4], ['mres', 4]] },
  { id: 'nightweavers_fang', n: 'Nightweaver’s Fang', r: 'epic', base: 'dagger', minL: 18, passive: 'venomcrit', aff: [['dex', 5], ['crit', 3], ['eva', 4]] },
  { id: 'stormforged_warhammer', n: 'Stormforged Warhammer', r: 'epic', base: 'warhammer', minL: 18, passive: 'thunder', el: 'storm', aff: [['str', 5], ['vit', 4], ['acc', 4]] },
  { id: 'crown_hollow_king', n: 'Crown of the Hollow King', r: 'epic', base: 'crown', minL: 18, passive: 'hollowcrown', aff: [['vit', 4], ['mres', 5], ['int', 3]] }
];
/* A crown is a head piece any class can wear. */
WF.SPECIAL_BASES = { crown: { slot: 'head', icon: 'crown', base: { def: 3, mres: 3 }, anyone: 1 } };

WF.CONSUMABLES = {
  potion: { n: 'Healing Draught', d: 'Restores 35% of your max health.', icon: 'potion', color: '#b3261e', use: { heal: .35 }, value: 12 },
  tonic: { n: 'Mana Tonic', d: 'Restores 40% of your max mana.', icon: 'potion', color: '#3c6fc0', use: { mana: .4 }, value: 14 },
  draught: { n: 'Stamina Draught', d: 'Restores 50% of your max stamina.', icon: 'potion', color: '#c99a2e', use: { stamina: .5 }, value: 12 },
  antidote: { n: 'Antidote', d: 'Removes Bleeding, Poison and Burning.', icon: 'potion', color: '#6aa84f', use: { cleanse: ['bleeding', 'poison', 'burning'] }, value: 10 },
  holy: { n: 'Blessed Water', d: 'Thrown in battle: holy damage, 50% extra against the undead.', icon: 'flask', color: '#e6d48a', use: { thrown: 'holy' }, battleOnly: 1, value: 18 },
  greater: { n: 'Greater Draught', d: 'Restores 60% of your max health.', icon: 'potion', color: '#d0433a', use: { heal: .6 }, value: 26 },
  bloodtonic: { n: 'Bloodroot Tonic', d: 'Restores 50% stamina and 30% mana.', icon: 'potion', color: '#8a1f3a', use: { stamina: .5, mana: .3 }, value: 20 },
  firebomb: { n: 'Coal Firebomb', d: 'Thrown in battle: fire damage that may set the foe Burning.', icon: 'flask', color: '#e0782f', use: { thrown: 'fire', burn: .6 }, battleOnly: 1, value: 20 }
};
WF.MATS = {
  herb: { n: 'Wild Herbs', d: 'Common healing plants.', value: 3 },
  moonleaf: { n: 'Moonleaf', d: 'A silver leaf that cleanses the blood.', value: 8 },
  pelt: { n: 'Beast Pelt', d: 'Thick fur from a wild beast.', value: 5 },
  scrap: { n: 'Iron Scrap', d: 'Bits of broken armour and blades.', value: 5 },
  bonedust: { n: 'Bone Dust', d: 'Grave dust that still feels cold.', value: 6 },
  shard: { n: 'Arcane Shard', d: 'A splinter of raw magic.', value: 8 },
  trophy: { n: 'Monster Trophy', d: 'A prize from a mighty creature.', value: 30 },
  mushroom: { n: 'Healing Mushrooms', d: 'Pale caps from the Elderwoods.', value: 6 },
  bloodroot: { n: 'Bloodroot', d: 'A red root from the Hollow Marshes. Warms the blood.', value: 7 },
  coal: { n: 'Coal', d: 'Black lumps from the Ashen Lands.', value: 5 },
  ore: { n: 'Iron Ore', d: 'Heavy rock streaked with iron, from mines and the Iron Peaks.', value: 7 },
  gem: { n: 'Rough Gem', d: 'An uncut stone that glints in the dark. Traders pay well.', value: 28 }
};
WF.RECIPES = [
  { out: 'potion', need: { herb: 2 } },
  { out: 'tonic', need: { herb: 1, shard: 1 } },
  { out: 'draught', need: { herb: 1, pelt: 1 } },
  { out: 'antidote', need: { herb: 1, moonleaf: 1 } },
  { out: 'holy', need: { herb: 1, bonedust: 1 } },
  { out: 'greater', need: { mushroom: 2, herb: 1 } },
  { out: 'bloodtonic', need: { bloodroot: 1, herb: 1 } },
  { out: 'firebomb', need: { coal: 2, scrap: 1 } }
];
WF.SHOP_STOCK = ['potion', 'tonic', 'draught', 'antidote', 'holy'];
