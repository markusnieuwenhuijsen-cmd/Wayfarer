/* Screens: character creation, hero, pack, item details, crafting, quests, menu, trader. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Screens = (() => {
  const { $, esc, dlg, closeDlg, toast } = WF.UI, U = WF.util;
  const S = () => WF.App.S;
  const statName = k => (WF.STATS.find(s => s.id === k) || { n: k }).n;
  const fmtStat = (k, v) => (WF.STATS.find(s => s.id === k)?.pct ? v + '%' : v);
  const itemIcon = it => WF.Items.info(it.base).icon;
  const rcol = r => WF.RARITY[r].color;
  const typeName = it => { const I = WF.Items.info(it.base); return I.kind === 'armour' ? `${WF.ARMOUR.weights[it.wt].n} ${WF.SLOTS.find(s => s.id === it.slot).n}` : I.kind === 'weapon' || I.kind === 'shield' ? I.w.n : I.noun === 'Crown' ? 'Crown (head)' : WF.TRINKETS[it.base]?.n || I.noun; };

  /* ---------- creation ---------- */
  function creation(onDone) {
    const look = { ...WF.Char.LOOK }, LK = WF.SPRITES.LOOKS, prev = $('#lookPrev'), opts = $('#lookOpts');
    const rows = [['skin', 'Skin'], ['hair', 'Hair'], ['style', 'Hair style'], ['beard', 'Beard']];
    const draw = () => {
      prev.innerHTML = WF.SPRITES.dollFit({ look, eq: {} }, 170);
      opts.innerHTML = rows.map(([k, n]) => `<div class="lkrow"><small>${n}</small><div>${LK[k].map((v, i) => `<button type="button" data-k="${k}" data-i="${i}" aria-pressed="${look[k] === i}" aria-label="${n} ${v.startsWith('#') ? i + 1 : v}" ${v.startsWith('#') ? `class="sw" style="background:${v}"` : ''}>${v.startsWith('#') ? '' : v}</button>`).join('')}</div></div>`).join('');
    };
    draw();
    opts.onclick = e => { const b = e.target.closest('button'); if (!b) return; look[b.dataset.k] = +b.dataset.i; draw(); };
    $('#startForm').onsubmit = e => { e.preventDefault(); onDone(($('#nm').value.trim() || 'Wanderer').slice(0, 18), look); };
    $('#intro').hidden = false;
  }

  /* ---------- hero ---------- */
  function hero() {
    const s = S(), c = WF.CLASSES[s.cls], st = WF.Char.stats(s), a = WF.Char.attrs(s);
    const need = s.lvl >= WF.CONFIG.maxLevel ? 'Maximum level' : `${s.xp}/${WF.Char.need(s.lvl)} XP to level ${s.lvl + 1}`;
    const attrs = WF.ATTRS.map(x => `<div title="${x.d}"><small>${x.n}</small><b>${a[x.id]}</b>${s.free ? `<button type="button" class="gold" data-attr="${x.id}" aria-label="Add a point to ${x.n}">+</button>` : ''}</div>`).join('');
    const stats = WF.STATS.filter(x => !['str', 'dex', 'int', 'vit'].includes(x.id)).map(x => `<div title="${x.d}"><span>${x.n}</span><b>${fmtStat(x.id, st[x.id])}</b></div>`).join('');
    const tree = skillTree(s);
    const book = Object.entries(WF.MONSTERS).map(([k, M]) => { const n = s.kills[k] || 0; return `<div class="${n ? '' : 'unk'}" title="${n ? esc(M.d) : ''}">${WF.SPRITES.monster(k, 64)}<b>${n ? M.n : '???'}</b><small>${n ? n + ' defeated' : (M.tiers || ['normal'])[0] === 'normal' ? 'Unknown' : 'Rare foe'}</small></div>`; }).join('');
    return [esc(s.name), `
      <div class="heroc"><div class="em">${WF.SPRITES.dollBust(s, 64)}</div><div><b style="font-family:var(--serif);color:var(--gold2)">${c.n} · level ${s.lvl}</b><small>${need}</small><small>${c.tag}</small></div></div>
      <h4>Attributes${s.free ? ` · <span style="color:#a8321f">${s.free} point${s.free > 1 ? 's' : ''} to spend</span>` : ''}</h4>
      <p class="note">${WF.CONFIG.attrPointsPerLevel} points per level. Where you put them shapes your class: Strength for blades and hammers, Dexterity for bows and daggers, Intelligence for spells, Vitality for health.</p><div class="attrs">${attrs}</div>
      <h4>Statistics</h4><div class="stats">${stats}</div>
      <p class="note"><small>Walked ${U.fmtM(s.walked)} · ${s.fogN || 0} areas charted · ${Object.keys(s.seen).length} places discovered · Strong: ${c.strong}. Weak: ${c.weak}.</small></p>
      <h4>Biomes · ${Object.keys(s.biomesSeen || {}).length}/${WF.BIOME_ORDER.length}</h4><p class="note">${WF.BIOME_ORDER.map(b => `<span class="chip" style="${s.biomesSeen && s.biomesSeen[b] ? `background:${WF.BIOMES[b].color};color:#fff` : 'opacity:.5'}">${s.biomesSeen && s.biomesSeen[b] ? WF.BIOMES[b].short : '???'}</span>`).join(' ')}</p>
      <h4 id="skillsH">Skills${s.sp ? ` · <span style="color:#a8321f">${s.sp} skill point${s.sp > 1 ? 's' : ''} to spend</span>` : ''}</h4>
      <p class="note">You earn 1 skill point per level. Spend it to learn a skill or to raise one you know, up to rank ${WF.Skills.MAX} (mastery). Ranks open fast, so you can master a favourite early. Stronger skills open at higher levels. You can only use the skills of the weapon in your hand.</p>${tree}
      <h4>Retrain</h4><p class="note">Get back every attribute and skill point to spend again.</p><button type="button" data-retrain="1" ${s.gold >= WF.Char.retrainCost(s) ? '' : 'disabled'}>Retrain for ${WF.Char.retrainCost(s)} gold</button>
      <h4>Bestiary · ${Object.keys(s.kills).length}/${Object.keys(WF.MONSTERS).length}</h4><div class="book">${book}</div>`];
  }

  /* ---------- skill tree: one school per weapon kind ---------- */
  function skillTree(s) {
    const order = [s.cls, ...Object.keys(WF.CLASSES).filter(k => k !== s.cls && k !== 'wanderer'), ...(s.cls === 'wanderer' ? [] : ['wanderer'])];
    return order.map(k => {
      const C = WF.CLASSES[k], q = WF.STORY.find(x => x.calling === k), open = !!s.calls[k];
      const ids = [...C.abilities, C.finisher].sort((a, b) => (WF.ABILITIES[a].unlock || 1) - (WF.ABILITIES[b].unlock || 1));
      const n = ids.reduce((t, id) => t + WF.Skills.rank(s, id), 0), MX = WF.Skills.MAX;
      const rows = open ? ids.map(id => {
        const A0 = WF.ABILITIES[id], r = WF.Skills.rank(s, id), A = WF.Skills.get(s, id), chk = WF.Char.canLearn(s, id), lvlLock = (A0.unlock || 1) > s.lvl;
        const cost = A.finisher ? `${WF.CONFIG.combat.finisherCost} Momentum` : [A.cost?.sta && A.cost.sta + ' stamina', A.cost?.mp && A.cost.mp + ' mana'].filter(Boolean).join(', ') + (A.cd ? ` · cooldown ${A.cd}` : '');
        const tags = [A.finisher && 'Finisher', A.interrupt && 'Interrupts', A.breaker && 'Breaks guard', A.defend && (A.defend.type === 'block' ? 'Counts as Block' : 'Counts as Dodge')].filter(Boolean).join(' · ');
        const pips = `<span class="pips">${Array.from({ length: MX }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</span>`;
        const now = r > 1 ? `Now +${15 * (r - 1)}% power. ` : '';
        const nx = r < MX ? `<small class="nx">${now}${r ? `Rank ${r + 1}` : 'Learn'}${chk.lvl ? ` at level ${chk.lvl}` : ''}${r ? ': ' + WF.Skills.next(id, r) : ''}</small>` : `<small class="nx mast">Mastered: +60% power${A0.fx.some(f => f.t === 'status') ? ', effects last longer and land more often' : ''}.</small>`;
        const act = r >= MX ? '<b class="ok">★</b>' : chk.ok ? `<button type="button" class="gold" data-learn="${id}">${r ? 'Rank up' : 'Learn'}</button>` : `<small class="why">${chk.lvl ? 'Level ' + chk.lvl : s.sp ? '' : 'No points'}</small>`;
        return `<div class="ab ${r ? 'have' : lvlLock ? 'lock' : ''}${r >= MX ? ' mastered' : ''}"><span class="k">${A0.finisher ? '★' : A0.unlock || 1}</span><div><b>${A0.n} ${pips}</b><small>${A0.d} ${cost}.${tags ? ' ' + tags + '.' : ''}</small>${nx}</div>${act}</div>`;
      }).join('') : `<p class="note">🔒 Finish the calling quest <b>${q ? q.n : ''}</b> to earn your first ${k === 'arcanist' ? 'staff' : k === 'ranger' ? 'bow' : k === 'rogue' ? 'dagger' : 'totem'} and learn these skills.</p>`;
      return `<details class="school" ${k === s.cls ? 'open' : ''}><summary><b style="color:${C.color}">${C.n}</b><small>${k === 'wanderer' ? 'Bare hands' : C.from[0].toUpperCase() + C.from.slice(1)}${k === s.cls ? ' · in your hand' : ''}</small><span class="cnt">${open ? n + '/' + ids.length * MX : '🔒'}</span></summary>${rows}</details>`;
    }).join('');
  }

  /* ---------- pack ---------- */
  function slotBtn(it, label, data) {
    if (!it) return `<button type="button" class="slot" ${data} aria-label="${label}: empty">${WF.ART.icon({ Head: 'helm', Chest: 'chest', Legs: 'legs', Hands: 'glove', Feet: 'boot', Back: 'cloak', 'Main Hand': 'sword', 'Off Hand': 'shield', Amulet: 'amulet', 'Ring 1': 'ring', 'Ring 2': 'ring' }[label] || 'pouch', 24)}<small>${label}</small></button>`;
    return `<button type="button" class="slot has" ${data} style="border-color:${rcol(it.r)};color:${rcol(it.r)}" aria-label="${label}: ${esc(it.n)}">${WF.ART.icon(itemIcon(it), 28)}<small>${label || 'Lv ' + it.ilvl}</small></button>`;
  }
  function pack() {
    const s = S();
    const doll = WF.SLOTS.map(sl => slotBtn(s.eq[sl.id], sl.n, `data-eq="${sl.id}"`)).join('');
    const bag = s.bag.length ? s.bag.map(it => slotBtn(it, '', `data-bag="${it.uid}"`)).join('') : '<p class="note">Your pack is empty. Defeat creatures and explore to find equipment.</p>';
    const cons = Object.keys(WF.CONSUMABLES).filter(k => s.inv[k]).map(k => { const C = WF.CONSUMABLES[k]; return `<div class="row"><span style="color:${C.color}">${WF.ART.icon(C.icon, 22)}</span><div class="grow"><b>${C.n} ×${s.inv[k]}</b><small>${C.d}</small></div>${C.battleOnly ? '' : `<button type="button" data-use="${k}">Use</button>`}</div>`; }).join('') || '<p class="note">No potions.</p>';
    const mats = Object.keys(WF.MATS).filter(k => s.inv[k]).map(k => `<div class="row"><div class="grow"><b>${WF.MATS[k].n} ×${s.inv[k]}</b><small>${WF.MATS[k].d}</small></div></div>`).join('') || '<p class="note">No materials yet.</p>';
    const C = WF.CLASSES[s.cls], src = s.eq.main || (s.eq.off && WF.CALLING[s.eq.off.base] ? s.eq.off : null);
    return ['Pack', `<div class="packhero"><span class="ph">${WF.SPRITES.dollFit(s, 120)}</span><div><b style="color:${C.color}">${C.n}</b><small>${src ? 'Calling from your ' + esc(src.n) : 'No weapon in hand. Equip one to take up a calling.'}</small></div></div>
      <h4>Equipped</h4><div class="doll">${doll}</div>
      <h4>Bag <span class="cap">${s.bag.length}/${WF.CONFIG.loot.bagSize}</span></h4><div class="bag">${bag}</div>
      <h4>Potions</h4>${cons}<h4>Materials</h4>${mats}`];
  }
  function useOutside(k) {
    const s = S(), C = WF.CONSUMABLES[k], st = WF.Char.stats(s); if (!(s.inv[k] > 0) || C.battleOnly) return;
    if (C.use.heal) s.hp = Math.min(st.hp, s.hp + Math.round(st.hp * C.use.heal));
    if (C.use.mana) s.mp = Math.min(st.mp, s.mp + Math.round(st.mp * C.use.mana));
    if (C.use.stamina) s.sta = Math.min(st.sta, s.sta + Math.round(st.sta * C.use.stamina));
    WF.Items.addInv(s, k, -1); toast(`${C.n} used.`);
  }

  /* compare: stat differences if this item were equipped in slot */
  function compare(it, slot) {
    const s = S(), before = WF.Char.stats(s), T = U.clone(s);
    const i = T.bag.findIndex(x => x.uid === it.uid); if (i < 0) return '';
    T.bag[i] = it; const r = WF.Items.equip(T, it.uid, slot); if (!r.ok) return '';
    const callNote = T.cls !== s.cls ? `<p class="note cmp"><b style="color:${WF.CLASSES[T.cls].color}">You become a ${WF.CLASSES[T.cls].n}</b>: ${WF.CLASSES[T.cls].tag}</p>` : '';
    const after = WF.Char.stats(T), keys = ['hp', 'sta', 'mp', 'pPow', 'sPow', 'def', 'mres', 'crit', 'critDmg', 'acc', 'eva', 'str', 'dex', 'int', 'vit'];
    const d = keys.map(k => [k, after[k] - before[k]]).filter(x => x[1]);
    if (!d.length) return callNote + '<p class="note cmp">No change to your statistics.</p>';
    return callNote + `<p class="note cmp">If equipped${s.eq[slot] ? ` instead of ${esc(s.eq[slot].n)}` : ''}: ${d.map(([k, v]) => `<span class="${v > 0 ? 'up' : 'down'}">${v > 0 ? '+' : ''}${v}${WF.STATS.find(x => x.id === k)?.pct ? '%' : ''} ${statName(k)}</span>`).join(', ')}</p>`;
  }
  function itemHtml(it, extra = '') {
    const P = it.passive && WF.PASSIVES[it.passive];
    return `<p class="it-h r-${it.r}">${esc(it.n)}</p><small>${WF.RARITY[it.r].n} ${typeName(it)} · item level ${it.ilvl}</small>
      <ul class="it-lines">${WF.Items.lines(it).map(([k, v, a]) => `<li class="${a ? 'aff' : ''}"><span>${k}</span><b>${v}</b></li>`).join('')}</ul>
      ${WF.Items.weaponTraits(it).map(t => `<p class="trait">${t}</p>`).join('')}
      ${P ? `<div class="passive"><b class="r-epic">${P.n}</b><br>${P.d}</div>` : ''}${extra}`;
  }
  function callToast(was) { const s = S(); if (s.cls !== was) toast(s.cls === 'wanderer' ? 'Empty-handed: you are a Wanderer again.' : `You take up the calling of the ${WF.CLASSES[s.cls].n}. Its skills are yours to use and learn.`); }
  function itemDlg(uid, eqSlot) {
    const s = S(), it = eqSlot ? s.eq[eqSlot] : s.bag.find(x => x.uid === uid); if (!it) return;
    const ic = `<span style="color:${rcol(it.r)}">${WF.ART.icon(itemIcon(it), 36)}</span>`;
    if (eqSlot) return dlg('Equipped', itemHtml(it), [{ t: 'Unequip', f: () => { const was = s.cls, r = WF.Items.unequip(s, eqSlot); if (!r.ok) toast(r.why || 'Cannot unequip.'); else callToast(was); closeDlg(); WF.UI.refresh(); } }, { t: 'Close' }], ic);
    const chk = WF.Items.canEquip(s, it), slots = WF.Items.slotsFor(s, it);
    const cmp = chk.ok ? slots.map(sl => compare(it, sl)).join('') : `<p class="note" style="color:#a8321f">${chk.why}</p>`;
    const btns = chk.ok ? slots.map(sl => ({ t: slots.length > 1 ? 'Equip: ' + WF.SLOTS.find(x => x.id === sl).n : 'Equip', c: 'gold', f: () => { const was = s.cls, r = WF.Items.equip(s, it.uid, sl); if (!r.ok) toast(r.why); else callToast(was); closeDlg(); WF.UI.refresh(); } })) : [];
    btns.push({ t: 'Discard', f: () => dlg('Discard item?', `<p>${esc(it.n)} will be gone for good.</p>`, [{ t: 'Discard', c: 'red', f: () => { s.bag = s.bag.filter(x => x.uid !== it.uid); closeDlg(); WF.UI.refresh(); } }, { t: 'Keep it' }]) });
    btns.push({ t: 'Close' });
    dlg('Item', itemHtml(it, cmp), btns, ic);
  }

  /* ---------- craft / quests / menu ---------- */
  function craft() {
    const s = S();
    return ['Craft', `<p class="note">Brew potions from herbs and monster parts. Smithing and more professions arrive in a later update.</p>` + WF.RECIPES.map((r, i) => {
      const C = WF.CONSUMABLES[r.out], ok = Object.entries(r.need).every(([k, n]) => (s.inv[k] || 0) >= n);
      return `<div class="row"><span style="color:${C.color}">${WF.ART.icon(C.icon, 22)}</span><div class="grow"><b>${C.n}</b><small>${C.d}</small><small>${Object.entries(r.need).map(([k, n]) => `<span style="${(s.inv[k] || 0) >= n ? 'color:#2f8a46;font-weight:700' : ''}">${WF.MATS[k].n} ${s.inv[k] || 0}/${n}</span>`).join(' · ')}</small></div><button type="button" class="gold" data-craft="${i}" ${ok ? '' : 'disabled'}>Brew</button></div>`;
    }).join('')];
  }
  function doCraft(i) {
    const s = S(), r = WF.RECIPES[i]; if (!Object.entries(r.need).every(([k, n]) => (s.inv[k] || 0) >= n)) return;
    for (const [k, n] of Object.entries(r.need)) WF.Items.addInv(s, k, -n);
    WF.Items.addInv(s, r.out, 1); WF.UI.qAdd('craft', 1); toast(`Brewed: ${WF.CONSUMABLES[r.out].n}.`); WF.UI.xp(5 + 2 * s.lvl, 'craft');
  }
  function quests() {
    const s = S(); WF.UI.ensureQ();
    const story = WF.STORY.map(q => {
      const p = Math.min(q.goal, s.story.p[q.id] || 0), done = s.story.done[q.id], ready = p >= q.goal, early = s.lvl < q.minL, R = WF.NAMED.find(n => n.id === q.reward), C = WF.CLASSES[q.calling];
      const btn = done ? '<b style="color:#2f8a46">Done</b>' : `<button class="gold" type="button" data-story="${q.id}" ${ready ? '' : 'disabled'}>Claim</button>`;
      return `<div class="row story ${done ? 'done' : ''}"><div class="grow"><b>${q.n}</b><small><i>${q.giver}</i> · unlocks the <b style="color:${C.color}">${C.n}</b></small>${done ? '' : `<small>${q.d}</small>`}${early ? `<small style="color:#a8321f">Opens at level ${q.minL}.</small>` : done ? '' : `<div class="bar xp" style="margin:6px 0 2px"><i style="width:${100 * p / q.goal}%"></i></div><small>${p} of ${q.goal} · Reward: ${R.n}</small>`}</div>${early ? '' : btn}</div>`;
    }).join('');
    const b = s.bounty, bty = b ? `<div class="row">${WF.SPRITES.monster(b.key, 44)}<div class="grow"><b>Bounty: ${b.goal} × ${WF.MONSTERS[b.key].n}</b><div class="bar xp" style="margin:6px 0 2px"><i style="width:${100 * Math.min(b.p, b.goal) / b.goal}%"></i></div><small>${Math.min(b.p, b.goal)} of ${b.goal} · Reward: ${b.gold} gold, ${b.xp} XP${b.item ? ', equipment' : ''}</small></div><button class="gold" type="button" data-bclaim="1" ${b.done ? '' : 'disabled'}>Claim</button></div>` : '<p class="note">No bounty. Take one from the board at a village inn.</p>';
    return ['Quests', `<h4>Bounty</h4>${bty}<h4>Callings</h4><p class="note">Earn the weapons of other callings. After a calling quest its weapons can also drop as loot.</p>${story}<h4>Daily</h4>` + '<p class="note">New tasks every day. Rewards grow with your level.</p>' + WF.UI.QDEF.map(q => {
      const p = Math.min(q.goal, s.q.p[q.id] || 0), done = p >= q.goal, pt = q.id === 'walk' ? `${U.fmtM(p)} of ${U.fmtM(q.goal)}` : `${Math.floor(p)} of ${q.goal}`;
      return `<div class="row"><div class="grow"><b>${q.n}</b><div class="bar xp" style="margin:6px 0 2px"><i style="width:${100 * p / q.goal}%"></i></div><small>${pt} · Reward: ${q.rt(s.lvl)}</small></div>${s.q.c[q.id] ? '<b style="color:#2f8a46">Claimed</b>' : `<button class="gold" type="button" data-claim="${q.id}" ${done ? '' : 'disabled'}>Claim</button>`}</div>`;
    }).join('')];
  }
  function menu() {
    const demo = WF.World.isDemo(), R = WF.CONFIG.world;
    return ['Menu', `<h4>Location</h4><p class="note">${demo ? 'Demo mode: tap the map to walk.' : 'Using your real GPS location.'}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="${demo ? '' : 'gold'}" data-mode="gps">GPS</button><button type="button" class="${demo ? 'gold' : ''}" data-mode="demo">Demo</button></div>
      <h4>Fog of war</h4><p class="note">${S().fogOff ? 'Off: the whole map is visible.' : `On: the realm stays hidden until you walk it. ${WF.Fog.count()} areas charted.`}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="${S().fogOff ? '' : 'gold'}" data-fog="on">On</button><button type="button" class="${S().fogOff ? 'gold' : ''}" data-fog="off">Off</button></div>
      <h4>Practice foe</h4><p class="note">${S().practice === false ? 'Off: only the normal creatures of the realm.' : 'On: there is always one creature within fighting range, handy for testing.'}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="${S().practice === false ? '' : 'gold'}" data-practice="on">On</button><button type="button" class="${S().practice === false ? 'gold' : ''}" data-practice="off">Off</button></div>
      <h4>Map style</h4><p class="note">${WF.Carto.style() === 'tiles' ? 'Plain map without names, for areas the cartographer cannot draw well.' : 'Hand-drawn map of the realm, inked from real paths, rivers and woods.'}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="${WF.Carto.style() === 'tiles' ? '' : 'gold'}" data-mapstyle="drawn">Drawn</button><button type="button" class="${WF.Carto.style() === 'tiles' ? 'gold' : ''}" data-mapstyle="tiles">Plain</button></div>
      <h4>How combat works</h4>
      <p class="note">Every round your foe shows its <b>intent</b>. Pick a stance, then one action. Quick Attacks strike before you; everything else after you.</p>
      <div class="stats" style="grid-template-columns:1fr">${['heavy', 'quick', 'guard', 'cast', 'heal', 'prepare'].map(k => `<div><span>${WF.INTENTS[k].n}</span><small style="text-align:right">${WF.INTENTS[k].hint}</small></div>`).join('')}</div>
      <p class="note">Good answers build <b>Momentum</b> (up to 5): blocking or dodging, interrupting, hitting weaknesses and breaking guards. Spend 3 on your class finisher. The <b>Defensive</b> stance earns extra Momentum from blocks and dodges.</p>
      <h4>Exploring</h4><p class="note">Creatures change every ${R.spawnWindowMin} minutes. Fight within ${R.fightRange} m. Real places become shrines, forests, lakes, traders and ruins. Discovering a place and walking new ground both give XP. Elite foes appear from level ${R.eliteMinLevel}. At night the undead walk.</p>
      <p class="note">Don’t play while crossing the street or cycling. You can always stop walking during a fight.</p>
      <h4>Game</h4><p class="note"><small>${WF.Save.ok ? 'Progress saves automatically, with a backup copy.' : 'This browser blocks saving; progress will be lost when you close the page.'}</small></p>
      <button type="button" class="red" data-reset="1">Start a new game</button>
      <p class="note"><small>Map data: © OpenStreetMap contributors · Overpass API · Plain map: CARTO.</small></p>`];
  }

  /* ---------- trader ---------- */
  function wares(place, rare) {
    const s = S(), r = U.rng(place.id + U.today()), old = U._rng; U._rng = r;
    try {
      const out = []; for (let i = 0; i < 4; i++) { const rar = rare ? (s.lvl >= 11 && r() < .08 ? 'epic' : r() < .4 ? 'rare' : 'uncommon') : s.lvl >= 6 && r() < .35 ? 'uncommon' : s.lvl >= 11 && r() < .12 ? 'rare' : 'common'; const it = WF.Loot.item(s, s.lvl, 'normal', rar); it.uid = place.id + '_' + U.today() + '_' + i; out.push(it); }
      return out;
    } finally { U._rng = old; }
  }
  function trader(place, opt = {}) {
    const s = S(); s.bought = s.bought || {}; const day = U.today();
    for (const k in s.bought) if (!k.includes(day)) delete s.bought[k];
    const stock = wares(place, opt.rare).filter(it => !s.bought[it.uid]);
    const price = it => WF.Items.value(it) * 3;
    const supplies = WF.SHOP_STOCK.map(k => { const C = WF.CONSUMABLES[k], p = C.value + s.lvl; return `<div class="row"><span style="color:${C.color}">${WF.ART.icon(C.icon, 22)}</span><div class="grow"><b>${C.n}</b><small>${C.d}</small></div><button type="button" class="gold" data-buyc="${k}" ${s.gold < p ? 'disabled' : ''}>${p} g</button></div>`; }).join('');
    const gear = stock.map(it => `<div class="row"><span style="color:${rcol(it.r)}">${WF.ART.icon(itemIcon(it), 22)}</span><div class="grow"><b class="r-${it.r}">${esc(it.n)}</b><small>${typeName(it)} · Lv ${it.ilvl}${WF.Items.canEquip(s, it).ok ? '' : ' · not for your class'}</small></div><button type="button" data-look="${it.uid}">View</button><button type="button" class="gold" data-buyg="${it.uid}" ${s.gold < price(it) || s.bag.length >= WF.CONFIG.loot.bagSize ? 'disabled' : ''}>${price(it)} g</button></div>`).join('') || '<p class="note">Sold out for today.</p>';
    const sellG = s.bag.map(it => `<div class="row"><div class="grow"><b class="r-${it.r}">${esc(it.n)}</b><small>Lv ${it.ilvl}</small></div><button type="button" data-sellg="${it.uid}">+${WF.Items.value(it)} g</button></div>`).join('') || '<p class="note">No spare equipment.</p>';
    const sellM = Object.keys(WF.MATS).filter(k => s.inv[k]).map(k => `<div class="row"><div class="grow"><b>${WF.MATS[k].n} ×${s.inv[k]}</b></div><button type="button" data-sellm="${k}">+${WF.MATS[k].value} g</button></div>`).join('') || '<p class="note">No materials.</p>';
    dlg(opt.title || 'Dwarven Trader', `<p><b>${s.gold} gold.</b> ${opt.rare ? 'Rare goods from distant lands, today only.' : 'Rest here costs nothing: your health is restored.'}</p><h4>Supplies</h4>${supplies}<h4>Wares of the day</h4>${gear}<h4>Sell equipment</h4>${sellG}<h4>Sell materials</h4>${sellM}`, [{ t: 'Leave' }], WF.SPRITES.place(opt.art || 'trader', 64));
    $('#dbody').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.buyc) { const p = WF.CONSUMABLES[d.buyc].value + s.lvl; if (s.gold >= p) { s.gold -= p; WF.Items.addInv(s, d.buyc, 1); } }
      if (d.buyg) { const it = stock.find(x => x.uid === d.buyg); if (it && s.gold >= price(it) && s.bag.length < WF.CONFIG.loot.bagSize) { s.gold -= price(it); s.bought[it.uid] = 1; const c = U.clone(it); c.uid = U.uid(); s.bag.push(c); toast(`Bought ${it.n}.`); } }
      if (d.look) { const it = stock.find(x => x.uid === d.look); return dlg('Wares', itemHtml(it), [{ t: 'Back', f: () => trader(place, opt) }], `<span style="color:${rcol(it.r)}">${WF.ART.icon(itemIcon(it), 36)}</span>`); }
      if (d.sellg) { const i = s.bag.findIndex(x => x.uid === d.sellg); if (i >= 0) { s.gold += WF.Items.value(s.bag[i]); s.bag.splice(i, 1); } }
      if (d.sellm) { if (s.inv[d.sellm]) { WF.Items.addInv(s, d.sellm, -1); s.gold += WF.MATS[d.sellm].value; } }
      WF.UI.hud(); WF.UI.save(); trader(place, opt);
    };
  }

  /* ---------- sheet routing ---------- */
  function render(t) {
    const [title, html] = { hero, pack, craft, quests, menu }[t]();
    $('#sTitle').textContent = title; $('#sbody').innerHTML = html;
  }
  $('#sbody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, s = S();
    if (d.attr) WF.Char.spend(s, d.attr);
    else if (d.bclaim) { const r = WF.Places.claim(s); if (r.ok) { toast(`Bounty paid: ${r.b.gold} gold${r.it ? ' and ' + r.it.n : ''}.`); WF.UI.xp(r.b.xp, 'quest'); } }
    else if (d.learn) { const r = WF.Char.learn(s, d.learn), n = WF.ABILITIES[d.learn].n; toast(!r.ok ? r.why : r.rank === 1 ? `Learned: ${n}.` : r.rank === WF.Skills.MAX ? `${n} mastered!` : `${n} is now rank ${r.rank}.`); }
    else if (d.retrain) return dlg('Retrain?', `<p>All attribute and skill points come back for you to spend again. Costs ${WF.Char.retrainCost(s)} gold.</p>`, [{ t: 'Retrain', c: 'gold', f: () => { const r = WF.Char.retrain(s); toast(r.ok ? 'Points returned. Spend them on the Hero screen.' : r.why); closeDlg(); WF.UI.refresh(); } }, { t: 'Cancel' }]);
    else if (d.story) { const r = WF.Char.claimStory(s, d.story); if (r.ok) { dlg(r.q.n, `<p>${r.q.giver} hands you <b class="r-${r.it.r}">${esc(r.it.n)}</b>.</p><p>You can now learn the skills of the <b>${WF.CLASSES[r.q.calling].n}</b>, and their weapons can drop as loot. Equip it from your pack to use them.</p>`, [{ t: 'Equip now', c: 'gold', f: () => { const was = s.cls; WF.Items.equip(s, r.it.uid); callToast(was); closeDlg(); WF.UI.refresh(); } }, { t: 'Later' }], `<span style="color:${rcol(r.it.r)}">${WF.ART.icon(itemIcon(r.it), 36)}</span>`); WF.UI.xp(40 + 15 * s.lvl, 'quest'); } else if (r.why) toast(r.why); }
    else if (d.eq) { if (s.eq[d.eq]) return itemDlg(null, d.eq); return; }
    else if (d.bag) return itemDlg(d.bag);
    else if (d.use) useOutside(d.use);
    else if (d.craft) doCraft(+d.craft);
    else if (d.claim) WF.UI.claim(d.claim);
    else if (d.mode) { d.mode === 'demo' ? WF.World.startDemo() : WF.World.startGps(); }
    else if (d.mapstyle) WF.World.setMapStyle(d.mapstyle);
    else if (d.practice) WF.World.setPractice(d.practice === 'on');
    else if (d.fog) WF.World.setFog(d.fog === 'on');
    else if (d.reset) return dlg('Start a new game?', '<p>Your hero, items and all progress will be lost.</p>', [{ t: 'Yes, start over', c: 'red', f: () => { WF.Save.wipe(); location.reload(); } }, { t: 'Cancel' }]);
    WF.UI.refresh();
  });

  return { creation, render, itemDlg, itemHtml, trader, typeName };
})();
