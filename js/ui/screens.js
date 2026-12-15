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
    const AIC = { str: 'M5 19l9-9M14 4h6v6l-9 9-4 0 0-4zM4 20l3-3', dex: 'M4 20L20 4M14 4h6v6M5 13q4-8 13-9M11 19q8-1 9-9', int: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', vit: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z' };
    const attrs = WF.ATTRS.map(x => `<div title="${x.d}" class="at-${x.id}">${AIC[x.id] ? `<svg class="aic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${AIC[x.id]}"/></svg>` : ''}<small>${x.n}</small><b>${a[x.id]}</b>${s.free ? `<button type="button" class="gold" data-attr="${x.id}" aria-label="Add a point to ${x.n}">+</button>` : ''}</div>`).join('');
    const stats = WF.STATS.filter(x => !['str', 'dex', 'int', 'vit'].includes(x.id)).map(x => `<div title="${x.d}"><span>${x.n}</span><b>${fmtStat(x.id, st[x.id])}</b></div>`).join('');
    const tree = skillTree(s);
    const book = Object.entries(WF.MONSTERS).map(([k, M]) => { const n = s.kills[k] || 0; return `<div class="${n ? '' : 'unk'}" data-beast="${k}" role="button" tabindex="0">${WF.SPRITES.monster(k, 64)}<b>${n ? M.n : '???'}</b><small>${n ? n + ' defeated' : (M.tiers || ['normal'])[0] === 'normal' ? 'Unknown' : 'Rare foe'}</small></div>`; }).join('');
    return [esc(s.name), `
      <div class="heroc"><div class="xpr" style="--p:${s.lvl >= WF.CONFIG.maxLevel ? 100 : Math.min(100, 100 * s.xp / WF.Char.need(s.lvl)).toFixed(1)}%"><div class="em">${WF.SPRITES.dollBust(s, 64)}</div></div><div><b style="font-family:var(--serif);color:var(--gold2)">${c.n} · level ${s.lvl}</b><small>${need}</small><small>${c.tag}</small></div></div>
      <h4>${hi('crown')}Attributes${s.free ? ` · <span style="color:#a8321f">${s.free} point${s.free > 1 ? 's' : ''} to spend</span>` : ''}</h4>
      <p class="note">${WF.CONFIG.attrPointsPerLevel} points per level. Where you put them shapes your class: Strength for blades and hammers, Dexterity for bows and daggers, Intelligence for spells, Vitality for health.</p><div class="attrs">${attrs}</div>
      <h4>${hi('stats')}Statistics</h4><div class="stats">${stats}</div>
      <p class="note"><small>Walked ${U.fmtM(s.walked)} · ${s.fogN || 0} areas charted · ${Object.keys(s.seen).length} places discovered · Strong: ${c.strong}. Weak: ${c.weak}.</small></p>
      <h4>${hi('globe')}Biomes · ${Object.keys(s.biomesSeen || {}).length}/${WF.BIOME_ORDER.length}</h4><p class="note">${WF.BIOME_ORDER.map(b => `<span class="chip" style="${s.biomesSeen && s.biomesSeen[b] ? `background:${WF.BIOMES[b].color};color:#fff` : 'opacity:.5'}">${s.biomesSeen && s.biomesSeen[b] ? WF.BIOMES[b].short : '???'}</span>`).join(' ')}</p>
      <h4 id="skillsH">${hi('book')}Skills${s.sp ? ` · <span style="color:#a8321f">${s.sp} skill point${s.sp > 1 ? 's' : ''} to spend</span>` : ''}</h4>
      <p class="note">You earn 1 skill point per level. Spend it to learn a skill or to raise one you know, up to rank ${WF.Skills.MAX} (mastery). Ranks open fast, so you can master a favourite early. Stronger skills open at higher levels. You can only use the skills of the weapon in your hand.</p>${tree}
      <h4 id="deedsH">${hi('flag')}Deeds · ${Object.keys(s.deeds || {}).length}/${WF.Deeds.list.length}</h4>${deeds(s)}
      <h4>${hi('anvil')}Retrain</h4><p class="note">Get back every attribute and skill point to spend again.</p><button type="button" data-retrain="1" ${s.gold >= WF.Char.retrainCost(s) ? '' : 'disabled'}>Retrain for ${WF.Char.retrainCost(s)} gold</button>
      <h4>${hi('paw')}Bestiary · ${Object.keys(s.kills).length}/${Object.keys(WF.MONSTERS).length}</h4><div class="book">${book}</div>`];
  }

  /* ---------- bestiary page: what you know about a creature ---------- */
  function beast(k) {
    const s = S(), M = WF.MONSTERS[k], n = s.kills[k] || 0, F = WF.FAMILIES[M.fam], tier = (M.tiers || ['normal'])[0];
    const lands = WF.BIOME_ORDER.filter(b => WF.BIOMES[b].spawns[k] || WF.BIOMES[b].boss === k).map(b => WF.BIOMES[b].short);
    const vars = WF.BIOME_ORDER.filter(b => WF.SPRITES.variant(k, b));
    const list = a => a && a.length ? a.join(', ') : 'none';
    const weak = [...new Set([...(M.weak || []), ...(F.weak || [])])], res = [...new Set([...(M.resist || []), ...(F.resist || [])])], imm = [...new Set([...(M.immune || []), ...(F.immune || [])])];
    const moves = M.moves.filter(m => m.w > 0 || n >= 3).map(m => `<li><b>${m.n}</b> <small>· ${WF.INTENTS[m.intent].n}${m.src === 'spell' ? ' · spell' : ''}${m.el ? ' · ' + m.el : ''}</small></li>`).join('');
    const home = WF.BIOME_ORDER.find(b => WF.BIOMES[b].spawns[k] || WF.BIOMES[b].boss === k);
    const html = `${n ? '' : `<div class="beast-hero">${WF.SPRITES.monster(k, 170)}</div>`}
      <p class="note">${esc(M.d)}</p>
      <div class="row"><div class="grow"><b>${F.n}${tier !== 'normal' ? ' · ' + WF.CONFIG.tiers[tier].label : ''}</b><small>${lands.length ? 'Lives in: ' + lands.join(', ') : 'Wanders where it will'}${M.night ? ' · comes out at night' : ''}</small></div><b>${n}×</b></div>` +
      (n ? `<h4>${hi('target')}Weaknesses</h4><p class="note"><span style="color:#2f8a46">Weak to: ${list(weak)}</span><br>Resists: ${list(res)}<br>Immune to: ${list(imm)}</p><h4>${hi('swords')}Moves${n < 3 ? ' (defeat 3 to learn its rarer tricks)' : ''}</h4><ul class="moves">${moves}</ul>` : '<p class="note">Defeat one to learn its weaknesses and moves.</p>') +
      (vars.length ? `<h4>${hi('globe')}Seen in other lands</h4><div class="vars">${vars.map(b => `<div>${WF.SPRITES.monster(k, 72, '', b)}<small>${WF.BIOMES[b].short}</small></div>`).join('')}</div>` : '');
    dlg(n ? M.n : '???', html, [{ t: 'Close' }], n ? WF.SPRITES.monster(k, 72, '', home) : '', home);
  }

  /* ---------- deeds: claimable first, then the next goal of each line, then the done ones ---------- */
  function deeds(s) {
    const D = WF.Deeds, done = s.deeds || {}, seen = new Set(), open = [];
    for (const d of D.list) { const line = d.id.replace(/\d+$/, ''); if (done[d.id] || seen.has(line)) continue; seen.add(line); open.push(d); }
    open.sort((a, b) => (D.progress(s, b) >= b.goal) - (D.progress(s, a) >= a.goal) || D.progress(s, b) / b.goal - D.progress(s, a) / a.goal);
    const row = d => { const p = D.progress(s, d), ok = p >= d.goal; const DI = { Battle: 'swords', Travel: 'boot', Growth: 'crown', Fortune: 'coin' }; return `<div class="row deed ${ok ? 'ready' : ''}"><span class="medal cat-${d.cat}">${hi(DI[d.cat] || 'flag')}</span><div class="grow"><b>${d.n}</b> <small style="display:inline">· ${d.cat}</small><small>${d.d}</small><div class="bar xp" style="margin:5px 0 2px"><i style="width:${100 * p / d.goal}%"></i></div><small>${d.goal >= 1000 && /walk/.test(d.id) ? U.fmtM(p) + ' of ' + U.fmtM(d.goal) : p + ' of ' + d.goal} · ${D.rwText(d.rw)}</small></div>${ok ? `<button type="button" class="gold" data-deed="${d.id}">Claim</button>` : ''}</div>`; };
    const n = Object.keys(done).length;
    return open.map(row).join('') + (n ? `<p class="note"><small>Earned: ${D.list.filter(d => done[d.id]).map(d => d.n).join(', ')}.</small></p>` : '');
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
        return `<div class="ab ${r ? 'have' : lvlLock ? 'lock' : ''}${r >= MX ? ' mastered' : ''}" data-ab="${id}"><span class="k el-${A0.el || 'none'}">${WF.BattleUI.skillIcon(id)}<em>${A0.finisher ? '★' : A0.unlock || 1}</em></span><div><b>${A0.n} ${pips}</b><small>${A0.d} ${cost}.${tags ? ' ' + tags + '.' : ''}</small>${nx}</div>${act}</div>`;
      }).join('') : `<p class="note">🔒 Finish the calling quest <b>${q ? q.n : ''}</b> to earn your first ${k === 'arcanist' ? 'staff' : k === 'ranger' ? 'bow' : k === 'rogue' ? 'dagger' : 'totem'} and learn these skills.</p>`;
      return `<details class="school" ${k === s.cls ? 'open' : ''}><summary><b style="color:${C.color}">${C.n}</b><small>${k === 'wanderer' ? 'Bare hands' : C.from[0].toUpperCase() + C.from.slice(1)}${k === s.cls ? ' · in your hand' : ''}</small><span class="cnt">${open ? n + '/' + ids.length * MX : '🔒'}</span></summary>${rows}</details>`;
    }).join('');
  }

  /* ---------- pack ---------- */
  /* is this pack item an upgrade over what you wear in that slot? Weapons only for your current calling. */
  const power = it => WF.ilvlMult(it.ilvl) * WF.RARITY[it.r].mult + .06 * it.aff.length + (it.passive ? .3 : 0);
  function better(s, it) {
    if (WF.Items.info(it.base).kind === 'weapon' && WF.CALLING[it.base] !== s.cls && s.cls !== 'wanderer') return false;
    if (!WF.Items.canEquip(s, it).ok) return false;
    const slots = WF.Items.slotsFor(s, it), cur = slots.map(sl => s.eq[sl]);
    if (cur.some(x => !x)) return it.slot !== 'off' || !s.eq.main || WF.WEAPONS[s.eq.main.base]?.hands !== 2;
    return cur.some(x => power(it) > power(x) * 1.04 && (it.wt || null) === (x.wt || null));
  }
  function slotBtn(it, label, data) {
    if (!it) return `<button type="button" class="slot" ${data} aria-label="${label}: empty">${WF.ART.icon({ Head: 'helm', Chest: 'chest', Legs: 'legs', Hands: 'glove', Feet: 'boot', Back: 'cloak', 'Main Hand': 'sword', 'Off Hand': 'shield', Amulet: 'amulet', 'Ring 1': 'ring', 'Ring 2': 'ring' }[label] || 'pouch', 24)}<small>${label}</small></button>`;
    return `<button type="button" class="slot has" ${data} style="border-color:${rcol(it.r)};color:${rcol(it.r)}" aria-label="${label}: ${esc(it.n)}">${WF.ART.gear(it, 38)}<small>${label || 'Lv ' + it.ilvl}</small></button>`;
  }
  function pack() {
    const s = S();
    const doll = WF.SLOTS.map(sl => slotBtn(s.eq[sl.id], sl.n, `data-eq="${sl.id}"`)).join('');
    const bag = s.bag.length ? s.bag.map(it => slotBtn(it, '', `data-bag="${it.uid}"`).replace('<small>', better(s, it) ? '<span class="upg" title="Better than what you wear">▲</span><small>' : '<small>')).join('') : '<p class="note">Your pack is empty. Defeat creatures and explore to find equipment.</p>';
    const cons = Object.keys(WF.CONSUMABLES).filter(k => s.inv[k]).map(k => { const C = WF.CONSUMABLES[k]; return `<div class="row brew"><span class="btlw" style="--c:${C.color}">${WF.ART.bottle(k, 40)}</span><div class="grow"><b>${C.n} ×${s.inv[k]}</b><small>${C.d}</small></div>${C.battleOnly ? '' : `<button type="button" data-use="${k}">Use</button>`}</div>`; }).join('') || '<p class="note">No potions.</p>';
    const mats = Object.keys(WF.MATS).filter(k => s.inv[k]).map(k => `<div class="row"><div class="grow"><b>${WF.MATS[k].n} ×${s.inv[k]}</b><small>${WF.MATS[k].d}</small></div></div>`).join('') || '<p class="note">No materials yet.</p>';
    const C = WF.CLASSES[s.cls], src = s.eq.main || (s.eq.off && WF.CALLING[s.eq.off.base] ? s.eq.off : null);
    return ['Pack', `<div class="packhero"><i class="mote2" style="left:20%;top:70%"></i><i class="mote2" style="left:34%;top:60%;animation-delay:-2s"></i><i class="mote2" style="left:12%;top:50%;animation-delay:-3.6s"></i><span class="ph">${WF.SPRITES.dollFit(s, 120)}</span><div><b style="color:${C.color}">${C.n}</b><small>${src ? 'Calling from your ' + esc(src.n) : 'No weapon in hand. Equip one to take up a calling.'}</small></div></div>
      <h4>${hi('shield')}Equipped</h4><div class="doll">${doll}</div>
      <h4>${hi('bag')}Bag <span class="cap">${s.bag.length}/${WF.CONFIG.loot.bagSize}</span></h4><div class="bag">${bag}</div>
      <h4>${hi('flask')}Potions</h4>${cons}<h4>${hi('gem')}Materials</h4>${mats}`];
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
    const ic = `<span style="color:${rcol(it.r)}">${WF.ART.gear(it, 46)}</span>`;
    if (eqSlot) return dlg('Equipped', itemHtml(it), [{ t: 'Unequip', f: () => { const was = s.cls, r = WF.Items.unequip(s, eqSlot); if (!r.ok) toast(r.why || 'Cannot unequip.'); else callToast(was); closeDlg(); WF.UI.refresh(); } }, { t: 'Close' }], ic);
    const chk = WF.Items.canEquip(s, it), slots = WF.Items.slotsFor(s, it);
    const cmp = chk.ok ? slots.map(sl => compare(it, sl)).join('') : `<p class="note" style="color:#a8321f">${chk.why}</p>`;
    const btns = chk.ok ? slots.map(sl => ({ t: slots.length > 1 ? 'Equip: ' + WF.SLOTS.find(x => x.id === sl).n : 'Equip', c: 'gold', f: () => { const was = s.cls, r = WF.Items.equip(s, it.uid, sl); if (!r.ok) toast(r.why); else callToast(was); closeDlg(); WF.UI.refresh(); if (r.ok) { const ph = document.querySelector('.packhero'); if (ph) { ph.classList.add('equipped'); WF.Sfx.play('equip'); } } } })) : [];
    btns.push({ t: 'Discard', f: () => dlg('Discard item?', `<p>${esc(it.n)} will be gone for good.</p>`, [{ t: 'Discard', c: 'red', f: () => { s.bag = s.bag.filter(x => x.uid !== it.uid); closeDlg(); WF.UI.refresh(); } }, { t: 'Keep it' }]) });
    btns.push({ t: 'Close' });
    dlg('Item', itemHtml(it, cmp), btns, ic);
  }

  /* ---------- craft / quests / menu ---------- */
  function craft() {
    const s = S();
    return ['Craft', `<p class="note">Brew potions from herbs and monster parts. To upgrade, reforge or salvage equipment, visit the smithy at a village inn or a trader.</p>` + WF.RECIPES.map((r, i) => {
      const C = WF.CONSUMABLES[r.out], ok = Object.entries(r.need).every(([k, n]) => (s.inv[k] || 0) >= n);
      return `<div class="row brew"><span class="btlw" style="--c:${C.color}">${WF.ART.bottle(r.out, 40)}</span><div class="grow"><b>${C.n}</b><small>${C.d}</small><small>${Object.entries(r.need).map(([k, n]) => `<span style="${(s.inv[k] || 0) >= n ? 'color:#2f8a46;font-weight:700' : ''}">${WF.MATS[k].n} ${s.inv[k] || 0}/${n}</span>`).join(' · ')}</small></div><button type="button" class="gold" data-craft="${i}" ${ok ? '' : 'disabled'}>Brew</button></div>`;
    }).join('')];
  }
  function doCraft(i) {
    const s = S(), r = WF.RECIPES[i]; if (!Object.entries(r.need).every(([k, n]) => (s.inv[k] || 0) >= n)) return;
    for (const [k, n] of Object.entries(r.need)) WF.Items.addInv(s, k, -n);
    WF.Items.addInv(s, r.out, 1); WF.UI.qAdd('craft', 1); toast(`Brewed: ${WF.CONSUMABLES[r.out].n}.`); if (WF.FX.pop) WF.FX.pop(WF.ART.bottle(r.out, 84), WF.CONSUMABLES[r.out].color); WF.UI.xp(5 + 2 * s.lvl, 'craft');
  }
  /* engraved heading icons */
  const HI = {
    crown: 'M4 17h16l1-10-5 4-4-7-4 7-5-4z M4 20h16', target: 'M12 3v4M12 17v4M3 12h4M17 12h4 M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0',
    flag: 'M5 21V4M5 4h11l-2 4 2 4H5', sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    pin: 'M12 21s-7-7-7-12a7 7 0 0 1 14 0c0 5-7 12-7 12zM12 9m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0', cloud: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z',
    swords: 'M4 4l10 10M14 14l2 4 2-2-4-2M20 4L10 14M10 14l-2 4-2-2 4-2', map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7', boot: 'M7 3h6v9l6 3v4H5V3z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
    coin: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M15 9h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9M12 7v2M12 17v2',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', bag: 'M6 8h12l1 13H5zM9 8V6a3 3 0 0 1 6 0v2', flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7 15h10',
    stats: 'M4 20V10M10 20V4M16 20v-7M22 20H2', anvil: 'M3 9h14l-2 4H9l-1 3h6v4H6v-4h2l1-3H6z', paw: 'M12 14c-3 0-6 3-6 5s2 2 6 2 6 0 6-2-3-5-6-5zM6 10a2 2 0 1 0 0 .1M18 10a2 2 0 1 0 0 .1M9 6a2 2 0 1 0 0 .1M15 6a2 2 0 1 0 0 .1',
    gem: 'M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 6 3-6M12 9v12', globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', save: 'M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7'
  };
  const hi = k => `<svg class="hi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${HI[k]}"/></svg>`;
  const chk = ok => ok ? '<svg class="ck on" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M6 10.5l3 3 5-6"/></svg>' : '<svg class="ck" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/></svg>';
  const QI = { kill: 'swords', walk: 'boot', visit: 'pin', craft: 'flask' };
  function quests() {
    const s = S(); WF.UI.ensureQ();
    const story = WF.STORY.map(q => {
      const p = Math.min(q.goal, s.story.p[q.id] || 0), done = s.story.done[q.id], ready = p >= q.goal, early = s.lvl < q.minL, R = WF.NAMED.find(n => n.id === q.reward), C = WF.CLASSES[q.calling];
      const btn = done ? '<b style="color:#2f8a46">Done</b>' : `<button class="gold" type="button" data-story="${q.id}" ${ready ? '' : 'disabled'}>Claim</button>`;
      return `<div class="row story ${done ? 'done' : ''}"><div class="grow"><b>${q.n}</b><small><i>${q.giver}</i> · unlocks the <b style="color:${C.color}">${C.n}</b></small>${done ? '' : `<small>${q.d}</small>`}${early ? `<small style="color:#a8321f">Opens at level ${q.minL}.</small>` : done ? '' : `<div class="bar xp" style="margin:6px 0 2px"><i style="width:${100 * p / q.goal}%"></i></div><small>${p} of ${q.goal} · Reward: ${R.n}</small>`}</div>${early ? '' : btn}</div>`;
    }).join('');
    const b = s.bounty, bty = b ? `<div class="row">${WF.SPRITES.monster(b.key, 44)}<div class="grow"><b>Bounty: ${b.goal} × ${WF.MONSTERS[b.key].n}</b><div class="bar xp" style="margin:6px 0 2px"><i style="width:${100 * Math.min(b.p, b.goal) / b.goal}%"></i></div><small>${Math.min(b.p, b.goal)} of ${b.goal} · Reward: ${b.gold} gold, ${b.xp} XP${b.item ? ', equipment' : ''}</small></div><button class="gold" type="button" data-bclaim="1" ${b.done ? '' : 'disabled'}>Claim</button></div>` : '<p class="note">No bounty. Take one from the board at a village inn.</p>';
    const c = WF.Main.chapter(s), mp = WF.Main.progress(s), i = WF.Main.index(s);
    const main = c ? `<div class="story-main scroll"><span class="seal" aria-hidden="true">${hi('crown')}</span><small>The Hollow Crown · Chapter ${i + 1} of ${WF.Main.CH.length}</small><b>${c.n}</b><p><i>${c.giver}:</i> ${c.d}</p>${mp.map(o => `<div class="obj ${o.v >= o.goal ? 'ok' : ''}" style="--p:${Math.min(100, 100 * o.v / o.goal)}%"><span>${chk(o.v >= o.goal)} ${o.n}</span><small>${o.v}/${o.goal}</small></div>`).join('')}<button type="button" class="gold" data-main="1" ${WF.Main.ready(s) ? '' : 'disabled'} style="width:100%;margin-top:8px">${WF.Main.ready(s) ? 'Complete chapter' : 'In progress'}</button></div>` : '<p class="note">The Hollow Crown is yours. The realm remembers your name.</p>';
    return ['Quests', `<h4>${hi('crown')}Main story</h4>${main}<h4>${hi('target')}Bounty</h4>${bty}<h4>${hi('flag')}Callings</h4><p class="note">Earn the weapons of other callings. After a calling quest its weapons can also drop as loot.</p>${story}<h4>${hi('sun')}Daily</h4>` + '<p class="note">New tasks every day. Rewards grow with your level.</p>' + WF.UI.QDEF.map(q => {
      const p = Math.min(q.goal, s.q.p[q.id] || 0), done = p >= q.goal, pt = q.id === 'walk' ? `${U.fmtM(p)} of ${U.fmtM(q.goal)}` : `${Math.floor(p)} of ${q.goal}`;
      return `<div class="row daily ${done ? 'ready' : ''}"><span class="qi">${QI[q.id] === 'flask' ? WF.ART.icon('flask', 20) : hi(QI[q.id])}</span><div class="grow"><b>${q.n}</b><div class="bar xp" style="margin:6px 0 2px"><i style="width:${100 * p / q.goal}%"></i></div><small>${pt} · Reward: ${q.rt(s.lvl)}</small></div>${s.q.c[q.id] ? '<b style="color:#2f8a46">Claimed</b>' : `<button class="gold" type="button" data-claim="${q.id}" ${done ? '' : 'disabled'}>Claim</button>`}</div>`;
    }).join('')];
  }
  function menu() {
    const demo = WF.World.isDemo(), R = WF.CONFIG.world;
    return ['Menu', `<h4>${hi('pin')}Location</h4><p class="note">${demo ? 'Demo mode: tap the map to walk.' : 'Using your real GPS location.'}</p><div class="seg"><button type="button" class="${demo ? '' : 'gold'}" data-mode="gps">GPS</button><button type="button" class="${demo ? 'gold' : ''}" data-mode="demo">Demo</button></div>
      <h4>${hi('cloud')}Fog of war</h4><p class="note">${S().fogOff ? 'Off: the whole map is visible.' : `On: the realm stays hidden until you walk it. ${WF.Fog.count()} areas charted.`}</p><div class="seg"><button type="button" class="${S().fogOff ? '' : 'gold'}" data-fog="on">On</button><button type="button" class="${S().fogOff ? 'gold' : ''}" data-fog="off">Off</button></div>
      <h4>${hi('swords')}Practice foe</h4><p class="note">${S().practice === false ? 'Off: only the normal creatures of the realm.' : 'On: there is always one creature within fighting range, handy for testing.'}</p><div class="seg"><button type="button" class="${S().practice === false ? '' : 'gold'}" data-practice="on">On</button><button type="button" class="${S().practice === false ? 'gold' : ''}" data-practice="off">Off</button></div>
      <h4>${hi('map')}Map style</h4><p class="note">${WF.Carto.style() === 'tiles' ? 'Plain map without names, for areas the cartographer cannot draw well.' : 'Hand-drawn map of the realm, inked from real paths, rivers and woods.'}</p><div class="seg"><button type="button" class="${WF.Carto.style() === 'tiles' ? '' : 'gold'}" data-mapstyle="drawn">Drawn</button><button type="button" class="${WF.Carto.style() === 'tiles' ? 'gold' : ''}" data-mapstyle="tiles">Plain</button></div>
      <h4>${hi('book')}How combat works</h4>
      <p class="note">Every round your foe shows its <b>intent</b>. Pick a stance, then one action. Quick Attacks strike before you; everything else after you.</p>
      <div class="stats" style="grid-template-columns:1fr">${['heavy', 'quick', 'guard', 'cast', 'heal', 'prepare'].map(k => `<div><span>${WF.INTENTS[k].n}</span><small style="text-align:right">${WF.INTENTS[k].hint}</small></div>`).join('')}</div>
      <p class="note">Good answers build <b>Momentum</b> (up to 5): blocking or dodging, interrupting, hitting weaknesses and breaking guards. Spend 3 on your class finisher. The <b>Defensive</b> stance earns extra Momentum from blocks and dodges.</p>
      <h4>${hi('eye')}Exploring</h4><p class="note">Creatures change every ${R.spawnWindowMin} minutes. Fight within ${R.fightRange} m. Real places become shrines, forests, lakes, traders and ruins. Discovering a place and walking new ground both give XP. Elite foes appear from level ${R.eliteMinLevel}. At night the undead walk.</p>
      <p class="note">Don’t play while crossing the street or cycling. You can always stop walking during a fight.</p>
      <h4>${hi('bell')}Sound</h4><div class="seg"><button type="button" class="${WF.Sfx.on() ? 'gold' : ''}" data-snd="${WF.Sfx.on() ? 'off' : 'on'}">Sound: ${WF.Sfx.on() ? 'on' : 'off'}</button><button type="button" class="${WF.Sfx.buzzOn() ? 'gold' : ''}" data-buzz="${WF.Sfx.buzzOn() ? 'off' : 'on'}">Vibration: ${WF.Sfx.buzzOn() ? 'on' : 'off'}</button></div>
      <h4>${hi('sun')}App</h4>${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '<p class="note">Running as an app. Good travels!</p>' : WF.App.install ? '<p class="note">Install Wayfarer on your home screen: it opens full screen, like an app.</p><button type="button" class="gold" data-install="1">Install the app</button>' : /iPhone|iPad|iPod/.test(navigator.userAgent) ? '<p class="note">To install on iPhone: tap the Share button in Safari, then “Add to Home Screen”.</p>' : '<p class="note">To install: open your browser menu and choose “Install app” or “Add to Home screen”.</p>'}
      <h4>${hi('save')}Backup</h4><p class="note">Your hero lives in this browser. Save a backup file now and then, so you can bring your hero back after clearing the browser or on a new phone.${S().lastBackup ? ` <small>Last backup: ${new Date(S().lastBackup).toLocaleDateString()}.</small>` : ''}</p>
      <div class="seg"><button type="button" class="gold" data-backup="save">Save backup</button><button type="button" data-backup="load">Load backup</button></div>
      <input type="file" id="bkFile" accept=".wayfarer,.json,.txt,application/json,text/plain" hidden>
      <h4>${hi('flag')}Game</h4><p class="note"><small>${WF.Save.ok ? 'Progress saves automatically, with a backup copy.' : 'This browser blocks saving; progress will be lost when you close the page.'}</small></p>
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
    const supplies = WF.SHOP_STOCK.map(k => { const C = WF.CONSUMABLES[k], p = C.value + s.lvl; return `<div class="row brew"><span class="btlw" style="--c:${C.color}">${WF.ART.bottle(k, 40)}</span><div class="grow"><b>${C.n}</b><small>${C.d}</small></div><button type="button" class="gold" data-buyc="${k}" ${s.gold < p ? 'disabled' : ''}>${p} g</button></div>`; }).join('');
    const gear = stock.map(it => `<div class="row"><span style="color:${rcol(it.r)}">${WF.ART.gear(it, 32)}</span><div class="grow"><b class="r-${it.r}">${esc(it.n)}</b><small>${typeName(it)} · Lv ${it.ilvl}${WF.Items.canEquip(s, it).ok ? '' : ' · not for your class'}</small></div><button type="button" data-look="${it.uid}">View</button><button type="button" class="gold" data-buyg="${it.uid}" ${s.gold < price(it) || s.bag.length >= WF.CONFIG.loot.bagSize ? 'disabled' : ''}>${price(it)} g</button></div>`).join('') || '<p class="note">Sold out for today.</p>';
    const junk = s.bag.filter(it => it.r === 'common' && !it.named), junkV = junk.reduce((a, it) => a + WF.Items.value(it), 0);
    const sellG = (junk.length > 1 ? `<div class="row"><div class="grow"><b>All common items (${junk.length})</b><small>Plain gear you probably don’t need.</small></div><button type="button" class="gold" data-selljunk="1">+${junkV} g</button></div>` : '') + s.bag.map(it => `<div class="row"><div class="grow"><b class="r-${it.r}">${esc(it.n)}</b><small>Lv ${it.ilvl}</small></div><button type="button" data-sellg="${it.uid}">+${WF.Items.value(it)} g</button></div>`).join('') || '<p class="note">No spare equipment.</p>';
    const sellM = Object.keys(WF.MATS).filter(k => s.inv[k]).map(k => `<div class="row"><div class="grow"><b>${WF.MATS[k].n} ×${s.inv[k]}</b></div><button type="button" data-sellm="${k}">+${WF.MATS[k].value} g</button></div>`).join('') || '<p class="note">No materials.</p>';
    dlg(opt.title || 'Dwarven Trader', `<p><b>${s.gold} gold.</b> ${opt.rare ? 'Rare goods from distant lands, today only.' : 'Rest here costs nothing: your health is restored.'}</p><h4>${hi('flask')}Supplies</h4>${supplies}<h4>${hi('coin')}Wares of the day</h4>${gear}<h4>${hi('coin')}Sell equipment</h4>${sellG}<h4>${hi('coin')}Sell materials</h4>${sellM}`, [...(opt.rare ? [] : [{ t: 'Smithy', f: () => smithy(place) }]), { t: 'Leave' }], WF.SPRITES.place(opt.art || 'trader', 64));
    $('#dbody').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.buyc) { const p = WF.CONSUMABLES[d.buyc].value + s.lvl; if (s.gold >= p) { s.gold -= p; WF.Items.addInv(s, d.buyc, 1); WF.FX.pop(WF.ART.bottle(d.buyc, 84), WF.CONSUMABLES[d.buyc].color); } }
      if (d.buyg) { const it = stock.find(x => x.uid === d.buyg); if (it && s.gold >= price(it) && s.bag.length < WF.CONFIG.loot.bagSize) { s.gold -= price(it); s.bought[it.uid] = 1; const c = U.clone(it); c.uid = U.uid(); s.bag.push(c); toast(`Bought ${it.n}.`); WF.FX.pop(WF.ART.gear(it, 84), rcol(it.r)); } }
      if (d.look) { const it = stock.find(x => x.uid === d.look); return dlg('Wares', itemHtml(it), [{ t: 'Back', f: () => trader(place, opt) }], `<span style="color:${rcol(it.r)}">${WF.ART.gear(it, 46)}</span>`); }
      if (d.sellg) { const i = s.bag.findIndex(x => x.uid === d.sellg); if (i >= 0) { s.gold += WF.Items.value(s.bag[i]); s.bag.splice(i, 1); } }
      if (d.selljunk) { for (const it of junk) { const i = s.bag.indexOf(it); if (i >= 0) { s.gold += WF.Items.value(it); s.bag.splice(i, 1); } } toast(`Sold ${junk.length} items for ${junkV} gold.`); WF.Sfx.play('coin'); WF.FX.pop(WF.FX.ART.coins, '#e8c877'); }
      if (d.sellm) { if (s.inv[d.sellm]) { WF.Items.addInv(s, d.sellm, -1); s.gold += WF.MATS[d.sellm].value; } }
      WF.UI.hud(); WF.UI.save(); trader(place, opt);
    };
  }

  /* ---------- smithy ---------- */
  const costText = c => Object.entries(c).map(([k, n]) => `${n} ${k === 'gold' ? 'gold' : WF.MATS[k].n}`).join(', ');
  function smithy(place) {
    const s = S(), eq = WF.SLOTS.map(sl => s.eq[sl.id] && [s.eq[sl.id], sl.id]).filter(Boolean), row = ([it, sl]) => `<div class="row smrow" data-sm="${it.uid}" role="button" tabindex="0"><span style="color:${rcol(it.r)}">${WF.ART.gear(it, 32)}</span><span class="grow"><b class="r-${it.r}">${esc(it.n)}</b><small>${sl ? WF.SLOTS.find(x => x.id === sl).n + ' · ' : ''}item level ${it.ilvl}</small></span><span class="chev">›</span></div>`;
    dlg('Smithy', `<p>The forge roars. <b>${s.gold} gold</b> · ${WF.MATS.ore.n} ${s.inv.ore || 0} · ${WF.MATS.scrap.n} ${s.inv.scrap || 0} · ${WF.MATS.gem.n} ${s.inv.gem || 0}</p>
      <p class="note">Upgrade raises an item one level (up to your level + 2). Reforge rolls new bonuses. Salvage breaks spare gear down into ore, scrap and sometimes gems. Mines and the Iron Peaks give ore.</p>
      <h4>${hi('shield')}Equipped</h4>${eq.map(row).join('') || '<p class="note">Nothing equipped.</p>'}<h4>${hi('bag')}Pack</h4>${s.bag.map(it => row([it, null])).join('') || '<p class="note">Your pack is empty.</p>'}`,
      [{ t: 'Leave' }], WF.SPRITES.place('mine', 64));
    $('#dbody').onclick = e => { const b = e.target.closest('[data-sm]'); if (b) smithItem(b.dataset.sm, place); };
  }
  function smithItem(uid, place) {
    const s = S(), it = Object.values(s.eq).find(x => x && x.uid === uid) || s.bag.find(x => x.uid === uid); if (!it) return smithy(place);
    const inBag = s.bag.includes(it), up = WF.Smith.canUpgrade(s, it), rf = WF.Smith.canReforge(s, it), uc = WF.Smith.upgradeCost(it);
    const next = WF.Smith.raise(U.clone(it)), diff = WF.Items.lines(next).map(([k, v], i) => { const o = WF.Items.lines(it)[i]; return o && o[1] !== v ? `${k} ${o[1]} → <b>${v}</b>` : ''; }).filter(Boolean).join(' · ');
    const y = WF.Smith.salvageYield(it);
    const html = itemHtml(it) + `<h4>${hi('anvil')}Upgrade to item level ${it.ilvl + 1}</h4><p class="note">${up.ok || up.cost ? `Cost: ${costText(uc)}.${diff ? '<br>' + diff : ''}` : up.why}${!up.ok && up.cost ? `<br><span style="color:#a8321f">${up.why}</span>` : ''}</p>` +
      (it.r !== 'common' && !it.named ? `<h4>${hi('anvil')}Reforge</h4><p class="note">New random bonus attributes. Cost: ${costText(WF.Smith.reforgeCost(it))}.${rf.ok ? '' : `<br><span style="color:#a8321f">${rf.why}</span>`}</p>` : '') +
      (inBag ? `<h4>${hi('anvil')}Salvage</h4><p class="note">Gives ${costText(y.out)}${y.shard ? `, ${y.shard} ${WF.MATS.shard.n}` : ''}${y.gem ? `, ${Math.round(y.gem * 100)}% chance of a gem` : ''}. The item is gone.</p>` : '');
    const done = msg => { toast(msg); WF.UI.hud(); WF.UI.save(); WF.World.refreshHero && WF.World.refreshHero(); };
    const btns = [{ t: 'Upgrade', c: 'gold', dis: !up.ok, f: () => { const r = WF.Smith.upgrade(s, it); done(r.ok ? `${it.n} is now item level ${it.ilvl}.` : r.why); smithItem(uid, place); if (r.ok) WF.FX.pop(WF.ART.gear(it, 84), '#ff9a3a', 'forge'); } }];
    if (it.r !== 'common' && !it.named) btns.push({ t: 'Reforge', dis: !rf.ok, f: () => { const r = WF.Smith.reforge(s, it); done(r.ok ? 'New bonuses forged.' : r.why); smithItem(uid, place); if (r.ok) WF.FX.pop(WF.ART.gear(it, 84), '#c48aff', 'forge'); } });
    if (inBag) btns.push({ t: 'Salvage', c: 'red', f: () => { const r = WF.Smith.salvage(s, uid); done(r.ok ? `Salvaged: ${costText(r.got)}.` : r.why); smithy(place); } });
    btns.push({ t: 'Back', f: () => smithy(place) });
    dlg('Smithy', html, btns, `<span style="color:${rcol(it.r)}">${WF.ART.gear(it, 46)}</span>`);
  }

  /* ---------- backup ---------- */
  async function saveBackup() {
    const s = S(); s.lastBackup = Date.now();
    const name = `wayfarer-${s.name.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}-lv${s.lvl}-${U.today()}.wayfarer`;
    const blob = new Blob([WF.Save.exportText(s)], { type: 'application/json' });
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Wayfarer backup' }); toast('Backup shared. Keep it somewhere safe.'); WF.UI.refresh(); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Backup saved to your downloads.'); WF.UI.refresh();
  }
  function loadBackup(file) {
    if (!file) return; const r = new FileReader();
    r.onload = () => {
      const res = WF.Save.importText(r.result); if (!res.ok) return toast(res.why);
      dlg('Load this backup?', `<p><b>${esc(res.S.name)}</b>, level ${res.S.lvl}, ${res.S.gold} gold.</p><p>Your current hero (${esc(S().name)}, level ${S().lvl}) will be replaced.</p>`,
        [{ t: 'Load it', c: 'red', f: () => { res.S.battle = null; WF.App.frozen = true; WF.Save.write(res.S); location.reload(); } }, { t: 'Cancel' }]);
    };
    r.readAsText(file);
  }

  /* ---------- sheet routing ---------- */
  function render(t) {
    const [title, html] = { hero, pack, craft, quests, menu }[t]();
    $('#sTitle').textContent = title; $('#sbody').innerHTML = html; $('#sheet').dataset.t = t;
  }
  $('#sbody').addEventListener('click', e => {
    const b = e.target.closest('button,[data-beast]'); if (!b) return; const d = b.dataset, s = S();
    if (d.attr) WF.Char.spend(s, d.attr);
    else if (d.bclaim) { const r = WF.Places.claim(s); if (r.ok) { toast(`Bounty paid: ${r.b.gold} gold${r.it ? ' and ' + r.it.n : ''}.`); WF.UI.xp(r.b.xp, 'quest'); } }
    else if (d.learn) { const r = WF.Char.learn(s, d.learn), n = WF.ABILITIES[d.learn].n; toast(!r.ok ? r.why : r.rank === 1 ? `Learned: ${n}.` : r.rank === WF.Skills.MAX ? `${n} mastered!` : `${n} is now rank ${r.rank}.`); }
    else if (d.retrain) return dlg('Retrain?', `<p>All attribute and skill points come back for you to spend again. Costs ${WF.Char.retrainCost(s)} gold.</p>`, [{ t: 'Retrain', c: 'gold', f: () => { const r = WF.Char.retrain(s); toast(r.ok ? 'Points returned. Spend them on the Hero screen.' : r.why); closeDlg(); WF.UI.refresh(); } }, { t: 'Cancel' }]);
    else if (d.story) { const r = WF.Char.claimStory(s, d.story); if (r.ok) { dlg(r.q.n, `<p>${r.q.giver} hands you <b class="r-${r.it.r}">${esc(r.it.n)}</b>.</p><p>You can now learn the skills of the <b>${WF.CLASSES[r.q.calling].n}</b>, and their weapons can drop as loot. Equip it from your pack to use them.</p>`, [{ t: 'Equip now', c: 'gold', f: () => { const was = s.cls; WF.Items.equip(s, r.it.uid); callToast(was); closeDlg(); WF.UI.refresh(); } }, { t: 'Later' }], `<span style="color:${rcol(r.it.r)}">${WF.ART.gear(r.it, 46)}</span>`); WF.UI.xp(40 + 15 * s.lvl, 'quest'); } else if (r.why) toast(r.why); }
    else if (d.eq) { if (s.eq[d.eq]) return itemDlg(null, d.eq); return; }
    else if (d.bag) return itemDlg(d.bag);
    else if (d.use) useOutside(d.use);
    else if (d.craft) doCraft(+d.craft);
    else if (d.claim) { if (WF.UI.claim(d.claim)) WF.FX.pop(WF.FX.ART.coins, '#e8c877'); }
    else if (d.mode) { d.mode === 'demo' ? WF.World.startDemo() : WF.World.startGps(); }
    else if (d.mapstyle) WF.World.setMapStyle(d.mapstyle);
    else if (d.practice) WF.World.setPractice(d.practice === 'on');
    else if (d.fog) WF.World.setFog(d.fog === 'on');
    else if (d.main) { const r = WF.Main.claim(s); if (r.ok) { WF.Sfx.play('level'); dlg(r.end ? 'The Hollow Crown' : `Chapter complete: ${r.c.n}`, `<p>${r.end ? 'The last shard clicks into place. The crown is cold, then warm, then yours. Far beneath the hills, something old falls silent.' : 'Another step on the road. The story continues in your Quests.'}</p><p><b>Reward:</b> ${r.got.join(', ')}.</p>`, [{ t: 'Onwards' }]); WF.UI.xp(60 + 25 * s.lvl, 'quest'); } else if (r.why) toast(r.why); }
    else if (d.beast) return beast(d.beast);
    else if (d.deed) { const r = WF.Deeds.claim(s, d.deed); if (r.ok) { WF.Sfx.play('coin'); toast(`Deed earned: ${r.d.n}! +${WF.Deeds.rwText(r.d.rw)}.`); WF.FX.pop(WF.FX.ART.medal, '#e8c877'); } }
    else if (d.snd) WF.Sfx.set(d.snd === 'on');
    else if (d.buzz) WF.Sfx.setBuzz(d.buzz === 'on');
    else if (d.install) { const p = WF.App.install; if (p) { p.prompt(); p.userChoice.finally(() => { WF.App.install = null; WF.UI.refresh(); }); } return; }
    else if (d.backup === 'save') return saveBackup();
    else if (d.backup === 'load') { const f = $('#bkFile'); f.value = ''; f.onchange = () => loadBackup(f.files[0]); return f.click(); }
    else if (d.reset) return dlg('Start a new game?', '<p>Your hero, items and all progress will be lost.</p>', [{ t: 'Yes, start over', c: 'red', f: () => { WF.App.frozen = true; WF.Save.wipe(); location.reload(); } }, { t: 'Cancel' }]);
    WF.UI.refresh();
    /* the thing you just improved lights up */
    const lit = d.learn ? document.querySelector(`.ab[data-ab="${d.learn}"]`) : d.attr ? document.querySelector(`.attrs .at-${d.attr}`) : null;
    if (lit) lit.classList.add('lit');
  });

  return { creation, render, itemDlg, itemHtml, trader, typeName, smithy };
})();
