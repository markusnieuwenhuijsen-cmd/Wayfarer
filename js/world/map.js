/* World: map, GPS (with exploit and accuracy guards), real places from OpenStreetMap, spawns, exploration. */
var WF = globalThis.WF = globalThis.WF || {};
WF.World = (() => {
  const { $, esc, toast, dlg, closeDlg } = WF.UI, U = WF.util, W = () => WF.CONFIG.world, G = () => WF.CONFIG.gps;
  const S = () => WF.App.S;
  let map, me, ring, tgt = null, pos = null, target = null, follow = true, demo = false, watchId = null, lastSp = null, statBase = '';
  let placeLayer, monLayer, places = [], placeAt = null, loading = false, osmWarned = false;
  const mons = new Map();
  const DEF = [52.1561, 5.3878];
  const PT = {
    shrine: { n: 'Shrine of Light', d: 'A quiet, sacred place. Pray here to restore your health, stamina and mana.', a: 'Pray', cd: 10 },
    forest: { n: 'Elder Forest', d: 'Herbs grow among the old trees, and sometimes silver moonleaf.', a: 'Gather herbs', cd: 10 },
    lake: { n: 'Enchanted Lake', d: 'Dark, still water. Fishing here can bring up treasure, or something worse.', a: 'Go fishing', cd: 8 },
    trader: { n: 'Dwarven Trader', d: 'A settlement trader. Rest for free, buy supplies and equipment, sell your loot.', a: 'Visit', cd: 0 },
    ruins: { n: 'Ancient Ruins', d: 'A dungeon lies beneath. Pick your way through its rooms: fights, traps, treasure and shrines, with the boss of this land at the bottom. Recommended from level 6.', a: 'Enter the dungeon', cd: 60 },
    settlement: { n: 'Village Inn', d: 'Wayfarers gather here. Rest at the inn, hear rumours of hidden treasure, take a bounty from the board or trade.', a: 'Enter', cd: 0 },
    mine: { n: 'Old Mine', d: 'Tunnels full of iron ore and the odd gem, and things that live in the dark.', a: 'Delve the mine', cd: 15 },
    watchtower: { n: 'Watchtower', d: 'Climb to the top to chart the land around you and spot hidden treasure from afar.', a: 'Climb the tower', cd: 30 }
  };

  /* ---------- status line ---------- */
  function status(t) { statBase = t; stat(); }
  function stat() { const b = WF.Biome.current(); document.body.dataset.biome = b || ''; $('#stat').style.setProperty('--bc', b ? WF.BIOMES[b].color : '#c9a253'); $('#stat').textContent = (b ? WF.BIOMES[b].short + ' · ' : '') + statBase + (WF.Events && WF.Events.bloodMoon() ? ' · Blood Moon' : U.isNight() ? ' · Night' : ''); if (b) $('#stat').style.borderColor = WF.BIOMES[b].color; }
  function biomeInfo(b) {
    const B = WF.BIOMES[b], s = S();
    const top = Object.entries(B.spawns).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k]) => `<div title="${WF.MONSTERS[k].n}">${WF.SPRITES.monster(k, 48)}<small>${s.kills[k] ? WF.MONSTERS[k].n : '???'}</small></div>`).join('');
    const mats = [...new Set(B.gather.map(g => g[0]).concat(B.loot.map(g => g[0])))].map(k => WF.MATS[k].n).join(', ');
    const seen = Object.keys(s.biomesSeen || {}).length;
    dlg(B.n, `<p>${B.d}</p><h4>Creatures</h4><div class="bcre">${top}</div><h4>Resources</h4><p class="note">${mats}. ${B.places}</p>
      <h4>Dungeon boss</h4><div class="row">${WF.SPRITES.monster(B.boss, 52)}<div class="grow"><b>${s.kills[B.boss] ? WF.MONSTERS[B.boss].n : 'Unknown'}</b><small>Waits beneath the ruins of this land.</small></div></div>
      <p class="note"><small>Biomes discovered: ${seen}/${WF.BIOME_ORDER.length}. The land is read from real woods, water, fields and industry; where it is unclear, the realm decides.</small></p>`,
      [{ t: 'Menu', f: () => { closeDlg(); WF.UI.openSheet('menu'); } }, { t: 'Close' }], `<span class="bdot" style="background:${B.color}"></span>`, b);
  }

  /* ---------- map ---------- */
  function init() {
    const p = S().pos || DEF;
    map = L.map('map', { zoomControl: false, minZoom: 16, maxZoom: 19, zoomSnap: .5 }).setView(p, 17);
    WF.Carto.init(map, S().mapStyle); WF.Biome.init(map); WF.Fog.init(map);
    placeLayer = L.layerGroup().addTo(map); monLayer = L.layerGroup().addTo(map);
    ring = L.circle(p, { radius: W().fightRange, color: '#c9a253', weight: 2, dashArray: '4 6', fillColor: '#ffe9a8', fillOpacity: .08, interactive: false }).addTo(map);
    me = L.marker(p, { icon: heroIcon(), zIndexOffset: 1000, interactive: false }).addTo(map);
    map.on('dragstart', () => { follow = false; $('#center').classList.add('show'); });
    map.on('click', e => { if (!demo || !pos) return; target = [e.latlng.lat, e.latlng.lng]; if (tgt) tgt.remove(); tgt = L.circleMarker(target, { radius: 6, color: '#241c13', weight: 2, fillColor: '#e8c877', fillOpacity: 1, interactive: false }).addTo(map); });
    $('#center').onclick = () => { follow = true; $('#center').classList.remove('show'); if (pos) map.setView(pos, Math.max(map.getZoom(), 17)); };
    $('#stat').onclick = () => biomeInfo(WF.Biome.current() || WF.Biome.at(pos ? pos[0] : DEF[0], pos ? pos[1] : DEF[1]));
  }
  let heroK = '';
  function heroIcon() { heroK = WF.SPRITES.dollKey(S()); return L.divIcon({ className: 'me-mk', html: `<div class="halo"></div><div class="mini hero">${WF.SPRITES.doll(S())}</div>`, iconSize: [70, 70], iconAnchor: [35, 62] }); }
  /* redraw the hero after a change of equipment, keeping walk state and facing */
  function refreshHero() {
    if (!me || heroK === WF.SPRITES.dollKey(S())) return;
    const el = me.getElement(), west = el && el.classList.contains('west');
    me.setIcon(heroIcon()); if (west) me.getElement().classList.add('west');
  }

  /* ---------- position and walking ---------- */
  let walkT = 0;
  /* hero animation: walking, facing and a smooth glide to each new position */
  function stride(from, to, quick) {
    const el = me.getElement(); if (!el) return;
    const d = U.hav(from[0], from[1], to[0], to[1]);
    el.style.setProperty('--glide', d > 100 ? '0s' : quick ? '.12s' : '.9s');
    if (Math.abs(to[1] - from[1]) > 2e-6) el.classList.toggle('west', to[1] < from[1]);
    el.classList.add('walking'); clearTimeout(walkT); walkT = setTimeout(() => el.classList.remove('walking'), quick ? 500 : 2500);
  }
  function setPos(p, first, noWalk) {
    if (pos && !first) stride(pos, p, demo);
    if (pos && !first && !noWalk) walk(U.hav(pos[0], pos[1], p[0], p[1]), p);
    if (pos && !first && !noWalk && WF.FX) WF.FX.steps(pos, p);
    pos = p; S().pos = p; me.setLatLng(p); ring.setLatLng(p);
    if (first) { map.setView(p, 17); follow = true; $('#center').classList.remove('show'); }
    else if (follow) map.panTo(p, { animate: false });
    WF.Carto.load(p);
    WF.Biome.enter(p); stat();
    WF.Fog.reveal(p, !first && noWalk); placeIcons(p);
    loadPlaces(); discover(); if (WF.Treasure) WF.Treasure.update(p); if (WF.Life) WF.Life.moved(p);
    if (!lastSp || first || U.hav(lastSp[0], lastSp[1], p[0], p[1]) > 40) { lastSp = p; spawn(); }
    else practiceFoe(Math.floor(Date.now() / (W().spawnWindowMin * 60e3)));
    ranges();
  }
  function walk(d, p) {
    const s = S(), g = G(), now = Date.now();
    if (d > g.teleport) return;
    s.acc.min = s.acc.min && now - s.acc.min.t < 60000 ? s.acc.min : { t: now, d: 0 };
    if (s.acc.min.d + d > g.maxPerMinute) return;
    s.acc.min.d += d; s.walked += d; WF.UI.qAdd('walk', d);
    const st = WF.Char.stats(s), E = WF.CONFIG.explore;
    s.hp = Math.min(st.hp, s.hp + st.hp * E.hpPer10m * d / 10);
    s.sta = Math.min(st.sta, (s.sta ?? st.sta) + st.sta * E.hpPer10m * d / 10);
    s.mp = Math.min(st.mp, s.mp + st.mp * E.mpPer20m * d / 20);
    /* new ground: exploration XP for 100 m cells you have never walked */
    s.cells = s.cells || {};
    const cell = Math.floor(p[0] / .0009) + '_' + Math.floor(p[1] / .0014);
    if (!s.cells[cell]) {
      const keys = Object.keys(s.cells); if (keys.length > 8000) delete s.cells[keys[0]];
      s.cells[cell] = 1; WF.UI.xp(E.xpPer100m(s.lvl), 'explore');
    }
    WF.UI.hud(); WF.UI.save();
  }
  function startGps() {
    if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    if (!navigator.geolocation) { startDemo('This device has no GPS.'); return; }
    demo = false; target = null; if (tgt) { tgt.remove(); tgt = null; }
    status('Searching for GPS…'); let got = false;
    watchId = navigator.geolocation.watchPosition(g => {
      if (demo) return; const c = g.coords, p = [c.latitude, c.longitude];
      status(`GPS ±${Math.round(c.accuracy)} m`);
      if (!got) { got = true; setPos(p, true, true); return; }
      if (U.hav(pos[0], pos[1], p[0], p[1]) < G().minStep) return;
      setPos(p, false, c.accuracy > G().maxAccuracy || (c.speed != null && c.speed > G().maxSpeed));
    }, err => { if (!got && !demo) startDemo(err.code === 1 ? 'No permission to use your location.' : 'No GPS signal found.'); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    if (WF.App.tab === 'menu') WF.Screens.render('menu');
  }
  function startDemo(why) {
    demo = true;
    if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    status('Demo mode · tap the map to walk');
    if (why) toast(why + ' Demo mode is on: tap the map to walk.');
    if (!pos) setPos(S().pos || DEF, true, true);
    if (WF.App.tab === 'menu') WF.Screens.render('menu');
  }
  function demoTick() {
    if (!demo || !target || !pos || S().battle) return;
    const d = U.hav(pos[0], pos[1], target[0], target[1]), step = 4;
    if (d <= step) { const t = target; target = null; if (tgt) { tgt.remove(); tgt = null; } setPos(t); return; }
    const f = step / d; setPos([pos[0] + (target[0] - pos[0]) * f, pos[1] + (target[1] - pos[1]) * f]);
  }

  /* ---------- places from OpenStreetMap ---------- */
  function kind(t) {
    if (t.amenity === 'place_of_worship') return 'shrine';
    if (/^(mineshaft|adit)$/.test(t.man_made) || t.landuse === 'quarry' || t.natural === 'cave_entrance' || /^(mine|quarry)$/.test(t.historic)) return 'mine';
    if (/^(tower|water_tower|lighthouse|windmill)$/.test(t.man_made) || /^(castle|tower|city_gate)$/.test(t.historic)) return 'watchtower';
    if (/^(pub|townhall|community_centre)$/.test(t.amenity) || /^(hotel|guest_house|hostel)$/.test(t.tourism) || /^(village|hamlet)$/.test(t.place)) return 'settlement';
    if (t.historic) return 'ruins';
    if (t.leisure === 'park' || t.natural === 'wood' || t.landuse === 'forest') return 'forest';
    if (t.natural === 'water') return 'lake';
    if (t.shop || t.amenity === 'marketplace') return 'trader';
    return null;
  }
  async function fetchOsm(la, lo) {
    const a = `(around:${W().placeQueryRadius},${la},${lo})`;
    const q = `[out:json][timeout:25];(nwr["amenity"="place_of_worship"]${a};nwr["historic"]["name"]${a};nwr["leisure"="park"]${a};nwr["natural"="wood"]${a};nwr["landuse"="forest"]${a};nwr["natural"="water"]${a};nwr["amenity"="marketplace"]${a};nwr["shop"]["name"]${a};nwr["amenity"~"^(pub|townhall|community_centre)$"]${a};nwr["tourism"~"^(hotel|guest_house|hostel)$"]${a};node["place"~"^(village|hamlet)$"]${a};nwr["landuse"="quarry"]${a};nwr["man_made"~"^(mineshaft|adit|tower|water_tower|lighthouse|windmill)$"]${a};nwr["natural"="cave_entrance"]${a};);out center 400;`;
    for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
      try {
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
        const res = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
        clearTimeout(to); if (!res.ok) continue;
        const j = await res.json(); return toPlaces(j.elements || [], la, lo);
      } catch (e) { }
    }
    return null;
  }
  function toPlaces(els, la, lo) {
    const all = [];
    for (const e of els) { const t = e.tags || {}, k = kind(t); if (!k) continue; const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon; if (lat == null) continue; all.push({ id: e.type[0] + e.id, k, lat, lon, nm: String(t.name || '').slice(0, 60), d: U.hav(la, lo, lat, lon) }); }
    all.sort((a, b) => a.d - b.d);
    const cap = { trader: 6, shrine: 8, forest: 10, lake: 10, ruins: 6, settlement: 4, mine: 3, watchtower: 4 }, cnt = {}, out = [];
    for (const p of all) { if ((cnt[p.k] || 0) >= cap[p.k]) continue; if (out.some(q => U.hav(q.lat, q.lon, p.lat, p.lon) < 70)) continue; cnt[p.k] = (cnt[p.k] || 0) + 1; out.push({ id: p.id, k: p.k, lat: p.lat, lon: p.lon, nm: p.nm }); }
    return out;
  }
  /* procedural places guarantee every kind of place, also in the countryside */
  function genPlaces(at, kinds, n) {
    const la = Math.round(at[0] * 200) / 200, lo = Math.round(at[1] * 200) / 200, r = U.rng('pl' + la + '_' + lo + kinds.join()), out = [];
    for (const k of kinds) for (let i = 0; i < n; i++) { const an = r() * 6.283, d = 150 + r() * 400; out.push({ id: `g${la}_${lo}_${k}${i}`, k, lat: at[0] + Math.cos(an) * d / 111320, lon: at[1] + Math.sin(an) * d / (111320 * Math.cos(at[0] * Math.PI / 180)), nm: '' }); }
    return out;
  }
  async function loadPlaces() {
    if (loading || !pos) return;
    if (placeAt && U.hav(pos[0], pos[1], placeAt[0], placeAt[1]) < W().placeReloadAfter) return;
    loading = true; const at = pos.slice(); placeAt = at;
    const ck = 'wf2_pl_' + Math.round(at[0] * 200) + '_' + Math.round(at[1] * 200);
    let list = null;
    try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c && Date.now() - c.t < 864e5) list = c.l; } catch (e) { }
    if (!list) { list = await fetchOsm(at[0], at[1]); if (list) { try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), l: list })); } catch (e) { } } }
    if (!list) { list = []; if (!osmWarned) { osmWarned = true; toast('Map places can’t be reached right now, so the realm conjures a few of its own.'); } }
    const have = new Set(list.map(p => p.k)), miss = Object.keys(PT).filter(k => !have.has(k));
    if (miss.length) list = list.concat(genPlaces(at, miss, list.length ? 1 : 2));
    for (const p of list) if (!places.some(q => q.id === p.id)) places.push(p);
    places = places.filter(p => { const keep = U.hav(pos[0], pos[1], p.lat, p.lon) < 2000; if (!keep && p.mk) placeLayer.removeLayer(p.mk); return keep; });
    for (const p of places) if (!p.mk) p.mk = L.marker([p.lat, p.lon], { icon: placeIcon(p) }).on('click', () => tapPlace(p)).addTo(placeLayer);
    loading = false; ranges(); discover(); spawn(true);
    if (U.hav(pos[0], pos[1], at[0], at[1]) >= W().placeReloadAfter) loadPlaces();
  }
  function placeIcon(p) {
    p.shown = !!(S().seen[p.id] || WF.Fog.revealed(p.lat, p.lon));
    return p.shown ? L.divIcon({ className: 'plc', html: `<div class="mini place">${WF.SPRITES.place(p.k)}</div>`, iconSize: [58, 58], iconAnchor: [29, 52] })
      : L.divIcon({ className: 'plc', html: '<div class="mystery">?</div>', iconSize: [34, 34], iconAnchor: [17, 17] });
  }
  /* places that just came out of the fog get their real picture */
  function placeIcons(at) { for (const p of places) if (p.mk && !p.shown && U.hav(at[0], at[1], p.lat, p.lon) < 400) { const ic = placeIcon(p); if (p.shown) p.mk.setIcon(ic); } ranges(); }
  function discover() {
    const s = S(); if (!pos) return;
    for (const p of places) if (!s.seen[p.id] && U.hav(pos[0], pos[1], p.lat, p.lon) <= W().placeRange) {
      s.seen[p.id] = 1; const x = WF.CONFIG.explore.discoverXp(s.lvl); WF.Sfx.play('chime');
      toast(`Discovered: ${PT[p.k].n}${p.nm ? ' (' + p.nm + ')' : ''}. +${x} XP`); WF.UI.xp(x, 'discover'); WF.UI.save();
    }
  }

  /* ---------- creatures ---------- */
  function spawnPick(lat, lon, v) {
    const s = S(), night = U.isNight(), b = WF.BIOMES[WF.Biome.at(lat, lon)];
    const ids = new Set([...Object.keys(b.spawns), ...WF.SPAWNS.filter(x => x.night).map(x => x.id)]);
    const opts = [...ids].map(id => {
      const M = WF.MONSTERS[id], sp = WF.SPAWNS.find(x => x.id === id) || {}, eliteOnly = (M.tiers || [])[0] === 'elite';
      let w = (b.spawns[id] || 0) + (night ? (sp.night || 0) * .6 : 0);
      if (M.night && !night && !b.undeadByDay) w = 0;
      if (M.fam === 'undead' && WF.Events && WF.Events.bloodMoon()) w = w * 3 + 2;
      if (M.minL > s.lvl + 1) w = 0;
      if (eliteOnly && s.lvl < W().eliteMinLevel) w = 0;
      if ((M.tiers || [])[0] === 'boss') w = 0;
      return { id, w };
    });
    let tot = 0; for (const o of opts) tot += o.w; let x = v * tot;
    for (const o of opts) { x -= o.w; if (x <= 0) return o.id; }
    return 'goblin_scout';
  }
  function spawn(force) {
    if (!pos || !map) return;
    const s = S(), win = Math.floor(Date.now() / (W().spawnWindowMin * 60e3)), cy0 = Math.floor(pos[0] / W().spawnCellLat), cx0 = Math.floor(pos[1] / W().spawnCellLon), keep = new Set(), R = W().spawnRadiusCells, dens = W().spawnDensity;
    for (const id in s.dead) if (+id.split('_')[2] < win - 1) delete s.dead[id];
    if (force) { for (const m of mons.values()) monLayer.removeLayer(m.mk); mons.clear(); }
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const cy = cy0 + dy, cx = cx0 + dx, r = U.rng(cx + ':' + cy + ':' + win), v = r(), n = v < dens[0] ? 0 : v < dens[1] ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const id = `${cx}_${cy}_${win}_${i}`, lat = (cy + r()) * W().spawnCellLat, lon = (cx + r()) * W().spawnCellLon, pk = r(), lv = r(), el = r();
        if (s.dead[id]) continue;
        keep.add(id); if (mons.has(id)) continue;
        const key = spawnPick(lat, lon, pk), M = WF.MONSTERS[key];
        const tier = (M.tiers || [])[0] === 'elite' ? 'elite' : s.lvl >= W().eliteMinLevel && el < W().eliteChance * WF.BIOMES[WF.Biome.at(lat, lon)].eliteMult ? 'elite' : 'normal';
        const lvl = Math.min(WF.CONFIG.maxLevel, Math.max(1, s.lvl + (tier === 'elite' ? (lv < .3 ? -1 : lv > .8 ? 1 : 0) : spread(lv))));
        /* some creatures roam in packs of two or three, a level lower each */
        const pr = r(), pack = PACKS[key] && tier === 'normal' && s.lvl >= 3 && pr < .35 ? (pr < .12 ? 3 : 2) : 1;
        addMon({ id, key, tier, lvl: pack > 1 ? Math.max(1, lvl - 1) : lvl, lat, lon, pack });
      }
    }
    for (const [id, m] of mons) if (!keep.has(id) && !id.startsWith('nr_') && !id.startsWith('ch_')) { monLayer.removeLayer(m.mk); mons.delete(id); }
    /* a roaming champion, if this half hour has one */
    const ch = WF.Events && WF.Events.champion(pos[0], pos[1], s.lvl, spawnPick);
    if (ch && s.lvl >= 3 && !s.dead[ch.id] && !mons.has(ch.id)) addMon(ch);
    for (const [id, m] of mons) if (id.startsWith('ch_') && (!ch || id !== ch.id)) { monLayer.removeLayer(m.mk); mons.delete(id); }
    practiceFoe(win);
    ranges();
  }
  /* level offset from the spread table (4 below to 2 above your level) */
  function spread(v) { const t = W().levelSpread; let tot = 0; for (const [, w] of t) tot += w; let x = v * tot; for (const [d, w] of t) { x -= w; if (x <= 0) return d; } return 0; }
  /* badge colour by level difference: grey far below, green below, plain, orange and red above */
  const con = l => { const d = l - S().lvl; return d <= -3 ? 'c-grey' : d < 0 ? 'c-green' : d === 0 ? '' : d === 1 ? 'c-orange' : 'c-red'; };
  const PACKS = { wolf: 1, goblin_scout: 1, goblin_raider: 1, bandit: 1, skeleton: 1, crag_bat: 1, ash_hound: 1, spider: 1, bog_toad: 1 };
  /* creatures of the day sleep at night: you can catch them unawares */
  const SLEEPERS = { bear: 1, boar: 1, crag_harpy: 1, thornling: 1, rust_golem: 1, bog_toad: 0 };
  function addMon(m) {
    const M = WF.MONSTERS[m.key];
    if (!m.biome) m.biome = WF.Biome.at(m.lat, m.lon);
    m.asleep = !!SLEEPERS[m.key] && U.isNight() && m.tier === 'normal' && !m.champ;
    m.mk = L.marker([m.lat, m.lon], { zIndexOffset: m.champ ? 200 : 0, icon: L.divIcon({ className: 'mon-mk' + (m.champ ? ' champ' : '') + (m.asleep ? ' asleep' : ''), html: `${m.champ ? '<span class="crown">♛</span>' : ''}<div class="mini ${m.tier}${U.seed(m.id) % 2 ? ' flip' : ''}" data-mo="${WF.SPRITES.motion(m.key)}" style="--d:-${U.seed(m.id) % 2800}ms">${m.pack > 1 ? Array.from({ length: m.pack - 1 }, (_, i) => `<i class="fl pk pk${i + 1}">${WF.SPRITES.monster(m.key, 0, '', m.biome)}</i>`).join('') : ''}<i class="fl">${WF.SPRITES.monster(m.key, 0, '', m.biome)}</i><b class="${con(m.lvl)}">${m.lvl}${m.pack > 1 ? `<span class="px">×${m.pack}</span>` : ''}</b></div>`, iconSize: [64, 64], iconAnchor: [32, 58] }) }).on('click', () => tapMon(m)).addTo(monLayer);
    const el = m.mk.getElement(); if (el) { el.classList.add('appear'); setTimeout(() => el.classList.remove('appear'), 900); }
    mons.set(m.id, m); return m;
  }
  /* Practice foe: keeps one creature within fighting range at all times (Menu → Practice foe). */
  function practiceFoe(win) {
    const s = S(); if (s.practice === false || !pos || s.battle) return;
    const r = WF.CONFIG.world.fightRange;
    for (const m of mons.values()) if (U.hav(pos[0], pos[1], m.lat, m.lon) <= r - 5) return;
    for (const [id, m] of mons) if (id.startsWith('nr_')) { monLayer.removeLayer(m.mk); mons.delete(id); }
    s.nearN = (s.nearN || 0) + 1;
    const an = U.rand() * 6.283, d = 12 + U.rand() * 18;
    const lat = pos[0] + Math.cos(an) * d / 111320, lon = pos[1] + Math.sin(an) * d / (111320 * Math.cos(pos[0] * Math.PI / 180));
    const key = spawnPick(lat, lon, U.rand()), M = WF.MONSTERS[key];
    const tier = (M.tiers || [])[0] === 'elite' ? 'elite' : 'normal';
    addMon({ id: `nr_x_${win}_${s.nearN}`, key, tier, lvl: Math.max(1, s.lvl - (tier === 'elite' ? 0 : Math.floor(U.rand() * 4))), lat, lon });
  }
  function ranges() {
    if (!pos) return;
    for (const m of mons.values()) { const el = m.mk.getElement(); if (el) el.classList.toggle('far', U.hav(pos[0], pos[1], m.lat, m.lon) > W().fightRange); }
    for (const p of places) { const el = p.mk && p.mk.getElement(); if (el) el.classList.toggle('far', U.hav(pos[0], pos[1], p.lat, p.lon) > W().placeRange); }
  }
  function tapMon(m) {
    if (S().battle) return;
    const d = U.hav(pos[0], pos[1], m.lat, m.lon), M = WF.MONSTERS[m.key], F = WF.FAMILIES[M.fam];
    const tier = m.tier === 'normal' ? '' : ` <span class="tierb ${m.tier}">${WF.CONFIG.tiers[m.tier].label}</span>`;
    const weak = [...F.weak, ...(M.weak || [])].filter(e => !(M.resist || []).includes(e));
    const h = `${m.pack > 1 ? `<p class="champ-note"><b>A pack of ${m.pack}.</b> You fight them one after another, without rest in between. Every one drops its own loot.</p>` : ''}${m.asleep ? '<p class="champ-note"><b>Asleep.</b> Creep up on it: it cannot act in the first round.</p>' : ''}${m.champ ? `<p class="champ-note"><b>Champion: ${M.n} ${m.champ}.</b> A roaming champion with a guaranteed rare prize. It will move on within the half hour.</p>` : ''}<p><b>Level ${m.lvl} ${F.n}</b>${tier} <small style="display:inline">· ${WF.BIOMES[WF.Biome.at(m.lat, m.lon)].short}</small></p><p>${M.d}</p>${S().kills[m.key] ? `<p class="note"><small>Weak to: ${weak.join(', ') || 'nothing known'}${[...F.immune, ...(M.immune || [])].length ? ' · Immune to ' + [...F.immune, ...(M.immune || [])].join(', ') : ''}</small></p>` : '<p class="note"><small>Defeat one to learn its weaknesses.</small></p>'}`;
    const art = WF.SPRITES.monster(m.key, 72, '', m.biome);
    if (d > W().fightRange) dlg(M.n, h + `<p class="note">Walk another ${Math.round(d - W().fightRange)} m to engage.</p>`, [{ t: 'Close' }], art);
    else dlg(m.pack > 1 ? `${M.n} ×${m.pack}` : M.n, h, [{ t: 'Fight', c: 'red', f: () => { closeDlg(); fight(Array.from({ length: m.pack || 1 }, (_, i) => ({ key: m.key, lvl: m.lvl, tier: m.tier, id: m.id, champ: m.champ, asleep: m.asleep && i === 0, biome: m.biome })), { biome: WF.Biome.at(m.lat, m.lon), pack: m.pack > 1 ? m.pack : 0 }); } }, { t: 'Leave it' }], art);
  }
  function fight(specs, opts) {
    const s = S(); WF.UI.closeSheet();
    s.battle = WF.Combat.start(s, specs, opts); WF.UI.save(true); WF.BattleUI.open();
  }
  function onBattleEnd(b) {
    const s = S();
    if (b.over === 'win' || b.over === 'next') for (const q of b.q) if (q.id) { s.dead[q.id] = 1; const m = mons.get(q.id); if (m) { monLayer.removeLayer(m.mk); mons.delete(q.id); } }
    if (b.opts.delve) WF.Delve.after(b);
    spawn();
  }

  /* ---------- places ---------- */
  function visit(p) { const s = S(); WF.UI.ensureQ(); WF.Char.bump(s, 'uses'); WF.Char.bump(s, 'use_' + p.k); if (!s.q.v.includes(p.id)) { s.q.v.push(p.id); WF.UI.qAdd('visit', 1); } }
  function tapPlace(p) {
    if (S().battle) return;
    if (!p.shown) return dlg('Uncharted', '<p>Something lies hidden in the fog here. Walk closer to find out what it is.</p>', [{ t: 'Close' }]);
    const s = S(), d = U.hav(pos[0], pos[1], p.lat, p.lon), T = PT[p.k], left = (s.cd[p.id] || 0) - Date.now();
    let h = `<p class="note"><b>${p.nm ? esc(p.nm) : 'A nameless place'}</b> · ${WF.BIOMES[WF.Biome.at(p.lat, p.lon)].n}</p><p>${T.d}</p>`; const btns = [];
    if (d > W().placeRange) h += `<p class="note">Walk another ${Math.round(d - W().placeRange)} m to use this place.</p>`;
    else if (left > 0) h += `<p class="note">Available again in ${Math.ceil(left / 60000)} min.</p>`;
    else btns.push({ t: T.a, c: 'gold', f: () => usePlace(p) });
    if (p.k === 'ruins' && s.lvl < 6) h += `<p class="note" style="color:#a8321f">You are level ${s.lvl}. This dungeon is dangerous below level 6.</p>`;
    btns.push({ t: 'Close' });
    dlg(T.n, h, btns, WF.SPRITES.place(p.k, 64));
  }
  function usePlace(p) {
    const s = S(), T = PT[p.k], st = WF.Char.stats(s);
    closeDlg(); visit(p); if (T.cd) s.cd[p.id] = Date.now() + T.cd * 60000;
    if (p.k === 'shrine') { s.hp = st.hp; s.sta = st.sta; s.mp = st.mp; toast('A warm light washes over you. Fully restored.'); if (WF.FX.restore) WF.FX.restore('shrine'); }
    else if (p.k === 'forest' || p.k === 'lake') {
      const B = WF.BIOMES[WF.Biome.at(p.lat, p.lon)], got = [];
      if (p.k === 'lake' && U.chance(.2)) { toast('Something rises from the water!'); const k = spawnPick(p.lat, p.lon, U.rand()); setTimeout(() => fight([{ key: k, lvl: s.lvl, tier: 'normal' }], { biome: WF.Biome.at(p.lat, p.lon) }), 600); }
      else {
        for (const [k, ch, a, b] of B.gather) if (U.chance(p.k === 'lake' && k === 'herb' ? ch * .5 : ch)) { const n = U.ri(a, b); WF.Items.addInv(s, k, n); got.push(`${n} ${WF.MATS[k].n}`); }
        if (p.k === 'lake') { const g = U.ri(4, 10) + 2 * s.lvl; s.gold += g; got.push(`${g} gold`); }
        toast(got.length ? `${p.k === 'lake' ? 'From the water' : 'Gathered'}: ${got.join(', ')}.` : 'You find nothing this time.');
        WF.UI.xp(4 + s.lvl, 'gather');
      }
    }
    else if (p.k === 'trader') { s.hp = st.hp; s.sta = st.sta; WF.Screens.trader(p); }
    else if (p.k === 'ruins') WF.Delve.start(p);
    else WF.Places.use(p);
    WF.UI.hud(); WF.UI.save();
  }

  /* ---------- timers (paused while hidden, to save battery) ---------- */
  function tick() {
    if (document.hidden) return;
    document.body.classList.toggle('night', U.isNight()); stat();
    const s = S();
    if (!s.battle) { const st = WF.Char.stats(s); s.hp = Math.min(st.hp, s.hp + st.hp * .06); s.sta = Math.min(st.sta, s.sta + st.sta * .1); s.mp = Math.min(st.mp, s.mp + st.mp * .08); WF.UI.hud(); }
    spawn(); WF.UI.save();
  }
  function boot() {
    init(); startGps();
    setInterval(demoTick, 100);
    setInterval(tick, 30000);
    if (WF.Life) WF.Life.start(); if (WF.Delve) WF.Delve.resume(); if (WF.Events) { WF.Events.tick(); setInterval(WF.Events.tick, 60000); }
    document.body.classList.toggle('night', U.isNight());
    document.addEventListener('visibilitychange', () => { if (document.hidden) WF.UI.save(true); else tick(); });
    window.addEventListener('pagehide', () => WF.UI.save(true));
  }

  function setFog(v) { WF.Fog.setOn(v); for (const p of places) if (p.mk) p.mk.setIcon(placeIcon(p)); ranges(); WF.UI.save(); }
  function setPractice(on) { S().practice = on; if (!on) for (const [id, m] of mons) if (id.startsWith('nr_')) { monLayer.removeLayer(m.mk); mons.delete(id); } spawn(); WF.UI.save(); }
  function setMapStyle(st) { S().mapStyle = st; WF.Carto.setStyle(st, pos); WF.UI.save(); }
  /* for the other world modules (life, treasure, places, delve) */
  const api = { mons, spawn, setPos: p => setPos(p), map: () => map, pos: () => pos, places: () => places, monLayer: () => monLayer, ranges, addMon, spawnPick, placeIcons };
  return { boot, startGps, startDemo, isDemo: () => demo, onBattleEnd, fight, PT, setMapStyle, setPractice, setFog, refreshHero, api };
})();
