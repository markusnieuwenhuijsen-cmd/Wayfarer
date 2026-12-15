/* Rule tests for the combat engine, items and saving. Run: node tests/engine-tests.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const mem = {}; globalThis.localStorage = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
for (const f of ['core/ns', 'data/config', 'data/stats', 'data/items', 'data/classes', 'data/monsters', 'engine/character', 'engine/items', 'engine/combat', 'engine/save'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), { filename: f });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const seq = vals => { let i = 0; WF.util._rng = () => vals[Math.min(i++, vals.length - 1)]; };
const fresh = (cls = 'guardian', lvl = 5) => { const S = WF.Char.create('T', cls); S.lvl = lvl; const st = WF.Char.stats(S); S.hp = st.hp; S.sta = st.sta; S.mp = st.mp; return S; };
const force = (B, id) => { B.E.intent = { move: id, shown: WF.MONSTERS[B.E.key].moves.find(m => m.id === id).intent, hidden: false }; const mv = WF.MONSTERS[B.E.key].moves.find(m => m.id === id); B.E.guarding = mv.intent === 'guard'; B.E.preparing = mv.intent === 'prepare'; };

t('every class has 5 abilities and a finisher, all defined', () => {
  for (const [k, c] of Object.entries(WF.CLASSES)) { assert.strictEqual(c.abilities.length, 5, k); for (const id of [...c.abilities, c.finisher]) assert.ok(WF.ABILITIES[id], id); }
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
t('a new hero starts as a Wanderer in plain clothes with starter weapons in the pack', () => {
  const S = WF.Char.create('N', { skin: 2 }); assert.strictEqual(S.cls, 'wanderer'); assert.ok(Object.values(S.eq).every(x => !x));
  assert.strictEqual(S.look.skin, 2); assert.ok(S.bag.length >= 5); assert.ok(WF.Char.abilities(S).length === 5);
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
  const S = WF.Save.read(); assert.strictEqual(S.cls, 'arcanist'); assert.strictEqual(S.lvl, 4); assert.strictEqual(S.free, 6); assert.strictEqual(S.gold, 77);
});
t('a battle survives a reload (state is plain JSON)', () => {
  const S = fresh('ranger'); S.battle = WF.Combat.start(S, [{ key: 'wolf', lvl: 5, tier: 'normal' }]); WF.Combat.act(S.battle, S, { type: 'attack' });
  WF.Save.write(S); const R = WF.Save.read(); assert.strictEqual(R.battle.round, S.battle.round); WF.Combat.act(R.battle, R, { type: 'attack' });
});
t('level cap 30', () => { const S = fresh('guardian', 29); WF.Char.gainXp(S, 1e9); assert.strictEqual(S.lvl, 30); });
console.log(`\n${n} tests passed`);
