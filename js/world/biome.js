/* Biome engine: reads the drawn OpenStreetMap shapes per region (~275 m) and decides the biome.
   Regions without a clear landscape get a biome by seeded chance, in patches of ~800 m, so players
   in cities, villages or flat countryside still meet every biome. Also draws soft biome tints. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Biome = (() => {
  const U = WF.util, RL = .0025, RO = .004, AREA = 76000, MIN_FRAC = .16;
  const S = () => WF.App.S;
  const mem = {};
  let map, canvas, ctx, bounds = null, stamps = {}, current = null, raf = 0;
  const rk = (la, lo) => Math.floor(la / RL) + '_' + Math.floor(lo / RO);
  const rcenter = k => { const i = k.indexOf('_'); return [(+k.slice(0, i) + .5) * RL, (+k.slice(i + 1) + .5) * RO]; };

  function chance(k) {
    const i = k.indexOf('_'), a = Math.floor(+k.slice(0, i) / 3), b = Math.floor(+k.slice(i + 1) / 3);
    const r = U.rng('biome' + a + '_' + b)();
    let tot = 0; for (const id of WF.BIOME_ORDER) tot += WF.BIOMES[id].chance;
    let x = r * tot; for (const id of WF.BIOME_ORDER) { x -= WF.BIOMES[id].chance; if (x <= 0) return id; }
    return 'marches';
  }
  function at(la, lo) { const k = rk(la, lo), s = S(); return mem[k] || (s && s.reg && s.reg[k]) || chance(k); }

  /* metres helpers on a local flat projection */
  const proj = (p, lat0) => [p[1] * 111320 * Math.cos(lat0 * Math.PI / 180), p[0] * 110540];
  function polyArea(g) { const lat0 = g[0][0]; let a = 0; for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const [x1, y1] = proj(g[j], lat0), [x2, y2] = proj(g[i], lat0); a += x1 * y2 - x2 * y1; } return Math.abs(a / 2); }
  function lineLen(g) { let d = 0; for (let i = 1; i < g.length; i++) d += U.hav(g[i - 1][0], g[i - 1][1], g[i][0], g[i][1]); return d; }
  function mid(g) { let la = 0, lo = 0; for (const p of g) { la += p[0]; lo += p[1]; } return [la / g.length, lo / g.length]; }
  const LINEK = { river: 1, stream: 1, rail: 1 };

  function inside(pt, g) { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const a = g[i], b = g[j]; if ((a[0] > pt[0]) !== (b[0] > pt[0]) && pt[1] < (b[1] - a[1]) * (pt[0] - a[0]) / (b[0] - a[0]) + a[1]) c = !c; } return c; }
  const SL = .0008, SO = .0013, SAMPLE = 89 * 89;
  /* called by the cartographer with the shapes of an area */
  function ingest(shapes) {
    const acc = {}, add = (la, lo, k, v) => { const r = rk(la, lo); (acc[r] = acc[r] || {})[k] = (acc[r][k] || 0) + v; };
    for (const sh of shapes) {
      if (!sh.g || sh.g.length < 2) continue;
      if (LINEK[sh.k]) { for (let i = 1; i < sh.g.length; i++) { const a = sh.g[i - 1], b = sh.g[i]; add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, sh.k, U.hav(a[0], a[1], b[0], b[1])); } continue; }
      if (sh.g.length < 3) continue;
      const area = polyArea(sh.g); if (!area) continue;
      if (area < SAMPLE * 2) { const m = mid(sh.g); add(m[0], m[1], sh.k, area); continue; }
      /* larger shapes: sample a ~90 m grid inside the outline */
      let a0 = 90, a1 = -90, b0 = 180, b1 = -180;
      for (const p of sh.g) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); b0 = Math.min(b0, p[1]); b1 = Math.max(b1, p[1]); }
      const pts = [];
      for (let la = a0 + SL / 2; la < a1; la += SL) for (let lo = b0 + SO / 2; lo < b1; lo += SO) if (inside([la, lo], sh.g)) pts.push([la, lo]);
      if (!pts.length) { const m = mid(sh.g); add(m[0], m[1], sh.k, area); continue; }
      const each = area / pts.length; for (const p of pts) add(p[0], p[1], sh.k, each);
    }
    const s = S(); s.reg = s.reg || {};
    for (const k in acc) {
      let best = null, bs = 0;
      for (const id of WF.BIOME_ORDER) {
        const B = WF.BIOMES[id]; let sc = 0;
        for (const kind in B.map) sc += (acc[k][kind] || 0) * B.map[kind];
        if (id === 'marches') sc *= .7;
        if (sc > bs) { bs = sc; best = id; }
      }
      mem[k] = bs / AREA >= MIN_FRAC ? best : chance(k);
      s.reg[k] = mem[k];
    }
    const keys = Object.keys(s.reg); if (keys.length > 6000) for (const k of keys.slice(0, keys.length - 6000)) delete s.reg[k];
    redraw();
  }

  /* ---------- tint layer ---------- */
  function stamp(id) {
    if (stamps[id]) return stamps[id];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, WF.BIOMES[id].tint); gr.addColorStop(.55, WF.BIOMES[id].tint); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return stamps[id] = c;
  }
  function init(m) {
    map = m;
    const pane = map.createPane('biome'); pane.style.zIndex = 270; pane.style.pointerEvents = 'none';
    canvas = L.DomUtil.create('canvas', 'biome-canvas leaflet-zoom-animated', pane); ctx = canvas.getContext('2d');
    map.on('moveend zoomend resize viewreset', draw);
    map.on('zoomanim', e => { if (!bounds) return; L.DomUtil.setTransform(canvas, map._latLngBoundsToNewLayerBounds(bounds, e.zoom, e.center).min, map.getZoomScale(e.zoom)); });
    draw();
  }
  function draw() {
    if (!map) return;
    const size = map.getSize(), pad = .5, w = Math.round(size.x * 2), h = Math.round(size.y * 2), dpr = 1;
    const tl = map.containerPointToLayerPoint([-size.x * pad, -size.y * pad]).round();
    L.DomUtil.setPosition(canvas, tl);
    bounds = L.latLngBounds(map.layerPointToLatLng(tl), map.layerPointToLatLng(tl.add([w, h])));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; }
    ctx.clearRect(0, 0, w, h);
    const a0 = Math.floor(bounds.getSouth() / RL) - 1, a1 = Math.floor(bounds.getNorth() / RL) + 1, b0 = Math.floor(bounds.getWest() / RO) - 1, b1 = Math.floor(bounds.getEast() / RO) + 1;
    const p0 = map.latLngToLayerPoint([0, 0]), px = map.latLngToLayerPoint([RL, RO]), rr = Math.max(Math.abs(px.x - p0.x), Math.abs(px.y - p0.y)) * 1.05;
    if ((a1 - a0) * (b1 - b0) > 900) return;
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
      const k = a + '_' + b, c = rcenter(k), p = map.latLngToLayerPoint(c);
      ctx.drawImage(stamp(at(c[0], c[1])), p.x - tl.x - rr, p.y - tl.y - rr, rr * 2, rr * 2);
    }
  }
  const redraw = () => { if (!raf && typeof requestAnimationFrame !== 'undefined') raf = requestAnimationFrame(() => { raf = 0; draw(); }); };

  /* where the player stands: returns the biome id, and announces a new one */
  function enter(p) {
    const b = at(p[0], p[1]), s = S();
    if (b !== current) {
      const first = current === null; current = b;
      s.biomesSeen = s.biomesSeen || {};
      const isNew = !s.biomesSeen[b]; s.biomesSeen[b] = 1;
      if (!first || isNew) WF.UI.toast(`${isNew ? 'Discovered' : 'You enter'}: ${WF.BIOMES[b].n}.${isNew ? ' +' + (30 + 10 * s.lvl) + ' XP' : ''}`);
      if ((!first || isNew) && WF.FX && WF.FX.land) WF.FX.land(isNew ? 'Discovered' : 'You enter', WF.BIOMES[b].n, WF.BIOMES[b].color);
      if (isNew) WF.UI.xp(30 + 10 * s.lvl, 'discover');
      document.body.dataset.biome = b;
    }
    return b;
  }
  return { at, ingest, init, enter, current: () => current, draw };
})();
