/* Boot: load (or migrate) the save, show character creation or the world, resume an interrupted battle. */
(() => {
  const { $, toast } = WF.UI;
  function start() {
    const S = WF.App.S;
    WF.UI.ensureQ(); if (WF.Guide) WF.Guide.init(); WF.UI.hud();
    if (!window.L) { $('#stat').textContent = 'The map could not load. Check your internet connection.'; }
    else WF.World.boot();
    if (S.battle) WF.BattleUI.open();
    if (S._restored === 'backup') toast('Your last save was damaged, so the backup was loaded.');
    if (S._restored === 'v1') toast(`Welcome back, ${S.name}. Your hero has been carried over to the new realm.`);
    if (S._v4) toast('Big update: shape your own class. All your attribute and skill points are back: spend them on the Hero screen.');
    else if (S._totem) toast('Classes now follow your weapon. As a Warden you received an Oak Totem: equip it from your pack.');
    delete S._restored; delete S._totem; delete S._v4;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { } WF.UI.save(true);
  }
  /* installable app and offline start */
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); WF.App.install = e; if (WF.App.tab === 'menu') WF.Screens.render('menu'); });
  const S = WF.Save.read();
  if (S) { WF.App.S = S; start(); }
  else WF.Screens.creation((name, look) => { WF.App.S = WF.Char.create(name, look); $('#intro').hidden = true; WF.UI.save(true); start(); });
})();
