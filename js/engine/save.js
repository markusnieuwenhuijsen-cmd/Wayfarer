/* Persistent progress: versioned save, checksum, backup slot, migration from v1, battle recovery. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Save = {
  KEY: 'wayfarer_v2', BAK: 'wayfarer_v2_bak', V1: 'wayfarer_v1',
  store: (() => { try { const s = globalThis.localStorage; s.setItem('__wf', '1'); s.removeItem('__wf'); return s; } catch (e) { return null; } })(),
  ok: true,

  pack(S) { const body = JSON.stringify(S); return JSON.stringify({ v: S.v, sum: WF.util.seed(body), t: Date.now(), body }); },
  unpack(raw) {
    if (!raw) return null;
    try { const o = JSON.parse(raw); if (WF.util.seed(o.body) !== o.sum) return null; const S = JSON.parse(o.body); return WF.Save.valid(S) ? S : null; } catch (e) { return null; }
  },
  valid: S => !!(S && S.v && S.name && S.eq && Array.isArray(S.bag)),

  write(S) {
    if (!WF.Save.store || !S) return false;
    try {
      const cur = WF.Save.store.getItem(WF.Save.KEY);
      if (cur && WF.Save.unpack(cur)) WF.Save.store.setItem(WF.Save.BAK, cur);
      WF.Save.store.setItem(WF.Save.KEY, WF.Save.pack(S));
      WF.Save.ok = true; return true;
    } catch (e) { WF.Save.ok = false; return false; }
  },
  read() {
    if (!WF.Save.store) return null;
    let S = WF.Save.unpack(WF.Save.store.getItem(WF.Save.KEY));
    if (!S) { S = WF.Save.unpack(WF.Save.store.getItem(WF.Save.BAK)); if (S) S._restored = 'backup'; }
    if (!S) S = WF.Save.migrateV1();
    if (S) WF.Save.upgrade(S);
    return S;
  },
  /* v1 (single-file game): keep the name, level, gold, distance and position. */
  migrateV1() {
    try {
      const o = JSON.parse(WF.Save.store.getItem(WF.Save.V1) || 'null'); if (!o || !o.name) return null;
      const cls = { knight: 'guardian', wizard: 'arcanist', ranger: 'ranger' }[o.cls] || 'guardian';
      const S = WF.Char.create(o.name, cls);
      const l = Math.min(WF.CONFIG.maxLevel, o.lvl || 1);
      S.lvl = l; S.free = WF.CONFIG.hero.startPoints + (l - 1) * WF.CONFIG.attrPointsPerLevel; S.sp = WF.CONFIG.hero.startSkills + (l - 1); S.gold = o.gold || 30; S.walked = o.walked || 0; S.pos = o.pos || null;
      for (const s in S.eq) if (S.eq[s]) { const it = S.eq[s]; S.eq[s] = WF.Items[it.named ? 'named' : 'make'](it.named || it.base, it.named ? l : it.r, l); }
      const st = WF.Char.stats(S); S.hp = st.hp; S.sta = st.sta; S.mp = st.mp;
      WF.Char.retrain(S, true); S._restored = 'v1';
      return S;
    } catch (e) { return null; }
  },
  /* future save versions are upgraded here, one step at a time */
  upgrade(S) {
    S.seen = S.seen || {}; S.acc = S.acc || { hp: 0, mp: 0, xp: 0 }; S.alloc = S.alloc || { str: 0, dex: 0, int: 0, vit: 0 };
    for (const s of WF.SLOTS) if (!(s.id in S.eq)) S.eq[s.id] = null;
    if (S.v < 3) {
      /* v3: no chosen class. Wardens keep their calling with a totem; everyone gets a look. */
      if (S.cls === 'warden' && !S.bag.some(i => i.base === 'totem') && S.bag.length < WF.CONFIG.loot.bagSize) { S.bag.push(WF.Items.named('oak_totem', S.lvl)); S._totem = 1; }
    }
    if (S.v < 4) {
      /* v4: neutral attributes, free point spending, skill points and calling quests. Refund everything. */
      S.calls = { guardian: 1, wanderer: 1 }; S.story = { p: {}, done: {} };
      for (const it of [...Object.values(S.eq), ...S.bag]) if (it && WF.CALLING[it.base]) S.calls[WF.CALLING[it.base]] = 1;
      for (const q of WF.STORY) if (S.calls[q.calling]) S.story.done[q.id] = 1;
      WF.Char.retrain(S, true); S._v4 = 1;
    }
    S.look = { ...WF.Char.LOOK, ...(S.look || {}) };
    WF.Char.calling(S);
    S.v = WF.Char.SAVE_VERSION;
  },
  /* backup file: the same checksummed package as the save slot */
  exportText(S) { return WF.Save.pack(S); },
  importText(txt) {
    const S = WF.Save.unpack(String(txt || '').trim()); if (!S) return { ok: false, why: 'This is not a Wayfarer save, or it is damaged.' };
    WF.Save.upgrade(S); return { ok: true, S };
  },
  wipe() { if (!WF.Save.store) return; WF.Save.store.removeItem(WF.Save.KEY); WF.Save.store.removeItem(WF.Save.BAK); WF.Save.store.removeItem(WF.Save.V1); }
};
