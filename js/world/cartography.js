/* Cartography: draws the real world as a hand-inked fantasy map from OpenStreetMap shapes.
   No labels, street names or addresses. Falls back to unlabelled tiles if the data cannot be fetched. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Carto = (() => {
  const U = WF.util;
  const R = 800, RELOAD = 450, KEEP = 2500;
  let map, svgR, cvsR, tiles = null, style = 'drawn', loading = false, failed = 0;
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

  function draw(shapes) {
    const layer = L.layerGroup();
    const by = {}; for (const s of shapes) (by[s.k] = by[s.k] || []).push(s);
    for (const k of ORDER) {
      const list = by[k]; if (!list) continue;
      if (LAND[k]) {
        for (const s of list) if (s.g.length > 2) L.polygon(s.g, { ...LAND[k], renderer: svgR, pane: 'carto-land', interactive: false, smoothFactor: 1.5 }).addTo(layer);
      } else if (LINES[k]) {
        for (const st of LINES[k]) for (const s of list) if (s.g.length > 1) L.polyline(s.g, { ...st, renderer: cvsR, pane: 'carto-lines', interactive: false, lineCap: 'round', lineJoin: 'round', smoothFactor: 1.2, ...st, opacity: st.opacity ?? 1 }).addTo(layer);
      } else if (k === 'bld') {
        for (const s of list) L.circleMarker(s.p, { renderer: cvsR, pane: 'carto-lines', radius: 3, stroke: true, color: '#3b2a1a', weight: 1, fillColor: '#b08a5a', fillOpacity: 1, interactive: false }).addTo(layer);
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
    map.createPane('carto-lines').style.zIndex = 260;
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
