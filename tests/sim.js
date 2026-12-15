/* Balance simulation: every class against every monster at several levels and tiers.
   Run: node tests/sim.js [fights per matchup]   Uses only the engine and data files. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
for (const f of ['core/ns', 'data/config', 'data/stats', 'data/items', 'data/classes', 'data/quests', 'data/monsters', 'engine/skills', 'engine/character', 'engine/items', 'engine/combat'])
  vm.runInThisContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), { filename: f });

const N = +process.argv[2] || 60;
const PRIMARY = { guardian: ['str', 'vit'], ranger: ['dex', 'dex', 'vit'], arcanist: ['int', 'int', 'vit'], rogue: ['dex', 'dex', 'vit'], warden: ['int', 'vit'], wanderer: ['str', 'vit'] };

function hero(cls, lvl) {
  const S = WF.Char.create('Sim', cls);
  S.lvl = lvl; S.free = WF.CONFIG.hero.startPoints + (lvl - 1) * WF.CONFIG.attrPointsPerLevel;
  const pr = PRIMARY[cls]; let i = 0; while (S.free > 0) WF.Char.spend(S, pr[i++ % pr.length]);
  const r = lvl <= 5 ? 'common' : lvl <= 10 ? 'uncommon' : lvl <= 20 ? 'rare' : 'rare';
  // regear everything at the right level with class-appropriate bases
  const C = WF.CLASSES[cls], wt = C.armour[C.armour.length - 1];
  const mainBase = { guardian: 'sword1', ranger: 'bow', arcanist: 'staff', rogue: 'dagger', warden: 'totem' }[cls];
  const gear = mainBase ? { main: WF.Items.make(mainBase, r, lvl) } : {};
  if (cls === 'guardian') gear.off = WF.Items.make('shield', r, lvl);
  if (cls === 'rogue') gear.off = WF.Items.make('dagger', r, lvl);
  for (const s of ['head', 'chest', 'legs', 'hands', 'feet']) gear[s] = WF.Items.make(wt + ':' + s, r, lvl);
  gear.back = WF.Items.make('back', r, lvl); gear.amulet = WF.Items.make('amulet', r, lvl);
  gear.ring1 = WF.Items.make('ring', r, lvl); gear.ring2 = WF.Items.make('ring', r, lvl);
  S.eq = gear; for (const sl of WF.SLOTS) if (!(sl.id in S.eq)) S.eq[sl.id] = null; WF.Char.calling(S);
  build(S, process.argv.includes('--flat') ? 'flat' : 'focus');
  const st = WF.Char.stats(S); S.hp = st.hp; S.sta = st.sta; S.mp = st.mp;
  S.inv = { potion: 2, tonic: 1, draught: 1 };
  return S;
}

/* spend skill points like a player: 'focus' masters the best attack, takes the finisher, masters a second
   skill, then learns the rest; 'flat' learns as many skills as possible at rank 1 first */
