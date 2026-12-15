/* UI core: app state, saving, HUD, dialogs, sheets, toasts, quests. */
var WF = globalThis.WF = globalThis.WF || {};
WF.App = { S: null, tab: null };
WF.UI = (() => {
  const $ = s => document.querySelector(s), U = WF.util, esc = U.esc;
  let tT, saveT;

  function save(now) {
    clearTimeout(saveT); if (WF.App.frozen) return false;
    if (now) return WF.Save.write(WF.App.S);
    saveT = setTimeout(() => WF.Save.write(WF.App.S), 400);
  }
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('on'), 3400); }

  function dlg(title, html, btns = [{ t: 'Close' }], icon = '', scene = '') {
    $('#dTitle').textContent = title; $('#dIco').innerHTML = icon;
    /* a place or creature gets a painted banner: its own landscape with the art standing in it */
    const card = $('#dlg .card'), art = /class="spr /.test(icon), big = (art || scene) && WF.SCENES && WF.Biome;
    card.classList.toggle('has-ban', !!big); const old = card.querySelector('.dban'); if (old) old.remove();
    const gearArt = !big && /class="gear"/.test(icon);
    if (gearArt) {
      card.classList.add('has-ban');
      const rc = (icon.match(/color:\s*(#[0-9a-fA-F]{3,8})/) || [])[1] || '#c9a253';
      const ban = document.createElement('div'); ban.className = 'dban item'; ban.setAttribute('aria-hidden', 'true'); ban.style.setProperty('--rc', rc);
      ban.innerHTML = `<i class="rays"></i><div class="dart">${icon}</div>`; card.prepend(ban);
    }
    if (big) {
      const sk = scene || WF.Biome.current() || 'marches';
      const ban = document.createElement('div'); ban.className = 'dban'; ban.setAttribute('aria-hidden', 'true');
      ban.innerHTML = WF.SCENES.html(sk, WF.util.isNight()) + (art ? `<div class="dart">${icon}</div>` : ''); card.prepend(ban);
      const sv = ban.querySelector('svg.scene'); if (sv) { sv.setAttribute('viewBox', '0 36 400 150'); sv.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }
    }
    const b = $('#dbody'); b.onclick = null; b.innerHTML = html;
    const bb = $('#dbtns'); bb.innerHTML = '';
    for (const x of btns) { const e = document.createElement('button'); e.type = 'button'; e.textContent = x.t; if (x.c) e.className = x.c; if (x.dis) e.disabled = true; e.onclick = () => x.f ? x.f() : closeDlg(); bb.append(e); }
    clearTimeout(tDlg); $('#dlg').classList.remove('closing'); $('#dlg').hidden = false;
  }
  /* dialogs fold away instead of vanishing: clicks pass through at once, the card fades for a moment */
  let tDlg = 0;
  function closeDlg() {
    const d = $('#dlg'); if (d.hidden) return;
    d.classList.add('closing'); clearTimeout(tDlg); tDlg = setTimeout(() => { d.hidden = true; d.classList.remove('closing'); }, 170);
  }
  $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDlg(); });

  function hud() {
    const S = WF.App.S; if (!S) return;
    const st = WF.Char.clampRes(S);
    $('#hName').textContent = S.name; $('#hLvl').textContent = 'Lv ' + S.lvl; $('#hGold').textContent = S.gold + ' gold';
    const bar = (id, v, m, lab) => { $('#b' + id).style.width = 100 * v / m + '%'; $('#t' + id).textContent = `${Math.round(v)}/${m} ${lab}`; };
    document.body.classList.toggle('lowhp', S.hp / st.hp < .3);
    bar('Hp', S.hp, st.hp, 'HP'); bar('Sta', S.sta, st.sta, 'ST'); bar('Mp', S.mp, st.mp, 'MP');
    $('#bXp').style.width = (S.lvl >= WF.CONFIG.maxLevel ? 100 : Math.min(100, 100 * S.xp / WF.Char.need(S.lvl))) + '%';
    const dk = WF.SPRITES.dollKey(S);
    if ($('#hAv').dataset.c !== dk) { $('#hAv').dataset.c = dk; $('#hAv').innerHTML = WF.SPRITES.dollBust(S, 54); if (WF.World && WF.World.refreshHero) WF.World.refreshHero(); }
    const dot = $('#nav [data-t=hero]'); let d = dot.querySelector('.dot');
    if (WF.Guide) WF.Guide.check();
    const rd = WF.Deeds ? WF.Deeds.ready(S) : [];
    S.deedSeen = S.deedSeen || {}; for (const d of rd) if (!S.deedSeen[d.id]) { S.deedSeen[d.id] = 1; setTimeout(() => { WF.Sfx.play('chime'); toast(`Deed complete: ${d.n}! Claim it on the Hero screen.`); WF.FX.ribbon && WF.FX.ribbon('Deed complete', d.n); }, 1200); }
    const mr = WF.Main && WF.Main.ready(S); if (mr && S.mainSeen !== WF.Main.index(S)) { S.mainSeen = WF.Main.index(S); setTimeout(() => { WF.Sfx.play('chime'); toast(`Chapter ready: ${WF.Main.chapter(S).n}. Complete it in Quests.`); WF.FX.ribbon && WF.FX.ribbon('Chapter ready', WF.Main.chapter(S).n); }, 2000); }
    const todo = S.free > 0 || S.sp > 0 || rd.length > 0;
    const qd = $('#nav [data-t=quests]'); let q = qd.querySelector('.dot');
    const qtodo = mr || (S.bounty && S.bounty.done) || WF.STORY.some(x => !S.story.done[x.id] && (S.story.p[x.id] || 0) >= x.goal);
    if (qtodo && !q) { q = document.createElement('span'); q.className = 'dot'; qd.append(q); } else if (!qtodo && q) q.remove();
    if (todo && !d) { d = document.createElement('span'); d.className = 'dot'; dot.append(d); } else if (!todo && d) d.remove();
  }

  /* status chips for combat and hero screens */
  function chips(status, owner) {
    return Object.entries(status).filter(([id, s]) => s.dur > 0 && WF.STATUS[id]).map(([id, s]) => {
      const D = WF.STATUS[id];
      const dur = D.cc ? '' : s.dur > 50 ? '' : s.dur;
      const val = id === 'shield' ? s.val : '';
      return `<span class="st" data-st="${id}" data-owner="${owner}" style="border-color:${D.color};color:${D.color}">${WF.ART.sicon(D.icon, D.color)}${D.n}${val ? ' ' + val : ''}${dur ? ' · ' + dur : ''}</span>`;
    }).join('');
  }
  function statusText(id, s) { const D = WF.STATUS[id]; return `${D.n}: ${D.d}${s && !D.cc && s.dur < 50 ? ` ${s.dur} round${s.dur > 1 ? 's' : ''} left.` : ''}`; }

  /* sheets */
  function openSheet(t) {
    if (t === 'quests' && WF.App.S) { WF.Char.bump(WF.App.S, 'qOpen'); setTimeout(() => WF.Guide && WF.Guide.check(), 0); }
    const fresh = WF.App.tab !== t; WF.App.tab = t; WF.Screens.render(t); if (fresh) $('#sbody').scrollTop = 0; $('#sheet').classList.add('open');
    for (const b of $('#nav').children) b.setAttribute('aria-current', b.dataset.t === t);
  }
  function closeSheet() { $('#sheet').classList.remove('open'); WF.App.tab = null; for (const b of $('#nav').children) b.setAttribute('aria-current', false); }
  function refresh() { hud(); if (WF.App.tab) WF.Screens.render(WF.App.tab); save(); }
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; WF.App.tab === b.dataset.t ? closeSheet() : openSheet(b.dataset.t); });
  $('#sClose').onclick = closeSheet;

  /* XP from any source, with feedback */
  function xp(n, src) {
    const S = WF.App.S, up = WF.Char.gainXp(S, n, src);
    if (up) { WF.Sfx.play('level'); if (WF.FX) WF.FX.levelUp(S.lvl); }
    if (up) toast(`Level ${S.lvl}! +${up * WF.CONFIG.attrPointsPerLevel} attribute points and +${up * WF.CONFIG.hero.skillsPerLevel} skill point.${Object.values(WF.ABILITIES).some(a => a.unlock === S.lvl) ? ' New skills can be learned.' : ''} Spend them on the Hero screen.`);
    return up;
  }

  /* daily quests */
  const QDEF = [
    { id: 'kill', n: 'Defeat 5 creatures', goal: 5, rw: l => ({ g: 20 + 8 * l, xp: 30 + 15 * l }), rt: l => `${20 + 8 * l} gold, ${30 + 15 * l} XP` },
    { id: 'walk', n: 'Walk 1 kilometre', goal: 1000, rw: l => ({ it: 'potion', q: 2, xp: 25 + 12 * l }), rt: l => `2 healing draughts, ${25 + 12 * l} XP` },
    { id: 'visit', n: 'Visit 3 places', goal: 3, rw: l => ({ it: 'holy', q: 1, xp: 25 + 12 * l }), rt: l => `blessed water, ${25 + 12 * l} XP` },
    { id: 'craft', n: 'Craft something', goal: 1, rw: l => ({ g: 15 + 5 * l, xp: 15 + 6 * l }), rt: l => `${15 + 5 * l} gold, ${15 + 6 * l} XP` }
  ];
  function ensureQ() { const S = WF.App.S; if (S.q.day !== U.today()) S.q = { day: U.today(), p: {}, c: {}, v: [] }; }
  function qAdd(id, n) {
    ensureQ(); const S = WF.App.S, q = QDEF.find(x => x.id === id), was = (S.q.p[id] || 0) >= q.goal;
    S.q.p[id] = (S.q.p[id] || 0) + n;
    if (!was && S.q.p[id] >= q.goal && !S.q.c[id]) { toast(`Quest complete: ${q.n}. Claim your reward.`); if (WF.FX && WF.FX.ribbon) WF.FX.ribbon('Quest complete', q.n); }
  }
  function claim(id) {
    ensureQ(); const S = WF.App.S, q = QDEF.find(x => x.id === id); if (S.q.c[id] || (S.q.p[id] || 0) < q.goal) return;
    S.q.c[id] = 1; const r = q.rw(S.lvl); if (r.g) S.gold += r.g; if (r.it) WF.Items.addInv(S, r.it, r.q); toast('Reward claimed!'); if (r.xp) xp(r.xp, 'quest'); return true;
  }

  return { $, esc, save, toast, dlg, closeDlg, hud, chips, statusText, openSheet, closeSheet, refresh, xp, QDEF, ensureQ, qAdd, claim };
})();
