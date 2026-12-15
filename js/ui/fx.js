/* Finishing touches that need a little script: ghost bars that drain after damage,
   gold that counts up, and a burst of light when you level up. Purely visual. */
var WF = globalThis.WF = globalThis.WF || {};
WF.FX = (() => {
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* a pale "ghost" behind each health bar that catches up a moment after a hit */
  function ghost(main) {
    if (!main || main.dataset.g) return; main.dataset.g = 1;
    const lag = document.createElement('i'); lag.className = 'lag'; main.before(lag); lag.style.width = main.style.width || '100%';
    new MutationObserver(() => {
      const w = parseFloat(main.style.width) || 0, l = parseFloat(lag.style.width) || 0;
      if (w < l) lag.style.width = main.style.width;
      else { lag.style.transition = 'none'; lag.style.width = main.style.width; void lag.offsetWidth; lag.style.transition = ''; }
    }).observe(main, { attributes: true, attributeFilter: ['style'] });
  }
  /* gold that rolls up or down instead of jumping; ignores the text it writes itself */
  function counter(el) {
    if (!el || calm) return; let shown = null, mine = '', raf = 0;
    new MutationObserver(() => {
      if (el.textContent === mine) return;
      const m = /^(\d+)(.*)$/.exec(el.textContent); if (!m) return; const to = +m[1], rest = m[2];
      if (shown === null || shown === to) { shown = to; return; }
      const from = shown, t0 = performance.now(), dur = Math.min(900, 250 + Math.abs(to - from) * 4); shown = to;
      cancelAnimationFrame(raf); el.classList.remove('gain', 'spend'); el.classList.add(to > from ? 'gain' : 'spend');
      const step = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); mine = v + rest; if (el.textContent !== mine) el.textContent = mine; if (k < 1) raf = requestAnimationFrame(step); else setTimeout(() => el.classList.remove('gain', 'spend'), 300); };
      mine = from + rest; el.textContent = mine; raf = requestAnimationFrame(step);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }
  function levelUp(lvl) {
    if (calm) return; const d = document.createElement('div'); d.className = 'lvlup';
    d.innerHTML = `<div class="rays"></div><div class="lv"><small>Level up</small><b>${lvl}</b></div>`;
    document.body.append(d); setTimeout(() => d.remove(), 2500);
  }
  /* time of day from the real clock: dawn, day, dusk or night tints the map */
  function tod() {
    const h = new Date().getHours(), night = WF.util && WF.util.isNight ? WF.util.isNight() : (h >= 20 || h < 6);
    document.body.dataset.tod = night ? 'night' : h < 8 ? 'dawn' : h >= 18 ? 'dusk' : 'day';
  }
  /* soft clouds drift along the edge of the known world */
  function clouds() {
    const fog = document.getElementById('fog'); if (!fog || fog.querySelector('.clouds')) return;
    const c = document.createElement('div'); c.className = 'clouds'; c.innerHTML = '<b class="cs c1"></b><b class="cs c2"></b><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i>'; fog.append(c);
  }
  /* footprints: a fading trail behind the hero, one print every few metres */
  const prints = []; let carry = 0, foot = 0;
  function steps(a, b) {
    const L = globalThis.L, map = WF.World && WF.World.api && WF.World.api.map(); if (!L || !map || !a || !b) return;
    const d = WF.util.hav(a[0], a[1], b[0], b[1]); if (d > 120 || d < .5) { carry = 0; return; }
    const k = Math.cos(a[0] * Math.PI / 180), dx = (b[1] - a[1]) * k, dy = b[0] - a[0], ang = Math.atan2(dx, dy) * 180 / Math.PI;
    const SP = 9, ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
    for (let t = SP - carry; t <= d; t += SP) {
      const f = t / d, side = (foot++ % 2 ? 1 : -1) * 2.2 / 111320;
      const lat = a[0] + (b[0] - a[0]) * f + ux * side, lon = a[1] + (b[1] - a[1]) * f - uy * side / k;
      const m = L.marker([lat, lon], { interactive: false, keyboard: false, zIndexOffset: -2000, icon: L.divIcon({ className: 'fp', html: `<i style="transform:rotate(${ang.toFixed(0)}deg)"></i>`, iconSize: [10, 10], iconAnchor: [5, 5] }) }).addTo(map);
      prints.push(m); setTimeout(() => { m.remove(); const i = prints.indexOf(m); if (i >= 0) prints.splice(i, 1); }, 30000);
      if (prints.length > 48) prints.shift().remove();
    }
    carry = (carry + d) % SP;
  }
  /* rewards rise from the hero on the map when you come back from a fight */
  function rise(lines) {
    const me = document.querySelector('.me-mk'); if (!me) return;
    const r = me.getBoundingClientRect(), box = document.createElement('div'); box.className = 'rise';
    box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top - 6) + 'px';
    box.innerHTML = lines.map((t, i) => `<b class="${/XP/.test(t) ? 'xp' : 'gp'}" style="animation-delay:${i * 180}ms">${t}</b>`).join('');
    document.body.append(box); setTimeout(() => box.remove(), 2600);
  }
const snd = k => { try { WF.Sfx && WF.Sfx.play(k); } catch (e) { } };
  /* a banner unfurls from the top for the big moments */
  let rq = Promise.resolve();
  function ribbon(label, name) {
    rq = rq.then(() => new Promise(done => {
      if (WF.App && WF.App.S && WF.App.S.battle) return done();
      const r = document.createElement('div'); r.className = 'ribbon'; r.setAttribute('role', 'status');
      r.innerHTML = `<i class="tl"></i><i class="tr"></i><small>${label}</small><b></b><span class="sp"></span>`; r.querySelector('b').textContent = name;
      document.body.append(r); snd('fanfare'); setTimeout(() => r.classList.add('out'), 2600); setTimeout(() => { r.remove(); done(); }, 3100);
    }));
  }
  /* restoring: warm firelight at an inn, a column of light at a shrine */
  function restore(kind) {
    const o = document.createElement('div'); o.className = 'restore ' + kind; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<i class="glow"></i>' + Array.from({ length: 16 }, (_, i) => `<b style="left:${30 + Math.random() * 40}%;animation-delay:${(i * .08).toFixed(2)}s"></b>`).join('');
    document.body.append(o); snd('restore'); setTimeout(() => o.remove(), 2200);
  }
  /* something made: it pops up in the middle of the screen in a puff of its colour */
  function pop(html, col = '#e8c877', kind = '') {
    const o = document.createElement('div'); o.className = 'popfx ' + kind; o.style.setProperty('--c', col); o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<i class="puff"></i>${Array.from({ length: 10 }, (_, i) => `<b style="--a:${i * 36}deg"></b>`).join('')}<div class="it">${html}</div>`;
    document.body.append(o); snd(kind === 'forge' ? 'forge' : /class="btl"/.test(html) ? 'brew' : 'coin'); setTimeout(() => o.remove(), 1500);
  }
  /* entering a land: its name rises in the middle of the screen, like a title card */
  function land(label, name, col) {
    if (WF.App && WF.App.S && WF.App.S.battle) return;
    const o = document.createElement('div'); o.className = 'landcard'; o.style.setProperty('--c', col || '#c9a253'); o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<small></small><b></b><i></i>`; o.querySelector('small').textContent = label; o.querySelector('b').textContent = name;
    document.body.append(o); snd('horn'); setTimeout(() => o.remove(), 3600);
  }
  const ART = {
    coins: '<svg viewBox="0 0 80 80" width="84" height="84"><ellipse cx="40" cy="70" rx="24" ry="5" fill="#0004"/><g stroke="#5a3d16" stroke-width="2"><ellipse cx="30" cy="58" rx="16" ry="6" fill="#c9a253"/><rect x="14" y="50" width="32" height="8" fill="#c9a253"/><ellipse cx="30" cy="50" rx="16" ry="6" fill="#e8c877"/><ellipse cx="50" cy="52" rx="16" ry="6" fill="#c9a253"/><rect x="34" y="40" width="32" height="12" fill="#c9a253"/><ellipse cx="50" cy="40" rx="16" ry="6" fill="#f0d88a"/><ellipse cx="40" cy="26" rx="14" ry="14" fill="#f0d88a"/></g><circle cx="40" cy="26" r="9" fill="none" stroke="#a87a1a" stroke-width="2"/><path d="M36 20q4-3 8 0M44 32q-4 3-8 0" stroke="#fff8" stroke-width="2" fill="none"/></svg>',
    medal: '<svg viewBox="0 0 80 80" width="84" height="84"><path d="M28 4h10l6 22h-10zM52 4H42l-6 22h10z" fill="#b3261e" stroke="#5a1a10" stroke-width="2"/><circle cx="40" cy="48" r="22" fill="#e8c877" stroke="#5a3d16" stroke-width="2.4"/><circle cx="40" cy="48" r="15" fill="none" stroke="#a87a1a" stroke-width="2"/><path d="M40 37l3.5 7 7.5 1-5.5 5 1.5 7.5-7-3.8-7 3.8 1.5-7.5-5.5-5 7.5-1z" fill="#fff4c0" stroke="#a87a1a" stroke-width="1.2"/></svg>'
  };
  function init() {
    for (const id of ['bHp', 'eHp', 'pHp']) ghost(document.getElementById(id)); counter(document.getElementById('hGold'));
    tod(); setInterval(tod, 60000); clouds();
    /* experience gained: a shimmer runs along the bar */
    const xb = document.getElementById('bXp');
    if (xb) { let last = parseFloat(xb.style.width) || 0; new MutationObserver(() => { const w = parseFloat(xb.style.width) || 0; if (w > last + .1) { xb.classList.remove('shine'); void xb.offsetWidth; xb.classList.add('shine'); } last = w; }).observe(xb, { attributes: true, attributeFilter: ['style'] }); }
    /* a soft ink ripple wherever you tap the map */
    const mp = document.getElementById('map');
    if (mp) mp.addEventListener('click', e => {
      if (e.target.closest('.leaflet-marker-icon,.leaflet-control')) return;
      const r = document.createElement('i'); r.className = 'tap-rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
      document.body.append(r); setTimeout(() => r.remove(), 700);
    });
    const sp = document.getElementById('splash'); if (sp) setTimeout(() => { sp.classList.add('gone'); setTimeout(() => sp.remove(), 700); }, calm ? 0 : 900);
  }
  if (typeof document !== 'undefined') document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
  return { levelUp, ghost, steps, tod, rise, ribbon, restore, pop, land, ART };
})();
