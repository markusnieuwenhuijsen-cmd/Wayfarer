/* Battle screen: one screen, at most six big buttons at a time. */
var WF = globalThis.WF = globalThis.WF || {};
WF.BattleUI = (() => {
  const { $, esc, toast } = WF.UI, C = () => WF.CONFIG.combat, U = WF.util;
  let mode = 'main', busy = false, pendingStance = null, infoText = '';
  const S = () => WF.App.S, B = () => WF.App.S.battle;

  function open() {
    mode = 'main'; busy = false; pendingStance = null; infoText = '';
    WF.UI.closeSheet(); WF.UI.closeDlg();
    $('#battle').hidden = false; $('#result').hidden = true; $('#pArt').classList.remove('cheer', 'fall');
    render();
    if (B().over) result(); else { coach(0); if (B().round === 1) { herald(B().E); setTimeout(() => WF.Sfx.play(WF.Sfx.voice(B().E.key)), 250); } }
  }

  /* first battles: three short tips, once per hero */
  const TIPS = [
    { at: '#intent', t: 'Read the intent', d: 'This is what your foe will do this round. A heavy attack: block or dodge it. A spell or heal: interrupt it with a skill. A guard: break it, or recover.' },
    { at: '#acts', t: 'Choose one action', d: 'Attack is free. Block and Dodge answer attacks. Skills cost stamina or mana. Good answers build Momentum ◆.' },
    { at: '.mom', t: 'Momentum and stance', d: 'Collect 3 Momentum ◆ and spend it on your finisher (learn it at level 3). Tap the stance button to switch between Balanced, Defensive and Aggressive.' }
  ];
  function coach(i) {
    const s = S(), c = $('#coach');
    if (s.coach === undefined && Object.values(s.kills || {}).reduce((a, b) => a + b, 0) > 10) s.coach = TIPS.length;
    if ((s.coach || 0) > i || i >= TIPS.length) { c.hidden = true; return; }
    const T = TIPS[i], el = $(T.at); document.querySelectorAll('.coached').forEach(x => x.classList.remove('coached'));
    if (el) el.classList.add('coached');
    c.innerHTML = `<small>Tip ${i + 1} of ${TIPS.length}</small><b>${T.t}</b><p>${T.d}</p><div><button type="button" data-c="skip">Skip tips</button><button type="button" class="gold" data-c="next">${i + 1 < TIPS.length ? 'Next' : 'Got it'}</button></div>`;
    c.dataset.pos = T.at === '#intent' ? 'top' : 'bottom'; c.hidden = false;
    c.onclick = e => { const b = e.target.closest('button'); if (!b) return; s.coach = b.dataset.c === 'skip' ? TIPS.length : i + 1; WF.UI.save(); if (el) el.classList.remove('coached'); coach(s.coach); };
  }

  /* status effects drawn on the figures: flames, bubbles, drops, ice, stars, a shield bubble */
  const FX = {
    burning: () => [18, 38, 58, 76].map((x, i) => `<i class="fx-flame" style="left:${x}%;--d:${-i * .23}s"></i>`).join(''),
    poison: () => [26, 44, 62, 74, 36].map((x, i) => `<i class="fx-bub" style="left:${x}%;--d:${-i * .37}s"></i>`).join(''),
    bleeding: () => [34, 52, 66].map((x, i) => `<i class="fx-drop" style="left:${x}%;top:${40 + i * 7}%;--d:${-i * .4}s"></i>`).join(''),
    frozen: () => '<i class="fx-ice"></i>',
    stunned: () => '<i class="fx-stars"><b>★</b><b>★</b><b>★</b></i>',
    exposed: () => '<i class="fx-target"></i>',
    shield: () => '<i class="fx-bubble"></i>',
    regeneration: () => [30, 52, 70].map((x, i) => `<i class="fx-plus" style="left:${x}%;--d:${-i * .5}s">+</i>`).join('')
  };
  function stfx(el, st) {
    const on = Object.keys(st).filter(id => st[id] && st[id].dur > 0 && (FX[id] || id === 'weakened' || id === 'fortified')), k = on.sort().join(' ');
    if (el.dataset.sk === k) return; el.dataset.sk = k; el.dataset.sts = k;
    const fx = el.querySelector('.sfx'); if (fx) fx.innerHTML = on.map(id => FX[id] ? FX[id]() : '').join('');
  }
  /* impact sparks on your foe, a bigger golden burst on a critical hit */
  function sparks(crit) {
    const st = $('#stage'), d = document.createElement('div'); d.className = 'sparks' + (crit ? ' crit' : '');
    d.innerHTML = Array.from({ length: crit ? 14 : 9 }, (_, i) => `<i style="--a:${i * (360 / (crit ? 14 : 9)) + U.ri(-12, 12)}deg;--l:${U.ri(34, crit ? 90 : 60)}px"></i>`).join('');
    d.style.left = (52 + U.ri(-6, 6)) + '%'; d.style.top = (42 + U.ri(-8, 8)) + '%'; st.append(d); setTimeout(() => d.remove(), 600);
  }
  /* a defeated foe crumbles into rising ash */
  /* weather drifting through the battle scene, one kind per land */
  const WX = { elderwoods: ['leaf', 14], marches: ['seed', 12], marshes: ['fly', 12], ashen: ['ember', 18], peaks: ['snow', 26], dungeon: ['dust', 14] };
  /* foreground silhouettes in the lower corners give the scene depth */
  const FG = {
    marches: ['#2a3418', 'M0 120V70q6-30 10 0q4-40 9 0q5-30 9 0q6-36 10 0q4-26 8 0V120ZM18 120q-8-30 4-60q4 30-4 60Z'],
    elderwoods: ['#18240f', 'M0 120V40q20 10 26 40q10-30 30-36q-8 30-16 76ZM6 120q0-50 18-74q-4 40-8 74Z'],
    marshes: ['#1e2a22', 'M0 120V60l3-40 3 40 4-50 3 50 4-36 3 36 5-44 3 44 4-30 3 30v60ZM8 22a4 9 0 1 0 8 0a4 9 0 1 0-8 0Z'],
    ashen: ['#140e0c', 'M0 120V80l14-24 10 10 12-30 16 40 8 24Z'],
    peaks: ['#262a30', 'M0 120V70l16-26 14 14 14-22 18 34 6 30ZM16 44l6 10-10 0Z'],
    dungeon: ['#0e0a08', 'M0 120V86l12-10 14 6 10-16 22 20 6 34ZM8 120l4-24 10 24Z']
  };
  function foreground(kind) {
    let g = $('#stage .fgl'); if (!g) { g = document.createElement('div'); g.className = 'fgl'; g.setAttribute('aria-hidden', 'true'); $('#stage').append(g); }
    const [c, d] = FG[kind] || FG.marches;
    const one = cls => `<svg class="${cls}" viewBox="0 0 80 120" preserveAspectRatio="xMinYMax meet"><path d="${d}" fill="${c}"/></svg>`;
    g.innerHTML = one('l') + one('r');
  }
  function weather(kind, night) {
    foreground(kind);
    let c = $('#stage .skyc'); if (!c) { c = document.createElement('div'); c.className = 'skyc'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<i></i><i></i><i></i>'; $('#scene').after(c); }
    c.hidden = kind === 'dungeon'; c.dataset.k = night ? 'night' : kind;
    let w = $('#stage .wx'); if (!w) { w = document.createElement('div'); w.className = 'wx'; w.setAttribute('aria-hidden', 'true'); $('#stage').prepend(w); }
    const [k, n] = night && kind === 'marches' ? ['fly', 12] : (WX[kind] || WX.marches);
    w.dataset.k = k;
    w.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${U.ri(0, 100)}%;top:${U.ri(0, 100)}%;--d:${U.ri(5, 12)}s;--dl:-${U.ri(0, 120) / 10}s;--x:${U.ri(-60, 60)}px;--s:${U.ri(6, 14) / 10}"></i>`).join('');
  }
  const ASH = { undead: '#bfe6ff', magical: '#e0c4ff', beast: '#f0dcb0', large: '#ffc08a', humanoid: '#f4e4c0' };
  function ashes() {
    const st = $('#stage'), d = document.createElement('div'); d.className = 'ashes'; d.style.setProperty('--c', ASH[st.dataset.fam] || '#f0dcb0');
    /* the body crumbles from the head down, so the ash rises in the same order */
    d.innerHTML = Array.from({ length: 34 }, () => { const top = U.ri(22, 86); return `<i style="left:${U.ri(34, 80)}%;top:${top}%;--dx:${U.ri(-40, 40)}px;--s:${U.ri(3, 8)}px;--t:${U.ri(800, 1600)}ms;--dl:${200 + (top - 22) * 9 + U.ri(0, 120)}ms"></i>`; }).join('') +
      '<b class="soul"></b><b class="puff"></b>';
    st.append(d); setTimeout(() => d.remove(), 2600);
  }
  /* a spell flies from your foe to you; elements have their own colour */
  const ELC = { fire: '#ff8a3a', frost: '#9fe0ff', storm: '#e8f4ff', nature: '#8fe060', holy: '#fff1a0', arcane: '#c48aff', shadow: '#9a7ab8' };
  function bolt(el) {
    const st = $('#stage'), d = document.createElement('div'); d.className = 'bolt'; d.style.setProperty('--c', ELC[el] || ELC.arcane);
    st.append(d); setTimeout(() => d.remove(), 520);
  }
  function impact(el) {
    const p = $('#pArt'), d = document.createElement('div'); d.className = 'impact'; d.style.setProperty('--c', ELC[el] || '#fff');
    d.innerHTML = Array.from({ length: 7 }, (_, i) => `<i style="--a:${i * 51 + U.ri(-10, 10)}deg"></i>`).join(''); p.append(d); setTimeout(() => d.remove(), 650);
  }
  /* your own blows: arrows from bows, bolts from staves and totems, arcs from blades, rings from hammers */
  let fxid = 0;
  function heroFx(e) {
    const w = (S().eq.main || {}).base || 'fist', st = $('#stage'), d = document.createElement('div');
    const kind = /bow|crossbow/.test(w) ? 'arrow' : e.spell || /staff|wand/.test(w) ? 'hbolt' : w === 'totem' ? 'hbolt' : /mace|warhammer|fist/.test(w) ? 'smash' : 'slash';
    d.className = 'hfx ' + kind + (e.crit ? ' crit' : '');
    d.style.setProperty('--c', e.spell || kind === 'hbolt' ? (ELC[e.el] || (w === 'totem' ? ELC.nature : ELC.arcane)) : '#fff');
    if (kind === 'slash') {
      d.style.setProperty('--r', U.ri(-30, 30) + 'deg');
      /* a crescent of light: thick in the middle, tapering to both ends, with two thin echo lines */
      const col = e.crit ? '#ffe08a' : '#ffffff';
      d.innerHTML = `<svg viewBox="0 0 160 120"><defs><linearGradient id="sg${++fxid}" x1="0" x2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset=".55" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".2"/></linearGradient></defs><path d="M8 96Q58 6 152 30Q70 26 8 96Z" fill="url(#sg${fxid})"/><path d="M20 104Q70 28 150 42M30 110Q80 46 146 56" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></svg>`;
    }
    st.append(d); setTimeout(() => d.remove(), 600);
  }
  /* bosses, elites and champions are announced */
  function herald(E) {
    if (E.tier === 'normal' && !E.champ) return;
    const h = document.createElement('div'); h.className = 'herald ' + E.tier;
    h.innerHTML = E.rage ? `<small>The boss</small><b>is enraged!</b>` : `<small>${E.champ ? 'Champion' : WF.CONFIG.tiers[E.tier].label}</small><b>${esc(E.n)}</b>`;
    $('#stage').append(h); setTimeout(() => h.remove(), 2300);
    /* bosses and elites arrive like in a film: bars slide in, the light narrows on them */
    if (!E.rage) { const lb = document.createElement('div'); lb.className = 'cine ' + E.tier; lb.innerHTML = '<i class="t"></i><i class="b"></i><i class="spot"></i>'; $('#stage').append(lb); setTimeout(() => lb.remove(), 2400); }

  }

  /* crests on the result cards and the back of a loot card */
  const CREST = {
    win: '<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M60 6l9 18 20 3-14 14 3 19-18-9-18 9 3-19-14-14 20-3z" fill="#e8c877" stroke="#5a3d16" stroke-width="2.4" stroke-linejoin="round"/><path d="M60 16l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#fff4c8"/><path d="M8 40q10-18 32-20M112 40q-10-18-32-20" fill="none" stroke="#6b7a3a" stroke-width="3" stroke-linecap="round"/><path d="M14 34q-6-4-4-10q6 2 4 10ZM22 28q-4-6 0-10q5 4 0 10ZM32 23q-2-6 3-9q3 5-3 9ZM106 34q6-4 4-10q-6 2-4 10ZM98 28q4-6 0-10q-5 4 0 10ZM88 23q2-6-3-9q-3 5 3 9Z" fill="#8a9a4a" stroke="#4a5226" stroke-width="1.2"/></svg>',
    lose: '<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M44 6h32v22q0 18-16 26q-16-8-16-26z" fill="#6b5a4a" stroke="#2a1d10" stroke-width="2.4" stroke-linejoin="round"/><path d="M60 6l-4 14 6 8-5 10 3 16" fill="none" stroke="#1a120a" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 50h80" stroke="#8a2a1e" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg>',
    back: '<svg viewBox="0 0 40 40"><path d="M20 4l5 10 11 1.6-8 7.7 2 11L20 29l-10 5.3 2-11-8-7.7L15 14z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" opacity=".8"/></svg>'
  };
  /* small engraved icons for the six main actions */
  const ic = d => `<svg class="ai" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const AI = {
    attack: ic('<path d="M14 4l6 0 0 6-10 10-4 0 0-4z"/><path d="M4 20l3-3M9 13l2 2"/>'),
    block: ic('<path d="M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6z"/><path d="M12 7v10"/>'),
    dodge: ic('<path d="M4 12h9M7 7h10M6 17h8"/><path d="M17 9l4 3-4 3"/>'),
    skills: ic('<path d="M12 2l2.4 6.6L21 9l-5 4.6L17.5 21 12 17l-5.5 4L8 13.6 3 9l6.6-.4z"/>'),
    items: ic('<path d="M9 2h6M10 2v5l-4 7a5 5 0 0 0 4.5 8h3A5 5 0 0 0 18 14l-4-7V2"/><path d="M7.5 15h9"/>'),
    more: ic('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
    /* skill icons: by what the skill does, else by its element */
    interrupt: ic('<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>'), breaker: ic('<path d="M4 20l7-7M9 6l9 9M12 3l9 9-3 3-9-9z"/>'),
    heal: ic('<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/><path d="M12 9v6M9 12h6"/>'), shield: ic('<circle cx="12" cy="12" r="8"/><path d="M8 10a5 5 0 0 1 5-3"/>'),
    fin: ic('<path d="M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7z"/><circle cx="12" cy="12" r="2"/>'),
    fire: ic('<path d="M12 22c-4 0-7-3-7-7 0-4 4-6 4-10 3 2 4 5 4 7 1-1 2-2 2-4 3 2 4 5 4 7 0 4-3 7-7 7z"/>'), frost: ic('<path d="M12 2v20M3 7l18 10M21 7L3 17M9 4l3 3 3-3M9 20l3-3 3 3"/>'),
    storm: ic('<path d="M6 14a4 4 0 0 1 1-8 6 6 0 0 1 11 2 3.5 3.5 0 0 1-1 6"/><path d="M12 12l-2 5h4l-2 5"/>'), nature: ic('<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19l8-8"/>'),
    arcane: ic('<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>'), blunt: ic('<path d="M14 3l7 7-4 4-7-7zM12 9L3 18l3 3 9-9"/>'), slash: ic('<path d="M5 19L19 5M15 5h4v4"/><path d="M4 14l6 6"/>'),
    potion: ic('<path d="M9 2h6M10 2v5l-4 7a5 5 0 0 0 4.5 8h3A5 5 0 0 0 18 14l-4-7V2"/><path d="M7.5 15h9"/>'),
    recover: ic('<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/>'), flee: ic('<path d="M13 4a2 2 0 1 0 0 .1M10 21l2-6-3-3 2-5 4 3 3 1M9 12l-4 2M12 15l3 6"/>')
  };
  function intentInfo(E) {
    const sh = E.intent.shown, I = WF.INTENTS[sh] || WF.INTENTS[{ attack: 'heavy', magic: 'cast', brace: 'guard' }[sh]];
    const mv = E.intent.move && !E.intent.hidden ? WF.MONSTERS[E.key].moves.find(m => m.id === E.intent.move) : null;
    const label = E.intent.hidden ? { attack: 'Attack (unclear)', magic: 'Channelling (unclear)', brace: 'Bracing (unclear)' }[sh] : I.n;
    const hint = E.intent.hidden ? { attack: 'It will strike, but you cannot tell how hard.', magic: 'It gathers some power. An interrupt is safe.', brace: 'It is bracing for something.' }[sh] : I.hint;
    return { I, mv, label, hint, color: I.color };
  }
  function dodgeChance(E, mv, bonus = 0) {
    if (!mv) return null;
    const P = B().P, kind = mv.intent, spell = mv.src === 'spell';
    const ch = C().dodgeBase + (P.st.eva - E.acc) * 1.2 + (kind === 'heavy' ? C().dodgeHeavy : kind === 'quick' ? C().dodgeQuick : spell ? C().dodgeSpell : 0) + bonus + (WF.Combat.has(P, 'stealth') ? 20 : 0);
    return Math.round(U.clamp(ch, C().dodgeMin, C().dodgeMax));
  }

  function render() {
    const b = B(), s = S(), E = b.E, P = b.P, M = WF.MONSTERS[E.key];
    $('#battle').className = (E.tier === 'normal' ? '' : E.tier) + (E.enraged ? ' enraged' : '') + (b.P.hp / b.P.st.hp < .3 && !b.over ? ' lowhp' : '') + (E.hp > 0 && E.hp / E.max < .25 ? ' foeweak' : '');
    $('#eName').innerHTML = `<span class="epor">${WF.SPRITES.monster(E.key, 30, '', E.biome)}</span>${esc(E.n)}${E.tier !== 'normal' ? `<span class="tierb ${E.tier}">${WF.CONFIG.tiers[E.tier].label}</span>` : ''}`;
    $('#eRound').textContent = `Lv ${E.lvl} · ${WF.FAMILIES[E.fam].n}${b.opts.dungeon || b.opts.pack ? ` · ${b.qi + 1}/${b.q.length}` : ''} · Round ${b.round}`;
    $('#eHp').style.width = 100 * E.hp / E.max + '%'; $('#eHpT').textContent = `${E.hp}/${E.max}`;
    $('#eSts').innerHTML = WF.UI.chips(E.status, 'E');
    if ($('#eArt').dataset.k !== E.key || $('#eArt').classList.contains('dying')) { $('#eArt').dataset.k = E.key; $('#eArt').classList.remove('dying'); $('#eArt').innerHTML = `<div class="ew">${WF.SPRITES.monster(E.key, 0, '', E.biome || b.opts.biome)}</div><div class="sfx" id="eFx"></div>`; $('#eArt').dataset.sk = ''; $('#eArt').dataset.mo = WF.SPRITES.motion(E.key); $('#stage').dataset.fam = E.fam; }
    /* the land behind your foe */
    const sk = (b.opts.delve ? 'dungeon' : b.opts.biome || WF.Biome.current() || 'marches') + (U.isNight() ? (WF.Events && WF.Events.bloodMoon() ? 'B' : 'N') : '');
    if ($('#scene').dataset.k !== sk) { $('#scene').dataset.k = sk; $('#scene').innerHTML = WF.SCENES.html(sk.replace(/[NB]$/, ''), /[NB]$/.test(sk), sk.endsWith('B')); weather(sk.replace(/[NB]$/, ''), /[NB]$/.test(sk)); $('#stage').dataset.night = /[NB]$/.test(sk) ? (sk.endsWith('B') ? 'blood' : 'moon') : ''; }
    $('#stage').dataset.intent = E.hp > 0 ? E.intent.shown : '';
    const it = intentInfo(E);
    $('#intent').style.borderColor = it.color; $('#intent').style.color = it.color; $('#intent').dataset.k = E.intent.shown;
    $('#intent').innerHTML = `${WF.ART.iicon(E.intent.shown === 'stunned' ? 'stun' : E.intent.shown)}<span><b>${it.label}${it.mv ? ': ' + esc(it.mv.n) : ''}</b><span>${it.hint}</span></span>`;
    const dk = WF.SPRITES.dollKey(WF.App.S);
    if ($('#pEm').dataset.c !== dk) { $('#pEm').dataset.c = dk; $('#pEm').innerHTML = WF.SPRITES.dollBust(WF.App.S, 42); $('#pArt').innerHTML = WF.SPRITES.doll(WF.App.S) + '<div class="sfx" id="pFx"></div>'; $('#pArt').dataset.sk = ''; }
    stfx($('#eArt'), E.status); stfx($('#pArt'), P.status);
    const bar = (id, v, m, lab) => { $('#p' + id).style.width = 100 * v / m + '%'; $('#p' + id + 'T').textContent = `${Math.round(v)}/${m} ${lab}`; };
    bar('Hp', P.hp, P.max.hp, 'HP'); bar('Sta', P.sta, P.max.sta, 'ST'); bar('Mp', P.mp, P.max.mp, 'MP');
    $('#pips').innerHTML = Array.from({ length: C().momentumMax }, (_, i) => `<i class="pip ${i < P.mom ? 'on' : ''}"></i>`).join('');
    $('#pSts').innerHTML = WF.UI.chips(P.status, 'P');
    const log = $('#bLog');
    if (infoText) { log.className = 'bt-log info'; log.innerHTML = `<p>${infoText}</p>`; }
    else { log.className = 'bt-log'; log.innerHTML = b.log.slice(-3).map(l => `<p class="${l.c}">${esc(l.t)}</p>`).join(''); }
    renderStance(); renderActs();
  }

  const STANCES = { aggressive: 'Aggressive', balanced: 'Balanced', defensive: 'Defensive' };
  function renderStance() {
    const b = B(), cur = pendingStance || b.P.stance;
    const btn = $('#stanceBtn'); btn.textContent = STANCES[cur]; btn.dataset.s = cur;
  }

  /* Max 6 big buttons. Main: Attack, Block, Dodge, Skills, Items, More. */
  function renderActs() {
    const b = B(), s = S(), P = b.P, E = b.E, el = $('#acts');
    if (b.over) { el.innerHTML = ''; return; }
    if (WF.Combat.isCC(P)) { el.innerHTML = `<button type="button" class="red wide" data-a="wait">You are ${WF.Combat.has(P, 'frozen') ? 'frozen' : 'stunned'}<small>tap to continue</small></button>`; return; }
    const mv = E.intent.move && !E.intent.hidden ? WF.MONSTERS[E.key].moves.find(m => m.id === E.intent.move) : null;
    const interruptible = mv && ['cast', 'heal', 'prepare'].includes(mv.intent) || ['magic', 'brace'].includes(E.intent.shown);
    const cls = WF.CLASSES[s.cls], back = t => `<div class="subh">${t}<button type="button" data-a="back" aria-label="Back">✕ Back</button></div>`;
    if (mode === 'skills') {
      const ids = WF.Char.known(s);
      if (!ids.length) { el.innerHTML = back('Skills') + `<p class="note">You know no ${cls.n} skills yet. Learn them with skill points on the Hero screen.</p>`; return; }
      el.innerHTML = back('Skills') + ids.map(id => {
        const A = WF.Skills.get(s, id), chk = WF.Combat.canUse(b, s, id);
        const cost = A.finisher ? `${Math.min(P.mom, C().finisherCost)}/${C().finisherCost} Momentum` : P.cds[id] ? `ready in ${P.cds[id]}` : A.cost.sta ? `${A.cost.sta} ST` : `${A.cost.mp} MP`;
        const tag = A.interrupt ? 'Interrupt' : A.breaker ? 'Breaks guard' : A.defend ? (A.defend.type === 'block' ? 'Blocks' : 'Dodges') : A.fx.some(f => f.t === 'heal') ? 'Heals' : A.fx.some(f => f.t === 'shield') ? 'Shield' : '';
        const klass = A.finisher ? 'fin' : A.interrupt && interruptible ? 'int' : '';
        const ik = A.finisher ? 'fin' : A.interrupt ? 'interrupt' : A.breaker ? 'breaker' : A.defend ? A.defend.type : A.fx.some(f => f.t === 'heal') ? 'heal' : A.fx.some(f => f.t === 'shield') ? 'shield' : AI[A.el] ? A.el : 'skills';
        return `<button type="button" class="${klass} sk el-${A.el || 'none'}" data-a="ability" data-id="${id}" ${chk.ok ? '' : 'disabled'}>${AI[ik]}<span class="skn">${A.n}${A.rank > 1 ? ` <span class="rk">${['', 'I', 'II', 'III', 'IV', 'V'][A.rank]}</span>` : ''}</span><small>${tag ? tag + ' · ' : ''}${cost}</small></button>`;
      }).join('');
      return;
    }
    if (mode === 'items') {
      const ks = Object.keys(WF.CONSUMABLES).filter(k => s.inv[k] > 0);
      el.innerHTML = back('Items') + (ks.map(k => `<button type="button" class="itm" data-a="item" data-id="${k}" style="--ic:${WF.CONSUMABLES[k].color}">${AI.potion}${WF.CONSUMABLES[k].n}<small>×${s.inv[k]}</small></button>`).join('') || '<p class="note">No potions left.</p>');
      return;
    }
    if (mode === 'more') {
      el.innerHTML = back('More') + `<button type="button" data-a="recover">${AI.recover}Recover<small>+stamina, +mana${E.guarding ? ', +1 Momentum' : ''}</small></button><button type="button" data-a="flee">${AI.flee}Flee<small>${E.tier === 'boss' ? 'impossible' : E.tier === 'elite' ? 'unlikely' : 'likely'}</small></button>`;
      return;
    }
    const dc = dodgeChance(E, mv), blk = mv ? (mv.src === 'spell' ? Math.round(C().block.spell * 100) : Math.round(Math.min(.92, C().block.phys + P.st.blockBonus) * 100)) : null;
    const ready = WF.Char.known(s).filter(id => WF.Combat.canUse(b, s, id).ok);
    const finReady = ready.includes(cls.finisher), canInt = interruptible && ready.some(id => WF.ABILITIES[id].interrupt);
    const nItems = Object.keys(WF.CONSUMABLES).reduce((n, k) => n + (s.inv[k] || 0), 0);
    const I = AI;
    el.innerHTML = `<button type="button" data-a="attack">${I.attack}Attack<small>${P.st.el}</small></button>
      <button type="button" data-a="block">${I.block}Block<small>${blk != null && mv?.m ? '−' + blk + '% damage' : 'reduce damage'}</small></button>
      <button type="button" data-a="dodge">${I.dodge}Dodge<small>${dc != null && mv?.m ? dc + '% chance' : 'avoid it all'}</small></button>
      <button type="button" class="${finReady ? 'fin' : canInt ? 'int' : ''}" data-a="skills">${I.skills}Skills<small>${finReady ? 'Finisher ready!' : canInt ? 'Interrupt ready' : ready.length + ' ready'}</small></button>
      <button type="button" data-a="items" ${nItems ? '' : 'disabled'}>${I.items}Items<small>${nItems} left</small></button>
      <button type="button" data-a="more">${I.more}More<small>recover · flee</small></button>`;
  }

  const DESC = {
    attack: () => `Basic attack with your weapon (${B().P.st.el}). Free, and restores a little stamina. Some weapons strike twice.`,
    block: () => `Block this round: −${Math.round(C().block.phys * 100)}% physical damage (more with a shield), only −${Math.round(C().block.spell * 100)}% against spells. Blocking a Heavy Attack: +${C().momentum.blockHeavy} Momentum, a Quick Attack: +${C().momentum.blockQuick}.`,
    dodge: () => `Try to dodge everything this round. Easier against Heavy Attacks (+${C().dodgeHeavy}%), harder against Quick Attacks (${C().dodgeQuick}%). Success: +${C().momentum.dodgeHeavy} Momentum against heavy attacks, +${C().momentum.dodgeOther} otherwise.`,
    recover: () => `Catch your breath: +${C().recover.stamina * 100}% stamina and +${C().recover.mana * 100}% mana. Recovering while the enemy guards earns +${C().momentum.recoverVsGuard} Momentum.`,
    items: () => 'Use a potion or throw blessed water. Uses your action.',
    flee: () => 'Try to escape. Normal foes: likely. Elites: unlikely. Bosses: impossible.',
    aggressive: () => 'Aggressive: +25% damage dealt, +20% damage taken.', balanced: () => 'Balanced: no bonus, no penalty.',
    defensive: () => 'Defensive: −25% damage dealt, −20% damage taken, +1 Momentum on every successful block or dodge.'
  };
  function abilityDesc(id) {
    const A = WF.Skills.get(S(), id);
    const cost = A.finisher ? `Costs ${C().finisherCost} Momentum.` : `Costs ${A.cost.sta ? A.cost.sta + ' stamina' : A.cost.mp + ' mana'}${A.cd ? `, cooldown ${A.cd} rounds` : ''}.`;
    return `<b>${A.n}${A.rank > 1 ? ' (rank ' + A.rank + ')' : ''}</b>: ${A.d}${A.rank > 1 ? ` +${Math.round(15 * (A.rank - 1))}% power.` : ''} ${cost}${A.interrupt ? ' Interrupts spells, healing and wind-ups.' : ''}${A.breaker ? ' Breaks a Defensive Stance.' : ''}`;
  }

  /* floating numbers */
  function play(evs) {
    let t = 0;
    for (const e of evs) {
      const host = e.mom ? $('#pBox') : e.to === 'E' ? $('#stage') : $('#pBox');
      setTimeout(() => {
        const p = document.createElement('div');
        p.className = 'pop' + (e.crit ? ' crit' : '') + (e.heal ? ' heal' : '') + (e.miss || e.dodge || e.mom ? ' info' : '');
        p.textContent = e.mom ? `+${e.mom} Momentum` : e.miss ? 'Miss' : e.dodge ? 'Dodged!' : e.heal ? '+' + e.heal : (e.block ? '⛨ ' : '') + '-' + e.v;
        if (e.heal === 0) return;
        host.append(p); setTimeout(() => p.remove(), 1000); WF.Sfx.ev(e);
        const anim = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); clearTimeout(el['_t' + c]); el['_t' + c] = setTimeout(() => el.classList.remove(c), 800); };
        if ((e.v || e.dodge || e.miss) && e.to === 'P' && !e.dot && !e.h) { if (e.spell) { anim($('#eArt'), 'casting'); bolt(e.el); } else anim($('#eArt'), 'lunge'); }
        if (e.v && e.to === 'P' && e.el && !e.dot) impact(e.el);
        if (e.enrage) { $('#battle').classList.add('enraged'); herald({ tier: 'boss', n: 'Enraged!', rage: 1 }); WF.Sfx.play('roar'); }
        if (e.v && !e.dot) anim(e.to === 'E' ? $('#eArt') : $('#pBox'), 'hit');
        if (e.v && e.to === 'E' && !e.dot) sparks(e.crit);
        if (e.v && e.to === 'P' && !e.dot) { anim($('#battle'), 'hurt'); anim($('#pArt'), 'phit'); }
        if ((e.v || e.miss) && e.to === 'E' && !e.dot) { anim($('#pArt'), 'strike'); if (!e.h) heroFx(e); }
        if (e.dodge) anim($('#pArt'), 'pdodge');
        if (e.crit) anim($('#battle'), 'shake');
      }, t);
      t += 170;
    }
    return t;
  }

  function act(a) {
    const b = B(), s = S(); if (busy || b.over) return;
    a.stance = pendingStance || b.P.stance;
    const r = WF.Combat.act(b, s, a);
    if (!r.ok) { infoText = esc(r.why); render(); return; }
    if (pendingStance && pendingStance !== b.P.stance) { /* applied by engine */ }
    pendingStance = null; infoText = ''; mode = 'main';
    WF.UI.save(true);
    busy = true; render(); WF.UI.hud();
    const t = play(b.ev);
    if (b.over === 'lose') setTimeout(() => $('#pArt').classList.add('fall'), Math.min(700, t));
    if (b.over === 'win' || b.over === 'next') setTimeout(() => { $('#eArt').classList.add('dying'); $('#stage').dataset.intent = ''; ashes(); setTimeout(() => $('#pArt').classList.add('cheer'), 700);
        /* the spoils fall where the foe stood */
        setTimeout(() => { const L = B() && B().last; if (!L) return; const d = document.createElement('div'); d.className = 'drop'; d.innerHTML = (L.items && L.items.length ? WF.ART.gear(L.items[0], 46) : WF.FX.ART.coins.replace('width="84" height="84"', 'width="46" height="46"')); $('#stage').append(d); WF.Sfx.play('drop'); setTimeout(() => d.remove(), 1400); }, 650); }, Math.min(700, t));
    setTimeout(() => { busy = false; if (b.over) result(); else render(); }, b.over === 'win' || b.over === 'next' ? Math.min(700, t) + 1450 : b.over === 'lose' ? Math.min(700, t) + 950 : Math.min(900, t + 200));
  }

  function result() {
    const b = B(), s = S(), R = $('#result'); R.hidden = false;
    if (b.over === 'fled') { $('#pArt').classList.add('flee'); setTimeout(() => { $('#pArt').classList.remove('flee'); finish(); toast('You escaped.'); }, 450); return; }
    WF.Sfx.play(b.over === 'lose' ? 'lose' : 'win');
    if (b.over === 'lose') {
      R.innerHTML = `<div class="card parch frame lose"><div class="crest">${CREST.lose}</div><h2>You fall…</h2><div class="sub">${esc(b.E.n)} stands over you</div><p>You wake by the roadside${b.lostGold ? `, <b>${b.lostGold} gold</b> lighter` : ''}. Rest, walk a while, or visit a shrine to recover.</p><button type="button" class="gold" data-r="close" style="width:100%">Return to the map</button></div>`;
    } else {
      const L = b.last, more = b.over === 'next', boss = b.E.tier === 'boss';
      const RN = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic' };
      const loot = L.items.map((it, i) => `<button type="button" class="lc r-${it.r}" data-item="${it.uid}" style="--i:${i}"><span class="lc-in"><span class="lc-b" aria-hidden="true">${CREST.back}</span><span class="lc-f"><span class="lc-ico">${WF.ART.gear(it, 40)}</span><b>${esc(it.n)}</b><small>${RN[it.r] || it.r} · Lv ${it.ilvl}</small></span></span></button>`).join('');
      const chips = `<span class="chip xp"><i>XP</i><b data-n="${L.xp}">+0</b></span><span class="chip gp"><i class="coin"></i><b data-n="${L.gold}">+0</b></span>` +
        Object.entries(L.mats).map(([k, n]) => `<span class="chip mat"><i>${WF.ART.icon('pouch', 14)}</i><b>${WF.MATS[k].n} ×${n}</b></span>`).join('');
      R.innerHTML = `<div class="card parch frame vic${boss ? ' boss' : ''}"><div class="crest">${CREST.win}</div><h2>${boss ? 'Legendary victory!' : 'Victory'}</h2><div class="sub">${esc(b.E.n)} is defeated</div>
        <div class="chips">${chips}</div>${L.levelUp ? `<div class="lvb"><b>Level ${L.levelUp}!</b><span>New attribute points to spend</span></div>` : ''}
        ${loot ? `<div class="loot2"><small>Spoils · tap to inspect</small><div class="lgrid">${loot}</div></div>` : ''}${L.lost.length ? `<p class="note">Your pack was full: ${L.lost.length} item${L.lost.length > 1 ? 's were' : ' was'} left behind.</p>` : ''}
        <button type="button" class="gold" data-r="${more ? 'next' : 'close'}" style="width:100%">${more ? 'Face the next foe' : 'Return to the map'}</button></div>`;
      /* rewards count up */
      R.querySelectorAll('.chip b[data-n]').forEach(el => { const n = +el.dataset.n, t0 = performance.now() + 350; const st = t => { const k = U.clamp((t - t0) / 700, 0, 1); el.textContent = '+' + Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); });
      if (boss || b.E.tier === 'elite') { const c = document.createElement('div'); c.className = 'coins'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = Array.from({ length: boss ? 30 : 14 }, () => `<i style="left:${U.ri(2, 98)}%;--d:${U.ri(14, 26) / 10}s;--dl:${U.ri(0, 120) / 100}s;--r:${U.ri(-540, 540)}deg"></i>`).join(''); R.prepend(c); }
      R.querySelectorAll('.lc').forEach((el, i) => setTimeout(() => { el.classList.add('open'); if (/rare|epic/.test(el.className)) WF.Sfx.play('coin'); }, 700 + i * 260));
    }
  }
  $('#result').addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn) return;
    if (btn.dataset.item) return WF.Screens.itemDlg(btn.dataset.item);
    if (btn.dataset.r === 'next') { $('#pArt').classList.remove('cheer'); WF.Combat.nextFoe(B(), S()); $('#result').hidden = true; WF.UI.save(true); render(); setTimeout(() => WF.Sfx.play(WF.Sfx.voice(B().E.key)), 200); return; }
    if (btn.dataset.r === 'close') finish();
  });

  function finish() {
    const b = B(), s = S();
    /* the battle fades back into the map instead of vanishing */
    const bt = $('#battle'); bt.classList.add('leaving'); $('#pArt').classList.remove('cheer');
    const gain = b.won && b.last ? [`+${b.last.xp} XP`, `+${b.last.gold} gold`] : null;
    setTimeout(() => { if (!S().battle) { bt.hidden = true; $('#result').hidden = true; if (gain && WF.FX.rise) WF.FX.rise(gain); } bt.classList.remove('leaving'); }, 380);
    if (b.won) { WF.UI.qAdd('kill', b.won.length); for (const k of b.won) for (const q of WF.Char.storyKill(s, k)) WF.UI.toast(`Calling quest complete: ${q.n}. Claim your reward in Quests.`); for (const k of b.won) if (WF.Places.kill(s, k)) WF.UI.toast('Bounty complete! Claim your reward in Quests.'); }
    s.battle = null; WF.World.onBattleEnd(b);
    WF.UI.hud(); WF.UI.save(true);
  }

  /* input */
  $('#acts').addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn || btn.disabled) return;
    const a = btn.dataset.a, id = btn.dataset.id;
    if (a === 'skills' || a === 'items' || a === 'more') { mode = a; infoText = ''; return render(); }
    if (a === 'back') { mode = 'main'; return render(); }
    if (a === 'wait') return act({ type: 'attack' });
    if (a === 'ability') { const ab = WF.ABILITIES[id]; infoText = ''; }
    /* drinking: the bottle tips up above the hero */
    if (a === 'item' && WF.ART.bottle) { const g = document.createElement('div'); g.className = 'gulp'; g.style.setProperty('--c', WF.CONSUMABLES[id].color); g.innerHTML = WF.ART.bottle(id, 46); $('#stage').append(g); setTimeout(() => g.remove(), 1200); }
    act({ type: a, id });
  });
  $('#stanceBtn').addEventListener('click', () => {
    const b = B(), order = ['balanced', 'defensive', 'aggressive'], cur = pendingStance || b.P.stance;
    const next = order[(order.indexOf(cur) + 1) % 3];
    pendingStance = next === b.P.stance ? null : next;
    infoText = DESC[next](); render();
  });
  $('#intent').addEventListener('click', () => { const it = intentInfo(B().E); infoText = `<b>${it.label}</b>: ${it.hint}${B().E.intent.hidden ? ' Strong foes sometimes hide their intent.' : ''}`; render(); });
  document.addEventListener('click', e => {
    const c = e.target.closest('#battle .st'); if (!c) return;
    const u = c.dataset.owner === 'E' ? B().E : B().P; infoText = WF.UI.statusText(c.dataset.st, u.status[c.dataset.st]); render();
  });

  /* the same skill icon on the Hero screen as in battle */
  function skillIcon(id) {
    const A = WF.ABILITIES[id]; if (!A) return AI.skills;
    const ik = A.finisher ? 'fin' : A.interrupt ? 'interrupt' : A.breaker ? 'breaker' : A.defend ? A.defend.type : (A.fx || []).some(f => f.t === 'heal') ? 'heal' : (A.fx || []).some(f => f.t === 'shield') ? 'shield' : AI[A.el] ? A.el : 'skills';
    return AI[ik];
  }
  return { skillIcon, _result: () => result(), open, render };
})();
