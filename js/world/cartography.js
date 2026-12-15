/* Cartography: draws the real world as a hand-inked fantasy map from OpenStreetMap shapes.
   No labels, street names or addresses. Falls back to unlabelled tiles if the data cannot be fetched. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Carto = (() => {
  const U = WF.util;
  const R = 800, RELOAD = 450, KEEP = 2500;
  let map, svgR, cvsR, stR, tiles = null, style = 'drawn', loading = false, failed = 0;
  const areas = [];   // { at, layer }

  /* how each kind of land is drawn; order = drawing order */
  const LAND = {
    field: { fillColor: 'url(#pField)', color: '#b9a46c', weight: .8, fillOpacity: 1 },
    heath: { fillColor: 'url(#pHeath)', color: '#a99b62', weight: .8, fillOpacity: 1 },
    park: { fillColor: 'url(#pPark)', color: '#8ea66a', weight: 1, fillOpacity: 1 },
    pitch: { fillColor: '#d3d4a0', color: '#9aa06a', weight: 1, fillOpacity: 1 },
    grave: { fillColor: 'url(#pGrave)', color: '#8f8a72', weight: 1, fillOpacity: 1 },
    sand: { fillColor: 'url(#pSand)', color: '#c7ae73', weight: .8, fillOpacity: 1 },
    forest: { fillColor: 'url(#pForest)', color: '#5f7b45', weight: 1.2, fillOpacity: 1 },
    marsh: { fillColor: 'url(#pMarsh)', color: '#6f8f84', weight: 1, fillOpacity: 1 },
    ash: { fillColor: 'url(#pAsh)', color: '#5a524b', weight: 1, fillOpacity: 1 },
    stone: { fillColor: 'url(#pStone)', color: '#6a6f78', weight: 1.2, fillOpacity: 1 },
    water: { fillColor: 'url(#pWater)', color: '#4f7f86', weight: 1.6, fillOpacity: 1 }
  };
  const LINES = {
    river: [{ color: '#4f7f86', weight: 9 }, { color: '#9dbfbd', weight: 6 }, { color: '#d8ecea', weight: 1.4, dashArray: '6 10' }],
    stream: [{ color: '#4f7f86', weight: 3.6 }, { color: '#9dbfbd', weight: 1.6 }],
    rail: [{ color: '#3b2f22', weight: 3.4 }, { color: '#efe2bf', weight: 1.6, dashArray: '7 7' }],
    road1: [{ color: '#3b2a1a', weight: 12, opacity: .12 }, { color: '#5a4228', weight: 8 }, { color: '#e9d39a', weight: 5.5 }, { color: '#fff6d8', weight: 1.2, dashArray: '1 9' }],
    road2: [{ color: '#3b2a1a', weight: 8.5, opacity: .1 }, { color: '#6b4f33', weight: 5.5 }, { color: '#f1e4bf', weight: 3.5 }],
    road3: [{ color: '#7a5c3c', weight: 3.4 }, { color: '#f1e4bf', weight: 1.8 }],
    path: [{ color: '#7a5c3c', weight: 1.6, dashArray: '3 5' }]
  };
  const ORDER = ['field', 'heath', 'park', 'pitch', 'grave', 'ash', 'stone', 'sand', 'forest', 'marsh', 'water', 'river', 'stream', 'rail', 'road3', 'road2', 'road1', 'path', 'bld'];

  function kind(t) {
    if (t.building) return 'bld';
    const h = t.highway;
    if (h) {
      if (/^(motorway|trunk|primary|secondary)(_link)?$/.test(h)) return 'road1';
      if (/^(tertiary|tertiary_link|residential|unclassified|living_street|pedestrian|road)$/.test(h)) return 'road2';
      if (/^(service|track)$/.test(h)) return 'road3';
      if (/^(footway|path|cycleway|bridleway|steps)$/.test(h)) return 'path';
      return null;
    }
    if (t.waterway) return /^(river|canal)$/.test(t.waterway) ? 'river' : 'stream';
    if (t.railway === 'rail' || t.railway === 'light_rail' || t.railway === 'tram') return 'rail';
    if (t.natural === 'water' || t.landuse === 'reservoir' || t.landuse === 'basin') return 'water';
    if (t.landuse === 'forest' || t.natural === 'wood') return 'forest';
    if (t.natural === 'wetland') return 'marsh';
    if (/^(scrub|heath|grassland)$/.test(t.natural)) return 'heath';
    if (/^(sand|beach)$/.test(t.natural)) return 'sand';
    if (t.landuse === 'cemetery' || t.amenity === 'grave_yard') return 'grave';
    if (t.leisure === 'pitch') return 'pitch';
    if (/^(farmland|allotments|orchard|vineyard)$/.test(t.landuse)) return 'field';
    if (t.landuse === 'quarry' || /^(bare_rock|scree|cliff|rock|stone|ridge|peak)$/.test(t.natural) || /^(commercial|retail)$/.test(t.landuse)) return 'stone';
    if (/^(industrial|railway|brownfield|construction|landfill|military)$/.test(t.landuse) || t.man_made === 'works') return 'ash';
    if (/^(grass|meadow|village_green|recreation_ground)$/.test(t.landuse) || /^(park|garden|playground|common|nature_reserve)$/.test(t.leisure)) return 'park';
    return null;
  }

  /* Overpass: shapes around a point. Only geometry and a kind are kept: no names. */
  async function fetchShapes(la, lo) {
    const a = `(around:${R},${la},${lo})`;
    const q = `[out:json][timeout:30];(way["highway"]${a};way["waterway"~"^(river|canal|stream|ditch|drain)$"]${a};way["railway"~"^(rail|light_rail|tram)$"]${a};nwr["natural"~"^(water|wood|wetland|scrub|heath|grassland|sand|beach|bare_rock|scree|cliff|rock|stone)$"]${a};way["landuse"~"^(forest|grass|meadow|village_green|recreation_ground|farmland|allotments|orchard|vineyard|cemetery|reservoir|basin|industrial|railway|brownfield|construction|landfill|quarry|military|commercial|retail)$"]${a};way["leisure"~"^(park|garden|playground|pitch|common|nature_reserve)$"]${a};);out geom qt;way["building"](around:${Math.round(R * .8)},${la},${lo});out center qt;`;
    for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
      try {
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 30000);
        const res = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
        clearTimeout(to); if (!res.ok) continue;
        return compact((await res.json()).elements || []);
      } catch (e) { }
    }
    return null;
  }
  const rd = v => Math.round(v * 1e6) / 1e6;
  function compact(els) {
    const out = [];
    for (const e of els) {
      const k = kind(e.tags || {}); if (!k) continue;
      if (k === 'bld') { const c = e.center || (e.lat != null ? e : null); if (c) out.push({ k, p: [rd(c.lat), rd(c.lon)] }); continue; }
      if (e.type === 'way' && e.geometry) out.push({ k, g: e.geometry.map(n => [rd(n.lat), rd(n.lon)]) });
      else if (e.type === 'relation' && e.members) for (const m of e.members) if (m.role === 'outer' && m.geometry) out.push({ k, g: m.geometry.map(n => [rd(n.lat), rd(n.lon)]) });
    }
    return out;
  }

  /* map stamps: little inked trees, rocks, reeds and tufts scattered inside the land they belong to,
     the way an old cartographer fills a forest with trees. Deterministic, so they never jump around. */
  const STAMP = { forest: 26, park: 38, stone: 40, marsh: 34, field: 58, heath: 44, water: 56, sand: 60, ash: 44 };
  const hash = (a, b) => { let h = Math.imul(Math.round(a * 1e5) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 1e5), 0xc2b2ae35); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  function inside(pt, g) {
    let c = false;
    for (let i = 0, j = g.length - 1; i < g.length; j = i++) {
      const [ya, xa] = g[i], [yb, xb] = g[j];
      if ((ya > pt[0]) !== (yb > pt[0]) && pt[1] < (xb - xa) * (pt[0] - ya) / (yb - ya) + xa) c = !c;
    }
    return c;
  }
  function stamp(k, lat, lon, r, layer) {
    const my = 1 / 111320, mx = 1 / (111320 * Math.cos(lat * Math.PI / 180));
    const P = pts => pts.map(([x, y]) => [lat + y * my, lon + x * mx]);
    const o = { renderer: stR, pane: 'carto-stamps', interactive: false, lineCap: 'round', lineJoin: 'round' };
    const s = .8 + r * .5;
    if (k === 'forest') {
      L.polygon(P([[-4.5 * s, 0], [4.5 * s, 0], [0, 11 * s]]), { ...o, color: '#2f4a24', weight: 1, fillColor: r > .5 ? '#4f7a3a' : '#5f8a46', fillOpacity: 1 }).addTo(layer);
      L.polyline(P([[0, 0], [0, -2.5 * s]]), { ...o, color: '#4a3220', weight: 1.6 }).addTo(layer);
      L.polyline(P([[-1.2 * s, 5 * s], [1.6 * s, 8 * s]]), { ...o, color: '#8fba5a', weight: 1, opacity: .7 }).addTo(layer);
    } else if (k === 'park') {
      L.polyline(P([[0, 0], [0, 3 * s]]), { ...o, color: '#4a3220', weight: 1.6 }).addTo(layer);
      L.circle(P([[0, 6 * s]])[0], { ...o, radius: 4 * s, color: '#3f6230', weight: 1, fillColor: '#6f9a4a', fillOpacity: 1 }).addTo(layer);
    } else if (k === 'stone' || k === 'ash') {
      L.polygon(P([[-5 * s, 0], [-3 * s, 4 * s], [1 * s, 6 * s], [5 * s, 2 * s], [4 * s, 0]]), { ...o, color: k === 'ash' ? '#2a2420' : '#4a4e56', weight: 1, fillColor: k === 'ash' ? '#5a524b' : '#9aa0a8', fillOpacity: 1 }).addTo(layer);
      L.polyline(P([[-2 * s, 3 * s], [1 * s, 5 * s]]), { ...o, color: '#fff', weight: 1, opacity: .45 }).addTo(layer);
    } else if (k === 'marsh') {
      for (const dx of [-2.5, 0, 2.5]) L.polyline(P([[dx * s, 0], [dx * s + .8, (5 + Math.abs(dx)) * s]]), { ...o, color: '#3f6a5a', weight: 1.2 }).addTo(layer);
      L.polyline(P([[-5 * s, -.5], [5 * s, -.5]]), { ...o, color: '#6f9a94', weight: 1, opacity: .8 }).addTo(layer);
    } else if (k === 'field' || k === 'heath') {
      L.polyline(P([[-2.5 * s, 3.5 * s], [0, 0], [2.5 * s, 3.5 * s]]), { ...o, color: k === 'heath' ? '#7a6a3a' : '#8a7a3a', weight: 1, opacity: .75 }).addTo(layer);
      L.polyline(P([[0, 0], [0, 4.5 * s]]), { ...o, color: k === 'heath' ? '#7a6a3a' : '#8a7a3a', weight: 1, opacity: .75 }).addTo(layer);
    } else if (k === 'water') {
      L.polyline(P([[-6 * s, 0], [-3 * s, 1.6 * s], [0, 0], [3 * s, 1.6 * s], [6 * s, 0]]), { ...o, color: '#e6f4f4', weight: 1.2, opacity: .7 }).addTo(layer);
    } else if (k === 'sand') {
      L.circle(P([[0, 0]])[0], { ...o, radius: .8, color: '#a8905a', weight: 1, fillOpacity: 1 }).addTo(layer);
    }
  }
  function stamps(k, s, layer, budget, wet) {
    const g = s.g; let la0 = 90, la1 = -90, lo0 = 180, lo1 = -180;
    for (const [a, b] of g) { la0 = Math.min(la0, a); la1 = Math.max(la1, a); lo0 = Math.min(lo0, b); lo1 = Math.max(lo1, b); }
    const km = Math.cos(la0 * Math.PI / 180), area = (la1 - la0) * 111320 * (lo1 - lo0) * 111320 * km * .7;
    /* big areas get sparser stamps so the budget covers all of it evenly */
    const step = Math.max(STAMP[k], Math.sqrt(area / Math.max(1, budget))), dy = step / 111320, dx = step / (111320 * km);
    if (area / (step * step) > 6000) return 0;
    let n = 0;
    for (let a = Math.ceil(la0 / dy) * dy; a < la1 && n < budget; a += dy) for (let b = Math.ceil(lo0 / dx) * dx; b < lo1 && n < budget; b += dx) {
      const r = hash(a, b), pt = [a + (hash(b, a) - .5) * dy * .8, b + (r - .5) * dx * .8];
      if (r < .18 || !inside(pt, g)) continue;
      if (k !== 'water' && k !== 'marsh' && wet.some(w => inside(pt, w.g))) continue;
      stamp(k, pt[0], pt[1], r, layer); n++;
    }
    return n;
  }

  function draw(shapes) {
    const layer = L.layerGroup(); let budget = 1500;
    const by = {}; for (const s of shapes) (by[s.k] = by[s.k] || []).push(s);
    const wet = [...(by.water || []), ...(by.marsh || [])].filter(w => w.g && w.g.length > 2);
    for (const k of ORDER) {
      const list = by[k]; if (!list) continue;
      if (LAND[k]) {
        for (const s of list) if (s.g.length > 2) L.polygon(s.g, { ...LAND[k], renderer: svgR, pane: 'carto-land', interactive: false, smoothFactor: 1.5 }).addTo(layer);
        if (STAMP[k] && stR) for (const s of list) if (s.g.length > 2 && budget > 0) budget -= stamps(k, s, layer, Math.min(240, budget), wet);
      } else if (LINES[k]) {
        for (const st of LINES[k]) for (const s of list) if (s.g.length > 1) L.polyline(s.g, { ...st, renderer: cvsR, pane: 'carto-lines', interactive: false, lineCap: 'round', lineJoin: 'round', smoothFactor: 1.2, ...st, opacity: st.opacity ?? 1 }).addTo(layer);
      } else if (k === 'bld') {
        /* little houses: a wall and a pitched roof, roofs in a few village colours */
        const ROOF = ['#a8483a', '#8e3a2a', '#7a5a3a', '#6a6e74', '#9a6a3a'];
        const ctr = map.getCenter(), dd = s => (s.p[0] - ctr.lat) ** 2 + ((s.p[1] - ctr.lng) * .62) ** 2;
        (list.length > 1500 ? list.slice().sort((a, b) => dd(a) - dd(b)).slice(0, 1500) : list).forEach(s => {
          if (!stR) return L.circleMarker(s.p, { renderer: cvsR, pane: 'carto-lines', radius: 3, color: '#3b2a1a', weight: 1, fillColor: '#b08a5a', fillOpacity: 1, interactive: false }).addTo(layer);
          const [la, lo] = s.p, my = 1 / 111320, mx = 1 / (111320 * Math.cos(la * Math.PI / 180)), r = hash(la, lo), w = 3 + r * 1.6;
          const P = pts => pts.map(([x, y]) => [la + y * my, lo + x * mx]);
          L.polygon(P([[-w, -2], [w, -2], [w, 2.2], [-w, 2.2]]), { renderer: stR, pane: 'carto-stamps', color: '#3b2a1a', weight: 1, fillColor: '#e0c89a', fillOpacity: 1, interactive: false }).addTo(layer);
          L.polygon(P([[-w - .8, 2], [w + .8, 2], [0, 2 + w * .9]]), { renderer: stR, pane: 'carto-stamps', color: '#3b2a1a', weight: 1, fillColor: ROOF[Math.floor(r * ROOF.length)], fillOpacity: 1, interactive: false }).addTo(layer);
        });
      }
    }
    return layer;
  }

  function useTiles(on) {
    if (on && !tiles) {
      tiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19, className: 'carto-tiles', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(map);
    } else if (!on && tiles) { map.removeLayer(tiles); tiles = null; }
  }

  async function load(at, force) {
    if (!map || style !== 'drawn' || loading) return;
    if (!force && areas.some(a => U.hav(a.at[0], a.at[1], at[0], at[1]) < RELOAD)) return;
    loading = true;
    const key = 'wf2_geo_' + Math.round(at[0] * 300) + '_' + Math.round(at[1] * 300);
    let shapes = null;
    try { const c = JSON.parse(localStorage.getItem(key) || 'null'); if (c && Date.now() - c.t < 7 * 864e5) shapes = c.s; } catch (e) { }
    if (!shapes) {
      shapes = await fetchShapes(at[0], at[1]);
      if (shapes) {
        try {
          for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('wf2_geo_') && k !== key) localStorage.removeItem(k); }
          const txt = JSON.stringify({ t: Date.now(), s: shapes }); if (txt.length < 2e6) localStorage.setItem(key, txt);
        } catch (e) { }
      }
    }
    loading = false;
    if (!shapes) {
      failed++;
      if (failed === 1) { WF.UI.toast('The cartographer could not reach the archives. Showing a plain map for now.'); useTiles(true); }
      return;
    }
    failed = 0; useTiles(false);
    if (WF.Biome) WF.Biome.ingest(shapes);
    const layer = draw(shapes).addTo(map); areas.push({ at, layer, roads: shapes.filter(x => /^road|^path/.test(x.k)).length });
    for (let i = areas.length - 1; i >= 0; i--) if (U.hav(areas[i].at[0], areas[i].at[1], at[0], at[1]) > KEEP) { map.removeLayer(areas[i].layer); areas.splice(i, 1); }
  }

  function init(m, st) {
    map = m; style = st || 'drawn';
    map.createPane('carto-land').style.zIndex = 250;
    map.createPane('carto-stamps').style.zIndex = 255;
    map.createPane('carto-lines').style.zIndex = 260;
    stR = L.canvas({ pane: 'carto-stamps', padding: .6 });
    svgR = L.svg({ pane: 'carto-land', padding: .6 });
    cvsR = L.canvas({ pane: 'carto-lines', padding: .6 });
    map.attributionControl.addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors');
    if (style === 'tiles') useTiles(true);
  }
  function setStyle(st, at) {
    style = st;
    if (st === 'tiles') { for (const a of areas) map.removeLayer(a.layer); areas.length = 0; useTiles(true); }
    else { useTiles(false); if (at) load(at, true); }
  }
  /* roads in the nearest charted area: low numbers mean countryside */
  function density(at) { let best = null, d = 1e9; for (const a of areas) { const x = U.hav(a.at[0], a.at[1], at[0], at[1]); if (x < d) { d = x; best = a; } } return best ? best.roads : null; }
  return { init, load, setStyle, style: () => style, density };
})();
