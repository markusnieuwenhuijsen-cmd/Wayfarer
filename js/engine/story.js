/* Main story: The Hollow Crown. Six chapters that lead the player through every part of the game.
   Objectives read lifetime counters; each chapter remembers where the counters stood when it began,
   so only new deeds count. No DOM. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Main = (() => {
  const st = (S, k) => (S.stats || {})[k] || 0;
  const C = {
    kills: S => Object.values(S.kills || {}).reduce((a, b) => a + b, 0),
    undead: S => st(S, 'undead'), shrine: S => st(S, 'use_shrine'), tower: S => st(S, 'use_watchtower'), mine: S => st(S, 'use_mine'), inn: S => st(S, 'use_settlement'),
    caches: S => st(S, 'caches'), delves: S => st(S, 'delves'), elites: S => st(S, 'elites'), bounties: S => st(S, 'bounties'),
    biomes: S => Object.keys(S.biomesSeen || {}).length, level: S => S.lvl,
    bossKinds: S => Object.keys(S.kills || {}).filter(k => (WF.MONSTERS[k].tiers || [])[0] === 'boss').length
  };
  /* abs: the objective is a total (level, biomes), not a count since the chapter began */
  const CH = [
    { n: 'A Stranger’s Warning', giver: 'Brother Aldwin, a wandering monk',
      d: '“The old king stirs beneath the hills. His crown was hollowed out and its shards scattered, and the creatures of the land grow bold. Pray with me, then prove you can hold your own.”',
      obj: [['shrine', 1, 'Pray at a shrine'], ['kills', 3, 'Defeat 3 creatures']], rw: { gold: 60, potion: 2 } },
    { n: 'Signs in the Dark', giver: 'Brother Aldwin',
      d: '“The dead walk where the crown’s shards lie, at night and in the Ashen Lands. Find them, and see more of the realm with your own eyes.”',
      obj: [['undead', 3, 'Defeat 3 undead'], ['biomes', 2, 'Discover 2 biomes', 1], ['inn', 1, 'Ask around at a village inn']], rw: { gold: 120, item: 'uncommon' } },
    { n: 'The Watcher’s View', giver: 'Mira, a tower-keeper',
      d: '“From up here you see everything: the paths, the barrows, the glint of buried things. The shards were hidden by those who feared the king. Look, and dig.”',
      obj: [['tower', 1, 'Climb a watchtower'], ['caches', 1, 'Dig up a hidden cache'], ['mine', 1, 'Search an old mine']], rw: { gold: 180, gem: 1, item: 'rare' } },
    { n: 'Into the Deep', giver: 'Mira',
      d: '“One shard lies beneath the ruins, guarded by the master of that land. You will need to be stronger before you go down there.”',
      obj: [['level', 6, 'Reach level 6', 1], ['delves', 1, 'Clear a dungeon beneath the ruins']], rw: { gold: 300, weapon: 'rare' } },
    { n: 'The King’s Heralds', giver: 'Dorran, captain of the road wardens',
      d: '“The king’s heralds ride as champions of beasts and men. Bring down his strongest servants and clear the roads of his rabble.”',
      obj: [['elites', 3, 'Defeat 3 elite foes'], ['bounties', 2, 'Complete 2 bounties']], rw: { gold: 500, gem: 2 } },
    { n: 'Shards of the Crown', giver: 'Brother Aldwin',
      d: '“Each land has its tyrant, and each tyrant holds a shard. Gather three and the Hollow Crown is yours to wear, not his.”',
      obj: [['bossKinds', 3, 'Defeat 3 different bosses', 1], ['level', 16, 'Reach level 16', 1]], rw: { gold: 1200, named: 'crown_hollow_king' } }
  ];
  const state = S => S.main || (S.main = { ch: 0, base: snap(S) });
  function snap(S) { const o = {}; for (const k in C) o[k] = C[k](S); return o; }
  function progress(S) {
    const m = state(S), c = CH[m.ch]; if (!c) return null;
    return c.obj.map(([k, goal, n, abs]) => { const v = abs ? C[k](S) : C[k](S) - (m.base[k] || 0); return { k, n, goal, v: Math.max(0, Math.min(goal, v)) }; });
  }
  const ready = S => { const p = progress(S); return !!p && p.every(o => o.v >= o.goal); };
  function claim(S) {
    if (!ready(S)) return { ok: false };
    const m = state(S), c = CH[m.ch], got = [];
    if ((c.rw.item || c.rw.weapon || c.rw.named) && S.bag.length >= WF.CONFIG.loot.bagSize) return { ok: false, why: 'Make room in your pack first.' };
    const rw = c.rw;
    if (rw.gold) { S.gold += rw.gold; got.push(rw.gold + ' gold'); }
    for (const k of ['potion', 'gem']) if (rw[k]) { WF.Items.addInv(S, k, rw[k]); got.push(`${rw[k]} ${(WF.CONSUMABLES[k] || WF.MATS[k]).n}`); }
    let it = null;
    if (rw.item) it = WF.Loot.item(S, S.lvl, 'elite', rw.item);
    if (rw.weapon) { const own = WF.CLASSES[S.cls].weapons.filter(b => WF.Char.canFind(S, b)); it = WF.Items.make(WF.util.pick(own.length ? own : ['sword1']), rw.weapon, S.lvl); }
    if (rw.named) it = WF.Items.named(rw.named, S.lvl);
    if (it) { S.bag.push(it); got.push(it.n); }
    m.ch++; m.base = snap(S);
    return { ok: true, c, got, it, end: m.ch >= CH.length };
  }
  return { CH, progress, ready, claim, chapter: S => CH[state(S).ch] || null, index: S => state(S).ch };
})();
