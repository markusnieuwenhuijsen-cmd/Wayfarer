/* Dungeon delves beneath ruins: four rooms, then the boss of the land.
   In every room you choose one of two doors and only get a hint of what lies behind it:
   a fight, an elite, a treasure chest (or a mimic), a trap or a shrine. You can leave between rooms.
   Rules (rooms, doors, outcomes) have no DOM, so they can be tested. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Delve = (() => {
  const U = WF.util, S = () => WF.App.S, ROOMS = 4;
  const DOORS = {
    fight: { w: 3, hint: 'You hear growling and the scrape of claws.', n: 'Fight', icon: 'heavy' },
    elite: { w: 1, minL: 6, hint: 'Heavy footsteps. Something big guards this door.', n: 'Elite foe', icon: 'prepare' },
    chest: { w: 1.6, hint: 'A faint glint of gold through the cracks.', n: 'Treasure', icon: 'pouch' },
    trap: { w: 1, hint: 'Silence. The floor looks oddly clean.', n: 'Trap', icon: 'quick' },
    shrine: { w: 1, hint: 'A soft light and the smell of incense.', n: 'Shrine', icon: 'heal' }
  };
  /* two different doors per room, seeded by the ruin, the day and the room */
  function doors(d, lvl) {
    const r = U.rng('dv' + d.place + d.day + d.room), opts = Object.entries(DOORS).filter(([, D]) => !D.minL || lvl >= D.minL);
    const pick = ex => { const o = opts.filter(([k]) => k !== ex); let t = 0; for (const [, D] of o) t += D.w; let x = r() * t; for (const [k, D] of o) { x -= D.w; if (x <= 0) return k; } return o[0][0]; };
    const a = pick(null); return [a, pick(a)];
  }
  function pool(d, s) {
    const B = WF.BIOMES[d.biome] || WF.BIOMES.marches;
    const p = Object.keys(B.spawns).filter(k => { const M = WF.MONSTERS[k]; return !(M.tiers || []).length && M.minL <= Math.max(s.lvl, 2) && (!M.night || U.isNight() || B.undeadByDay); });
    return p.length ? p : ['bandit'];
  }
  const elites = d => { const B = WF.BIOMES[d.biome] || WF.BIOMES.marches; const e = Object.keys(B.spawns).filter(k => (WF.MONSTERS[k].tiers || [])[0] === 'elite'); return e.length ? e : ['cave_troll']; };

  function start(p) {
    const s = S(); s.delve = { place: p.id, name: p.nm || 'Ancient Ruins', biome: WF.Biome.at(p.lat, p.lon), room: 0, day: U.today(), t: Date.now(), found: 0 };
    WF.UI.save(); room();
  }
  /* resolve a door that needs no battle; returns {text} (pure apart from S) */
  function resolve(s, d, k) {
    const st = WF.Char.stats(s);
    if (k === 'shrine') { s.hp = Math.min(st.hp, s.hp + st.hp * .45); s.mp = Math.min(st.mp, s.mp + st.mp * .45); s.sta = st.sta; return { text: 'You kneel before a forgotten altar. Warmth flows back into you.' }; }
    if (k === 'trap') {
      const a = WF.Char.attrs(s), dodge = U.clamp(.3 + a.dex * .012, .3, .85);
      if (U.chance(dodge)) { const g = U.ri(6, 12) + 2 * s.lvl; s.gold += g; d.found += g; return { text: `A pressure plate clicks. You leap aside just in time, and find ${g} gold on a fallen adventurer.` }; }
      const dmg = Math.round(st.hp * .16); s.hp = Math.max(1, s.hp - dmg); return { text: `Darts hiss from the walls! You lose ${dmg} health.` };
    }
    if (k === 'chest') {
      if (U.chance(.2)) return { fight: [{ key: U.pick(pool(d, s)), lvl: s.lvl + 1, tier: 'normal' }], text: 'The chest was bait! Its keeper lunges from the shadows.' };
      const r = WF.Treasure.loot(s, d.biome); d.found += 1; return { text: `The lock gives way: ${r.out.join(', ')}.` };
    }
    return { text: '' };
  }
  function room(note = '') {
    const s = S(), d = s.delve; if (!d) return;
    const boss = d.room >= ROOMS, B = WF.BIOMES[d.biome] || WF.BIOMES.marches;
    const bar = Array.from({ length: ROOMS + 1 }, (_, i) => `<i class="${i < d.room ? 'done' : i === d.room ? 'now' : ''}${i === ROOMS ? ' boss' : ''}"></i>`).join('');
    const st = WF.Char.stats(s), hp = `<small>Health ${Math.round(s.hp)}/${st.hp}</small>`;
    if (boss) {
      return WF.UI.dlg(d.name, `<div class="dv-bar">${bar}</div>${note ? `<p class="dv-note">${note}</p>` : ''}<p>The last stair ends at a great door. Behind it waits the master of this place.</p><div class="row">${WF.SPRITES.monster(B.boss, 56)}<div class="grow"><b>${s.kills[B.boss] ? WF.MONSTERS[B.boss].n : 'Unknown horror'}</b>${hp}</div></div>`,
        [{ t: 'Face the boss', c: 'red', f: () => go('boss') }, { t: 'Leave the ruins', f: leave }], WF.SPRITES.place('ruins', 64), 'dungeon');
    }
    const [a, b] = doors(d, s.lvl);
    const door = (k, side) => `<button type="button" class="door" data-door="${k}"><span class="dn">${side} door</span><span>${DOORS[k].hint}</span></button>`;
    WF.UI.dlg(d.name, `<div class="dv-bar">${bar}</div>${note ? `<p class="dv-note">${note}</p>` : ''}<p>Room ${d.room + 1} of ${ROOMS}. Two doors lead deeper. ${hp}</p><div class="doors">${door(a, 'Left')}${door(b, 'Right')}</div>`,
      [{ t: 'Leave the ruins', f: leave }], WF.SPRITES.place('ruins', 64), 'dungeon');
    document.getElementById('dbody').onclick = e => { const t = e.target.closest('[data-door]'); if (t) go(t.dataset.door); };
  }
  function go(k) {
    const s = S(), d = s.delve; WF.UI.closeDlg();
    if (k === 'boss') { const bk = (WF.BIOMES[d.biome] || WF.BIOMES.marches).boss; d.boss = 1; return WF.World.fight([{ key: bk, lvl: Math.max(WF.MONSTERS[bk].minL, s.lvl), tier: 'boss' }], { delve: 1, biome: d.biome }); }
    if (k === 'fight') return WF.World.fight([{ key: U.pick(pool(d, s)), lvl: s.lvl, tier: 'normal' }], { delve: 1, biome: d.biome });
    if (k === 'elite') return WF.World.fight([{ key: U.pick(elites(d)), lvl: s.lvl, tier: 'elite' }], { delve: 1, biome: d.biome });
    const r = resolve(s, d, k);
    if (r.fight) { WF.UI.toast(r.text); return setTimeout(() => WF.World.fight(r.fight, { delve: 1, biome: d.biome }), 500); }
    d.room++; WF.UI.hud(); WF.UI.save(); room(r.text);
  }
  /* back from a battle inside the delve */
  function after(b) {
    const s = S(), d = s.delve; if (!d) return;
    if (b.over !== 'win') { s.delve = null; WF.UI.toast('You stagger back to the surface. The ruins will wait.'); return; }
    if (d.boss) {
      s.delve = null; const g = 40 + 15 * s.lvl; s.gold += g; WF.Char.bump(s, 'delves');
      WF.UI.toast(`The ruins are cleared! The boss’s hoard holds ${g} gold.`); WF.UI.xp(40 + 20 * s.lvl, 'dungeon'); return;
    }
    d.room++; WF.UI.save(); setTimeout(() => room('The way ahead is clear.'), 300);
  }
  function leave() { const s = S(); s.delve = null; WF.UI.closeDlg(); WF.UI.toast('You climb back into daylight.'); WF.UI.save(); }
  /* reopen an unfinished delve after a reload (within 2 hours) */
  function resume() { const s = S(); if (s.delve && !s.battle) { if (Date.now() - s.delve.t > 72e5) s.delve = null; else setTimeout(() => room('You are still deep in the ruins.'), 800); } }
  return { start, room, after, resume, doors, resolve, ROOMS, DOORS };
})();
