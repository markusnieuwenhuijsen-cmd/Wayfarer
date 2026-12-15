/* Living places: villages (inn, rumours, bounty board, trade), mines and watchtowers.
   Bounties are pure rules (no DOM) so they can be tested: bountyFor, accept, kill, claim. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Places = (() => {
  const U = WF.util, S = () => WF.App.S;
  const ui = () => WF.UI;

  /* ---------- bounties: one active at a time, a new one per village per day ---------- */
  function bountyFor(S, p, biome, night) {
    const r = U.rng('bty' + p.id + U.today()), B = WF.BIOMES[biome] || WF.BIOMES.marches;
    const pool = Object.keys(B.spawns).filter(k => { const M = WF.MONSTERS[k]; return !(M.tiers || []).length && M.minL <= S.lvl + 1 && (!M.night || night || B.undeadByDay); });
    const key = pool.length ? pool[Math.floor(r() * pool.length)] : 'goblin_scout', goal = 3 + Math.floor(r() * 3);
    return { id: p.id + '_' + U.today(), place: p.id, key, goal, p: 0, gold: Math.round((20 + 9 * S.lvl) * goal / 3), xp: Math.round((30 + 14 * S.lvl) * goal / 3), item: r() < .5 };
  }
  function accept(S, b) { if (S.bounty && !S.bounty.done) return { ok: false, why: 'Finish your current bounty first.' }; if ((S.btyDone || {})[b.id]) return { ok: false, why: 'You already did this bounty today.' }; S.bounty = { ...b }; return { ok: true }; }
  function kill(S, key) { const b = S.bounty; if (!b || b.done || b.key !== key) return null; b.p++; if (b.p >= b.goal) { b.done = 1; return b; } return null; }
  function claim(S) {
    const b = S.bounty; if (!b || !b.done) return { ok: false };
    S.gold += b.gold; S.btyDone = S.btyDone || {}; S.btyDone[b.id] = 1; WF.Char.bump(S, 'bounties');
    for (const k in S.btyDone) if (!k.endsWith(U.today())) delete S.btyDone[k];
    let it = null; if (b.item && S.bag.length < WF.CONFIG.loot.bagSize) { it = WF.Loot.item(S, S.lvl, 'elite'); S.bag.push(it); }
    S.bounty = null; return { ok: true, b, it };
  }

  /* ---------- the places themselves ---------- */
  function village(p) {
    const s = S(), biome = WF.Biome.at(p.lat, p.lon), night = U.isNight(), b = bountyFor(s, p, biome, night), M = WF.MONSTERS[b.key];
    const rumourLeft = ((s.rum || {})[p.id] || 0) - Date.now();
    const cur = s.bounty && !s.bounty.done ? s.bounty : null;
    const board = (s.btyDone || {})[b.id] ? '<p class="note">You already took this village’s bounty today. A new notice goes up tomorrow.</p>'
      : cur ? `<p class="note">Your bounty: defeat ${cur.goal} × ${WF.MONSTERS[cur.key].n} (${cur.p}/${cur.goal}).</p>`
      : `<div class="row">${WF.SPRITES.monster(b.key, 48)}<div class="grow"><b>Wanted: ${b.goal} × ${M.n}</b><small>Reward: ${b.gold} gold, ${b.xp} XP${b.item ? ' and a piece of equipment' : ''}.</small></div><button type="button" class="gold" data-bty="1">Take it</button></div>`;
    ui().dlg(p.nm ? p.nm : 'Village Inn', `<p>Smoke curls from the chimneys. Travellers trade stories by the fire.</p>
      <h4>The inn</h4><div class="row"><div class="grow"><b>Rest by the fire</b><small>Free. Restores health, stamina and mana.</small></div><button type="button" data-rest="1">Rest</button></div>
      <div class="row"><div class="grow"><b>Listen for rumours</b><small>${rumourLeft > 0 ? `The regulars have nothing new. Try again in ${Math.ceil(rumourLeft / 60000)} min.` : 'Someone may know where treasure lies buried nearby.'}</small></div><button type="button" data-rum="1" ${rumourLeft > 0 ? 'disabled' : ''}>Listen</button></div>
      <h4>Bounty board</h4>${board}`,
      [{ t: 'Trade', f: () => WF.Screens.trader(p) }, { t: 'Smithy', f: () => WF.Screens.smithy(p) }, { t: 'Leave' }], WF.SPRITES.place('settlement', 64));
    document.getElementById('dbody').onclick = e => {
      const t = e.target.closest('button'); if (!t) return; const d = t.dataset, st = WF.Char.stats(s);
      if (d.rest) { s.hp = st.hp; s.sta = st.sta; s.mp = st.mp; ui().toast('You rest by the fire. Fully restored.'); ui().hud(); if (WF.FX.restore) WF.FX.restore('fire'); }
      if (d.rum) {
        s.rum = s.rum || {}; s.rum[p.id] = Date.now() + 20 * 60000;
        const c = WF.Treasure && WF.Treasure.rumour([p.lat, p.lon]);
        ui().toast(c ? `“Folk say something is buried ${c.dist} m ${c.dir} of here.” The spot is marked on your map.` : '“Nothing buried round here that we know of.” Try another village, or tomorrow.');
      }
      if (d.bty) { const r = accept(s, b); ui().toast(r.ok ? `Bounty taken: defeat ${b.goal} × ${M.n}.` : r.why); }
      ui().save(); village(p);
    };
  }
  function mine(p) {
    const s = S(), got = [];
    if (U.chance(.3)) {
      const pool = ['rust_golem', 'crag_bat', 'goblin_raider', ...(s.lvl >= 6 ? ['cave_troll'] : [])].filter(k => WF.MONSTERS[k].minL <= s.lvl + 1);
      const k = U.pick(pool.length ? pool : ['crag_bat']);
      ui().toast('Something stirs in the dark tunnels!');
      setTimeout(() => WF.World.fight([{ key: k, lvl: s.lvl, tier: k === 'cave_troll' ? 'elite' : 'normal' }], { biome: 'peaks' }), 600);
      return;
    }
    const add = (k, n) => { if (n > 0) { WF.Items.addInv(s, k, n); got.push(`${n} ${WF.MATS[k].n}`); } };
    add('ore', U.ri(1, 3)); if (U.chance(.5)) add('coal', U.ri(1, 2)); if (U.chance(.3)) add('scrap', 1); if (U.chance(.12 + s.lvl * .004)) add('gem', 1);
    ui().toast(`From the mine: ${got.join(', ')}.`); ui().xp(6 + s.lvl, 'gather');
  }
  function tower(p) {
    const s = S(), n = WF.Fog.revealArea([p.lat, p.lon], 350), k = WF.Treasure ? WF.Treasure.markAround([p.lat, p.lon], 420) : 0;
    WF.World.api.placeIcons(WF.World.api.pos());
    ui().toast(`From the top you chart ${n} new area${n === 1 ? '' : 's'}${k ? ` and spot ${k} hidden cache${k > 1 ? 's' : ''}` : ''}.`);
    ui().xp(10 + 3 * s.lvl + Math.min(40, n), 'explore');
  }
  function use(p) { ({ settlement: village, mine, watchtower: tower })[p.k](p); }
  return { use, bountyFor, accept, kill, claim };
})();
