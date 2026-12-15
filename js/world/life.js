/* A living map: creatures roam around their lair (hunters come for you when you are close),
   a travelling caravan crosses the land in some hours, and every biome has its own air:
   pollen and fireflies, falling leaves, marsh mist and wisps, embers and ash, mountain snow. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Life = (() => {
  const U = WF.util, S = () => WF.App.S, A = () => WF.World.api;
  const HUNT = 70, STOP = 16, LEASH = 55, ROAM = 20;
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let started = false, caravan = null, cvs, ctx, parts = [], last = 0, kind = '';

  /* ---------- roaming and hunting ---------- */
  const hunter = (m) => { const M = WF.MONSTERS[m.key]; return m.tier !== 'normal' || ['beast', 'humanoid', 'undead'].includes(M.fam) && !['spider', 'crag_bat'].includes(m.key) && U.seed(m.id) % 3 !== 0; };
  function roam() {
    if (document.hidden || S().battle) return;
    const p = A().pos(); if (!p) return;
    const cos = Math.cos(p[0] * Math.PI / 180);
    for (const m of A().mons.values()) {
      if (!m.home) m.home = [m.lat, m.lon];
      if (m.id.startsWith('nr_') || m.asleep) continue;
      const d = U.hav(p[0], p[1], m.lat, m.lon), fromHome = U.hav(m.home[0], m.home[1], p[0], p[1]);
      let to;
      if (hunter(m) && d < HUNT && d > STOP && fromHome < LEASH + HUNT) {
        const f = Math.min(1, 7 / d); to = [m.lat + (p[0] - m.lat) * f, m.lon + (p[1] - m.lon) * f];
        if (!m.hunting) { m.hunting = 1; const el = m.mk.getElement(); if (el) el.classList.add('hunt'); }
      } else {
        if (m.hunting) { m.hunting = 0; const el = m.mk.getElement(); if (el) el.classList.remove('hunt'); }
        if (U.rand() < .45) continue;
        const an = U.rand() * 6.283, r = U.rand() * ROAM;
        to = [m.home[0] + Math.cos(an) * r / 111320, m.home[1] + Math.sin(an) * r / (111320 * cos)];
        const st = U.hav(m.lat, m.lon, to[0], to[1]); if (st > 8) { const f = 8 / st; to = [m.lat + (to[0] - m.lat) * f, m.lon + (to[1] - m.lon) * f]; }
      }
      const el = m.mk.getElement(), mini = el && el.querySelector('.mini');
      if (mini && Math.abs(to[1] - m.lon) > 1e-6) mini.classList.toggle('flip', to[1] > m.lon);
      if (el && U.hav(m.lat, m.lon, to[0], to[1]) > 1.5) { el.classList.add('moving'); clearTimeout(m.mvT); m.mvT = setTimeout(() => el.classList.remove('moving'), 2900); }
      m.lat = to[0]; m.lon = to[1]; m.mk.setLatLng(to);
    }
    A().ranges(); moveCaravan();
  }

  /* ---------- the travelling caravan ---------- */
  const WIN = 30 * 60000;
  function caravanPlan(p) {
    const w = Math.floor(Date.now() / WIN), r = U.rng('car' + w + Math.round(p[0] * 50) + '_' + Math.round(p[1] * 50));
    if (r() > .55) return null;
    const an = r() * 6.283, cos = Math.cos(p[0] * Math.PI / 180), dist = 380;
    const off = (a, d) => [p[0] + Math.cos(a) * d / 111320, p[1] + Math.sin(a) * d / (111320 * cos)];
    return { id: 'car' + w, a: off(an, dist), b: off(an + Math.PI + (r() - .5), dist), t0: w * WIN, t1: (w + 1) * WIN };
  }
  function moveCaravan() {
    const p = A().pos(), map = A().map(); if (!p || !map) return;
    if (!caravan || Date.now() > caravan.t1) {
      if (caravan && caravan.mk) caravan.mk.remove();
      caravan = caravanPlan(p);
      if (caravan) { caravan.mk = L.marker(caravan.a, { icon: L.divIcon({ className: 'car-mk', html: `<div class="mini">${WF.SPRITES.place('caravan')}</div>`, iconSize: [66, 66], iconAnchor: [33, 58] }), zIndexOffset: 300 }).on('click', tapCaravan).addTo(map); }
      else caravan = { t1: Math.floor(Date.now() / WIN + 1) * WIN };
    }
    if (!caravan.mk) return;
    const f = Math.min(1, (Date.now() - caravan.t0) / (caravan.t1 - caravan.t0));
    caravan.at = [caravan.a[0] + (caravan.b[0] - caravan.a[0]) * f, caravan.a[1] + (caravan.b[1] - caravan.a[1]) * f];
    caravan.mk.setLatLng(caravan.at);
    const el = caravan.mk.getElement(), mini = el && el.querySelector('.mini'); if (mini) mini.classList.toggle('flip', caravan.b[1] < caravan.a[1]);
  }
  function tapCaravan() {
    if (S().battle) return;
    const p = A().pos(), d = U.hav(p[0], p[1], caravan.at[0], caravan.at[1]), R = WF.CONFIG.world.placeRange;
    if (d > R) return WF.UI.dlg('Travelling Caravan', `<p>A merchant caravan rattles along the road, carrying rare goods from distant lands. It will be gone within the half hour.</p><p class="note">Walk another ${Math.round(d - R)} m to catch it.</p>`, [{ t: 'Close' }], WF.SPRITES.place('caravan', 64));
    WF.Screens.trader({ id: caravan.id, nm: 'Travelling Caravan' }, { title: 'Travelling Caravan', art: 'caravan', rare: 1 });
  }

  /* ---------- the air of each biome ---------- */
  const AIR = {
    marches: { day: 'pollen', night: 'fireflies' }, elderwoods: { day: 'leaves', night: 'fireflies' },
    marshes: { day: 'mist', night: 'wisps' }, ashen: { day: 'embers', night: 'embers' }, peaks: { day: 'snow', night: 'snow' }
  };
  const N = { pollen: 18, fireflies: 22, leaves: 14, mist: 7, wisps: 9, embers: 24, snow: 34 };
  function seedPart(k, w, h, fresh) {
    const o = { x: U.rand() * w, y: U.rand() * h, t: U.rand() * 100, s: .6 + U.rand() * .8 };
    if (k === 'snow' || k === 'leaves') { o.y = fresh ? -10 : o.y; o.vy = k === 'snow' ? 18 + U.rand() * 22 : 14 + U.rand() * 10; o.vx = -6 + U.rand() * 12; o.r = k === 'snow' ? 1 + U.rand() * 1.8 : 3 + U.rand() * 2; o.c = ['#c96a2a', '#d9a03a', '#7a9a3a', '#a85a2a'][U.ri(0, 3)]; }
    else if (k === 'embers') { o.y = fresh ? h + 10 : o.y; o.vy = -(14 + U.rand() * 18); o.vx = -4 + U.rand() * 8; o.r = .8 + U.rand() * 1.6; o.ash = U.rand() < .4; }
    else if (k === 'mist') { o.vx = 4 + U.rand() * 6; o.vy = 0; o.r = 70 + U.rand() * 90; }
    else { o.vx = -5 + U.rand() * 10; o.vy = -5 + U.rand() * 10; o.r = k === 'pollen' ? 1 + U.rand() : 1.2 + U.rand(); }
    return o;
  }
  function air() {
    requestAnimationFrame(air);
    const now = performance.now(); if (now - last < 40) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
    const off = document.hidden || !S() || S().battle || !WF.Biome.current() || reduced;
    if (off) { if (parts.length) { parts = []; ctx.clearRect(0, 0, cvs.width, cvs.height); } return; }
    const w = cvs.clientWidth, h = cvs.clientHeight;
    if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h; }
    const k = AIR[WF.Biome.current()][U.isNight() ? 'night' : 'day'];
    if (k !== kind || parts.length !== N[k]) { kind = k; parts = Array.from({ length: N[k] }, () => seedPart(k, w, h)); }
    ctx.clearRect(0, 0, w, h);
    for (const o of parts) {
      o.t += dt; o.x += (o.vx + (k === 'leaves' ? Math.sin(o.t * 2) * 18 : k === 'fireflies' || k === 'wisps' || k === 'pollen' ? Math.sin(o.t * 1.3) * 8 : 0)) * dt; o.y += (o.vy + (k === 'fireflies' || k === 'wisps' ? Math.cos(o.t) * 6 : 0)) * dt;
      if (o.y > h + 20 || o.y < -30 || o.x < -o.r * 2 || o.x > w + o.r * 2) Object.assign(o, seedPart(k, w, h, true), k === 'mist' ? { x: -o.r } : {});
      if (k === 'fireflies' || k === 'wisps') {
        const a = .25 + .5 * Math.max(0, Math.sin(o.t * 2.2 * o.s)), col = k === 'wisps' ? '170,220,255' : '210,255,140';
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 3.2); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.35, `rgba(${col},${a * .6})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 3.2, 0, 6.283); ctx.fill();
      } else if (k === 'mist') {
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r); g.addColorStop(0, 'rgba(225,235,235,.16)'); g.addColorStop(1, 'rgba(225,235,235,0)');
        ctx.fillStyle = g; ctx.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
      } else if (k === 'leaves') {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.sin(o.t * 2) * 1.2); ctx.fillStyle = o.c; ctx.globalAlpha = .85;
        ctx.beginPath(); ctx.ellipse(0, 0, o.r, o.r * .5, 0, 0, 6.283); ctx.fill(); ctx.restore();
      } else {
        ctx.fillStyle = k === 'snow' ? 'rgba(255,255,255,.85)' : k === 'pollen' ? 'rgba(255,240,170,.75)' : o.ash ? 'rgba(90,84,80,.7)' : `rgba(255,${120 + Math.round(60 * Math.sin(o.t * 4))},50,.85)`;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.283); ctx.fill();
      }
    }
  }

  function start() {
    if (started) return; started = true;
    setInterval(roam, 3000);
    cvs = document.getElementById('air'); if (cvs) { ctx = cvs.getContext('2d'); requestAnimationFrame(air); }
  }
  function moved() { }
  return { start, moved, hunter, caravanPlan, _tick: roam };
})();
