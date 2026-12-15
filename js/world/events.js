/* World events.
   Blood Moon: every sixth night the moon turns red. The dead walk in numbers, and every victory
   that night pays half again in XP and gold.
   Champions: in some half hours a named champion roams near you, an elite with a guaranteed rare prize. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Events = (() => {
  const U = WF.util;
  /* the night belongs to the evening it started on */
  const nightDay = () => { const d = new Date(); if (d.getHours() < 6) d.setDate(d.getDate() - 1); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
  const bloodMoon = () => U.isNight() && nightDay() % 6 === 2;
  const EPI = ['the Dread', 'the Scarred', 'the Unbroken', 'the Ravenous', 'the Grim', 'Hollow-Eye', 'Ironhide', 'the Ancient', 'Bloodfang', 'the Pale'];
  /* one champion per half hour per ~1 km area, in 60% of half hours */
  function champion(lat, lon, lvl, pick) {
    const w = Math.floor(Date.now() / 18e5), a = Math.round(lat * 100), b = Math.round(lon * 60), r = U.rng(`champ${w}_${a}_${b}`);
    if (r() > .6) return null;
    const cos = Math.cos(lat * Math.PI / 180), an = r() * 6.283, d = 140 + r() * 260;
    const la = a / 100 + Math.cos(an) * d / 111320, lo = b / 60 + Math.sin(an) * d / (111320 * cos);
    const key = pick(la, lo, r());
    return { id: `ch_${w}_${a}_${b}`, key, tier: 'elite', champ: EPI[Math.floor(r() * EPI.length)], lvl: Math.min(WF.CONFIG.maxLevel, lvl + 1), lat: la, lon: lo };
  }
  function tick() {
    const s = WF.App.S, bm = WF.Events.bloodMoon(); document.body.classList.toggle('blood', bm);
    if (s && bm && s.bmSeen !== nightDay()) { s.bmSeen = nightDay(); WF.Sfx && WF.Sfx.play('lose'); WF.UI.dlg('Blood Moon', '<p>The moon rises red over the realm. Tonight the dead walk in numbers, and every victory pays half again in XP and gold.</p>', [{ t: 'Let them come' }]); }
  }
  return { bloodMoon, champion, tick, nightDay };
})();
