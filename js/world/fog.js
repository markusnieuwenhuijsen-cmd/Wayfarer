/* Fog of war: the realm is hidden until you walk it. Revealed ground is stored as ~30 m cells.
   Drawn on one canvas above the map and below creatures, places and your hero. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Fog = (() => {
  const U = WF.util, CL = .00027, CO = .00045;
  const cfg = () => WF.CONFIG.fog;
  let map, pane, canvas, ctx, stamp, pattern, bounds = null, pos = null, raf = 0, drawnZoom = null, drawnCenter = null;
  const PAD = .5;
  const S = () => WF.App.S;
  const key = (la, lo) => Math.floor(la / CL) + '_' + Math.floor(lo / CO);
  const center = k => { const i = k.indexOf('_'); return [(+k.slice(0, i) + .5) * CL, (+k.slice(i + 1) + .5) * CO]; };
  const on = () => S() && S().fogOff !== true;

  function radius(at) {
    const d = WF.Carto.density ? WF.Carto.density(at) : null;
    return d != null && d < cfg().ruralRoads ? cfg().ruralRadius : cfg().radius;
  }
  function makeStamp() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.62, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
  }
  /* the unknown: dark ink washed in uneven layers, with faint cartographer's cloud curls */
  function makePattern() {
    const T = 192, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = 'rgba(50,36,22,.8)'; g.fillRect(0, 0, T, T);
    const blob = (x, y, r, col) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } };
    for (let i = 0; i < 14; i++) blob(rnd() * T, rnd() * T, 30 + rnd() * 50, 'rgba(96,74,48,.28)');
    for (let i = 0; i < 10; i++) blob(rnd() * T, rnd() * T, 24 + rnd() * 40, 'rgba(18,12,6,.32)');
    g.strokeStyle = 'rgba(24,16,8,.22)'; g.lineWidth = 1; g.beginPath(); for (let i = -T; i < 2 * T; i += 8) { g.moveTo(i, T); g.lineTo(i + T, 0); } g.stroke();
    g.strokeStyle = 'rgba(233,220,188,.09)'; g.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) { const x = rnd() * T, y = rnd() * T, r = 8 + rnd() * 8; g.beginPath(); g.arc(x, y, r, Math.PI * .9, Math.PI * 2.2); g.arc(x + r * 1.6, y + 2, r * .8, Math.PI, Math.PI * 2.3); g.stroke(); }
    g.fillStyle = 'rgba(233,220,188,.12)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * T, rnd() * T, 1.4, 1.4);
    return ctx.createPattern(c, 'repeat');
  }

  function init(m) {
    map = m;
    pane = map.createPane('fog'); pane.style.zIndex = 330; pane.style.pointerEvents = 'none';
    canvas = L.DomUtil.create('canvas', 'fog-canvas leaflet-zoom-animated', pane); ctx = canvas.getContext('2d');
    stamp = makeStamp(); pattern = makePattern();
    map.on('moveend resize viewreset', draw);
    /* keep the drawn fog glued to the map while it zooms: during the zoom animation (buttons, double tap)
       and during a pinch, which zooms step by step without an animation event. Same sum as Leaflet's own renderers. */
    map.on('zoomanim', e => follow(e.center, e.zoom));
    map.on('zoom', () => follow(map.getCenter(), map.getZoom()));
    migrate(); draw();
  }
  function follow(center, zoom) {
    if (!bounds || drawnZoom == null || canvas.style.display === 'none') return;
    const scale = map.getZoomScale(zoom, drawnZoom), half = map.getSize().multiplyBy(.5 + PAD);
    const off = half.multiplyBy(-scale).add(map.project(drawnCenter, zoom)).subtract(map._getNewPixelOrigin(center, zoom));
    L.DomUtil.setTransform(canvas, off, scale);
  }
  /* players from before the fog keep what they already explored */
  function migrate() {
    const s = S(); if (s.fog) return; s.fog = {}; s.fogN = 0;
    for (const k in s.cells || {}) { const [a, b] = k.split('_').map(Number); const la = (a + .5) * .0009, lo = (b + .5) * .0014; const kk = key(la, lo); if (!s.fog[kk]) { s.fog[kk] = 1; s.fogN++; } }
  }

  function draw() {
    if (!map) return;
    if (!on()) { canvas.style.display = 'none'; return; }
    canvas.style.display = '';
    const size = map.getSize(), pad = PAD, w = Math.round(size.x * (1 + 2 * pad)), h = Math.round(size.y * (1 + 2 * pad));
    drawnZoom = map.getZoom(); drawnCenter = map.getCenter();
    const dpr = Math.min(1.5, globalThis.devicePixelRatio || 1);
    const tl = map.containerPointToLayerPoint([-size.x * pad, -size.y * pad]).round();
    L.DomUtil.setPosition(canvas, tl);
    bounds = L.latLngBounds(map.layerPointToLatLng(tl), map.layerPointToLatLng(tl.add([w, h])));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h);
    if (pattern.setTransform && globalThis.DOMMatrix) {
      /* the ink texture belongs to the ground: it scales with the zoom, so nothing jumps when a zoom ends */
      const k = Math.min(4, Math.max(.25, Math.pow(2, map.getZoom() - 17))), T = 192 * k, o = map.latLngToLayerPoint([52, 5]);
      const ox = (((o.x - tl.x) % T) + T) % T, oy = (((o.y - tl.y) % T) + T) % T;
      pattern.setTransform(new DOMMatrix().translate(ox, oy).scale(k));
    }
    ctx.fillStyle = pattern; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    const c = map.getCenter(), mpp = 156543.03392 * Math.cos(c.lat * Math.PI / 180) / Math.pow(2, map.getZoom());
    const rm = radius([c.lat, c.lng]), r = rm / mpp, padLat = rm / 111320 * 1.2, padLon = padLat / Math.cos(c.lat * Math.PI / 180);
    const s = bounds.getSouth() - padLat, n = bounds.getNorth() + padLat, wv = bounds.getWest() - padLon, ev = bounds.getEast() + padLon;
    const dot = (la, lo, rr = r) => { const p = map.latLngToLayerPoint([la, lo]); ctx.drawImage(stamp, p.x - tl.x - rr, p.y - tl.y - rr, rr * 2, rr * 2); };
    /* a misty fringe first, then the clear ground: the edge of the known fades in two steps */
    const cells = []; for (const k in S().fog) { const [la, lo] = center(k); if (la < s || la > n || lo < wv || lo > ev) continue; cells.push([la, lo]); }
    ctx.globalAlpha = .35; for (const [la, lo] of cells) dot(la, lo, r * 1.3); if (pos) dot(pos[0], pos[1], r * 1.5);
    ctx.globalAlpha = 1; for (const [la, lo] of cells) dot(la, lo); if (pos) dot(pos[0], pos[1], r * 1.15);
    ctx.globalCompositeOperation = 'source-over';
  }
  const redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };

  /* called on every position update; returns true when new ground was charted */
  function reveal(p, untrusted) {
    pos = p; const s = S(), k = key(p[0], p[1]);
    let fresh = false;
    if (!untrusted && !s.fog[k]) {
      s.fog[k] = 1; s.fogN = (s.fogN || 0) + 1; fresh = true;
      const keys = Object.keys(s.fog); if (keys.length > cfg().maxCells) delete s.fog[keys[0]];
      milestone(s);
    }
    if (on()) redraw();
    return fresh;
  }
  function milestone(s) {
    const m = cfg().milestones.find(x => x.n === s.fogN); if (!m) return;
    s.gold += m.gold; WF.Items.addInv(s, 'potion', m.potions);
    WF.UI.toast(`Your map grows: ${s.fogN} areas charted! +${m.gold} gold, +${m.potions} healing draught${m.potions > 1 ? 's' : ''}.`);
    WF.UI.xp(m.xp(s.lvl), 'explore');
  }
  /* is this point on charted ground (or close to you)? */
  function revealed(la, lo) {
    if (!on()) return true;
    if (pos && U.hav(pos[0], pos[1], la, lo) < radius(pos) * 1.1) return true;
    const a = Math.floor(la / CL), b = Math.floor(lo / CO), fog = S().fog, rm = radius([la, lo]), na = Math.ceil(rm / 30), nb = Math.ceil(rm / 30);
    for (let i = -na; i <= na; i++) for (let j = -nb; j <= nb; j++) if (fog[(a + i) + '_' + (b + j)]) { const [x, y] = center((a + i) + '_' + (b + j)); if (U.hav(x, y, la, lo) < rm * .9) return true; }
    return false;
  }
  function setOn(v) { S().fogOff = !v; draw(); }
  /* chart a whole circle at once (watchtowers); returns the number of new areas */
  function revealArea(c, rm) {
    const s = S(), na = Math.ceil(rm / 30), nb = Math.ceil(rm / 31), a0 = Math.floor(c[0] / CL), b0 = Math.floor(c[1] / CO); let n = 0;
    for (let i = -na; i <= na; i++) for (let j = -nb; j <= nb; j++) { const k = (a0 + i) + '_' + (b0 + j), [x, y] = center(k); if (s.fog[k] || U.hav(c[0], c[1], x, y) > rm) continue; s.fog[k] = 1; n++; }
    s.fogN = (s.fogN || 0) + n; if (on()) redraw(); return n;
  }
  return { init, reveal, revealed, revealArea, draw, setOn, count: () => S().fogN || 0 };
})();