function build(S, how) {
  const c = WF.CLASSES[S.cls]; S.skills = {}; S.sp = WF.CONFIG.hero.startSkills + (S.lvl - 1) * WF.CONFIG.hero.skillsPerLevel;
  const pw = id => Math.max(0, ...WF.ABILITIES[id].fx.filter(f => f.t === 'dmg').map(f => f.m * (f.hits || 1)));
  const open = c.abilities.filter(id => (WF.ABILITIES[id].unlock || 1) <= S.lvl);
  const atk = open.filter(OFFENSIVE).sort((a, b) => pw(b) - pw(a));
  const plan = how === 'flat' ? [...open, c.finisher] : [atk[0], atk[0], c.finisher, atk[0], atk[0], atk[0], ...open.filter(id => id !== atk[0])];
  const tryL = id => id && S.sp > 0 && WF.Char.learn(S, id).ok;
  for (const id of plan) tryL(id);
  for (let k = 0; k < 6 && S.sp > 0; k++) for (const id of how === 'flat' ? [...open, c.finisher] : [atk[1], ...open, c.finisher]) for (let i = 0; i < 5; i++) tryL(id);
}
const OFFENSIVE = id => { const a = WF.ABILITIES[id]; return a.fx.some(f => f.t === 'dmg') && !a.defend; };
function policy(B, S) {
  const P = B.P, E = B.E, sh = E.intent.shown, can = id => WF.Combat.canUse(B, S, id).ok, A = WF.CLASSES[S.cls];
  const abil = A.abilities.filter(can);
  const hpR = P.hp / P.max.hp;
  let stance = 'balanced';
  if (['guard', 'prepare', 'heal', 'cast', 'stunned', 'brace', 'magic'].includes(sh)) stance = 'aggressive';
  if (sh === 'heavy') stance = 'defensive';
  if (sh === 'stunned') { if (can(A.finisher)) return { type: 'ability', id: A.finisher, stance }; }
  if (hpR < .35) {
    const h = abil.find(id => WF.ABILITIES[id].fx.some(f => f.t === 'heal'));
    if (h) return { type: 'ability', id: h, stance: 'defensive' };
    if (S.inv.potion > 0) return { type: 'item', id: 'potion', stance: 'defensive' };
  }
  if (can(A.finisher) && sh !== 'heavy') return { type: 'ability', id: A.finisher, stance };
  if (['cast', 'heal', 'prepare', 'magic'].includes(sh)) {
    const i = abil.find(id => WF.ABILITIES[id].interrupt); if (i) return { type: 'ability', id: i, stance };
  }
  const shieldAb = abil.find(id => WF.ABILITIES[id].fx.some(f => f.t === 'shield'));
  if (shieldAb && ['heavy', 'attack', 'cast', 'magic'].includes(sh) && !WF.Combat.has(P, 'shield')) return { type: 'ability', id: shieldAb, stance: 'defensive' };
  if ((sh === 'heavy' || sh === 'attack') && (hpR < .75 || WF.util.rand() < .5)) {
    const d = abil.find(id => WF.ABILITIES[id].defend); if (d) return { type: 'ability', id: d, stance: 'defensive' };
    return { type: P.st.eva > E.acc + 5 ? 'dodge' : 'block', stance: 'defensive' };
  }
  if (sh === 'quick' && hpR < .6) return { type: 'block', stance: 'defensive' };
  if (sh === 'guard') {
    const b = abil.find(id => WF.ABILITIES[id].breaker); if (b) return { type: 'ability', id: b, stance };
    if (P.sta < P.max.sta * .5 || P.mp < P.max.mp * .4) return { type: 'recover', stance };
    const buff = abil.find(id => !OFFENSIVE(id) && !WF.ABILITIES[id].defend); if (buff) return { type: 'ability', id: buff, stance };
  }
  const off = abil.filter(OFFENSIVE).sort((a, b) => Math.max(...WF.ABILITIES[b].fx.filter(f => f.t === 'dmg').map(f => f.m * (f.hits || 1))) - Math.max(...WF.ABILITIES[a].fx.filter(f => f.t === 'dmg').map(f => f.m * (f.hits || 1))));
  if (off.length) return { type: 'ability', id: off[0], stance };
  if (P.sta < P.max.sta * .25 && P.mp < P.max.mp * .25) return { type: 'recover', stance };
  return { type: 'attack', stance };
}

function fight(cls, key, lvl, tier) {
  const S = hero(cls, lvl);
  const B = WF.Combat.start(S, [{ key, lvl, tier }]);
  let guard = 0;
  while (!B.over && guard++ < 200) { const r = WF.Combat.act(B, S, policy(B, S)); if (!r.ok) WF.Combat.act(B, S, { type: 'attack' }); }
  return { win: B.over === 'win', rounds: B.round, hp: B.P.hp / B.P.max.hp, mom: B.log.filter(l => l.t.startsWith('+')).length };
}

const tiersFor = M => M.tiers || ['normal', 'elite'];
const rows = [];
const levels = [1, 5, 10, 20, 30];
for (const tier of ['normal', 'elite', 'boss']) {
  for (const lvl of levels) {
    for (const cls of Object.keys(WF.CLASSES)) {
      let w = 0, r = 0, hp = 0, n = 0;
      for (const key in WF.MONSTERS) {
        const M = WF.MONSTERS[key];
        if (!tiersFor(M).includes(tier)) continue;
        if (tier === 'elite' && lvl < 6) continue;
        for (let i = 0; i < N; i++) { const f = fight(cls, key, lvl, tier); n++; if (f.win) { w++; r += f.rounds; hp += f.hp; } }
      }
      if (n) rows.push({ tier, lvl, cls, win: (100 * w / n).toFixed(0) + '%', rounds: (r / Math.max(1, w)).toFixed(1), hpLeft: (100 * hp / Math.max(1, w)).toFixed(0) + '%' });
    }
  }
}
console.table(rows);

if (process.argv.includes('--per-monster')) {
  const lvl = +(process.argv.find(a => a.startsWith('--lvl=')) || '--lvl=10').split('=')[1];
  const out = [];
  for (const key in WF.MONSTERS) for (const tier of tiersFor(WF.MONSTERS[key])) {
    const row = { key, tier };
    for (const cls of Object.keys(WF.CLASSES)) { let w = 0, r = 0; for (let i = 0; i < N; i++) { const f = fight(cls, key, lvl, tier); if (f.win) { w++; r += f.rounds; } } row[cls] = `${Math.round(100 * w / N)}% ${(r / Math.max(1, w)).toFixed(1)}r`; }
    out.push(row);
  }
  console.table(out);
}
