/* Monsters, families, loot and spawn tables.
   base = level-1 stats for the normal tier; growth and tier multipliers come from CONFIG.
   Moves: intent = heavy | quick | guard | cast | heal | prepare (then = move used next round).
   A move may have: m (damage x attack), src 'phys'|'spell', el, hits, fx [statuses on target],
   self [statuses on itself], heal (share of max hp), steal (gold), summon {dur, pow}, drain (mana). */
var WF = globalThis.WF = globalThis.WF || {};

WF.INTENTS = {
  heavy: { n: 'Heavy Attack', hint: 'Dodge it or block it.', icon: 'heavy', color: '#d0452b' },
  quick: { n: 'Quick Attack', hint: 'Strikes first. Block it.', icon: 'quick', color: '#e0912f' },
  guard: { n: 'Defensive Stance', hint: 'Break it, or recover and set up.', icon: 'guard', color: '#8fa3b5' },
  cast: { n: 'Spell Casting', hint: 'Interrupt it. Blocking barely helps.', icon: 'cast', color: '#8b6fd6' },
  heal: { n: 'Healing', hint: 'Interrupt it, or poison it first.', icon: 'heal', color: '#5fbf6a' },
  prepare: { n: 'Preparing Special', hint: 'It is exposed: strike hard or interrupt.', icon: 'prepare', color: '#e3c14a' },
  hidden: { n: 'Unclear', hint: 'You cannot read its intent. Stay careful.', icon: 'hidden', color: '#9b9b9b' },
  stunned: { n: 'Incapacitated', hint: 'It cannot act this round.', icon: 'stun', color: '#e3c14a' }
};

WF.FAMILIES = {
  beast: { n: 'Beast', weak: ['fire'], resist: [], immune: [], loot: [['pelt', .7, 1, 2]] },
  humanoid: { n: 'Humanoid', weak: [], resist: [], immune: [], gold: 1.5, loot: [['scrap', .6, 1, 2], ['herb', .3, 1, 2]] },
  undead: { n: 'Undead', weak: ['blunt', 'holy', 'fire'], resist: ['frost', 'shadow'], immune: ['bleeding', 'poison'], loot: [['bonedust', .7, 1, 2]] },
  magical: { n: 'Magical', weak: [], resist: [], immune: [], loot: [['shard', .7, 1, 2]] },
  large: { n: 'Large Monster', weak: ['fire'], resist: [], immune: [], gold: 2, loot: [['trophy', 1, 1, 1], ['pelt', .5, 1, 3]] }
};

