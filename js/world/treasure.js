/* Hidden treasure: buried caches in ground you have not explored yet. A new set every day.
   A cache only exists where the fog still lies when you first come near, so exploring pays.
   You see its glint once you walk close; rumours (villages) and watchtowers mark it from afar. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Treasure = (() => {
  const U = WF.util, CL = .0018, CO = .0029, CH = .4, NEAR = 140, OPEN = 30;
  const S = () => WF.App.S;
  const marks = new Map();
  let layer = null;

  /* candidate caches in the cells around a point (deterministic per day) */
  function around(c, R = 2) {
    const out = [], day = U.today(), a0 = Math.floor(c[0] / CL), b0 = Math.floor(c[1] / CO);
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const a = a0 + i, b = b0 + j, r = U.rng('tr' + a + '_' + b + day);
      if (r() > CH) continue;
      out.push({ id: `t${a}_${b}_${day}`, lat: (a + .15 + r() * .7) * CL, lon: (b + .15 + r() * .7) * CO });
    }
    return out;
  }
  /* decide once whether a candidate is real: only if it still lay in the fog */
  function real(t) {
    const s = S(); s.tre = s.tre || {};
    if (!(t.id in s.tre)) s.tre[t.id] = s.fogOff || !WF.Fog.revealed(t.lat, t.lon) ? 1 : 0;
    return s.tre[t.id] === 1 && !(s.found || {})[t.id];
  }
  function tidy() { const s = S(), day = U.today(); for (const o of [s.tre || {}, s.found || {}, s.marked || {}, s.glint || {}]) for (const k in o) if (!k.endsWith(day)) delete o[k]; }

  function icon(t) {
    const marked = (S().marked || {})[t.id];
    return L.divIcon({ className: 'tre-mk' + (marked ? ' marked' : ''), html: `<div class="mini">${WF.SPRITES.place('cache')}</div>${marked ? '<span class="x">✕</span>' : ''}`, iconSize: [46, 46], iconAnchor: [23, 40] });
  }
  function show(t) {
    if (!layer) { const m = WF.World.api.map(); if (!m) return; layer = L.layerGroup().addTo(m); }
    const key = t.id + ((S().marked || {})[t.id] ? 'm' : '');
    const cur = marks.get(t.id); if (cur && cur.key === key) return;
    if (cur) layer.removeLayer(cur.mk);
    marks.set(t.id, { key, t, mk: L.marker([t.lat, t.lon], { icon: icon(t), zIndexOffset: 400 }).on('click', () => tap(t)).addTo(layer) });
  }
  function hide(id) { const m = marks.get(id); if (m) { layer.removeLayer(m.mk); marks.delete(id); } }

  /* called on every position update */
  function update(p) {
    const s = S(); tidy();
    const seen = new Set();
    for (const t of around(p)) {
      if (!real(t)) continue;
      const d = U.hav(p[0], p[1], t.lat, t.lon), vis = (s.marked || {})[t.id] || (d < NEAR && WF.Fog.revealed(t.lat, t.lon));
      if (!vis) continue; seen.add(t.id); show(t);
      if (d < NEAR && !(s.glint || {})[t.id]) { s.glint = s.glint || {}; s.glint[t.id] = 1; WF.UI.toast('Something glints in the earth nearby…'); }
    }
    for (const [id, m] of marks) if (!seen.has(id) && !((s.marked || {})[id] && real(m.t))) hide(id);
  }
  function tap(t) {
    const p = WF.World.api.pos(), d = p ? U.hav(p[0], p[1], t.lat, t.lon) : 1e9;
    if (d > OPEN) return WF.UI.dlg('Buried cache', `<p>Freshly turned earth and the glint of iron. Walk another ${Math.round(d - OPEN)} m to dig it up.</p>`, [{ t: 'Close' }], WF.SPRITES.place('cache', 64));
    WF.UI.dlg('Buried cache', '<p>You kneel and dig. Your fingers find the lid of an old chest.</p>', [{ t: 'Open it', c: 'gold', f: () => open(t) }, { t: 'Leave it' }], WF.SPRITES.place('cache', 64));
  }
  /* rewards; returns a summary (pure apart from S) */
  function loot(s, biome) {
    const out = [], g = U.ri(15, 30) + 7 * s.lvl; s.gold += g; out.push(`${g} gold`);
    const B = WF.BIOMES[biome] || WF.BIOMES.marches;
    for (const [k, ch, a, b] of B.gather) if (U.chance(ch * .8)) { const n = U.ri(a, b); WF.Items.addInv(s, k, n); out.push(`${n} ${WF.MATS[k].n}`); }
    if (U.chance(.12)) { WF.Items.addInv(s, 'gem', 1); out.push(WF.MATS.gem.n); }
    let it = null; if (U.chance(.45) && s.bag.length < WF.CONFIG.loot.bagSize) { it = WF.Loot.item(s, s.lvl, 'elite'); s.bag.push(it); out.push(it.n); }
    return { out, it };
  }
  function open(t) {
    const s = S(); s.found = s.found || {}; s.found[t.id] = 1; hide(t.id); WF.Char.bump(s, 'caches');
    const biome = WF.Biome.at(t.lat, t.lon), r = loot(s, biome);
    WF.UI.closeDlg(); WF.Sfx.play('coin'); WF.UI.toast(`Treasure! ${r.out.join(', ')}.`); WF.UI.xp(15 + 5 * s.lvl, 'explore');
    if (U.chance(.12)) {
      const k = WF.World.api.spawnPick(t.lat, t.lon, U.rand());
      setTimeout(() => { WF.UI.toast('A guardian of the hoard rises from the earth!'); WF.World.fight([{ key: k, lvl: s.lvl + 1, tier: 'normal' }], { biome }); }, 900);
    }
    WF.UI.hud(); WF.UI.save();
  }
  /* mark caches from afar */
  function markAround(c, rm) {
    const s = S(); s.marked = s.marked || {}; let n = 0;
    for (const t of around(c, 3)) if (U.hav(c[0], c[1], t.lat, t.lon) <= rm && real(t) && !s.marked[t.id]) { s.marked[t.id] = 1; n++; show(t); }
    return n;
  }
  const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  function rumour(c) {
    const s = S(); s.marked = s.marked || {};
    const list = around(c, 4).filter(t => real(t) && !s.marked[t.id]).map(t => ({ t, d: U.hav(c[0], c[1], t.lat, t.lon) })).filter(x => x.d < 900).sort((a, b) => a.d - b.d);
    if (!list.length) return null;
    const { t, d } = list[0]; s.marked[t.id] = 1; show(t);
    const ang = Math.atan2((t.lon - c[1]) * Math.cos(c[0] * Math.PI / 180), t.lat - c[0]) * 180 / Math.PI;
    return { dist: Math.round(d / 10) * 10, dir: DIRS[Math.round(((ang + 360) % 360) / 45) % 8] };
  }
  return { update, around, real, loot, markAround, rumour, count: () => marks.size };
})();
