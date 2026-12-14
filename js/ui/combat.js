/* Battle screen: one screen, no sub-menus except the item list. */
var WF = globalThis.WF = globalThis.WF || {};
WF.BattleUI = (() => {
  const { $, esc, toast } = WF.UI, C = () => WF.CONFIG.combat, U = WF.util;
  let mode = 'main', inspect = false, busy = false, pendingStance = null, stanceRound = -1, infoText = '';
  const S = () => WF.App.S, B = () => WF.App.S.battle;

  function open() {
    mode = 'main'; inspect = false; busy = false; pendingStance = null; stanceRound = -1; infoText = '';
    WF.UI.closeSheet(); WF.UI.closeDlg();
    $('#battle').hidden = false; $('#result').hidden = true;
    render();
    if (B().over) result();
  }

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
    $('#battle').className = E.tier === 'normal' ? '' : E.tier;
    $('#battle').classList.toggle('inspect', inspect);
    $('#eName').innerHTML = `${esc(E.n)}${E.tier !== 'normal' ? `<span class="tierb ${E.tier}">${WF.CONFIG.tiers[E.tier].label}</span>` : ''}`;
    $('#eRound').textContent = `Lv ${E.lvl} · ${WF.FAMILIES[E.fam].n}${b.opts.dungeon ? ` · ${b.qi + 1}/${b.q.length}` : ''} · Round ${b.round}`;
    $('#eHp').style.width = 100 * E.hp / E.max + '%'; $('#eHpT').textContent = `${E.hp}/${E.max}`;
    $('#eSts').innerHTML = WF.UI.chips(E.status, 'E');
    if (!$('#eArt').dataset.k || $('#eArt').dataset.k !== E.key) { $('#eArt').dataset.k = E.key; $('#eArt').innerHTML = WF.ART.monster(M.art, { tint: E.tint || '#0f0b08', eye: E.fam === 'undead' ? '#9fe0ff' : '#f0c35a', bg: '#3b3022' }); }
    const it = intentInfo(E);
    $('#intent').style.borderColor = it.color; $('#intent').style.color = it.color;
    $('#intent').innerHTML = `${WF.ART.iicon(E.intent.shown === 'stunned' ? 'stun' : E.intent.shown)}<span><b>${it.label}${it.mv ? ': ' + esc(it.mv.n) : ''}</b><span>${it.hint}</span></span>`;
    $('#pEm').innerHTML = `<span style="color:${WF.CLASSES[s.cls].color}">${WF.ART.emblem(WF.CLASSES[s.cls].emblem, 30)}</span>`;
    const bar = (id, v, m, lab) => { $('#p' + id).style.width = 100 * v / m + '%'; $('#p' + id + 'T').textContent = `${Math.round(v)}/${m} ${lab}`; };
    bar('Hp', P.hp, P.max.hp, 'HP'); bar('Sta', P.sta, P.max.sta, 'ST'); bar('Mp', P.mp, P.max.mp, 'MP');
    $('#pips').innerHTML = Array.from({ length: C().momentumMax }, (_, i) => `<i class="pip ${i < P.mom ? 'on' : ''}"></i>`).join('');
    $('#pSts').innerHTML = WF.UI.chips(P.status, 'P');
    const log = $('#bLog');
    if (infoText) { log.className = 'bt-log info'; log.innerHTML = `<p>${infoText}</p>`; }
    else { log.className = 'bt-log'; log.innerHTML = b.log.slice(-3).map(l => `<p class="${l.c}">${esc(l.t)}</p>`).join(''); }
    renderStance(); renderActs();
  }

  function renderStance() {
    const b = B(), cur = pendingStance || b.P.stance, locked = stanceRound === b.round;
    const st = { aggressive: ['Aggressive', '+25% dmg · −def'], balanced: ['Balanced', 'no change'], defensive: ['Defensive', '−25% dmg · +def · +Momentum'] };
    $('#stance').innerHTML = Object.entries(st).map(([k, [n, d]]) => `<button type="button" data-stance="${k}" aria-pressed="${k === cur}" ${locked && k !== cur && !inspect ? 'disabled' : ''} title="${d}">${n}</button>`).join('');
  }

  function renderActs() {
    const b = B(), s = S(), P = b.P, E = b.E, el = $('#acts');
    if (b.over) { el.innerHTML = ''; return; }
    if (WF.Combat.isCC(P)) { el.innerHTML = `<button type="button" class="red" data-a="wait" style="grid-column:1/-1;min-height:56px">You are ${WF.Combat.has(P, 'frozen') ? 'frozen' : 'stunned'}: continue</button>`; return; }
    if (mode === 'items') {
      const ks = Object.keys(WF.CONSUMABLES).filter(k => s.inv[k] > 0);
      el.innerHTML = `<div class="ab3">${ks.map(k => `<button type="button" data-a="item" data-id="${k}" style="color:${WF.CONSUMABLES[k].color}">${WF.CONSUMABLES[k].n}<small>×${s.inv[k]}</small></button>`).join('')}<button type="button" data-a="back">Back</button></div>`;
      if (!ks.length) el.innerHTML = '<div class="ab3"><button type="button" disabled>No potions</button><button type="button" data-a="back">Back</button></div>';
      return;
    }
    const mv = E.intent.move && !E.intent.hidden ? WF.MONSTERS[E.key].moves.find(m => m.id === E.intent.move) : null;
    const interruptible = mv && ['cast', 'heal', 'prepare'].includes(mv.intent) || ['magic', 'brace'].includes(E.intent.shown);
    const dc = dodgeChance(E, mv), blk = mv ? (mv.src === 'spell' ? Math.round(C().block.spell * 100) : Math.round(Math.min(.92, C().block.phys + P.st.blockBonus) * 100)) : null;
    const cls = WF.CLASSES[s.cls];
    const ab = [...cls.abilities, cls.finisher].map(id => {
      const A = WF.ABILITIES[id], chk = WF.Combat.canUse(b, s, id);
      if (!A.finisher && A.unlock > s.lvl) return `<button type="button" ${inspect ? '' : 'disabled'} data-a="ability" data-id="${id}">${A.n}<small>Level ${A.unlock}</small></button>`;
      const cost = A.finisher ? `${C().finisherCost} Momentum` : A.cost.sta ? `${A.cost.sta} ST` : `${A.cost.mp} MP`;
      const cd = P.cds[id] ? `<span class="cd">${P.cds[id]}</span>` : '';
      const klass = A.finisher ? 'fin' : A.interrupt && interruptible ? 'int' : '';
      return `<button type="button" class="${klass}" data-a="ability" data-id="${id}" ${chk.ok || inspect ? '' : 'disabled'}>${A.n}<small>${A.interrupt && interruptible ? 'Interrupt · ' : ''}${cost}</small>${cd}</button>`;
    }).join('');
    el.innerHTML = `<button type="button" data-a="attack">Attack<small>${P.st.el}</small></button>
      <button type="button" data-a="block">Block<small>${blk != null ? '−' + blk + '%' : 'reduce'}</small></button>
      <button type="button" data-a="dodge">Dodge<small>${dc != null && mv.m ? dc + '%' : 'evade'}</small></button>
      <button type="button" data-a="recover">Recover<small>ST + MP</small></button>
      <div class="ab3">${ab}</div>
      <button type="button" data-a="items">Items<small>${Object.keys(WF.CONSUMABLES).reduce((n, k) => n + (s.inv[k] || 0), 0)}</small></button>
      <button type="button" data-a="inspect" aria-pressed="${inspect}" style="${inspect ? 'box-shadow:inset 0 0 0 2px #7fb5ff' : ''}">Info<small>${inspect ? 'on' : 'off'}</small></button>
      <button type="button" data-a="flee" style="grid-column:span 2">Flee<small>${E.tier === 'boss' ? 'impossible' : E.tier === 'elite' ? 'unlikely' : 'likely'}</small></button>`;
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
    const A = WF.ABILITIES[id];
    const cost = A.finisher ? `Costs ${C().finisherCost} Momentum.` : `Costs ${A.cost.sta ? A.cost.sta + ' stamina' : A.cost.mp + ' mana'}${A.cd ? `, cooldown ${A.cd} rounds` : ''}.`;
    return `<b>${A.n}</b>: ${A.d} ${cost}${A.interrupt ? ' Interrupts spells, healing and wind-ups.' : ''}${A.breaker ? ' Breaks a Defensive Stance.' : ''}`;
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
        host.append(p); setTimeout(() => p.remove(), 1000);
        if (e.v && !e.dot) { const tgt = e.to === 'E' ? $('#eArt') : $('#pBox'); tgt.classList.remove('hit'); void tgt.offsetWidth; tgt.classList.add('hit'); }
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
    setTimeout(() => { busy = false; if (b.over) result(); else render(); }, Math.min(900, t + 200));
  }

  function result() {
    const b = B(), s = S(), R = $('#result'); R.hidden = false;
    if (b.over === 'fled') { finish(); toast('You escaped.'); return; }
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
    if (btn.dataset.r === 'next') { WF.Combat.nextFoe(B(), S()); $('#result').hidden = true; $('#eArt').dataset.k = ''; WF.UI.save(true); render(); return; }
    if (btn.dataset.r === 'close') finish();
  });

  function finish() {
    const b = B(), s = S();
    $('#battle').hidden = true; $('#result').hidden = true;
    if (b.won) WF.UI.qAdd('kill', b.won.length);
    s.battle = null; WF.World.onBattleEnd(b);
    WF.UI.hud(); WF.UI.save(true);
  }

  /* input */
  $('#acts').addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn || btn.disabled && !inspect) return;
    const a = btn.dataset.a, id = btn.dataset.id;
    if (a === 'inspect') { inspect = !inspect; infoText = inspect ? 'Info mode: tap any action, stance, status or the intent to read about it.' : ''; return render(); }
    if (a === 'items' && !inspect) { mode = 'items'; return renderActs(); }
    if (a === 'back') { mode = 'main'; return renderActs(); }
    if (inspect) { infoText = a === 'ability' ? abilityDesc(id) : a === 'item' ? `${WF.CONSUMABLES[id].n}: ${WF.CONSUMABLES[id].d}` : DESC[a] ? DESC[a]() : ''; return render(); }
    if (a === 'wait') return act({ type: 'attack' });
    act({ type: a, id });
  });
  $('#stance').addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn) return; const k = btn.dataset.stance;
    if (inspect) { infoText = DESC[k](); return render(); }
    const b = B(); if (stanceRound === b.round && k !== (pendingStance || b.P.stance)) return;
    if (k !== b.P.stance || pendingStance) { pendingStance = k === b.P.stance ? null : k; stanceRound = b.round; }
    infoText = DESC[k](); render();
  });
  $('#intent').addEventListener('click', () => { const it = intentInfo(B().E); infoText = `<b>${it.label}</b>: ${it.hint}${B().E.intent.hidden ? ' Strong foes sometimes hide their intent.' : ''}`; render(); });
  document.addEventListener('click', e => {
    const c = e.target.closest('#battle .st'); if (!c) return;
    const u = c.dataset.owner === 'E' ? B().E : B().P; infoText = WF.UI.statusText(c.dataset.st, u.status[c.dataset.st]); render();
  });

  return { open, render };
})();