WF.MONSTERS = {
  /* Beasts: fast, bleeding, charging */
  wolf: { n: 'Wild Wolf', fam: 'beast', art: 'wolf', minL: 1, base: { hp: 70, atk: 12, def: 3, mres: 2, acc: 10, eva: 10 },
    d: 'Hunts in packs. Quick bites that make you bleed.',
    moves: [{ id: 'bite', n: 'Bite', intent: 'quick', w: 4, m: .85, fx: [['bleeding', 2, .35]] }, { id: 'lunge', n: 'Lunge', intent: 'heavy', w: 2, m: 1.4 }, { id: 'circle', n: 'Circles warily', intent: 'guard', w: 1 }] },
  direwolf: { n: 'Dire Wolf', fam: 'beast', art: 'wolf', tint: '#3a3a40', tiers: ['elite'], minL: 6, base: { hp: 85, atk: 15, def: 4, mres: 3, acc: 12, eva: 12 },
    d: 'A wolf the size of a horse. Watch for its pounce.',
    moves: [{ id: 'savage', n: 'Savage Bite', intent: 'quick', w: 4, m: .9, fx: [['bleeding', 3, .5]] }, { id: 'crouch', n: 'Crouches low', intent: 'prepare', w: 2, then: 'pounce' }, { id: 'pounce', n: 'Pounce', intent: 'heavy', w: 0, m: 2.2, fx: [['bleeding', 2, 1]] }, { id: 'lick', n: 'Licks its wounds', intent: 'heal', w: 1, heal: .12 }] },
  spider: { n: 'Forest Spider', fam: 'beast', art: 'spider', minL: 1, base: { hp: 60, atk: 11, def: 2, mres: 2, acc: 10, eva: 14 },
    d: 'Venomous fangs and sticky webs.',
    moves: [{ id: 'fangs', n: 'Venom Fangs', intent: 'quick', w: 3, m: .8, fx: [['poison', 3, .6]] }, { id: 'web', n: 'Spits Web', intent: 'cast', w: 2, m: .4, src: 'spell', el: 'nature', fx: [['weakened', 2, 1]] }, { id: 'leap', n: 'Leaps', intent: 'heavy', w: 1, m: 1.3 }] },
  bear: { n: 'Black Bear', fam: 'beast', art: 'bear', minL: 3, base: { hp: 100, atk: 15, def: 5, mres: 3, acc: 8, eva: 4 },
    d: 'Slow but crushing. Rears up before it mauls.',
    moves: [{ id: 'maul', n: 'Maul', intent: 'heavy', w: 3, m: 1.5 }, { id: 'swipe', n: 'Swipe', intent: 'quick', w: 2, m: .8 }, { id: 'rear', n: 'Rears up', intent: 'guard', w: 1 }] },
  boar: { n: 'Great Boar', fam: 'beast', art: 'boar', minL: 2, base: { hp: 85, atk: 14, def: 6, mres: 2, acc: 9, eva: 5 },
    d: 'Paws the ground before a stunning charge.',
    moves: [{ id: 'gore', n: 'Gore', intent: 'quick', w: 2, m: .9 }, { id: 'paw', n: 'Paws the ground', intent: 'prepare', w: 2, then: 'charge' }, { id: 'charge', n: 'Charge', intent: 'heavy', w: 0, m: 2.1, fx: [['stunned', 1, .4]] }, { id: 'brace', n: 'Braces', intent: 'guard', w: 1 }] },
  /* Humanoids: tricks, guards, potions */
  goblin_scout: { n: 'Goblin Scout', fam: 'humanoid', art: 'goblin', minL: 1, base: { hp: 55, atk: 10, def: 2, mres: 2, acc: 12, eva: 20 },
    d: 'Hard to hit. Throws sand and steals.',
    moves: [{ id: 'stab', n: 'Stab', intent: 'quick', w: 3, m: .85 }, { id: 'sand', n: 'Throws sand', intent: 'quick', w: 2, m: .3, fx: [['weakened', 2, 1]] }, { id: 'pilfer', n: 'Pilfers', intent: 'quick', w: 1, m: .6, steal: 1 }, { id: 'duck', n: 'Ducks behind cover', intent: 'guard', w: 1 }] },
  goblin_raider: { n: 'Goblin Raider', fam: 'humanoid', art: 'goblin', tint: '#5b6b2e', minL: 3, base: { hp: 70, atk: 12, def: 4, mres: 2, acc: 12, eva: 16 },
    d: 'Rusty blades and firepots.',
    moves: [{ id: 'hack', n: 'Hack', intent: 'quick', w: 3, m: .9, fx: [['bleeding', 2, .25]] }, { id: 'smash', n: 'Smash', intent: 'heavy', w: 2, m: 1.4 }, { id: 'firepot', n: 'Lights a firepot', intent: 'cast', w: 1, m: .8, src: 'spell', el: 'fire', fx: [['burning', 2, .6]] }, { id: 'duck', n: 'Ducks behind cover', intent: 'guard', w: 1 }] },
  orc: { n: 'Orc Warrior', fam: 'humanoid', art: 'orc', minL: 5, base: { hp: 105, atk: 16, def: 7, mres: 3, acc: 10, eva: 4 },
    d: 'Hides behind a shield, then cleaves.',
    moves: [{ id: 'cleave', n: 'Cleave', intent: 'heavy', w: 3, m: 1.5, fx: [['bleeding', 2, .3]] }, { id: 'shield', n: 'Raises its shield', intent: 'guard', w: 2 }, { id: 'bash', n: 'Shield Bash', intent: 'quick', w: 1, m: .7, fx: [['stunned', 1, .2]] }] },
  bandit: { n: 'Bandit', fam: 'humanoid', art: 'bandit', minL: 2, base: { hp: 80, atk: 13, def: 4, mres: 3, acc: 12, eva: 10 },
    d: 'A cutthroat with a crippling cut and a spare potion.',
    moves: [{ id: 'slash', n: 'Slash', intent: 'quick', w: 3, m: .9 }, { id: 'cripple', n: 'Crippling Cut', intent: 'heavy', w: 2, m: 1.3, fx: [['bleeding', 3, .5]] }, { id: 'parry', n: 'Parries', intent: 'guard', w: 1 }, { id: 'quaff', n: 'Drinks a potion', intent: 'heal', w: 1, heal: .18 }] },
  cultist: { n: 'Dark Cultist', fam: 'humanoid', art: 'cultist', minL: 4, base: { hp: 65, atk: 14, def: 2, mres: 8, acc: 12, eva: 8 }, weak: ['holy'],
    d: 'Casts shadow bolts and summons shades. Interrupt it.',
    moves: [{ id: 'bolt', n: 'Shadow Bolt', intent: 'cast', w: 3, m: 1.2, src: 'spell', el: 'shadow' }, { id: 'curse', n: 'Curse', intent: 'cast', w: 2, m: .5, src: 'spell', el: 'shadow', fx: [['weakened', 2, 1], ['exposed', 1, 1]] }, { id: 'summon', n: 'Summons a shade', intent: 'cast', w: 1, summon: { dur: 3, pow: .45 } }, { id: 'mend', n: 'Dark Mending', intent: 'heal', w: 1, heal: .15 }] },
  /* Undead: immune to bleed and poison, weak to blunt, holy and fire */
  skeleton: { n: 'Skeleton Warrior', fam: 'undead', art: 'skeleton', minL: 1, night: 1, base: { hp: 70, atk: 13, def: 6, mres: 3, acc: 10, eva: 6 }, resist: ['pierce'],
    d: 'Arrows slip through its ribs. Bring a hammer.',
    moves: [{ id: 'slash', n: 'Rusty Slash', intent: 'quick', w: 3, m: .9 }, { id: 'over', n: 'Overhead Strike', intent: 'heavy', w: 2, m: 1.5 }, { id: 'guard', n: 'Bone Guard', intent: 'guard', w: 2 }] },
  spirit: { n: 'Restless Spirit', fam: 'undead', art: 'spirit', minL: 2, night: 1, base: { hp: 50, atk: 12, def: 0, mres: 6, acc: 12, eva: 22 }, resist: ['slash', 'pierce', 'blunt'], weak: ['arcane'],
    d: 'Weapons pass through it. Magic and holy water do not.',
    moves: [{ id: 'touch', n: 'Chilling Touch', intent: 'cast', w: 3, m: 1, src: 'spell', el: 'frost', drain: 6 }, { id: 'wail', n: 'Wails', intent: 'cast', w: 2, m: .6, src: 'spell', el: 'shadow', fx: [['weakened', 2, 1]] }, { id: 'fade', n: 'Fades', intent: 'guard', w: 1 }] },
  grave_guardian: { n: 'Grave Guardian', fam: 'undead', art: 'skeleton', tint: '#7d8a8a', tiers: ['elite'], minL: 6, night: 1, base: { hp: 100, atk: 16, def: 10, mres: 5, acc: 11, eva: 3 },
    d: 'A tomb warden in rusted plate. It curses those who wait.',
    moves: [{ id: 'crush', n: 'Crushing Blow', intent: 'heavy', w: 3, m: 1.6 }, { id: 'tomb', n: 'Tomb Shield', intent: 'guard', w: 2 }, { id: 'gather', n: 'Gathers grave-light', intent: 'prepare', w: 1, then: 'curse' }, { id: 'curse', n: 'Grave Curse', intent: 'cast', w: 0, m: 2, src: 'spell', el: 'shadow', fx: [['weakened', 2, 1]] }] },
  hollow_knight: { n: 'Hollow Knight', fam: 'undead', art: 'knight', tiers: ['elite'], minL: 10, night: 1, hide: .35, base: { hp: 110, atk: 18, def: 9, mres: 6, acc: 13, eva: 6 },
    d: 'An empty suit of armour that fights like a master. Hard to read.',
    moves: [{ id: 'flurry', n: 'Blade Flurry', intent: 'quick', w: 3, m: .6, hits: 2 }, { id: 'raise', n: 'Raises its blade', intent: 'prepare', w: 2, then: 'exec' }, { id: 'exec', n: 'Executioner’s Cut', intent: 'heavy', w: 0, m: 2.4 }, { id: 'aegis', n: 'Dark Aegis', intent: 'guard', w: 1 }, { id: 'drain', n: 'Soul Drain', intent: 'cast', w: 1, m: 1, src: 'spell', el: 'shadow', leech: .5 }] },
  /* Magical creatures */
  stone_guardian: { n: 'Stone Guardian', fam: 'magical', art: 'golem', tiers: ['elite'], minL: 6, base: { hp: 120, atk: 16, def: 18, mres: 4, acc: 9, eva: 0 }, weak: ['blunt', 'storm'], resist: ['slash', 'pierce', 'fire', 'frost'], immune: ['bleeding', 'poison'],
    d: 'Armour like a castle wall. Crack it with hammers or lightning.',
    moves: [{ id: 'slam', n: 'Slam', intent: 'heavy', w: 3, m: 1.5 }, { id: 'skin', n: 'Stone Skin', intent: 'guard', w: 2 }, { id: 'rumble', n: 'Rumbles', intent: 'prepare', w: 1, then: 'quake' }, { id: 'quake', n: 'Earthshatter', intent: 'heavy', w: 0, m: 2.2, fx: [['stunned', 1, .5]] }] },
  forest_wraith: { n: 'Forest Wraith', fam: 'magical', art: 'wraith', minL: 3, base: { hp: 65, atk: 13, def: 2, mres: 6, acc: 12, eva: 14 }, weak: ['fire'], resist: ['nature'], immune: ['poison'],
    d: 'Thorns and rot given shape. It feeds on the forest.',
    moves: [{ id: 'thorn', n: 'Thorn Curse', intent: 'cast', w: 3, m: 1, src: 'spell', el: 'nature', fx: [['poison', 3, .7]] }, { id: 'whip', n: 'Vine Whip', intent: 'quick', w: 2, m: .8 }, { id: 'sap', n: 'Drinks the sap', intent: 'heal', w: 1, heal: .15 }] },
  ember_elemental: { n: 'Ember Elemental', fam: 'magical', art: 'ember', minL: 4, base: { hp: 70, atk: 14, def: 4, mres: 8, acc: 11, eva: 8 }, weak: ['frost'], resist: ['fire'], immune: ['burning', 'bleeding', 'poison'],
    d: 'Living flame. Frost puts it in its place.',
    moves: [{ id: 'lash', n: 'Flame Lash', intent: 'quick', w: 3, m: .9, src: 'spell', el: 'fire', fx: [['burning', 2, .4]] }, { id: 'ball', n: 'Fireball', intent: 'cast', w: 2, m: 1.3, src: 'spell', el: 'fire', fx: [['burning', 2, .5]] }, { id: 'flare', n: 'Flares up', intent: 'prepare', w: 1, then: 'inferno' }, { id: 'inferno', n: 'Inferno', intent: 'cast', w: 0, m: 2, src: 'spell', el: 'fire', fx: [['burning', 3, 1]] }] },
  frost_elemental: { n: 'Frost Elemental', fam: 'magical', art: 'frost', minL: 4, base: { hp: 80, atk: 13, def: 6, mres: 8, acc: 11, eva: 6 }, weak: ['fire'], resist: ['frost'], immune: ['frozen', 'bleeding', 'poison'],
    d: 'Freezes the careless solid. Fire melts it.',
    moves: [{ id: 'shard', n: 'Ice Shard', intent: 'quick', w: 3, m: .9, src: 'spell', el: 'frost' }, { id: 'breath', n: 'Frost Breath', intent: 'cast', w: 2, m: 1.1, src: 'spell', el: 'frost', fx: [['frozen', 1, .3]] }, { id: 'armour', n: 'Ice Armour', intent: 'guard', w: 1 }] },
  /* Large monsters */
  cave_troll: { n: 'Cave Troll', fam: 'large', art: 'troll', tiers: ['elite'], minL: 6, base: { hp: 140, atk: 19, def: 7, mres: 3, acc: 8, eva: 0 },
    d: 'Slow, huge and it heals. Fire stops the healing.',
    moves: [{ id: 'club', n: 'Club Smash', intent: 'heavy', w: 4, m: 1.45 }, { id: 'regen', n: 'Regenerates', intent: 'heal', w: 2, heal: .12 }, { id: 'raise', n: 'Raises its foot', intent: 'prepare', w: 1, then: 'stomp' }, { id: 'stomp', n: 'Stomp', intent: 'heavy', w: 0, m: 2.1, fx: [['stunned', 1, .5]] }] },
  swamp_hydra: { n: 'Swamp Hydra', fam: 'large', art: 'hydra', tiers: ['boss'], minL: 5, base: { hp: 95, atk: 15, def: 6, mres: 5, acc: 11, eva: 4 }, immune: ['poison'],
    d: 'Many heads, all venomous. It regrows what you cut.',
    moves: [{ id: 'heads', n: 'Many Heads', intent: 'quick', w: 3, m: .42, hits: 3, fx: [['poison', 2, .15]] }, { id: 'regrow', n: 'Regrows a head', intent: 'heal', w: 2, heal: .06 }, { id: 'spray', n: 'Venom Spray', intent: 'cast', w: 2, m: .9, src: 'spell', el: 'nature', fx: [['poison', 3, .8]] }, { id: 'coil', n: 'Coils', intent: 'guard', w: 1 }] },
  ancient_drake: { n: 'Ancient Drake', fam: 'large', art: 'drake', tiers: ['boss'], minL: 5, hide: .2, base: { hp: 110, atk: 18, def: 8, mres: 8, acc: 12, eva: 6 }, weak: ['frost'], resist: ['fire'], immune: ['burning'],
    d: 'Old, cunning and wreathed in flame. When it draws breath, act.',
    moves: [{ id: 'claw', n: 'Claw', intent: 'quick', w: 3, m: .9 }, { id: 'tail', n: 'Tail Sweep', intent: 'heavy', w: 2, m: 1.5 }, { id: 'inhale', n: 'Draws a deep breath', intent: 'prepare', w: 2, then: 'breath' }, { id: 'breath', n: 'Fire Breath', intent: 'cast', w: 0, m: 2.3, src: 'spell', el: 'fire', fx: [['burning', 3, 1]] }, { id: 'wings', n: 'Shields itself with its wings', intent: 'guard', w: 1 }] },
  elder_treant: { n: 'Elder Treant', fam: 'large', art: 'treant', tiers: ['boss'], minL: 5, base: { hp: 110, atk: 17, def: 8, mres: 6, acc: 10, eva: 0 }, weak: ['fire', 'slash'], resist: ['blunt'], immune: ['bleeding'],
    d: 'The oldest tree of the Elderwoods, woken and furious. Axes and fire hurt it most.',
    moves: [{ id: 'slam', n: 'Root Slam', intent: 'heavy', w: 3, m: 1.5 }, { id: 'roots', n: 'Entangling Roots', intent: 'cast', w: 2, m: .8, src: 'spell', el: 'nature', fx: [['weakened', 2, 1], ['stunned', 1, .25]] }, { id: 'bark', n: 'Bark Shield', intent: 'guard', w: 1 }, { id: 'sap', n: 'Drinks the sun', intent: 'heal', w: 2, heal: .06 }, { id: 'gather', n: 'Gathers thorns', intent: 'prepare', w: 1, then: 'storm' }, { id: 'storm', n: 'Thornstorm', intent: 'heavy', w: 0, m: 2.2, fx: [['bleeding', 3, 1]] }] },
  bog_hag: { n: 'Bog Hag', fam: 'humanoid', art: 'hag', tiers: ['elite'], minL: 5, base: { hp: 95, atk: 15, def: 4, mres: 12, acc: 12, eva: 8 }, weak: ['fire', 'holy'], resist: ['nature', 'frost'], immune: ['poison'],
    d: 'A witch of the marsh who brews in the fog. Curses you, heals herself, and calls her lantern’s fire down on you.',
    moves: [{ id: 'hex', n: 'Withering Hex', intent: 'cast', w: 3, m: 1.1, src: 'spell', el: 'nature', fx: [['weakened', 2, .8]] }, { id: 'brew', n: 'Sips a Foul Brew', intent: 'heal', w: 1, heal: .16 }, { id: 'claw', n: 'Clawing Hands', intent: 'quick', w: 2, m: .8, fx: [['poison', 3, .6]] }, { id: 'lantern', n: 'Raises her Lantern', intent: 'prepare', w: 1, then: 'swampfire' }, { id: 'swampfire', n: 'Swampfire', intent: 'cast', w: 0, m: 2, src: 'spell', el: 'fire', fx: [['burning', 3, .8]] }] },
  elder_stag: { n: 'Elder Stag', fam: 'beast', art: 'stag', tiers: ['elite'], minL: 5, base: { hp: 115, atk: 16, def: 6, mres: 8, acc: 12, eva: 12 }, weak: ['slash'], resist: ['nature', 'frost'],
    d: 'The old lord of the Elderwoods. Its antlers glow with spirit-light; when it lowers its head, get out of the way.',
    moves: [{ id: 'kick', n: 'Hoof Strike', intent: 'quick', w: 3, m: .9 }, { id: 'gore', n: 'Gore', intent: 'heavy', w: 2, m: 1.4, fx: [['bleeding', 2, .5]] }, { id: 'bellow', n: 'Spirit Bellow', intent: 'cast', w: 1, m: .9, src: 'spell', el: 'arcane', fx: [['exposed', 2, 1]] }, { id: 'lower', n: 'Lowers its Antlers', intent: 'prepare', w: 1, then: 'charge' }, { id: 'charge', n: 'Thundering Charge', intent: 'heavy', w: 0, m: 2.1 }] },
  bog_toad: { n: 'Bog Toad', fam: 'beast', art: 'toad', minL: 1, base: { hp: 72, atk: 10, def: 3, mres: 4, acc: 10, eva: 5 }, weak: ['fire', 'slash'], resist: ['blunt'], immune: ['poison'],
    d: 'A toad the size of a cart, slick with poison. Puffs up before it slams down.',
    moves: [{ id: 'tongue', n: 'Tongue Lash', intent: 'quick', w: 3, m: .8, fx: [['weakened', 1, .4]] }, { id: 'spit', n: 'Spits Venom', intent: 'cast', w: 2, m: .7, src: 'spell', el: 'nature', fx: [['poison', 3, .8]] }, { id: 'puff', n: 'Puffs Up', intent: 'prepare', w: 1, then: 'slam' }, { id: 'slam', n: 'Belly Slam', intent: 'heavy', w: 0, m: 1.8 }] },
  thornling: { n: 'Thornling', fam: 'magical', art: 'thornling', minL: 2, base: { hp: 64, atk: 11, def: 4, mres: 6, acc: 11, eva: 8 }, weak: ['fire', 'slash'], resist: ['pierce', 'nature'], immune: ['bleeding'],
    d: 'Brambles that learned to walk. Its thorns make you bleed, and it roots itself to heal.',
    moves: [{ id: 'thorns', n: 'Thorn Burst', intent: 'quick', w: 3, m: .8, fx: [['bleeding', 2, .5]] }, { id: 'whip', n: 'Vine Whip', intent: 'heavy', w: 2, m: 1.3 }, { id: 'roots', n: 'Takes Root', intent: 'heal', w: 1, heal: .14 }, { id: 'snare', n: 'Snaring Vines', intent: 'cast', w: 1, m: .5, src: 'spell', el: 'nature', fx: [['weakened', 2, 1]] }] },
  ash_hound: { n: 'Ash Hound', fam: 'beast', art: 'wolf', minL: 3, base: { hp: 74, atk: 14, def: 3, mres: 6, acc: 12, eva: 12 }, weak: ['frost'], resist: ['fire'], immune: ['burning'],
    d: 'A hound of cinders that hunts in the Ashen Lands. Its bite sets you alight; frost puts out its fire.',
    moves: [{ id: 'bite', n: 'Searing Bite', intent: 'quick', w: 3, m: .85, el: 'fire', fx: [['burning', 2, .4]] }, { id: 'pounce', n: 'Pounces', intent: 'heavy', w: 2, m: 1.35 }, { id: 'howl', n: 'Cinder Howl', intent: 'cast', w: 1, m: 1, src: 'spell', el: 'fire', fx: [['burning', 2, .7]] }] },
  crag_harpy: { n: 'Crag Harpy', fam: 'beast', art: 'harpy', minL: 3, base: { hp: 66, atk: 13, def: 2, mres: 4, acc: 13, eva: 18 }, weak: ['pierce', 'storm'],
    d: 'A carrion bird of the high rock. Shrieks to unnerve you, then dives with its talons.',
    moves: [{ id: 'rake', n: 'Talon Rake', intent: 'quick', w: 3, m: .85, fx: [['bleeding', 2, .35]] }, { id: 'shriek', n: 'Shriek', intent: 'cast', w: 1, m: .5, src: 'spell', el: 'storm', fx: [['exposed', 2, 1]] }, { id: 'soar', n: 'Soars up', intent: 'prepare', w: 1, then: 'dive' }, { id: 'dive', n: 'Diving Strike', intent: 'heavy', w: 0, m: 1.9 }] },
  rust_golem: { n: 'Rust Golem', fam: 'magical', art: 'golem', minL: 3, base: { hp: 85, atk: 13, def: 10, mres: 3, acc: 9, eva: 2 }, weak: ['blunt', 'storm'], resist: ['slash', 'pierce'], immune: ['bleeding', 'poison'],
    d: 'A clanking heap of old iron held together by a spark of magic. Hammers and lightning break it apart.',
    moves: [{ id: 'clang', n: 'Iron Fist', intent: 'heavy', w: 3, m: 1.3 }, { id: 'spark', n: 'Spark Burst', intent: 'quick', w: 2, m: .8 }, { id: 'grind', n: 'Grinding Gears', intent: 'guard', w: 2 }] },
  crag_bat: { n: 'Crag Bat', fam: 'beast', art: 'bat', minL: 1, base: { hp: 48, atk: 10, def: 1, mres: 2, acc: 12, eva: 24 },
    d: 'Pours out of cracks in the rock. Hard to hit and quick to bite.',
    moves: [{ id: 'nip', n: 'Nip', intent: 'quick', w: 4, m: .8, fx: [['bleeding', 2, .25]] }, { id: 'dive', n: 'Dive', intent: 'heavy', w: 2, m: 1.3 }, { id: 'flutter', n: 'Flutters out of reach', intent: 'guard', w: 1 }] },
  bandit_warlord: { n: 'Bandit Warlord', fam: 'humanoid', art: 'bandit', tiers: ['boss'], minL: 5, base: { hp: 115, atk: 18, def: 8, mres: 5, acc: 13, eva: 8 },
    d: 'Rules the roads of the Marches from a hidden hall. Rallies before a brutal finishing blow.',
    moves: [{ id: 'slash', n: 'Quick Slash', intent: 'quick', w: 3, m: .9 }, { id: 'cleave', n: 'Cleave', intent: 'heavy', w: 2, m: 1.45, fx: [['bleeding', 3, .5]] }, { id: 'rally', n: 'Rallies his gang', intent: 'prepare', w: 1, then: 'execute' }, { id: 'execute', n: 'Execution', intent: 'heavy', w: 0, m: 2.1 }, { id: 'quaff', n: 'Drinks a potion', intent: 'heal', w: 1, heal: .14 }, { id: 'parry', n: 'Parries', intent: 'guard', w: 1 }] },
  mountain_giant: { n: 'Mountain Giant', fam: 'large', art: 'giant', tiers: ['boss'], minL: 5, base: { hp: 130, atk: 20, def: 9, mres: 5, acc: 9, eva: 0 }, weak: ['storm'],
    d: 'A walking cliff. Its earthquakes leave you reeling.',
    moves: [{ id: 'fist', n: 'Fist', intent: 'heavy', w: 3, m: 1.5 }, { id: 'kick', n: 'Kick', intent: 'quick', w: 2, m: .8 }, { id: 'lift', n: 'Lifts both fists', intent: 'prepare', w: 2, then: 'quake' }, { id: 'quake', n: 'Earthquake', intent: 'heavy', w: 0, m: 2.2, fx: [['stunned', 1, .5]] }, { id: 'hide', n: 'Stone Hide', intent: 'guard', w: 1 }] }
};

