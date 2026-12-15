/* Item generation, equipping, values and loot. No DOM. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Items = {
  /* base keys: weapon key ('sword1'), 'shield', '<weight>:<slot>' ('plate:chest'), 'back', 'amulet', 'ring', 'crown' */
  info(base) {
    if (WF.WEAPONS[base]) { const w = WF.WEAPONS[base]; return { kind: base === 'shield' ? 'shield' : 'weapon', slot: w.off ? 'off' : 'main', w, icon: w.icon, mat: w.mat, noun: w.noun }; }
    if (base.includes(':')) { const [wt, slot] = base.split(':'), W = WF.ARMOUR.weights[wt]; return { kind: 'armour', slot, wt, W, icon: WF.ARMOUR.icons[slot], mat: W.mat, noun: W.nouns[slot] }; }
    if (WF.TRINKETS[base]) { const t = WF.TRINKETS[base]; return { kind: 'trinket', slot: base, t, icon: t.icon, mat: t.mat, noun: t.noun }; }
    if (WF.SPECIAL_BASES[base]) { const t = WF.SPECIAL_BASES[base]; return { kind: 'trinket', slot: t.slot, t, icon: t.icon, mat: 'jewel', noun: 'Crown', anyone: 1 }; }
    throw new Error('Unknown item base ' + base);
  },
  matWord(mat, l) { const a = WF.MATERIALS[mat] || WF.MATERIALS.metal; return a[Math.min(a.length - 1, Math.floor((l - 1) / 8))]; },

  make(base, r = 'common', ilvl = 1, opts = {}) {
    const I = WF.Items.info(base), R = WF.RARITY[r], m = WF.ilvlMult(ilvl) * R.mult * (opts.mult || 1), st = {};
    const rd = x => Math.max(1, Math.round(x * m));
    if (I.kind === 'weapon') { st.dmg = rd(I.w.dmg); if (I.w.spell) st.spell = rd(I.w.spell); if (I.w.mp) st.mp = rd(I.w.mp); }
    else if (I.kind === 'shield') { st.def = rd(I.w.def); }
    else if (I.kind === 'armour') { const s = WF.ARMOUR.share[I.slot]; for (const k of ['def', 'mres', 'mp', 'eva']) if (I.W[k]) { const v = I.W[k] * s * m; st[k] = k === 'eva' ? Math.round(v * 10) / 10 : Math.round(v); if (!st[k]) delete st[k]; } }
    else for (const k in I.t.base) st[k] = rd(I.t.base[k]);
    const it = { uid: WF.util.uid(), base, slot: I.slot, r, ilvl, st, aff: [], n: opts.n || (WF.Items.matWord(I.mat, ilvl) + ' ' + I.noun) };
    if (I.wt) it.wt = I.wt;
    if (opts.el) it.el = opts.el;
    const fixed = opts.aff || [];
    for (const [k, v] of fixed) it.aff.push([k, WF.Items.affVal(k, ilvl, v)]);
    const want = R.affixes - fixed.length;
    const used = new Set(fixed.map(a => a[0]));
    for (let i = 0; i < want; i++) {
      const pool = WF.AFFIXES.filter(a => !used.has(a.stat)); const a = WF.util.pick(pool); used.add(a.stat);
      it.aff.push([a.stat, WF.Items.affVal(a.stat, ilvl)]);
      if (i === 0 && !opts.n && r !== 'common') it.n += ' ' + a.sfx;
    }
    if (opts.passive) it.passive = opts.passive;
    else if (R.passive) { const p = Object.keys(WF.PASSIVES).filter(k => WF.PASSIVES[k].random); it.passive = WF.util.pick(p); if (!opts.n) it.n = 'Runed ' + it.n; }
    if (opts.named) it.named = opts.named;
    return it;
  },
  affVal(stat, ilvl, fixed) {
    const a = WF.AFFIXES.find(x => x.stat === stat); const base = fixed ?? WF.util.ri(a.v[0], a.v[1]);
    return a.flat ? Math.round(base * (1 + .05 * (ilvl - 1))) : Math.round(base * (1 + .15 * (ilvl - 1)));
  },
  named(id, ilvl) { const d = WF.NAMED.find(x => x.id === id); return WF.Items.make(d.base, d.r, Math.max(ilvl, d.minL), { n: d.n, aff: d.aff, passive: d.passive, el: d.el, named: id, mult: d.mult }); },

  value(it) { return Math.round(WF.RARITY[it.r].value * (1 + it.ilvl * .25)); },

  /* Which slot an item goes to by default. */
  defaultSlot(S, it) {
    if (it.slot === 'ring') return !S.eq.ring1 ? 'ring1' : !S.eq.ring2 ? 'ring2' : 'ring1';
    return it.slot;
  },
  slotsFor(S, it) {
    if (it.slot === 'ring') return ['ring1', 'ring2'];
    if (it.slot === 'main' && WF.WEAPONS[it.base].offOk) return ['main', 'off'];
    return [it.slot];
  },
  canEquip(S, it) {
    /* anyone may wear anything: the weapon decides your calling */
    if (it.ilvl > S.lvl + 2) return { ok: false, why: `Requires level ${it.ilvl - 2}.` };
    return { ok: true };
  },
  /* Equip from bag. Returns {ok, why}. Handles two-handed weapons and the off hand. */
  equip(S, uid, slot) {
    const i = S.bag.findIndex(x => x.uid === uid); if (i < 0) return { ok: false, why: 'Item not found.' };
    const it = S.bag[i], chk = WF.Items.canEquip(S, it); if (!chk.ok) return chk;
    slot = slot || WF.Items.defaultSlot(S, it);
    if (!WF.Items.slotsFor(S, it).includes(slot)) return { ok: false, why: 'That item does not fit there.' };
    const back = [];
    if (S.eq[slot]) back.push(S.eq[slot]);
    if (slot === 'main' && WF.WEAPONS[it.base]?.hands === 2 && S.eq.off) { back.push(S.eq.off); S.eq.off = null; }
    if (slot === 'off' && S.eq.main && WF.WEAPONS[S.eq.main.base]?.hands === 2) { back.push(S.eq.main); S.eq.main = null; }
    if (S.bag.length - 1 + back.length > WF.CONFIG.loot.bagSize) return { ok: false, why: 'Your pack is too full.' };
    S.bag.splice(i, 1); S.eq[slot] = it; S.bag.push(...back);
    WF.Char.calling(S); WF.Char.clampRes(S); return { ok: true };
  },
  unequip(S, slot) {
    if (!S.eq[slot]) return { ok: false };
    if (S.bag.length >= WF.CONFIG.loot.bagSize) return { ok: false, why: 'Your pack is full.' };
    S.bag.push(S.eq[slot]); S.eq[slot] = null; WF.Char.calling(S); WF.Char.clampRes(S); return { ok: true };
  },
  addToBag(S, it) { if (S.bag.length >= WF.CONFIG.loot.bagSize) return false; S.bag.push(it); return true; },
  addInv(S, k, n = 1) { S.inv[k] = (S.inv[k] || 0) + n; if (S.inv[k] <= 0) delete S.inv[k]; },

  /* Stat lines for display: [[label, value, isAffix]] */
  lines(it) {
    const L = [], lab = k => (WF.STATS.find(s => s.id === k) || { n: k }).n, pct = k => (WF.STATS.find(s => s.id === k) || {}).pct;
    if (it.st.dmg) L.push(['Damage', it.st.dmg]);
    if (it.st.spell) L.push(['Spell Power', it.st.spell]);
    for (const k in it.st) if (k !== 'dmg' && k !== 'spell') L.push([lab(k), (it.st[k] > 0 ? '+' : '') + it.st[k]]);
    for (const [k, v] of it.aff) L.push([lab(k), '+' + v + (pct(k) ? '%' : ''), 1]);
    return L;
  },
  weaponTraits(it) {
    const W = WF.WEAPONS[it.base]; if (!W || it.base === 'shield') return it.base === 'shield' ? ['Blocks 15% more damage'] : [];
    const t = [W.hands === 2 ? 'Two-handed' : 'One-handed', 'Damage type: ' + (it.el || W.el)];
    if (W.follow) t.push(`${Math.round(W.follow * 100)}% chance of a quick follow-up strike`);
    if (W.crit) t.push(`+${W.crit}% critical chance`); if (W.critDmg) t.push(`+${W.critDmg}% critical damage`);
    if (W.pen) t.push(`Ignores ${Math.round(W.pen * 100)}% of armour`);
    if (W.breaker) t.push('Basic attacks break a Defensive Stance');
    if (W.bleed) t.push(`${Math.round(W.bleed * 100)}% chance to cause Bleeding`);
    if (W.acc) t.push(`${W.acc > 0 ? '+' : ''}${W.acc} accuracy`);
    if (W.scale) t.push('Scales with ' + { str: 'Strength', dex: 'Dexterity', int: 'Intelligence' }[W.scale]);
    return t;
  }
};

