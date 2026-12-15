/* Character: creation, attributes, derived statistics, levelling. No DOM. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Char = {
  SAVE_VERSION: 4,
  LOOK: { skin: 1, hair: 1, style: 0, beard: 0 },

  /* look: {skin, hair, style, beard}. Tests and the simulator may pass a class key: that class kit,
     every calling and every skill, so the combat rules can be tested on their own. */
  create(name, look) {
    const kitOf = typeof look === 'string' ? look : null; look = kitOf ? { ...WF.Char.LOOK } : { ...WF.Char.LOOK, ...(look || {}) };
    const cls = 'wanderer';
    const S = {
      v: WF.Char.SAVE_VERSION, id: WF.util.uid(), name, cls, look, subclass: null, lvl: 1, xp: 0,
      alloc: { str: 0, dex: 0, int: 0, vit: 0 }, gold: 30,
      eq: {}, bag: [], inv: { potion: 3, tonic: 1, draught: 1 },
      free: WF.CONFIG.hero.startPoints, sp: WF.CONFIG.hero.startSkills, skills: {}, calls: { guardian: 1, wanderer: 1 }, story: { p: {}, done: {} },
      walked: 0, kills: {}, dead: {}, cd: {}, seen: {}, q: { day: '', p: {}, c: {}, v: [] }, pos: null,
      acc: { hp: 0, mp: 0, xp: 0 }, battle: null, created: Date.now()
    };
    for (const s of WF.SLOTS) S.eq[s.id] = null;
    if (!kitOf) S.eq.main = WF.Items.named('rusty_sword', 1);
    else { for (const k in WF.CLASSES) S.calls[k] = 1; for (const k in WF.CLASSES) for (const id of [...WF.CLASSES[k].abilities, WF.CLASSES[k].finisher]) S.skills[id] = 1; }
    for (const k of kitOf ? WF.CLASSES[kitOf].kit : []) {
      const it = k[0] === 'named' ? WF.Items.named(k[1], 1) : k[0] === 'base' ? WF.Items.make(k[1], 'common', 1) : WF.Items.make(k[1] + ':' + k[2], 'common', 1);
      const slot = k[0] === 'base' && k[2] === 'off' ? 'off' : WF.Items.defaultSlot(S, it);
      S.eq[slot] = it;
    }
    WF.Char.calling(S);
    const st = WF.Char.stats(S); S.hp = st.hp; S.sta = st.sta; S.mp = st.mp;
    return S;
  },

  /* lifetime counters for the guide and deeds */
  bump(S, k, n = 1) { S.stats = S.stats || {}; S.stats[k] = (S.stats[k] || 0) + n; return S.stats[k]; },

  /* your class follows your weapon; call after any change of equipment */
  calling(S) { S.cls = WF.callingFor(S.eq); return S.cls; },

  gear(S) {
    const g = {};
    for (const s in S.eq) { const it = S.eq[s]; if (!it) continue; for (const k in it.st) if (k !== 'dmg' && k !== 'spell') g[k] = (g[k] || 0) + it.st[k]; for (const [k, v] of it.aff) g[k] = (g[k] || 0) + v; }
    return g;
  },
  passives(S) { const p = []; for (const s in S.eq) { const it = S.eq[s]; if (it && it.passive) p.push(it.passive); } return p; },

  /* the same base for everyone; your spent points make the difference */
  attrs(S, g = WF.Char.gear(S)) {
    const h = WF.CONFIG.hero, o = {};
    for (const a of ['str', 'dex', 'int', 'vit']) o[a] = Math.floor(h.attrs[a] + h.growth[a] * (S.lvl - 1)) + (S.alloc[a] || 0) + (g[a] || 0);
    return o;
  },

  /* All derived statistics, plus weapon facts used by combat. */
  stats(S) {
    const g = WF.Char.gear(S), a = WF.Char.attrs(S, g), c = { base: { def: WF.CONFIG.hero.def, mres: WF.CONFIG.hero.mres } };
    const main = S.eq.main, off = S.eq.off, W = main ? WF.WEAPONS[main.base] : null, OW = off && off.base !== 'shield' ? WF.WEAPONS[off.base] : null;
    const scale = W ? W.scale : 'str';
    const wdmg = main ? main.st.dmg : 3, offDmg = OW ? off.st.dmg * .3 : 0;
    const o = {
      ...a,
      hp: Math.round(50 + a.vit * 8 + S.lvl * 5 + (g.hp || 0)),
      sta: Math.round(40 + a.str * 1.5 + a.dex * 1.5 + (g.sta || 0)),
      mp: Math.round(20 + a.int * 5 + (g.mp || 0)),
      def: Math.round(c.base.def + a.vit * .5 + (g.def || 0)),
      mres: Math.round(c.base.mres + a.int * .4 + a.vit * .2 + (g.mres || 0)),
      crit: Math.min(75, Math.round(5 + a.dex * .3 + (W?.crit || 0) + (OW ? 3 : 0) + (g.crit || 0))),
      critDmg: Math.round(150 + (W?.critDmg || 0) + (g.critDmg || 0)),
      acc: Math.round(5 + a.dex * .6 + (W?.acc || 0) + (g.acc || 0)),
      eva: Math.max(0, Math.round(3 + a.dex * .5 + (g.eva || 0))),
      pPow: Math.round(wdmg + offDmg + a[scale] * 1.6),
      sPow: Math.round((main?.st.spell || 0) + a.int * 2),
      el: main?.el || W?.el || 'blunt',
      follow: Math.min(.6, (W?.follow || 0) + (OW ? .15 : 0)),
      pen: W?.pen || 0, breaker: !!W?.breaker, bleed: W?.bleed || 0,
      blockBonus: off && off.base === 'shield' ? WF.WEAPONS.shield.block : 0,
      passives: WF.Char.passives(S)
    };
    return o;
  },

  /* skills of the school that matches your weapon, learned or not */
  abilities(S) {
    const c = WF.CLASSES[S.cls];
    return c.abilities.map(id => ({ id, ...WF.ABILITIES[id], locked: !WF.Char.knows(S, id) }));
  },
  knows: (S, id) => !!(S.skills && S.skills[id]),
  /* learned skills usable with your current weapon: finisher first */
  known(S) { const c = WF.CLASSES[S.cls]; return [c.finisher, ...c.abilities].filter(id => WF.Char.knows(S, id)); },
  schoolOf: id => Object.keys(WF.CLASSES).find(k => WF.CLASSES[k].finisher === id || WF.CLASSES[k].abilities.includes(id)),
  /* learn a skill (rank 1) or raise its rank, one skill point each */
  canLearn(S, id) {
    const A = WF.ABILITIES[id], k = WF.Char.schoolOf(id), r = WF.Skills.rank(S, id);
    if (!A || !k) return { ok: false, why: 'Unknown skill.' };
    if (r >= WF.Skills.MAX) return { ok: false, why: 'Mastered.' };
    if (!S.calls[k]) { const q = WF.STORY.find(x => x.calling === k); return { ok: false, why: `Finish the quest “${q ? q.n : '?'}” first.` }; }
    const need = WF.Skills.levelFor(id, r + 1);
    if (need > S.lvl) return { ok: false, why: `${r ? 'Rank ' + (r + 1) : 'Learning it'} requires level ${need}.`, lvl: need };
    if (!(S.sp > 0)) return { ok: false, why: 'No skill points left.' };
    return { ok: true, rank: r + 1 };
  },
  learn(S, id) { const c = WF.Char.canLearn(S, id); if (!c.ok) return c; S.skills[id] = c.rank; S.sp--; return { ok: true, rank: c.rank }; },
  /* can weapons of this base drop for you yet? */
  canFind: (S, base) => { const k = WF.CALLING[base]; return !k || !S.calls || !!S.calls[k]; },
  retrainCost: S => WF.CONFIG.hero.retrainGold * S.lvl,
  /* give back every attribute and skill point, for gold */
  retrain(S, free) {
    const cost = free ? 0 : WF.Char.retrainCost(S); if (S.gold < cost) return { ok: false, why: `Retraining costs ${cost} gold.` };
    S.gold -= cost; const h = WF.CONFIG.hero;
    S.alloc = { str: 0, dex: 0, int: 0, vit: 0 }; S.free = h.startPoints + (S.lvl - 1) * WF.CONFIG.attrPointsPerLevel;
    S.skills = {}; S.sp = h.startSkills + (S.lvl - 1) * h.skillsPerLevel;
    WF.Char.clampRes(S); return { ok: true };
  },
  /* a defeated monster counts for open calling quests; returns the quests that just completed */
  storyKill(S, key) {
    const M = WF.MONSTERS[key], out = []; if (!M) return out;
    for (const q of WF.STORY) {
      if (S.story.done[q.id] || S.lvl < q.minL || (S.story.p[q.id] || 0) >= q.goal) continue;
      const m = q.match; if (m.keys && !m.keys.includes(key)) continue; if (m.fam && !m.fam.includes(M.fam)) continue;
      S.story.p[q.id] = (S.story.p[q.id] || 0) + 1; if (S.story.p[q.id] >= q.goal) out.push(q);
    }
    return out;
  },
  claimStory(S, id) {
    const q = WF.STORY.find(x => x.id === id); if (!q || S.story.done[id] || (S.story.p[id] || 0) < q.goal) return { ok: false };
    if (S.bag.length >= WF.CONFIG.loot.bagSize) return { ok: false, why: 'Your pack is full.' };
    S.story.done[id] = 1; S.calls[q.calling] = 1; const it = WF.Items.named(q.reward, S.lvl); S.bag.push(it); return { ok: true, it, q };
  },

  need: l => WF.CONFIG.xpToNext(l),

  /* Returns number of levels gained. src is kept for future statistics. */
  gainXp(S, x, src) {
    if (S.lvl >= WF.CONFIG.maxLevel) return 0;
    S.xp += Math.round(x); let up = 0;
    while (S.lvl < WF.CONFIG.maxLevel && S.xp >= WF.Char.need(S.lvl)) { S.xp -= WF.Char.need(S.lvl); S.lvl++; S.free += WF.CONFIG.attrPointsPerLevel; S.sp = (S.sp || 0) + WF.CONFIG.hero.skillsPerLevel; up++; }
    if (S.lvl >= WF.CONFIG.maxLevel) S.xp = 0;
    if (up) { const st = WF.Char.stats(S); S.hp = st.hp; S.sta = st.sta; S.mp = st.mp; }
    return up;
  },

  spend(S, attr) { if (S.free > 0 && attr in S.alloc) { S.alloc[attr]++; S.free--; return true; } return false; },

  /* keep current resources within the (possibly changed) maximums */
  clampRes(S) { const st = WF.Char.stats(S); S.hp = Math.min(S.hp, st.hp); S.sta = Math.min(S.sta ?? st.sta, st.sta); S.mp = Math.min(S.mp ?? st.mp, st.mp); return st; }
};
