/* First Steps: a short guide for new heroes. One step at a time, each with a small reward.
   Steps check the hero's state, so they also complete when the player finds things out alone. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Guide = (() => {
  const U = WF.util, S = () => WF.App.S;
  const kills = s => Object.values(s.kills || {}).reduce((a, b) => a + b, 0);
  const st = (s, k) => (s.stats || {})[k] || 0;
  const STEPS = [
    { id: 'points', t: 'Spend your attribute points', h: 'Open Hero and tap + on the attributes. Strength for blades, Dexterity for bows, Intelligence for spells.', go: 'hero',
      done: s => Object.values(s.alloc).reduce((a, b) => a + b, 0) >= 3 || !s.free, rw: { potion: 2 } },
    { id: 'skill', t: 'Learn your first skill', h: 'On the Hero screen, scroll to Skills and tap Learn. Shield Bash interrupts spells and heals.', go: 'skills',
      done: s => Object.values(s.skills || {}).some(r => r > 0), rw: { gold: 20 } },
    { id: 'fight', t: 'Defeat a creature', h: 'Creatures inside your golden circle can be fought. Tap one, read its intent and strike.', go: null,
      done: s => kills(s) >= 1, rw: { xp: 30 } },
    { id: 'place', t: 'Use a place', h: 'Shrines heal, inns let you rest, mines give ore, towers chart the land. Walk within 60 m and tap it.', go: null,
      done: s => st(s, 'uses') >= 1, rw: { gold: 25 } },
    { id: 'quests', t: 'Look at your quests', h: 'Calling quests earn you a staff, a bow, a dagger or a totem. Daily quests give gold and XP.', go: 'quests',
      done: s => st(s, 'qOpen') >= 1, rw: { tonic: 1, draught: 1 } },
    { id: 'level', t: 'Reach level 3', h: 'Fight, explore new ground and discover places. Every level brings attribute and skill points.', go: 'hero',
      done: s => s.lvl >= 3, rw: { gold: 40, potion: 2 } }
  ];
  const rwText = r => Object.entries(r).map(([k, n]) => k === 'gold' ? `${n} gold` : k === 'xp' ? `${n} XP` : `${n} ${WF.CONSUMABLES[k].n}`).join(', ');
  function give(s, r) { for (const [k, n] of Object.entries(r)) { if (k === 'gold') s.gold += n; else if (k === 'xp') WF.UI.xp(n, 'guide'); else WF.Items.addInv(s, k, n); } }

  /* called from the HUD refresh */
  function check() {
    const s = S(); if (!s) return;
    if (!s.guide) s.guide = { i: 0, done: s.lvl >= 4 ? 1 : 0 };
    const g = s.guide, el = document.getElementById('guide');
    while (!g.done && STEPS[g.i] && STEPS[g.i].done(s)) {
      const St = STEPS[g.i]; give(s, St.rw); g.i++;
      WF.UI.toast(`First Steps: ${St.t} ✓  +${rwText(St.rw)}`);
      if (g.i >= STEPS.length) { g.done = 1; setTimeout(() => WF.UI.toast('First Steps complete. The realm is yours, wayfarer!'), 3600); }
    }
    if (!el) return;
    if (g.done || s.battle) { el.hidden = true; return; }
    const St = STEPS[g.i];
    el.hidden = false;
    el.innerHTML = `<div class="gtop"><small>First Steps · ${g.i + 1}/${STEPS.length}</small><span class="gpips">${STEPS.map((_, i) => `<i class="${i < g.i ? 'd' : i === g.i ? 'n' : ''}"></i>`).join('')}</span><button type="button" class="gx" data-g="skip" aria-label="Skip the guide">✕</button></div><b>${St.t}</b><p>${St.h}</p><div class="gbot"><small>Reward: ${rwText(St.rw)}</small>${St.go ? `<button type="button" data-g="go">Show me</button>` : ''}</div>`;
  }
  function init() {
    const el = document.getElementById('guide'); if (!el) return;
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const s = S(), St = STEPS[s.guide.i];
      if (b.dataset.g === 'skip') return WF.UI.dlg('Skip First Steps?', '<p>The guide and its small rewards will be gone. You can still find everything in Menu → How combat works.</p>', [{ t: 'Skip it', c: 'red', f: () => { s.guide.done = 1; WF.UI.closeDlg(); check(); WF.UI.save(); } }, { t: 'Keep it' }]);
      if (St.go === 'skills') { WF.UI.openSheet('hero'); setTimeout(() => { const h = document.getElementById('skillsH'); if (h) h.scrollIntoView({ behavior: 'smooth' }); }, 60); }
      else if (St.go) WF.UI.openSheet(St.go);
    });
  }
  return { check, init, STEPS };
})();
