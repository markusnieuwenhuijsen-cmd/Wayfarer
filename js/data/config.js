/* Tunable numbers. Change balance here, not in engine code. */
var WF = globalThis.WF = globalThis.WF || {};
WF.CONFIG = {
  maxLevel: 30,
  attrPointsPerLevel: 3,
  /* every hero starts the same; you shape your own class with points */
  hero: { attrs: { str: 6, dex: 6, int: 6, vit: 8 }, growth: { str: .8, dex: .8, int: .8, vit: .8 }, def: 2, mres: 2, startPoints: 6, startSkills: 1, skillsPerLevel: 1, retrainGold: 25 },
  xpToNext: l => Math.round(60 * Math.pow(l, 1.55)),

  world: {
    fightRange: 45,          // metres to start a fight
    placeRange: 60,          // metres to use a place
    spawnCellLat: .0015, spawnCellLon: .0024, spawnRadiusCells: 2,
    spawnWindowMin: 10,      // creatures reshuffle every N minutes
    spawnDensity: [.45, .85],// <a: 0 creatures, <b: 1, else 2 per cell
    eliteMinLevel: 6, eliteChance: .08,
    /* creature levels around yours: from 4 below to 2 above */
    levelSpread: [[-4, 8], [-3, 13], [-2, 18], [-1, 20], [0, 20], [1, 13], [2, 8]],
    placeQueryRadius: 700, placeReloadAfter: 350
  },
  gps: {
    maxAccuracy: 60,         // ignore distance from fixes worse than this
    minStep: 4,              // ignore jitter below this
    maxSpeed: 8,             // m/s; faster than this earns no distance (bike, car)
    teleport: 250,           // a jump bigger than this is not walked distance
    maxPerMinute: 400        // distance credit cap per minute
  },
  explore: {
    xpPer100m: l => 3 + l,   // exploration XP
    discoverXp: l => 15 + 5 * l, // first visit of a place
    hpPer10m: .01, mpPer20m: .01
  },
  combat: {
    momentumMax: 5, finisherCost: 3,
    regenStamina: .06, regenMana: .04,     // per round, share of max
    basicStaminaGain: .05,
    recover: { stamina: .35, mana: .25 },
    block: { phys: .6, spell: .25 },       // damage blocked
    dodgeBase: 45, dodgeHeavy: 20, dodgeQuick: -15, dodgeSpell: -10, dodgeMin: 15, dodgeMax: 90,
    hitBase: 90, hitMin: 35, hitMax: 99,
    guardReduction: .6, guardReductionSpell: .3, prepareExposed: 1.25,
    stance: {
      aggressive: { dealt: 1.25, taken: 1.2 },
      balanced: { dealt: 1, taken: 1 },
      defensive: { dealt: .75, taken: .8, momentumBonus: 1 }
    },
    momentum: { blockHeavy: 2, blockQuick: 1, dodgeHeavy: 2, dodgeOther: 1, interrupt: 2, weakness: 1, breakGuard: 1, recoverVsGuard: 1 },
    weakMult: 1.5, resistMult: .5,
    defK: 50, defPerLevel: 10, maxMitigation: .75,
    fleeBase: .7, fleeElite: .4,
    resolveTurns: 2, bossCcMult: .5,
    variance: .1
  },
  tiers: {
    normal: { hp: 1, dmg: .88, xp: 1, gold: 1, hide: 0, label: '' },
    elite: { hp: 3, dmg: 1.15, xp: 3, gold: 3, hide: .2, label: 'Elite' },
    boss: { hp: 4.4, dmg: 1, xp: 10, gold: 8, hide: .25, label: 'Boss' }
  },
  monsterGrowth: { hp: .32, atk: .25, def: .22, mres: .22, acc: .6, eva: .4 },
  monsterXp: l => Math.round(12 * Math.pow(l, 1.25)),
  monsterGold: l => 3 + 2 * l,

  loot: {
    itemChance: { normal: .3, elite: .9, boss: 1 },
    itemCount: { normal: 1, elite: 1, boss: 2 },
    /* rarity weights by level band; elites/bosses shift towards better tiers */
    bands: [
      { max: 5, w: { common: 85, uncommon: 15, rare: 0, epic: 0 } },
      { max: 10, w: { common: 60, uncommon: 35, rare: 5, epic: 0 } },
      { max: 20, w: { common: 38, uncommon: 40, rare: 20, epic: 2 } },
      { max: 30, w: { common: 22, uncommon: 40, rare: 30, epic: 8 } }
    ],
    tierShift: { normal: 0, elite: 1, boss: 2 },  // each step moves weight up one rarity
    epicFloorBoss: .12,                            // extra epic chance on bosses from level 11
    bagSize: 40
  },
  fog: {
    radius: 90, ruralRadius: 140, ruralRoads: 80,   // metres revealed around each walked spot; wider in the countryside
    maxCells: 60000,
    milestones: [
      { n: 50, gold: 25, potions: 1, xp: l => 20 + 6 * l }, { n: 150, gold: 50, potions: 1, xp: l => 40 + 10 * l },
      { n: 400, gold: 100, potions: 2, xp: l => 80 + 15 * l }, { n: 1000, gold: 200, potions: 2, xp: l => 150 + 25 * l },
      { n: 2500, gold: 400, potions: 3, xp: l => 300 + 40 * l }, { n: 6000, gold: 800, potions: 4, xp: l => 600 + 60 * l }
    ]
  },
  rest: { shrineBuffTurns: 0 }
};