WF.Loot = {
  rarityWeights(l, tier) {
    const band = WF.CONFIG.loot.bands.find(b => l <= b.max) || WF.CONFIG.loot.bands[WF.CONFIG.loot.bands.length - 1];
    const w = { ...band.w }, k = WF.CONFIG.loot.tierShift[tier] || 0;
    if (k) { w.common /= (1 + k); w.uncommon *= (1 + .3 * k); w.rare *= (1 + k); w.epic *= (1 + 1.5 * k); }
    if (tier === 'boss' && l >= 11) w.epic += 100 * WF.CONFIG.loot.epicFloorBoss;
    return w;
  },
  rollRarity(l, tier) { const w = WF.Loot.rarityWeights(l, tier); return WF.util.wpick(WF.RARITY_ORDER.map(r => [r, w[r]]), x => x[1])[0]; },
  randomBase(S) {
    const c = WF.CLASSES[S.cls], u = WF.util;
    const roll = u.rand();
    if (roll < .38) {
      /* weapons of a calling you have not earned yet do not drop */
      const ok = k => WF.Char.canFind(S, k), own = c.weapons.filter(ok), all = Object.keys(WF.WEAPONS).filter(ok);
      return u.pick(u.chance(.65) && own.length ? own : all);
    }
    if (roll < .85) { const wt = u.chance(.7) ? u.pick(c.armour) : u.pick(Object.keys(WF.ARMOUR.weights)); return wt + ':' + u.pick(Object.keys(WF.ARMOUR.share)); }
    return u.pick(['back', 'amulet', 'ring', 'ring']);
  },
  item(S, l, tier = 'normal', r) {
    r = r || WF.Loot.rollRarity(l, tier);
    const named = WF.NAMED.filter(n => n.r === r && n.minL <= l && !n.noDrop && (!WF.WEAPONS[n.base] || WF.Char.canFind(S, n.base)));
    if (named.length && WF.util.chance(r === 'epic' ? .4 : .2)) return WF.Items.named(WF.util.pick(named).id, l);
    return WF.Items.make(WF.Loot.randomBase(S), r, l);
  },
  /* Rewards for defeating a monster instance (E from combat). */
  roll(S, E, biome) {
    const T = WF.CONFIG.tiers[E.tier], F = WF.FAMILIES[E.fam], u = WF.util, out = { xp: 0, gold: 0, items: [], mats: {} };
    out.xp = Math.round(WF.CONFIG.monsterXp(E.lvl) * T.xp);
    out.gold = Math.round(WF.CONFIG.monsterGold(E.lvl) * T.gold * (F.gold || 1) * (.7 + u.rand() * .6));
    for (const [k, ch, a, b] of F.loot) if (u.chance(ch)) out.mats[k] = (out.mats[k] || 0) + u.ri(a, b) * (E.tier === 'normal' ? 1 : 2);
    if (u.chance(.25)) out.mats.herb = (out.mats.herb || 0) + 1;
    const BI = biome && WF.BIOMES && WF.BIOMES[biome];
    if (BI) for (const [k, ch, a, b] of BI.loot) if (u.chance(ch)) out.mats[k] = (out.mats[k] || 0) + u.ri(a, b);
    const n = WF.CONFIG.loot.itemCount[E.tier];
    for (let i = 0; i < n; i++) if (u.chance(WF.CONFIG.loot.itemChance[E.tier])) out.items.push(WF.Loot.item(S, E.lvl, E.tier));
    if (E.champ) { const ord = WF.RARITY_ORDER; out.gold *= 2; if (!out.items.some(i => ord.indexOf(i.r) >= 2)) out.items.push(WF.Loot.item(S, E.lvl, 'elite', E.lvl >= 14 && u.chance(.25) ? 'epic' : 'rare')); }
    if (WF.Events && WF.Events.bloodMoon()) { out.xp = Math.round(out.xp * 1.5); out.gold = Math.round(out.gold * 1.5); }
    if (E.tier === 'boss') {
      const floor = E.lvl >= 11 && u.chance(E.lvl >= 21 ? .35 : .2) ? 'epic' : E.lvl >= 6 ? 'rare' : 'uncommon';
      const ord = WF.RARITY_ORDER;
      if (!out.items.some(i => ord.indexOf(i.r) >= ord.indexOf(floor))) out.items.push(WF.Loot.item(S, E.lvl, 'boss', floor));
    }
    return out;
  }
};
