/* Intent & Momentum Combat. Pure rules: no DOM, state is plain JSON (saved every round).
   Round: enemy shows intent → player sets stance + one action → Quick Attacks resolve first,
   then the player's action, then the enemy's action → end of round (statuses, cooldowns, regen). */
var WF = globalThis.WF = globalThis.WF || {};
WF.Combat = (() => {
  const C = () => WF.CONFIG.combat, U = WF.util;
  const has = (u, id) => !!(u.status[id] && u.status[id].dur > 0);
  const isCC = u => has(u, 'stunned') || has(u, 'frozen');
  const move = (E, id) => WF.MONSTERS[E.key].moves.find(m => m.id === id);
  const HIDDEN = { heavy: 'attack', quick: 'attack', cast: 'magic', heal: 'magic', guard: 'brace', prepare: 'brace' };

  function log(B, t, c = 's') { B.log.push({ t, c, r: B.round }); if (B.log.length > 40) B.log.shift(); }
  function ev(B, e) { B.ev.push(e); }

  function mkEnemy(spec) {
    const M = WF.MONSTERS[spec.key], F = WF.FAMILIES[M.fam], T = WF.CONFIG.tiers[spec.tier], G = WF.CONFIG.monsterGrowth, L = spec.lvl;
    const g = (v, k) => v * (1 + G[k] * (L - 1));
    const resist = [...F.resist, ...(M.resist || [])];
    const hp = Math.round(g(M.base.hp, 'hp') * T.hp);
    return {
      biome: spec.biome || null, key: spec.key, id: spec.id || null, n: spec.champ ? `${M.n} ${spec.champ}` : M.n, champ: spec.champ || null, fam: M.fam, tier: spec.tier, lvl: L, art: M.art, tint: M.tint || null,
      hp, max: hp, atk: Math.round(g(M.base.atk, 'atk') * T.dmg), def: Math.round(g(M.base.def, 'def')), mres: Math.round(g(M.base.mres, 'mres')),
      acc: Math.round(M.base.acc + G.acc * (L - 1)), eva: Math.round(M.base.eva + G.eva * (L - 1)),
      weak: [...F.weak, ...(M.weak || [])].filter(e => !resist.includes(e)), resist, immune: [...F.immune, ...(M.immune || [])],
      hide: T.hide + (M.hide || 0), status: {}, intent: null, pending: null, lastIntent: null, guarding: false, preparing: false, interrupted: false
    };
  }
  function mkPlayer(S) {
    const st = WF.Char.stats(S);
    return { n: S.name, cls: S.cls, lvl: S.lvl, st, hp: Math.max(1, Math.round(Math.min(S.hp, st.hp))), sta: Math.round(Math.min(S.sta ?? st.sta, st.sta)), mp: Math.round(Math.min(S.mp ?? st.mp, st.mp)),
      max: { hp: st.hp, sta: st.sta, mp: st.mp }, status: {}, cds: {}, mom: 0, stance: 'balanced', firstAttack: true, critMomRound: -1 };
  }

  /* ---------- helpers ---------- */
  function mitig(d, attLvl, pen = 0) { const v = Math.max(0, d * (1 - pen)); return Math.min(C().maxMitigation, v / (v + C().defK + C().defPerLevel * attLvl)); }
  function mult(u, key) { let m = 1; for (const id in u.status) { const S = WF.STATUS[id]; if (has(u, id) && S[key]) m *= S[key]; } return m; }
  function gainMom(B, n, why) {
    if (n <= 0) return; const P = B.P, before = P.mom; P.mom = Math.min(C().momentumMax, P.mom + n);
    if (P.mom > before) { ev(B, { mom: P.mom - before }); log(B, `+${P.mom - before} Momentum (${why})`, 'g'); }
  }
  function hurt(u, dmg) {
    if (has(u, 'shield')) { const s = u.status.shield, a = Math.min(s.val, dmg); s.val -= a; dmg -= a; if (s.val <= 0) delete u.status.shield; }
    u.hp = Math.max(0, u.hp - dmg); return dmg;
  }
  function heal(B, u, amt, isP) {
    let m = has(u, 'poison') ? .5 : 1;
    if (isP && u.st.passives.includes('elderheart')) m *= 1.2;
    const max = isP ? u.max.hp : u.max, h = Math.max(0, Math.min(max - u.hp, Math.round(amt * m)));
    u.hp += h; return h;
  }
  function addShield(u, val, dur = 3) { const c = u.status.shield; u.status.shield = { dur: Math.max(dur, c?.dur || 0), val: Math.round((c?.val || 0) + val) }; }
  function apply(B, u, isE, id, dur, pow, srcPow, ch = 1) {
    const S = WF.STATUS[id];
    if (isE && u.immune.includes(id)) { log(B, `${u.n} is immune to ${S.n}.`); return false; }
    if (S.cc) { if (has(u, 'resolve')) { log(B, `${isE ? u.n : 'You'} resist${isE ? 's' : ''} ${S.n} (Resolve).`); return false; } if (isE && u.tier === 'boss') ch *= C().bossCcMult; }
    if (!U.chance(ch)) return false;
    const cur = u.status[id], val = S.dot || id === 'minion' ? Math.max(1, Math.round(srcPow * (pow || .3))) : 0;
    const d = S.cc || S.dot || id === 'minion' ? dur : dur + 1; /* buffs and debuffs last N full rounds after this one */
    u.status[id] = { dur: Math.max(cur?.dur || 0, d), val: Math.max(cur?.val || 0, val) };
    if (id === 'frozen') delete u.status.burning;
    log(B, `${isE ? u.n + ' is' : 'You are'} ${S.n.toLowerCase()}${S.cc || S.dot ? '' : ''} (${dur}).`, isE ? 'p' : 'e');
    return true;
  }
  function consumeCC(u) { delete u.status.stunned; delete u.status.frozen; u.status.resolve = { dur: C().resolveTurns + 1, val: 0 }; }

  /* ---------- enemy planning ---------- */
  function plan(B) {
    const E = B.E, M = WF.MONSTERS[E.key];
    E.guarding = false; E.preparing = false; E.interrupted = false;
    if (isCC(E)) { E.intent = { move: null, shown: 'stunned' }; return; }
    let mv, fromPending = false;
    if (E.pending) { mv = move(E, E.pending); E.pending = null; fromPending = true; }
    if (!mv) {
      const r = E.hp / E.max;
      const opts = M.moves.filter(m => m.w > 0).map(m => {
        let w = m.w;
        if (m.intent === 'heal') w = r > .8 ? 0 : r < .5 ? w * 3 : w;
        if (['guard', 'prepare', 'heal'].includes(m.intent) && E.lastIntent === m.intent) w = 0;
        if (m.summon && has(E, 'minion')) w = 0;
        return { m, w };
      });
      mv = U.wpick(opts).m;
    }
    if (mv.intent === 'guard') E.guarding = true;
    if (mv.intent === 'prepare') E.preparing = true;
    const hidden = !fromPending && U.chance(E.hide);
    E.intent = { move: mv.id, shown: hidden ? HIDDEN[mv.intent] : mv.intent, hidden };
    E.lastIntent = mv.intent;
  }

  /* ---------- player attacks ---------- */
  function playerHit(B, fx, ab, ctx, label) {
    const P = B.P, E = B.E, st = P.st, spell = fx.src === 'spell' || fx.power;
    const el = fx.el || (spell ? 'arcane' : st.el), hits = fx.hits || 1, stealth = has(P, 'stealth');
    let total = 0, crits = 0, misses = 0, landed = 0;
    for (let h = 0; h < hits && E.hp > 0; h++) {
      if (!spell && !stealth) { const hc = U.clamp(C().hitBase + st.acc - E.eva, C().hitMin, C().hitMax); if (!U.chance(hc / 100)) { misses++; ev(B, { to: 'E', miss: 1, spell, el, h }); continue; } }
      landed++;
      const power = fx.power || (spell ? st.sPow : st.pPow);
      let raw = power * (fx.m || 1) * (1 + (U.rand() * 2 - 1) * C().variance);
      if (fx.missingHp) raw *= 1 + (1 - P.hp / P.max.hp);
      if (fx.execute && E.hp / E.max < fx.execute.below) raw *= fx.execute.mult;
      const crit = fx.crit === 'always' || stealth || (P.firstAttack && st.passives.includes('dawn')) || U.chance((st.crit + (fx.critBonus || 0)) / 100);
      if (crit) { raw *= st.critDmg / 100; crits++; }
      raw *= 1 - mitig(spell ? E.mres : E.def, P.lvl, Math.min(.9, (fx.pen || 0) + (spell ? 0 : st.pen)));
      if (E.weak.includes(el)) { raw *= C().weakMult; if (!ctx.weak) { ctx.weak = 1; ctx.weakEl = el; } }
      else if (E.resist.includes(el)) { raw *= C().resistMult; ctx.resist = el; }
      if (st.passives.includes('dawn') && E.fam === 'undead') raw *= 1.4;
      raw *= C().stance[P.stance].dealt * mult(P, 'dealt') * mult(E, 'taken');
      if (E.guarding) {
        if (ab?.breaker || (!ab && st.breaker) || fx.breaker) { E.guarding = false; ctx.broke = 1; }
        else { raw *= 1 - (spell ? C().guardReductionSpell : C().guardReduction); ctx.guarded = 1; }
      }
      if (E.preparing) raw *= C().prepareExposed;
      const dmg = Math.max(1, Math.round(raw));
      hurt(E, dmg); total += dmg; ev(B, { to: 'E', v: dmg, crit, spell, el, h });
      if (el === 'fire' && has(E, 'frozen')) { delete E.status.frozen; log(B, `${E.n} thaws.`); }
      if (el === 'frost' && has(E, 'burning')) delete E.status.burning;
      if (st.passives.includes('lifesteal')) heal(B, P, dmg * .06, true);
      if (crit && st.passives.includes('venomcrit')) apply(B, E, true, 'poison', 3, .4, st.pPow);
      if (st.passives.includes('thunder') && U.chance(.15)) apply(B, E, true, 'stunned', 1, 0, 0);
      if (crit && st.passives.includes('momentum') && P.critMomRound !== B.round) { P.critMomRound = B.round; gainMom(B, 1, 'critical hit'); }
    }
    if (landed && stealth) delete P.status.stealth;
    if (landed) P.firstAttack = false;
    let t = `${label}: ${total ? total + ' damage' : 'miss'}`;
    if (hits > 1) t += ` (${landed}/${hits} hits)`;
    if (crits) t += crits > 1 ? `, ${crits} critical hits` : ', critical hit';
    if (ctx.guarded && !ctx.broke) t += ', guarded';
    log(B, t + '.', 'p');
    if (ctx.broke && !ctx.brokeLogged) { ctx.brokeLogged = 1; log(B, `You break the ${E.n}’s guard!`, 'g'); gainMom(B, C().momentum.breakGuard, 'guard broken'); }
    if (ctx.weak && !ctx.weakLogged && landed) { ctx.weakLogged = 1; log(B, `It is weak to ${ctx.weakEl}!`, 'g'); gainMom(B, C().momentum.weakness, 'weakness'); }
    if (ctx.resist && !ctx.resistLogged && landed) { ctx.resistLogged = 1; log(B, `It resists ${ctx.resist}.`); }
    ctx.landed = (ctx.landed || 0) + landed; ctx.total = (ctx.total || 0) + total;
    return total;
  }

  function canUse(B, S, id) {
    const ab = WF.ABILITIES[id] && WF.Skills.get(S, id), P = B.P;
    if (!ab) return { ok: false, why: 'Unknown ability.' };
    if (S.skills && !S.skills[id]) return { ok: false, why: 'You have not learned this skill.' };
    if ((ab.unlock || 1) > S.lvl) return { ok: false, why: `Unlocks at level ${ab.unlock}.` };
    if (ab.finisher) return P.mom >= C().finisherCost ? { ok: true } : { ok: false, why: `Needs ${C().finisherCost} Momentum.` };
    if (P.cds[id]) return { ok: false, why: `Ready in ${P.cds[id]} round${P.cds[id] > 1 ? 's' : ''}.` };
    if (ab.cost?.sta && P.sta < ab.cost.sta) return { ok: false, why: 'Not enough stamina.' };
    if (ab.cost?.mp && P.mp < ab.cost.mp) return { ok: false, why: 'Not enough mana.' };
    return { ok: true };
  }

  function useAbility(B, S, ab, mv) {
    const P = B.P, E = B.E, ctx = {};
    if (ab.finisher) P.mom -= C().finisherCost;
    else { if (ab.cost?.sta) P.sta -= ab.cost.sta; if (ab.cost?.mp) P.mp -= ab.cost.mp; if (ab.cd) P.cds[ab.id] = ab.cd + 1; }
    const dmgFx = ab.fx.find(f => f.t === 'dmg'), srcPow = dmgFx?.src === 'spell' ? P.st.sPow : P.st.pPow;
    if (ab.defend) log(B, `${ab.n}: you brace for the attack.`, 'p');
    for (const fx of ab.fx) {
      if (fx.t === 'dmg') playerHit(B, fx, ab, ctx, ab.n);
      else if (fx.t === 'status') {
        const self = fx.on === 'self';
        if (!self && dmgFx && !ctx.landed) continue;
        if (!self && E.hp <= 0) continue;
        apply(B, self ? P : E, !self, fx.id, fx.dur, fx.pow, srcPow, fx.ch ?? 1);
      }
      else if (fx.t === 'heal') { const h = heal(B, P, fx.pct ? P.max.hp * fx.pct : P.st.sPow * fx.m, true); ev(B, { to: 'P', heal: h }); log(B, `${ab.n}: +${h} health.`, 'p'); }
      else if (fx.t === 'shield') { const v = fx.pct ? P.max.hp * fx.pct : P.st.sPow * fx.m; addShield(P, v); log(B, `${ab.n}: a shield of ${Math.round(v)} surrounds you.`, 'p'); }
      else if (fx.t === 'momentum') gainMom(B, fx.n, ab.n);
      else if (fx.t === 'cleanse') { for (const id in P.status) if (WF.STATUS[id].bad && !WF.STATUS[id].cc) delete P.status[id]; log(B, 'Your ailments fade.', 'p'); }
    }
    if (!ab.fx.length && !ab.defend) log(B, ab.n + '.', 'p');
    const landed = !dmgFx || ctx.landed;
    if (ab.interrupt && landed && mv && ['cast', 'heal', 'prepare'].includes(mv.intent) && !E.interrupted && E.hp > 0) {
      E.interrupted = true; E.preparing = false;
      log(B, `You interrupt ${mv.n}!`, 'g');
      gainMom(B, C().momentum.interrupt + (ab.spellBonus && mv.intent === 'cast' ? 1 : 0), 'interrupt');
    }
  }

  function useItem(B, S, k) {
    const P = B.P, it = WF.CONSUMABLES[k]; if (!it || !(S.inv[k] > 0)) return false;
    WF.Items.addInv(S, k, -1); const u = it.use;
    if (u.heal) { const h = heal(B, P, P.max.hp * u.heal, true); ev(B, { to: 'P', heal: h }); log(B, `${it.n}: +${h} health.`, 'p'); }
    if (u.mana) { const v = Math.min(P.max.mp - P.mp, Math.round(P.max.mp * u.mana)); P.mp += v; log(B, `${it.n}: +${v} mana.`, 'p'); }
    if (u.stamina) { const v = Math.min(P.max.sta - P.sta, Math.round(P.max.sta * u.stamina)); P.sta += v; log(B, `${it.n}: +${v} stamina.`, 'p'); }
    if (u.cleanse) { for (const id of u.cleanse) delete P.status[id]; log(B, `${it.n}: you feel clean.`, 'p'); }
    if (u.thrown) { const ctx = {}; playerHit(B, { m: 1, power: 22 + 9 * P.lvl, el: u.thrown }, null, ctx, it.n); if (u.burn && ctx.landed && B.E.hp > 0) apply(B, B.E, true, 'burning', 3, .5, 22 + 9 * P.lvl, u.burn); }
    return true;
  }

  /* ---------- enemy actions ---------- */
  function enemyAct(B, S, mv, def) {
    const P = B.P, E = B.E;
    /* bosses fly into a rage when badly hurt: they hit harder for the rest of the fight */
    if (E.tier === 'boss' && !E.enraged && E.hp > 0 && E.hp <= E.max * .5) { E.enraged = 1; ev(B, { enrage: 1 }); log(B, `${E.n} is enraged! Its blows grow heavier.`, 'e'); }
    if (mv.intent === 'guard') { log(B, `${E.n} holds its guard.`, 'e'); return; }
    if (mv.intent === 'prepare') { log(B, `${E.n} is ready to unleash ${move(E, mv.then).n}!`, 'e'); return; }
    if (mv.heal) { const h = heal(B, E, E.max * mv.heal, false); ev(B, { to: 'E', heal: h }); log(B, `${E.n}: ${mv.n}, +${h} health.`, 'e'); }
    if (mv.summon) { E.status.minion = { dur: mv.summon.dur, val: Math.max(1, Math.round(E.atk * mv.summon.pow)) }; log(B, `${E.n} summons a shade!`, 'e'); }
    if (!mv.m) return;
    const spell = mv.src === 'spell', kind = mv.intent, hits = mv.hits || 1;
    let dodged = false;
    if (def?.type === 'dodge') {
      let ch = C().dodgeBase + (P.st.eva - E.acc) * 1.2 + (kind === 'heavy' ? C().dodgeHeavy : kind === 'quick' ? C().dodgeQuick : spell ? C().dodgeSpell : 0) + (def.bonus || 0) + (has(P, 'stealth') ? 20 : 0);
      dodged = U.chance(U.clamp(ch, C().dodgeMin, C().dodgeMax) / 100);
      if (dodged) {
        ev(B, { to: 'P', dodge: 1, spell, el: mv.el || null }); log(B, `You dodge ${mv.n}!`, 'g');
        gainMom(B, (kind === 'heavy' ? C().momentum.dodgeHeavy : C().momentum.dodgeOther) + (P.stance === 'defensive' ? C().stance.defensive.momentumBonus : 0) + (def.momentum || 0), 'dodge');
        return;
      }
      log(B, 'You try to dodge, but too late.', 'e');
    }
    const blocking = def?.type === 'block';
    let total = 0, landed = 0, crits = 0;
    for (let h = 0; h < hits; h++) {
      if (!spell && !blocking) { const hc = U.clamp(C().hitBase + E.acc - P.st.eva - (has(P, 'stealth') ? 40 : 0), C().hitMin, C().hitMax); if (!U.chance(hc / 100)) { ev(B, { to: 'P', miss: 1, spell, el: mv.el || null }); continue; } }
      landed++;
      let raw = E.atk * mv.m * (1 + (U.rand() * 2 - 1) * C().variance);
      if (U.chance(.05)) { raw *= 1.5; crits++; }
      raw *= 1 - mitig(spell ? P.st.mres : P.st.def, E.lvl);
      raw *= mult(E, 'dealt') * mult(P, 'taken') * C().stance[P.stance].taken * (E.enraged ? 1.2 : 1);
      if (blocking) raw *= 1 - (spell ? (def.mult ? .5 : C().block.spell) : Math.min(.92, (def.mult || C().block.phys) + P.st.blockBonus));
      const dmg = Math.max(1, Math.round(raw)), real = hurt(P, dmg); total += dmg;
      ev(B, { to: 'P', v: dmg, crit: false, block: blocking, spell, el: mv.el || null, h });
      if (!spell && P.st.passives.includes('thorns')) hurt(E, Math.round(dmg * .15));
      if (mv.leech) heal(B, E, dmg * mv.leech, false);
    }
    let t = `${E.n}: ${mv.n}, ${landed ? total + ' damage' : 'misses'}`;
    if (hits > 1 && landed) t += ` (${landed}/${hits} hits)`;
    if (crits) t += ', critical';
    if (blocking && landed) t += ' (blocked)';
    log(B, t + '.', 'e');
    if (blocking && landed) {
      if (!spell) {
        gainMom(B, (kind === 'heavy' ? C().momentum.blockHeavy : C().momentum.blockQuick) + (P.stance === 'defensive' ? C().stance.defensive.momentumBonus : 0), 'block');
        if (P.st.passives.includes('oath')) { const hh = heal(B, P, P.max.hp * .06, true); log(B, `Your oath restores ${hh} health.`, 'g'); }
        if (def.counter && P.hp > 0 && E.hp > 0) playerHit(B, { m: def.counter }, null, {}, 'Counterattack');
      }
    }
    if (landed && !(blocking && !spell)) for (const [id, dur, ch] of mv.fx || []) apply(B, P, false, id, dur, .35, E.atk, ch);
    if (landed && mv.drain) { const d = Math.min(P.mp, Math.round(mv.drain * (1 + .15 * (E.lvl - 1)))); P.mp -= d; if (d) log(B, `It drains ${d} mana.`, 'e'); }
    if (landed && mv.steal && S) { const g = Math.min(S.gold, U.ri(2, 5) + E.lvl); S.gold -= g; B.stolen = (B.stolen || 0) + g; if (g) log(B, `It snatches ${g} gold!`, 'e'); }
  }

  /* ---------- round end ---------- */
  function endRound(B) {
    const P = B.P, E = B.E;
    for (const [u, isP] of [[P, true], [E, false]]) {
      for (const id of Object.keys(u.status)) {
        const S = WF.STATUS[id], s = u.status[id];
        if (S.dot && s.dur > 0) { hurt(u, s.val); ev(B, { to: isP ? 'P' : 'E', v: s.val, dot: id }); log(B, `${S.n}: ${s.val} damage to ${isP ? 'you' : u.n}.`, isP ? 'e' : 'p'); }
        if (S.hot && s.dur > 0) { const h = heal(B, u, (isP ? u.max.hp : u.max) * S.hot, isP); if (h) log(B, `${S.n}: +${h} health${isP ? '' : ' to ' + u.n}.`, isP ? 'p' : 'e'); }
        if (id === 'minion' && s.dur > 0 && !isP) { const d = Math.max(1, Math.round(s.val * (1 - mitig(P.st.mres, E.lvl)))); hurt(P, d); log(B, `The shade strikes you: ${d} damage.`, 'e'); }
        if (!u.status[id]) continue;
        if (!S.cc) { s.dur--; if (s.dur <= 0) delete u.status[id]; }
      }
    }
    P.sta = Math.min(P.max.sta, P.sta + Math.round(P.max.sta * C().regenStamina));
    P.mp = Math.min(P.max.mp, P.mp + Math.round(P.max.mp * C().regenMana));
    for (const id in P.cds) { P.cds[id]--; if (P.cds[id] <= 0) delete P.cds[id]; }
  }

  /* ---------- outcomes ---------- */
  function sync(B, S) { S.hp = B.P.hp; S.sta = B.P.sta; S.mp = B.P.mp; }
  function winFoe(B, S) {
    const E = B.E, r = WF.Loot.roll(S, E, B.opts.biome);
    /* catch your breath after every win */
    const heal = Math.round(B.P.max.hp * .12); if (B.P.hp < B.P.max.hp) { B.P.hp = Math.min(B.P.max.hp, B.P.hp + heal); log(B, `You catch your breath: +${heal} health.`, 'g'); }
    S.gold += r.gold; for (const k in r.mats) WF.Items.addInv(S, k, r.mats[k]);
    const kept = [], lost = [];
    for (const it of r.items) (WF.Items.addToBag(S, it) ? kept : lost).push(it);
    S.kills[E.key] = (S.kills[E.key] || 0) + 1; if (E.tier !== 'normal') WF.Char.bump(S, E.tier === 'boss' ? 'bosses' : 'elites'); if (E.fam === 'undead') WF.Char.bump(S, 'undead');
    sync(B, S);
    const lv = S.lvl, up = WF.Char.gainXp(S, r.xp, 'combat');
    if (up) { const st = WF.Char.stats(S); B.P.st = st; B.P.max = { hp: st.hp, sta: st.sta, mp: st.mp }; B.P.hp = st.hp; B.P.sta = st.sta; B.P.mp = st.mp; B.P.lvl = S.lvl; }
    B.last = { xp: r.xp, gold: r.gold, items: kept, lost, mats: r.mats, levelUp: up ? S.lvl : 0, from: lv, foe: E.key, tier: E.tier };
    B.won = (B.won || []).concat(E.key);
    log(B, `${E.n} is defeated!`, 'g');
    B.over = B.qi < B.q.length - 1 ? 'next' : 'win';
    sync(B, S);
  }
  function lose(B, S) {
    B.over = 'lose'; const st = WF.Char.stats(S), g = Math.floor(S.gold * .1);
    S.gold -= g; S.hp = Math.max(1, Math.round(st.hp * .3)); S.sta = st.sta; S.mp = Math.round(st.mp * .5);
    B.lostGold = g; log(B, 'You fall…', 'e');
  }

  /* ---------- public ---------- */
  return {
    has, isCC, canUse, mitig,
    start(S, specs, opts = {}) {
      const B = { v: 1, round: 1, q: specs, qi: 0, opts, P: mkPlayer(S), E: mkEnemy(specs[0]), log: [], ev: [], over: null };
      const ps = B.P.st.passives;
      if (ps.includes('elderheart')) B.P.status.regeneration = { dur: 3, val: 0 };
      if (ps.includes('hollowcrown')) B.P.mom = 1;
      if (ps.includes('vigil')) addShield(B.P, B.P.max.hp * .1, 99);
      if (specs[0].asleep) { B.E.status.stunned = { dur: 1, val: 0 }; log(B, `You catch the ${B.E.n} asleep! It cannot act this round.`, 'g'); }
      log(B, opts.dungeon ? `The dungeon’s first guardian: ${B.E.n}.` : `${B.E.tier === 'normal' ? (/^[AEIOU]/.test(B.E.n) ? 'An' : 'A') : (/^[aeiou]/i.test(WF.CONFIG.tiers[B.E.tier].label) ? 'An ' : 'A ') + WF.CONFIG.tiers[B.E.tier].label.toLowerCase()} ${B.E.n} blocks your path!`);
      plan(B); return B;
    },
    nextFoe(B, S) {
      if (B.over !== 'next') return;
      B.qi++; B.E = mkEnemy(B.q[B.qi]); B.over = null; B.last = null; B.round++;
      for (const id of Object.keys(B.P.status)) if (WF.STATUS[id].bad) delete B.P.status[id];
      B.P.cds = {}; B.P.firstAttack = true;
      log(B, `${B.E.tier === 'boss' ? 'The master of this place awakens' : 'Another foe steps forward'}: ${B.E.n}!`, 'e');
      plan(B);
    },
    /* action: {type:'attack'|'ability'|'block'|'dodge'|'item'|'recover'|'flee', id?, stance?} */
    act(B, S, a) {
      if (B.over) return { ok: false, why: 'The battle is over.' };
      const P = B.P, E = B.E, pCC = isCC(P);
      if (a.stance && C().stance[a.stance]) P.stance = a.stance;
      let ab = null, def = null;
      if (!pCC) {
        if (a.type === 'ability') { const chk = canUse(B, S, a.id); if (!chk.ok) return chk; ab = { id: a.id, ...WF.Skills.get(S, a.id) }; if (ab.defend) def = { ...ab.defend }; }
        if (a.type === 'item' && !(S.inv[a.id] > 0)) return { ok: false, why: 'You have none left.' };
        if (a.type === 'block') def = { type: 'block' };
        if (a.type === 'dodge') def = { type: 'dodge' };
      }
      B.ev = [];
      const mv = E.intent.move ? move(E, E.intent.move) : null;
      let enemyDone = false;
      /* 1. quick attacks strike first */
      if (mv && mv.intent === 'quick') { enemyAct(B, S, mv, def); enemyDone = true; if (P.hp <= 0) { lose(B, S); return { ok: true }; } }
      /* 2. the player */
      if (pCC) { consumeCC(P); log(B, 'You are stunned and lose your turn.', 'e'); }
      else switch (a.type) {
        case 'attack': {
          const ctx = {}; playerHit(B, { m: 1 }, null, ctx, 'You strike');
          if (E.hp > 0 && P.st.follow && U.chance(P.st.follow)) playerHit(B, { m: .5 }, null, ctx, 'Follow-up');
          if (ctx.landed && P.st.bleed && E.hp > 0 && U.chance(P.st.bleed)) apply(B, E, true, 'bleeding', 2, .3, P.st.pPow);
          P.sta = Math.min(P.max.sta, P.sta + Math.round(P.max.sta * C().basicStaminaGain));
          break;
        }
        case 'ability': useAbility(B, S, ab, enemyDone ? null : mv); break;
        case 'block': log(B, 'You raise your guard.', 'p'); break;
        case 'dodge': log(B, 'You ready yourself to dodge.', 'p'); break;
        case 'item': useItem(B, S, a.id); break;
        case 'recover': {
          const s = Math.min(P.max.sta - P.sta, Math.round(P.max.sta * C().recover.stamina)), m = Math.min(P.max.mp - P.mp, Math.round(P.max.mp * C().recover.mana));
          P.sta += s; P.mp += m; log(B, `You catch your breath: +${s} stamina, +${m} mana.`, 'p');
          if (E.guarding) gainMom(B, C().momentum.recoverVsGuard, 'patience');
          break;
        }
        case 'flee': {
          const T = E.tier, ch = T === 'boss' || B.opts.dungeon && T === 'boss' ? 0 : T === 'elite' ? C().fleeElite : U.clamp(C().fleeBase + (P.lvl - E.lvl) * .05, .2, .95);
          if (U.chance(ch)) { B.over = 'fled'; log(B, 'You escape!', 'p'); sync(B, S); return { ok: true }; }
          log(B, T === 'boss' ? 'There is no escape from this foe!' : 'You fail to get away!', 'e'); break;
        }
      }
      if (E.hp <= 0) { winFoe(B, S); return { ok: true }; }
      /* 3. the enemy */
      if (!enemyDone) {
        if (isCC(E)) { consumeCC(E); log(B, `${E.n} cannot act.`, 'p'); }
        else if (mv && E.interrupted) { /* logged when interrupted */ }
        else if (mv) { enemyAct(B, S, mv, def); if (mv.intent === 'prepare') E.pending = mv.then; }
        if (P.hp <= 0) { lose(B, S); return { ok: true }; }
        if (E.hp <= 0) { winFoe(B, S); return { ok: true }; }
      }
      /* 4. end of round */
      endRound(B);
      if (P.hp <= 0) { lose(B, S); return { ok: true }; }
      if (E.hp <= 0) { winFoe(B, S); return { ok: true }; }
      B.round++; plan(B); sync(B, S);
      return { ok: true };
    }
  };
})();
