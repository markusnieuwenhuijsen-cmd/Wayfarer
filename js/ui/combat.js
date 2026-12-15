/* Battle screen: one screen, at most six big buttons at a time. */
var WF = globalThis.WF = globalThis.WF || {};
WF.BattleUI = (() => {
  const { $, esc, toast } = WF.UI, C = () => WF.CONFIG.combat, U = WF.util;
  let mode = 'main', busy = false, pendingStance = null, infoText = '';
  const S = () => WF.App.S, B = () => WF.App.S.battle;

  function open() {
    mode = 'main'; busy = false; pendingStance = null; infoText = '';
    WF.UI.closeSheet(); WF.UI.closeDlg();
    $('#battle').hidden = false; $('#result').hidden = true;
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
  function ashes() {
    const st = $('#stage'), d = document.createElement('div'); d.className = 'ashes';
    d.innerHTML = Array.from({ length: 18 }, () => `<i style="left:${U.ri(30, 78)}%;top:${U.ri(30, 85)}%;--dx:${U.ri(-30, 30)}px;--t:${U.ri(700, 1400)}ms;--dl:${U.ri(0, 300)}ms"></i>`).join('');
    st.append(d); setTimeout(() => d.remove(), 1800);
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
  function heroFx(e) {
    const w = (S().eq.main || {}).base || 'fist', st = $('#stage'), d = document.createElement('div');
    const kind = /bow|crossbow/.test(w) ? 'arrow' : e.spell || /staff|wand/.test(w) ? 'hbolt' : w === 'totem' ? 'hbolt' : /mace|warhammer|fist/.test(w) ? 'smash' : 'slash';
    d.className = 'hfx ' + kind + (e.crit ? ' crit' : '');
    d.style.setProperty('--c', e.spell || kind === 'hbolt' ? (ELC[e.el] || (w === 'totem' ? ELC.nature : ELC.arcane)) : '#fff');
    if (kind === 'slash') d.style.setProperty('--r', U.ri(-30, 30) + 'deg');
    st.append(d); setTimeout(() => d.remove(), 600);
  }
  /* bosses, elites and champions are announced */
  function herald(E) {
    if (E.tier === 'normal' && !E.champ) return;
    const h = document.createElement('div'); h.className = 'herald ' + E.tier;
    h.innerHTML = E.rage ? `<small>The boss</small><b>is enraged!</b>` : `<small>${E.champ ? 'Champion' : WF.CONFIG.tiers[E.tier].label}</small><b>${esc(E.n)}</b>`;
    $('#stage').append(h); setTimeout(() => h.remove(), 2300);

  }

  /* small engraved icons for the six main actions */
  const ic = d => `<svg class="ai" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const AI = {
    attack: ic('<path d="M14 4l6 0 0 6-10 10-4 0 0-4z"/><path d="M4 20l3-3M9 13l2 2"/>'),
    block: ic('<path d="M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6z"/><path d="M12 7v10"/>'),
    dodge: ic('<path d="M4 12h9M7 7h10M6 17h8"/><path d="M17 9l4 3-4 3"/>'),
    skills: ic('<path d="M12 2l2.4 6.6L21 9l-5 4.6L17.5 21 12 17l-5.5 4L8 13.6 3 9l6.6-.4z"/>'),
    items: ic('<path d="M9 2h6M10 2v5l-4 7a5 5 0 0 0 4.5 8h3A5 5 0 0 0 18 14l-4-7V2"/><path d="M7.5 15h9"/>'),
    more: ic('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>')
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
    $('#battle').className = (E.tier === 'normal' ? '' : E.tier) + (E.enraged ? ' enraged' : '');
    $('#eName').innerHTML = `${esc(E.n)}${E.tier !== 'normal' ? `<span class="tierb ${E.tier}">${WF.CONFIG.tiers[E.tier].label}</span>` : ''}`;
    $('#eRound').textContent = `Lv ${E.lvl} · ${WF.FAMILIES[E.fam].n}${b.opts.dungeon || b.opts.pack ? ` · ${b.qi + 1}/${b.q.length}` : ''} · Round ${b.round}`;
    $('#eHp').style.width = 100 * E.hp / E.max + '%'; $('#eHpT').textContent = `${E.hp}/${E.max}`;
    $('#eSts').innerHTML = WF.UI.chips(E.status, 'E');
    if ($('#eArt').dataset.k !== E.key || $('#eArt').classList.contains('dying')) { $('#eArt').dataset.k = E.key; $('#eArt').classList.remove('dying'); $('#eArt').innerHTML = `<div class="ew">${WF.SPRITES.monster(E.key, 0, '', E.biome || b.opts.biome)}</div><div class="sfx" id="eFx"></div>`; $('#eArt').dataset.sk = ''; $('#eArt').dataset.mo = WF.SPRITES.motion(E.key); $('#stage').dataset.fam = E.fam; }
    /* the land behind your foe */
    const sk = (b.opts.delve ? 'dungeon' : b.opts.biome || WF.Biome.current() || 'marches') + (U.isNight() ? (WF.Events && WF.Events.bloodMoon() ? 'B' : 'N') : '');
    if ($('#scene').dataset.k !== sk) { $('#scene').dataset.k = sk; $('#scene').innerHTML = WF.SCENES.html(sk.replace(/[NB]$/, ''), /[NB]$/.test(sk), sk.endsWith('B')); }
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
        return `<button type="button" class="${klass}" data-a="ability" data-id="${id}" ${chk.ok ? '' : 'disabled'}>${A.n}${A.rank > 1 ? ` <span class="rk">${['', 'I', 'II', 'III', 'IV', 'V'][A.rank]}</span>` : ''}<small>${tag ? tag + ' · ' : ''}${cost}</small></button>`;
      }).join('');
      return;
    }
    if (mode === 'items') {
      const ks = Object.keys(WF.CONSUMABLES).filter(k => s.inv[k] > 0);
      el.innerHTML = back('Items') + (ks.map(k => `<button type="button" data-a="item" data-id="${k}" style="color:${WF.CONSUMABLES[k].color}">${WF.CONSUMABLES[k].n}<small>×${s.inv[k]}</small></button>`).join('') || '<p class="note">No potions left.</p>');
      return;
    }
    if (mode === 'more') {
      el.innerHTML = back('More') + `<button type="button" data-a="recover">Recover<small>+stamina, +mana${E.guarding ? ', +1 Momentum' : ''}</small></button><button type="button" data-a="flee">Flee<small>${E.tier === 'boss' ? 'impossible' : E.tier === 'elite' ? 'unlikely' : 'likely'}</small></button>`;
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
        const anim = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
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
    if (b.over === 'win' || b.over === 'next') setTimeout(() => { $('#eArt').classList.add('dying'); $('#stage').dataset.intent = ''; ashes(); }, Math.min(700, t));
    setTimeout(() => { busy = false; if (b.over) result(); else render(); }, b.over === 'win' || b.over === 'next' ? Math.min(1500, t + 900) : Math.min(900, t + 200));
  }

  function result() {
    const b = B(), s = S(), R = $('#result'); R.hidden = false;
    if (b.over === 'fled') { finish(); toast('You escaped.'); return; }
    WF.Sfx.play(b.over === 'lose' ? 'lose' : 'win');
    if (b.over === 'lose') {
      R.innerHTML = `<div class="card parch frame"><h2>You fall…</h2><p>You wake by the roadside${b.lostGold ? `, ${b.lostGold} gold lighter` : ''}. Rest, walk a while, or visit a shrine to recover.</p><button type="button" class="gold" data-r="close" style="width:100%">Return to the map</button></div>`;
    } else {
      const L = b.last, more = b.over === 'next';
      const loot = L.items.map(it => `<button type="button" data-item="${it.uid}"><span class="r-${it.r}">${WF.ART.icon(WF.Items.info(it.base).icon, 20)}</span><span class="r-${it.r}"><b>${esc(it.n)}</b></span></button>`).join('');
      const mats = Object.entries(L.mats).map(([k, n]) => `${WF.MATS[k].n} ×${n}`).join(', ');
      R.innerHTML = `<div class="card parch frame"><h2>${b.E.tier === 'boss' ? 'Legendary victory!' : 'Victory'}</h2>
        <p>+${L.xp} XP · +${L.gold} gold${mats ? ' · ' + mats : ''}</p>${L.levelUp ? `<p style="color:#8a6a10;font-weight:800">Level ${L.levelUp}! You have new attribute points.</p>` : ''}
        ${loot ? `<div class="loot"><small>Loot (tap to inspect)</small>${loot}</div>` : ''}${L.lost.length ? `<p class="note">Your pack was full: ${L.lost.length} item${L.lost.length > 1 ? 's were' : ' was'} left behind.</p>` : ''}
        <button type="button" class="gold" data-r="${more ? 'next' : 'close'}" style="width:100%">${more ? 'Face the next foe' : 'Return to the map'}</button></div>`;
    }
  }
  $('#result').addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn) return;
    if (btn.dataset.item) return WF.Screens.itemDlg(btn.dataset.item);
    if (btn.dataset.r === 'next') { WF.Combat.nextFoe(B(), S()); $('#result').hidden = true; WF.UI.save(true); render(); setTimeout(() => WF.Sfx.play(WF.Sfx.voice(B().E.key)), 200); return; }
    if (btn.dataset.r === 'close') finish();
  });

  function finish() {
    const b = B(), s = S();
    $('#battle').hidden = true; $('#result').hidden = true;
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

  return { open, render };
})();
