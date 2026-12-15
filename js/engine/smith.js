/* The smithy (villages and traders): upgrade, reforge and salvage equipment. No DOM.
   upgrade  +1 item level (up to your level + 2): every number on the item grows. Costs ore, scrap, gold.
   reforge  new random bonus attributes for an uncommon or better item. Costs a gem and gold. Named items keep theirs.
   salvage  break an item from your pack down into scrap, ore, and from rare items gems. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Smith = (() => {
  const RF = { common: 1, uncommon: 1.3, rare: 1.7, epic: 2.4 };
  const maxLvl = S => Math.min(WF.CONFIG.maxLevel + 2, S.lvl + 2);
  function upgradeCost(it) { return { ore: 1 + Math.floor(it.ilvl / 5), scrap: 1 + Math.floor(it.ilvl / 8), gold: Math.round((8 + 6 * it.ilvl) * RF[it.r]) }; }
  function reforgeCost(it) { return { gem: 1, gold: Math.round((20 + 5 * it.ilvl) * RF[it.r]) }; }
  const has = (S, c) => Object.entries(c).every(([k, n]) => k === 'gold' ? S.gold >= n : (S.inv[k] || 0) >= n);
  const pay = (S, c) => { for (const [k, n] of Object.entries(c)) k === 'gold' ? S.gold -= n : WF.Items.addInv(S, k, -n); };
  const missing = (S, c) => Object.entries(c).filter(([k, n]) => k === 'gold' ? S.gold < n : (S.inv[k] || 0) < n).map(([k]) => k === 'gold' ? 'gold' : WF.MATS[k].n).join(', ');

  function canUpgrade(S, it) {
    if (it.ilvl >= maxLvl(S)) return { ok: false, why: `Already as good as your level allows (item level ${maxLvl(S)}).` };
    const c = upgradeCost(it); if (!has(S, c)) return { ok: false, why: `Not enough ${missing(S, c)}.`, cost: c };
    return { ok: true, cost: c };
  }
  /* raise every number on the item by one item level */
  function raise(it) {
    const l = it.ilvl, N = it.named && WF.NAMED.find(x => x.id === it.named);
    it.st = WF.Items.make(it.base, it.r, l + 1, { mult: N && N.mult }).st;
    it.aff = it.aff.map(([k, v]) => { const flat = (WF.AFFIXES.find(a => a.stat === k) || {}).flat, g = x => flat ? 1 + .05 * (x - 1) : 1 + .15 * (x - 1); return [k, Math.max(v, Math.round(v / g(l) * g(l + 1)))]; });
    const I = WF.Items.info(it.base), a = WF.Items.matWord(I.mat, l), b = WF.Items.matWord(I.mat, l + 1);
    if (!it.named && a !== b && it.n.includes(a)) it.n = it.n.replace(a, b);
    it.ilvl = l + 1; return it;
  }
  function upgrade(S, it) { const c = canUpgrade(S, it); if (!c.ok) return c; pay(S, c.cost); raise(it); WF.Char.bump(S, 'upgrades'); WF.Char.clampRes(S); return { ok: true, it }; }

  function canReforge(S, it) {
    if (it.r === 'common') return { ok: false, why: 'Common items have no bonus attributes to reforge.' };
    if (it.named) return { ok: false, why: 'A named item keeps its own power.' };
    const c = reforgeCost(it); if (!has(S, c)) return { ok: false, why: `Not enough ${missing(S, c)}.`, cost: c };
    return { ok: true, cost: c };
  }
  function reforge(S, it) {
    const c = canReforge(S, it); if (!c.ok) return c; pay(S, c.cost);
    const n = it.aff.length, used = new Set(); it.aff = [];
    for (let i = 0; i < n; i++) { const a = WF.util.pick(WF.AFFIXES.filter(x => !used.has(x.stat))); used.add(a.stat); it.aff.push([a.stat, WF.Items.affVal(a.stat, it.ilvl)]); }
    WF.Char.clampRes(S); return { ok: true, it };
  }

  function salvageYield(it) {
    const out = { scrap: 1 + Math.floor(it.ilvl / 6) }, R = { common: 0, uncommon: .06, rare: .3, epic: .7 }[it.r];
    if (it.ilvl >= 4 || it.r !== 'common') out.ore = 1 + Math.floor(it.ilvl / 10);
    return { out, gem: R, shard: it.r === 'epic' ? 2 : it.r === 'rare' ? 1 : 0 };
  }
  function salvage(S, uid) {
    const i = S.bag.findIndex(x => x.uid === uid); if (i < 0) return { ok: false, why: 'Only items in your pack can be salvaged.' };
    const it = S.bag[i], y = salvageYield(it), got = { ...y.out };
    if (y.gem && WF.util.chance(y.gem)) got.gem = 1;
    if (y.shard) got.shard = y.shard;
    S.bag.splice(i, 1); for (const k in got) WF.Items.addInv(S, k, got[k]);
    return { ok: true, got };
  }
  return { upgradeCost, reforgeCost, canUpgrade, upgrade, canReforge, reforge, salvageYield, salvage, raise, maxLvl };
})();
