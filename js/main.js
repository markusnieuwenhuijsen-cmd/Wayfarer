/* Boot: load (or migrate) the save, show character creation or the world, resume an interrupted battle. */
(() => {
  const { $, toast } = WF.UI;
  function start() {
    const S = WF.App.S;
    WF.UI.ensureQ(); WF.UI.hud();
    if (!window.L) { $('#stat').textContent = 'The map could not load. Check your internet connection.'; }
    else WF.World.boot();
    if (S.battle) WF.BattleUI.open();
    if (S._restored === 'backup') toast('Your last save was damaged, so the backup was loaded.');
    if (S._restored === 'v1') toast(`Welcome back, ${S.name}. Your hero has been carried over to the new realm.`);
    if (S._v4) toast('Big update: shape your own class. All your attribute and skill points are back: spend them on the Hero screen.');
    else if (S._totem) toast('Classes now follow your weapon. As a Warden you received an Oak Totem: equip it from your pack.');
    delete S._restored; delete S._totem; delete S._v4; WF.UI.save(true);
  }
  const S = WF.Save.read();
  if (S) { WF.App.S = S; start(); }
  else WF.Screens.creation((name, look) => { WF.App.S = WF.Char.create(name, look); $('#intro').hidden = true; WF.UI.save(true); start(); });
})();
