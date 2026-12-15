/* Rule tests for the combat engine, items and saving. Run: node tests/engine-tests.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const mem = {}; globalThis.localStorage = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
for (const f of ['core/ns', 'data/config', 'data/stats', 'data/items', 'data/classes', 'data/quests', 'data/monsters', 'engine/skills', 'engine/character', 'engine/items', 'engine/combat', 'engine/smith', 'engine/deeds', 'engine/story', 'engine/save', 'data/biomes', 'world/places', 'world/treasure', 'world/delve'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), { filename: f });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const seq = vals => { let i = 0; WF.util._rng = () => vals[Math.min(i++, vals.length - 1)]; };
const fresh = (cls = 'guardian', lvl = 5) => { const S = WF.Char.create('T', cls); S.lvl = lvl; const st = WF.Char.stats(S); S.hp = st.hp; S.sta = st.sta; S.mp = st.mp; return S; };
const force = (B, id) => { B.E.intent = { move: id, shown: WF.MONSTERS[B.E.key].moves.find(m => m.id === id).intent, hidden: false }; const mv = WF.MONSTERS[B.E.key].moves.find(m => m.id === id); B.E.guarding = mv.intent === 'guard'; B.E.preparing = mv.intent === 'prepare'; };

t('every class has 7 skills and a finisher, all defined', () => {
  for (const [k, c] of Object.entries(WF.CLASSES)) { assert.strictEqual(c.abilities.length, 7, k); for (const id of [...c.abilities, c.finisher]) assert.ok(WF.ABILITIES[id], id); }
});
t('every monster move with "then" points at an existing move', () => {
  for (const [k, M] of Object.entries(WF.MONSTERS)) for (const m of M.moves) if (m.then) assert.ok(M.moves.find(x => x.id === m.then), k + ':' + m.then);
});
t('blocking a heavy attack builds Momentum (+1 more in Defensive stance)', () => {
  WF.util._rng = null; const S = fresh(); const B = WF.Combat.start(S, [{ key: 'bear', lvl: 5, tier: 'normal' }]);
  force(B, 'maul'); WF.Combat.act(B, S, { type: 'block', stance: 'defensive' });
  assert.strictEqual(B.P.mom, 3);
});
t('a successful dodge of a heavy attack gives 2 Momentum and no damage', () => {
  const S = fresh('rogue'); const B = WF.Combat.start(S, [{ key: 'bear', lvl: 5, tier: 'normal' }]);
  force(B, 'maul'); const hp = B.P.hp; seq([0]); WF.Combat.act(B, S, { type: 'dodge', stance: 'balanced' }); WF.util._rng = null;
  assert.strictEqual(B.P.mom, 2); assert.strictEqual(B.P.hp, hp);
});
t('interrupting a spell cancels it and gives Momentum', () => {
  const S = fresh('guardian'); const B = WF.Combat.start(S, [{ key: 'cultist', lvl: 5, tier: 'normal' }]);
  force(B, 'bolt'); const hp = B.P.hp; seq([.01]); WF.Combat.act(B, S, { type: 'ability', id: 'shield_bash', stance: 'balanced' }); WF.util._rng = null;
  assert.ok(B.E.interrupted || B.log.some(l => l.t.includes('interrupt')));
  assert.ok(B.P.mom >= 2); assert.strictEqual(B.P.hp, hp);
});
t('a quick attack strikes before the player acts', () => {
  const S = fresh(); const B = WF.Combat.start(S, [{ key: 'wolf', lvl: 1, tier: 'normal' }]);
  force(B, 'bite'); WF.Combat.act(B, S, { type: 'attack' });
  const i = B.log.findIndex(l => l.t.startsWith('Wild Wolf: Bite')), j = B.log.findIndex(l => l.t.startsWith('You strike'));
  assert.ok(i >= 0 && j >= 0 && i < j);
});
t('guard halves damage unless a breaker is used, which gives Momentum', () => {
  const S = fresh('guardian', 5); let B = WF.Combat.start(S, [{ key: 'orc', lvl: 5, tier: 'normal' }]);
  force(B, 'shield'); seq([.01, .5, .99, .5]); WF.Combat.act(B, S, { type: 'ability', id: 'sunder' }); WF.util._rng = null;
  assert.ok(B.log.some(l => l.t.includes('break')), 'guard broken'); assert.ok(B.P.mom >= 1);
});
t('finisher needs 3 Momentum and spends it', () => {
  const S = fresh('rogue'); const B = WF.Combat.start(S, [{ key: 'wolf', lvl: 5, tier: 'normal' }]);
  assert.strictEqual(WF.Combat.canUse(B, S, 'shadow_execution').ok, false);
  B.P.mom = 4; force(B, 'circle'); WF.Combat.act(B, S, { type: 'ability', id: 'shadow_execution' }); assert.strictEqual(B.P.mom, 1);
});
t('cooldowns block reuse for the stated number of rounds', () => {
  const S = fresh('guardian'); const B = WF.Combat.start(S, [{ key: 'golem' in WF.MONSTERS ? 'golem' : 'bear', lvl: 5, tier: 'elite' }]);
  force(B, 'rear'); WF.Combat.act(B, S, { type: 'ability', id: 'sunder' });
  assert.strictEqual(WF.Combat.canUse(B, S, 'sunder').ok, false); force(B, 'rear'); WF.Combat.act(B, S, { type: 'block' });
  assert.strictEqual(WF.Combat.canUse(B, S, 'sunder').ok, false); force(B, 'rear'); WF.Combat.act(B, S, { type: 'block' });
  assert.strictEqual(WF.Combat.canUse(B, S, 'sunder').ok, true);
});
t('no stun-lock: after a stun wears off the target has Resolve', () => {
  const S = fresh('guardian'); const B = WF.Combat.start(S, [{ key: 'bear', lvl: 5, tier: 'elite' }]);
  B.E.status.stunned = { dur: 1, val: 0 }; force(B, 'maul'); B.E.intent = { move: null, shown: 'stunned' };
  WF.Combat.act(B, S, { type: 'block' });
  assert.ok(WF.Combat.has(B.E, 'resolve')); assert.ok(!WF.Combat.isCC(B.E));
});
t('undead are immune to bleeding and poison', () => {
  const S = fresh('rogue'); const B = WF.Combat.start(S, [{ key: 'skeleton', lvl: 5, tier: 'normal' }]);
  force(B, 'guard'); seq([.01, .5, .99, .5, .01, .5]); WF.Combat.act(B, S, { type: 'ability', id: 'lacerate' }); WF.util._rng = null;
  assert.ok(!B.E.status.bleeding);
});
t('two-handed weapons empty the off hand; the weapon decides the class', () => {
  const S = fresh('guardian', 5); const hammer = WF.Items.make('warhammer', 'common', 5); S.bag.push(hammer);
  assert.ok(WF.Items.equip(S, hammer.uid).ok); assert.strictEqual(S.eq.off, null); assert.ok(S.bag.some(i => i.base === 'shield'));
  const staff = WF.Items.make('staff', 'common', 5); S.bag.push(staff); assert.ok(WF.Items.equip(S, staff.uid).ok); assert.strictEqual(S.cls, 'arcanist');
  const bow = WF.Items.make('bow', 'common', 5); S.bag.push(bow); WF.Items.equip(S, bow.uid); assert.strictEqual(S.cls, 'ranger');
  const tot = WF.Items.make('totem', 'common', 5); S.bag.push(tot); WF.Items.equip(S, tot.uid); assert.strictEqual(S.cls, 'warden');
  WF.Items.unequip(S, 'main'); assert.strictEqual(S.cls, 'wanderer');
  const d = WF.Items.make('dagger', 'common', 5); S.bag.push(d); WF.Items.equip(S, d.uid); assert.strictEqual(S.cls, 'rogue');
});
t('a new hero starts with a rusty sword, points to spend and one skill point', () => {
  const S = WF.Char.create('N', { skin: 2 }); assert.strictEqual(S.cls, 'guardian'); assert.strictEqual(S.eq.main.named, 'rusty_sword');
  assert.ok(S.eq.main.st.dmg < WF.WEAPONS.sword1.dmg); assert.strictEqual(S.bag.length, 0); assert.strictEqual(S.look.skin, 2);
  assert.strictEqual(S.free, WF.CONFIG.hero.startPoints); assert.strictEqual(S.sp, 1); assert.strictEqual(WF.Char.known(S).length, 0);
});
t('skills cost a point, need the level, and the calling', () => {
  const S = WF.Char.create('N', {});
  assert.ok(WF.Char.learn(S, 'shield_bash').ok); assert.strictEqual(S.sp, 0); assert.ok(!WF.Char.learn(S, 'shield_wall').ok);
  S.sp = 5; assert.strictEqual(WF.Char.learn(S, 'sunder').ok, false); assert.match(WF.Char.canLearn(S, 'sunder').why, /level 3/);
  assert.match(WF.Char.canLearn(S, 'firebolt').why, /quest/);
  S.lvl = 18; assert.ok(WF.Char.learn(S, 'unbreakable').ok);
  const B = WF.Combat.start(S, [{ key: 'wolf', lvl: 1, tier: 'normal' }]); assert.ok(!WF.Combat.canUse(B, S, 'shield_wall').ok); assert.ok(WF.Combat.canUse(B, S, 'shield_bash').ok);
});
t('a calling quest gives its weapon and unlocks its drops and skills', () => {
  const S = WF.Char.create('N', {});
  for (let i = 0; i < 400; i++) assert.ok(!['staff', 'wand', 'bow', 'crossbow', 'dagger', 'totem'].includes(WF.Loot.randomBase(S)));
  for (let i = 0; i < 3; i++) WF.Char.storyKill(S, 'bandit'); assert.strictEqual(WF.Char.storyKill(S, 'goblin_scout').length, 1);
  assert.strictEqual(S.story.p.hedge, 4); const r = WF.Char.claimStory(S, 'outlaws'); assert.ok(r.ok); assert.strictEqual(r.it.base, 'bow');
  assert.ok(S.calls.ranger); WF.Items.equip(S, r.it.uid); assert.strictEqual(S.cls, 'ranger'); assert.ok(WF.Char.learn(S, 'aimed_shot').ok);
  WF.Char.storyKill(S, 'bandit'); assert.strictEqual(S.story.p.knife || 0, 0);
});
t('retraining refunds every point for gold', () => {
  const S = WF.Char.create('N', {}); S.lvl = 4; S.gold = 500; S.free = 0; S.alloc.str = 15; S.skills.shield_bash = 1; S.sp = 0;
  assert.ok(WF.Char.retrain(S).ok); assert.strictEqual(S.free, 6 + 3 * WF.CONFIG.attrPointsPerLevel); assert.strictEqual(S.sp, 4); assert.strictEqual(S.gold, 400);
});
t('rarity adds the right number of bonus attributes; epics get a passive', () => {
  for (const [r, R] of Object.entries(WF.RARITY)) { const it = WF.Items.make('sword1', r, 10); assert.strictEqual(it.aff.length, R.affixes); if (R.passive) assert.ok(it.passive); }
});
t('no epic drops in levels 1-10 from normal monsters', () => {
  const S = fresh('ranger', 8); for (let i = 0; i < 3000; i++) assert.notStrictEqual(WF.Loot.rollRarity(8, 'normal'), 'epic');
});
t('save round-trip, checksum and backup recovery', () => {
  const S = fresh('warden', 7); S.gold = 123; WF.Save.write(S); S.gold = 456; WF.Save.write(S);
  assert.strictEqual(WF.Save.read().gold, 456);
  mem[WF.Save.KEY] = mem[WF.Save.KEY].replace('456', '999'); // corrupt
  const R = WF.Save.read(); assert.strictEqual(R.gold, 123); assert.strictEqual(R._restored, 'backup');
});
t('a v1 save migrates to the new classes', () => {
  for (const k in mem) delete mem[k];
  mem.wayfarer_v1 = JSON.stringify({ v: 1, name: 'Old', cls: 'wizard', lvl: 4, gold: 77, walked: 900 });
  const S = WF.Save.read(); assert.strictEqual(S.cls, 'arcanist'); assert.strictEqual(S.lvl, 4); assert.strictEqual(S.free, 6 + 3 * WF.CONFIG.attrPointsPerLevel); assert.strictEqual(S.gold, 77);
});
t('a battle survives a reload (state is plain JSON)', () => {
  const S = fresh('ranger'); S.battle = WF.Combat.start(S, [{ key: 'wolf', lvl: 5, tier: 'normal' }]); WF.Combat.act(S.battle, S, { type: 'attack' });
  WF.Save.write(S); const R = WF.Save.read(); assert.strictEqual(R.battle.round, S.battle.round); WF.Combat.act(R.battle, R, { type: 'attack' });
});
t('level cap 30', () => { const S = fresh('guardian', 29); WF.Char.gainXp(S, 1e9); assert.strictEqual(S.lvl, 30); });
t('five biomes; every spawn and boss exists, Iron Peaks has its own creatures', () => {
  assert.strictEqual(WF.BIOME_ORDER.length, 5); assert.ok(WF.BIOMES.peaks.spawns.rust_golem && WF.BIOMES.peaks.spawns.crag_bat);
  for (const b of WF.BIOME_ORDER) { for (const k in WF.BIOMES[b].spawns) assert.ok(WF.MONSTERS[k], k); assert.strictEqual(WF.MONSTERS[WF.BIOMES[b].boss].tiers[0], 'boss'); }
  assert.notStrictEqual(WF.BIOMES.marches.boss, WF.BIOMES.peaks.boss);
});
t('bounties: one per village per day, progress on the right kills, paid once', () => {
  const S = WF.Char.create('N', {}); S.lvl = 3; const p = { id: 'v1' };
  const b = WF.Places.bountyFor(S, p, 'marches', false); assert.deepStrictEqual(WF.Places.bountyFor(S, p, 'marches', false), b);
  assert.ok(WF.Places.accept(S, b).ok); assert.ok(!WF.Places.accept(S, b).ok);
  WF.Places.kill(S, 'not_this'); assert.strictEqual(S.bounty.p, 0);
  for (let i = 0; i < b.goal; i++) WF.Places.kill(S, b.key); assert.ok(S.bounty.done);
  const g = S.gold, r = WF.Places.claim(S); assert.ok(r.ok); assert.strictEqual(S.gold, g + b.gold); assert.ok(!WF.Places.accept(S, b).ok);
});
t('delve: two different doors per room, the same for everyone that day', () => {
  const d = { place: 'r1', day: '2026-12-15', room: 0 };
  for (let i = 0; i < 4; i++) { d.room = i; const [a, b] = WF.Delve.doors(d, 10); assert.notStrictEqual(a, b); assert.deepStrictEqual(WF.Delve.doors(d, 10), [a, b]); }
  for (let i = 0; i < 40; i++) { d.place = 'r' + i; assert.ok(!WF.Delve.doors(d, 2).includes('elite')); }
});
t('delve rooms: shrines heal, traps hurt but never kill, chests pay out', () => {
  const S = WF.Char.create('N', {}); const st = WF.Char.stats(S), d = { biome: 'marches', found: 0 };
  S.hp = 10; WF.Delve.resolve(S, d, 'shrine'); assert.ok(S.hp > 10);
  seq([.99, .5]); S.hp = 3; WF.Delve.resolve(S, d, 'trap'); assert.ok(S.hp >= 1); WF.util._rng = null;
  seq([.9, .5, .5, .5, .5, .5, .5, .5, .9, .9]); const g = S.gold; const r = WF.Delve.resolve(S, d, 'chest'); WF.util._rng = null; assert.ok(!r.fight); assert.ok(S.gold > g);
});
t('treasure caches are deterministic per day and place', () => {
  const a = WF.Treasure.around([52.09, 5.12]), b = WF.Treasure.around([52.09, 5.12]);
  assert.deepStrictEqual(a, b); assert.ok(a.length > 3 && a.length < 25);
});

t('skill ranks: one point each, open fast, max 5, stronger at every rank', () => {
  const S = WF.Char.create('N', {}); S.sp = 20;
  assert.ok(WF.Char.learn(S, 'shield_bash').ok); assert.match(WF.Char.canLearn(S, 'shield_bash').why, /level 2/);
  S.lvl = 7; for (let r = 2; r <= 5; r++) assert.strictEqual(WF.Char.learn(S, 'shield_bash').rank, r);
  assert.strictEqual(WF.Char.canLearn(S, 'shield_bash').why, 'Mastered.'); assert.strictEqual(S.sp, 15);
  const r1 = WF.Skills.ranked('shield_bash', 1), r5 = WF.Skills.get(S, 'shield_bash');
  assert.ok(Math.abs(r5.fx[0].m - r1.fx[0].m * 1.6) < .01); assert.ok(r5.fx[1].ch > r1.fx[1].ch); assert.strictEqual(r5.cd, r1.cd - 1); assert.ok(r5.cost.sta < r1.cost.sta);
  assert.strictEqual(WF.ABILITIES.shield_bash.fx[0].m, .8);
  const fb = WF.Skills.ranked('firebolt', 3); assert.strictEqual(fb.cd, 0); assert.ok(fb.cost.mp < WF.ABILITIES.firebolt.cost.mp);
  assert.strictEqual(WF.Skills.ranked('lacerate', 5).fx[1].dur, 4); assert.strictEqual(WF.Skills.ranked('low_blow', 5).fx[1].dur, 1);
  assert.strictEqual(WF.Skills.levelFor('meteor', 5), 24);
});
t('a mastered skill hits harder in battle than rank 1', () => {
  const dmg = r => { const S = fresh('guardian', 10); S.skills.sunder = r; const B = WF.Combat.start(S, [{ key: 'bear', lvl: 10, tier: 'normal' }]); force(B, 'maul'); seq([.5]); const h = B.E.hp; WF.Combat.act(B, S, { type: 'ability', id: 'sunder', stance: 'balanced' }); WF.util._rng = null; return h - B.E.hp; };
  assert.ok(dmg(5) > dmg(1) * 1.3);
});

t('a backup file round-trips, and junk is refused', () => {
  const S = fresh('ranger', 7); S.gold = 321; const txt = WF.Save.exportText(S), r = WF.Save.importText(txt);
  assert.ok(r.ok); assert.strictEqual(r.S.gold, 321); assert.strictEqual(r.S.lvl, 7);
  assert.ok(!WF.Save.importText('hello').ok); assert.ok(!WF.Save.importText(txt.replace('321', '999')).ok);
});

t('smithy: upgrading matches a freshly made item of the next level, costs ore and gold, capped at your level + 2', () => {
  const S = WF.Char.create('N', {}); S.lvl = 5; S.gold = 999; S.inv.ore = 20; S.inv.scrap = 20;
  const it = WF.Items.make('plate:chest', 'rare', 3); S.bag.push(it);
  const r = WF.Smith.upgrade(S, it); assert.ok(r.ok); assert.strictEqual(it.ilvl, 4); assert.deepStrictEqual(it.st, WF.Items.make('plate:chest', 'rare', 4).st);
  assert.ok(S.inv.ore < 20 && S.gold < 999);
  for (let i = 0; i < 10; i++) WF.Smith.upgrade(S, it); assert.strictEqual(it.ilvl, 7); assert.match(WF.Smith.canUpgrade(S, it).why, /level 7/);
  const rs = S.eq.main; const d0 = rs.st.dmg; WF.Smith.upgrade(S, rs); assert.ok(rs.st.dmg >= d0); assert.strictEqual(rs.st.dmg, WF.Items.named('rusty_sword', 2).st.dmg);
});
t('smithy: reforge needs a gem and keeps the number of bonuses; salvage turns pack items into materials', () => {
  const S = WF.Char.create('N', {}); S.gold = 999; const it = WF.Items.make('sword1', 'epic', 10); S.bag.push(it);
  assert.ok(!WF.Smith.reforge(S, it).ok); S.inv.gem = 1; assert.ok(WF.Smith.reforge(S, it).ok); assert.strictEqual(it.aff.length, 3); assert.strictEqual(S.inv.gem || 0, 0);
  assert.ok(!WF.Smith.canReforge(S, WF.Items.named('dawnsever', 18)).ok);
  const r = WF.Smith.salvage(S, it.uid); assert.ok(r.ok); assert.ok(r.got.scrap >= 2 && r.got.shard === 2); assert.strictEqual(S.bag.length, 0);
  assert.ok(!WF.Smith.salvage(S, S.eq.main.uid).ok);
});

t('deeds: progress from the hero, rewards once', () => {
  const S = WF.Char.create('N', {}); S.walked = 1200; S.kills = { wolf: 12 };
  const ids = WF.Deeds.ready(S).map(d => d.id); assert.ok(ids.includes('walk1') && ids.includes('kills1') && !ids.includes('walk2'));
  const g = S.gold; assert.ok(WF.Deeds.claim(S, 'walk1').ok); assert.strictEqual(S.gold, g + 40); assert.ok(!WF.Deeds.claim(S, 'walk1').ok); assert.ok(!WF.Deeds.claim(S, 'walk2').ok);
  for (const d of WF.Deeds.list) { assert.ok(typeof d.v(S) === 'number', d.id); for (const k in d.rw) assert.ok(k === 'gold' || WF.CONSUMABLES[k] || WF.MATS[k], k); }
});

t('main story: only new deeds count, chapters advance and pay out, the last one gives the crown', () => {
  const S = WF.Char.create('N', {}); S.kills = { wolf: 50 }; S.stats = { use_shrine: 4 };
  assert.ok(!WF.Main.ready(S)); assert.strictEqual(WF.Main.progress(S)[1].v, 0);
  WF.Char.bump(S, 'use_shrine'); S.kills.wolf += 3; assert.ok(WF.Main.ready(S));
  const g = S.gold; assert.ok(WF.Main.claim(S).ok); assert.strictEqual(S.gold, g + 60); assert.strictEqual(WF.Main.index(S), 1); assert.ok(!WF.Main.ready(S));
  S.main.ch = 5; S.main.base = {}; S.lvl = 16; S.kills.mountain_giant = 1; S.kills.swamp_hydra = 1; S.kills.ancient_drake = 1;
  const r = WF.Main.claim(S); assert.ok(r.ok && r.end); assert.strictEqual(r.it.named, 'crown_hollow_king'); assert.strictEqual(WF.Main.chapter(S), null);
});

t('a sleeping creature cannot act in the first round', () => {
  const S = fresh('guardian', 5); const B = WF.Combat.start(S, [{ key: 'bear', lvl: 5, tier: 'normal', asleep: true }]);
  assert.strictEqual(B.E.intent.shown, 'stunned'); const h = B.P.hp; WF.Combat.act(B, S, { type: 'attack', stance: 'balanced' }); assert.strictEqual(B.P.hp, h);
});

console.log(`\n${n} tests passed`);
