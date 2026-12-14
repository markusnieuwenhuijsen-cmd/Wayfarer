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
    delete S._restored; WF.UI.save(true);
  }
  const S = WF.Save.read();
  if (S) { WF.App.S = S; start(); }
  else WF.Screens.creation((name, cls) => { WF.App.S = WF.Char.create(name, cls); $('#intro').hidden = true; WF.UI.save(true); start(); });
})();
