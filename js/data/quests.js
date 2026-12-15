/* Calling quests: the only way to earn your first bow, staff, dagger or totem.
   Finishing one teaches you that calling: its weapons can drop as loot and its skills can be learned.
   match: {} counts any creature; {keys:[...]} specific monsters; {fam:[...]} monster families.
   Progress only counts once the quest is open (your level >= minL). */
var WF = globalThis.WF = globalThis.WF || {};
WF.STORY = [
  { id: 'hedge', calling: 'arcanist', minL: 1, goal: 6, match: {}, reward: 'apprentice_staff',
    n: 'The Hedge-Witch’s Garden', giver: 'Old Maelis, hedge-witch',
    d: 'Creatures keep trampling the herb garden of an old hedge-witch. Defeat 6 of them and she will hand you her first staff, and teach you to wield it.' },
  { id: 'outlaws', calling: 'ranger', minL: 1, goal: 4, match: { keys: ['bandit', 'goblin_scout', 'goblin_raider'] }, reward: 'outlaw_bow',
    n: 'Outlaws on the Road', giver: 'Dorran, captain of the road wardens',
    d: 'Bandits and goblins ambush travellers on the old roads. Defeat 4 of them and keep the bow of their best archer.' },
  { id: 'knife', calling: 'rogue', minL: 3, goal: 5, match: { fam: ['humanoid'] }, reward: 'cutthroat_knife',
    n: 'A Knife in the Dark', giver: 'A hooded stranger at the crossroads',
    d: 'Someone wants a few troublemakers gone, quietly. Defeat 5 bandits, goblins, orcs or cultists to earn a blade and the tricks that go with it.' },
  { id: 'wilds', calling: 'warden', minL: 4, goal: 6, match: { fam: ['beast'] }, reward: 'oak_totem',
    n: 'Voice of the Wilds', giver: 'Ysolde of the Elderwoods',
    d: 'The beasts of the wild have grown sick and savage. Put 6 of them to rest and the woodwardens will carve you a living totem.' }
];