/* Spawn weights on the map (Phase 2 adds biomes). cond: water / wood / night / day; elite-only monsters
   appear only from CONFIG.world.eliteMinLevel. */
WF.SPAWNS = [
  { id: 'wolf', w: 3, wood: 2 }, { id: 'spider', w: 1, wood: 3 }, { id: 'bear', w: .6, wood: 1.5 }, { id: 'boar', w: 1, wood: 1 },
  { id: 'goblin_scout', w: 3 }, { id: 'goblin_raider', w: 1.5 }, { id: 'orc', w: 1 }, { id: 'bandit', w: 2 }, { id: 'cultist', w: .6, night: 1.5 },
  { id: 'skeleton', w: 0, night: 3 }, { id: 'spirit', w: 0, night: 2.5 },
  { id: 'forest_wraith', w: .3, wood: 1.5 }, { id: 'ember_elemental', w: .5 }, { id: 'frost_elemental', w: .3, water: 2 },
  { id: 'direwolf', w: .4, wood: .6 }, { id: 'grave_guardian', w: 0, night: .6 }, { id: 'hollow_knight', w: 0, night: .4 },
  { id: 'stone_guardian', w: .4 }, { id: 'cave_troll', w: .3, water: .6 }
];
/* Phase 2: biomes decide spawns (js/data/biomes.js); this table stays for older saves and tests. */
WF.DUNGEON = { rooms: 2, pool: { day: ['bandit', 'orc', 'goblin_raider', 'bear'], night: ['skeleton', 'spirit', 'cultist', 'orc'] }, bosses: ['ancient_drake', 'mountain_giant', 'swamp_hydra'], waterBoss: 'swamp_hydra' };
