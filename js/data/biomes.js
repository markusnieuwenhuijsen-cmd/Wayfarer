/* Biomes: the real world is read as one of these realms, per region of ~275 m.
   map: how OpenStreetMap shapes count towards the biome (score per m² of shape, or per m of line).
   chance: weight when a region has no clear landscape, so every player meets every biome.
   spawns: creature weights. gather / loot: [material, chance, min, max]. boss: dungeon boss. */
var WF = globalThis.WF = globalThis.WF || {};
WF.BIOMES = {
  marches: {
    n: 'The Green Marches', short: 'Green Marches', color: '#c9a64a', tint: 'rgba(214,176,80,.22)',
    d: 'Rolling fields, farmsteads and villages. Bandits and goblins prey on travellers.',
    map: { field: 1, pitch: .5 }, chance: 50, eliteMult: 1,
    spawns: { goblin_scout: 3, goblin_raider: 2, bandit: 3, wolf: 2, boar: 2, orc: 1.2, bear: .4, cultist: .3, direwolf: .3, stone_guardian: .3 },
    gather: [['herb', 1, 1, 3], ['bloodroot', .15, 1, 1]], loot: [['herb', .25, 1, 1], ['scrap', .2, 1, 1]],
    boss: 'bandit_warlord', places: 'More traders and villages.'
  },
  elderwoods: {
    n: 'The Elderwoods', short: 'Elderwoods', color: '#5f8a45', tint: 'rgba(70,120,60,.26)',
    d: 'Old forests and overgrown parks. Spiders, bears and forest wraiths lurk among the roots.',
    map: { forest: 1, park: .45, heath: .6 }, chance: 22, eliteMult: 1.1,
    spawns: { spider: 3, wolf: 2.5, thornling: 2.5, elder_stag: .6, bear: 2, boar: 1, forest_wraith: 2, direwolf: .8, goblin_scout: .6 },
    gather: [['herb', 1, 1, 3], ['moonleaf', .35, 1, 1], ['mushroom', .45, 1, 2]], loot: [['mushroom', .2, 1, 1], ['pelt', .2, 1, 1]],
    boss: 'elder_treant', places: 'Forests give mushrooms and moonleaf.'
  },
  marshes: {
    n: 'The Hollow Marshes', short: 'Hollow Marshes', color: '#4f7f86', tint: 'rgba(60,110,120,.26)',
    d: 'Water, reeds and mist. Restless spirits drift over the pools; trolls hide under bridges.',
    map: { water: 1.3, marsh: 1.5, river: 30, stream: 8 }, chance: 16, eliteMult: 1.15,
    spawns: { bog_toad: 3, bog_hag: .7, spirit: 2, frost_elemental: 2, spider: 1.5, cave_troll: .9, wolf: 1, goblin_raider: 1, forest_wraith: 1, skeleton: .6 },
    gather: [['herb', .7, 1, 2], ['bloodroot', .45, 1, 2], ['moonleaf', .25, 1, 1]], loot: [['bloodroot', .2, 1, 1], ['shard', .12, 1, 1]],
    boss: 'swamp_hydra', places: 'Lakes give bloodroot.'
  },
  ashen: {
    n: 'The Ashen Lands', short: 'Ashen Lands', color: '#7a6f66', tint: 'rgba(70,60,56,.2)',
    d: 'Cursed ground: rail yards, foundries and old graveyards. Here the undead walk even by day.',
    map: { ash: 1, grave: .9, rail: 20 }, chance: 12, eliteMult: 1.5, undeadByDay: 1,
    spawns: { skeleton: 3, ash_hound: 2.5, cultist: 2.5, ember_elemental: 2, spirit: 1.2, orc: 1, grave_guardian: .8, hollow_knight: .5, bandit: .6 },
    gather: [['coal', .7, 1, 2], ['herb', .4, 1, 1]], loot: [['coal', .25, 1, 1], ['bonedust', .25, 1, 1]],
    boss: 'ancient_drake', places: 'Ruins hold more treasure. Undead by day.'
  }
};
WF.BIOMES.peaks = {
  n: 'The Iron Peaks', short: 'Iron Peaks', color: '#8a93a3', tint: 'rgba(120,132,155,.24)',
  d: 'Stone heights: quarries, bare rock and the stone hearts of towns. Golems, trolls and orc warbands hold the passes.',
  map: { stone: 1.25 }, chance: 12, eliteMult: 1.3,
  spawns: { rust_golem: 2.5, crag_harpy: 2, crag_bat: 2.5, orc: 2, goblin_raider: 2, cave_troll: .9, stone_guardian: .8, bandit: .6, wolf: .6 },
  gather: [['ore', .7, 1, 2], ['scrap', .4, 1, 1]], loot: [['ore', .25, 1, 1], ['scrap', .2, 1, 1]],
  boss: 'mountain_giant', places: 'More mines and watchtowers. Ore for the smiths.'
};
WF.BIOME_ORDER = ['marches', 'elderwoods', 'marshes', 'ashen', 'peaks'];
