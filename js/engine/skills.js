/* Skill ranks: every skill can be invested in up to rank 5 (mastery), one skill point per rank.
   Ranks open quickly after a skill unlocks, so a player can max one or two favourites early:
     rank 2  +15% power                       (skill level + 1)
     rank 3  +30% power, cooldown −1 (or −25% cost for skills without a cooldown)   (+2)
     rank 4  +45% power, −15% cost             (+4)
     rank 5  +60% power, mastery: effects last 1 round longer and land more often   (+6)
   "Power" scales damage, healing, shields, damage over time and counters. No DOM. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Skills = (() => {
  const MAX = 5, STEP = [0, 0, 1, 2, 4, 6], CC = { stunned: 1, frozen: 1 };
  const memo = {};
  const power = r => 1 + .15 * (r - 1);
  const levelFor = (id, r) => (WF.ABILITIES[id].unlock || 1) + STEP[r];

  /* a copy of the ability at rank r, with all numbers applied */
  function ranked(id, r) {
    r = Math.max(1, Math.min(MAX, r | 0)); const k = id + r; if (memo[k]) return memo[k];
    const A = WF.ABILITIES[id], p = power(r), o = JSON.parse(JSON.stringify(A));
    o.rank = r;
    for (const fx of o.fx) {
      if (fx.t === 'dmg') fx.m = +(fx.m * p).toFixed(3);
      if (fx.t === 'heal' || fx.t === 'shield') { if (fx.m) fx.m = +(fx.m * p).toFixed(3); if (fx.pct) fx.pct = Math.min(.6, +(fx.pct * p).toFixed(3)); }
      if (fx.t === 'status') {
        if (fx.ch) fx.ch = Math.min(1, +(fx.ch + .07 * (r - 1) + (r >= MAX ? .1 : 0)).toFixed(3));
        if (fx.pow) fx.pow = +(fx.pow * p).toFixed(3);
        if (r >= MAX && !CC[fx.id]) fx.dur += 1;
      }
    }
    if (o.defend) { if (o.defend.mult) o.defend.mult = Math.min(1, +(o.defend.mult + .03 * (r - 1)).toFixed(3)); if (o.defend.counter) o.defend.counter = +(o.defend.counter * p).toFixed(3); if (o.defend.bonus) o.defend.bonus += 5 * (r - 1); }
    if (!o.finisher && o.cost) {
      let mult = 1; if (r >= 3) { if (o.cd >= 2) o.cd -= 1; else mult *= .75; } if (r >= 4) mult *= .85;
      for (const c in o.cost) o.cost[c] = Math.max(1, Math.round(o.cost[c] * mult));
    }
    return memo[k] = o;
  }
  const rank = (S, id) => (S.skills && S.skills[id]) | 0;
  /* the ability as this hero knows it */
  const get = (S, id) => ranked(id, rank(S, id) || 1);
  /* what the next rank adds, in words */
  function next(id, r) {
    if (r >= MAX) return '';
    const n = r + 1, A = WF.ABILITIES[id], out = [`+${Math.round(15 * (n - 1))}% power`];
    if (n === 3 && !A.finisher && A.cost) out.push(A.cd >= 2 ? 'cooldown −1' : '−25% cost');
    if (n === 4 && !A.finisher && A.cost) out.push('−15% cost');
    if (n === MAX) out.push(A.fx.some(f => f.t === 'status') ? 'mastery: effects last longer and land more often' : 'mastery');
    return out.join(', ');
  }
  return { MAX, ranked, rank, get, levelFor, next, power };
})();
