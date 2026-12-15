/* Deeds: lifetime goals with rewards, read from the hero's own state and counters. No DOM.
   Add a deed by adding an entry: v(S) gives progress, goal the target, rw the reward. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Deeds = (() => {
  const st = (S, k) => (S.stats || {})[k] || 0, sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const bossKinds = S => Object.keys(S.kills || {}).filter(k => (WF.MONSTERS[k].tiers || [])[0] === 'boss').length;
  const D = [];
  const add = (id, cat, n, d, v, goals, rws) => goals.forEach((g, i) => D.push({ id: id + (goals.length > 1 ? i + 1 : ''), cat, n: n[i] || n[0], d: d.replace('#', g >= 1000 && id === 'walk' ? g / 1000 + ' km' : g), v, goal: g, rw: rws[i] }));
  add('walk', 'Travel', ['First Mile', 'Long Road', 'Pilgrim', 'Wayfarer of Legend'], 'Walk #.', S => S.walked, [1000, 5000, 20000, 50000],
    [{ gold: 40 }, { gold: 120, potion: 3 }, { gold: 400, gem: 1 }, { gold: 1000, gem: 3 }]);
  add('chart', 'Travel', ['Mapmaker', 'Cartographer', 'Charter of Realms'], 'Chart # areas of the map.', S => S.fogN || 0, [100, 500, 2000], [{ gold: 50 }, { gold: 150, tonic: 2 }, { gold: 500, gem: 1 }]);
  add('places', 'Travel', ['Curious', 'Seasoned Traveller'], 'Discover # places.', S => Object.keys(S.seen || {}).length, [10, 50], [{ gold: 60 }, { gold: 250 }]);
  add('biomes', 'Travel', ['Five Realms'], 'Discover all # biomes.', S => Object.keys(S.biomesSeen || {}).length, [5], [{ gold: 300, gem: 1 }]);
  add('kills', 'Battle', ['Blooded', 'Monster Hunter', 'Scourge', 'Legend of the Wilds'], 'Defeat # creatures.', S => sum(S.kills), [10, 50, 200, 1000],
    [{ gold: 40 }, { gold: 150, potion: 3 }, { gold: 500, greater: 3 }, { gold: 1500, gem: 3 }]);
  add('elites', 'Battle', ['Giant-slayer', 'Champion'], 'Defeat # elite foes.', S => st(S, 'elites'), [5, 30], [{ gold: 150 }, { gold: 600, gem: 1 }]);
  add('bosses', 'Battle', ['Kingslayer', 'Bane of Five Realms'], 'Defeat # different bosses.', bossKinds, [1, 5], [{ gold: 200, gem: 1 }, { gold: 1000, gem: 3 }]);
  add('kinds', 'Battle', ['Naturalist'], 'Defeat # different kinds of creature.', S => Object.keys(S.kills || {}).length, [15], [{ gold: 300 }]);
  add('caches', 'Fortune', ['Treasure Hunter', 'Hoarder'], 'Dig up # hidden caches.', S => st(S, 'caches'), [3, 25], [{ gold: 80 }, { gold: 400, gem: 2 }]);
  add('delves', 'Fortune', ['Delver', 'Master of the Deep'], 'Clear # dungeons.', S => st(S, 'delves'), [1, 10], [{ gold: 150 }, { gold: 800, gem: 2 }]);
  add('bounties', 'Fortune', ['Bounty Hunter', 'Warden of the Roads'], 'Complete # bounties.', S => st(S, 'bounties'), [1, 15], [{ gold: 60 }, { gold: 500, gem: 1 }]);
  add('upgrades', 'Fortune', ['Apprentice Smith'], 'Upgrade equipment # times.', S => st(S, 'upgrades'), [10], [{ ore: 5, gold: 150 }]);
  add('callings', 'Growth', ['Jack of All Trades'], 'Finish all # calling quests.', S => Object.keys((S.story || {}).done || {}).length, [4], [{ gold: 300, gem: 1 }]);
  add('master', 'Growth', ['Adept', 'Grandmaster'], 'Master # skill(s) (rank 5).', S => Object.values(S.skills || {}).filter(r => r >= 5).length, [1, 4], [{ gold: 100 }, { gold: 600, gem: 2 }]);
  add('level', 'Growth', ['Hero of the Realm', 'Paragon', 'Living Legend'], 'Reach level #.', S => S.lvl, [10, 20, 30], [{ gold: 200 }, { gold: 600, gem: 2 }, { gold: 2000, gem: 5 }]);

  const progress = (S, d) => Math.min(d.goal, d.v(S));
  const ready = S => D.filter(d => !(S.deeds || {})[d.id] && progress(S, d) >= d.goal);
  function claim(S, id) {
    const d = D.find(x => x.id === id); if (!d || (S.deeds || {})[id] || progress(S, d) < d.goal) return { ok: false };
    S.deeds = S.deeds || {}; S.deeds[id] = 1;
    for (const [k, n] of Object.entries(d.rw)) k === 'gold' ? S.gold += n : WF.Items.addInv(S, k, n);
    return { ok: true, d };
  }
  const rwText = rw => Object.entries(rw).map(([k, n]) => k === 'gold' ? `${n} gold` : `${n} ${(WF.CONSUMABLES[k] || WF.MATS[k]).n}`).join(', ');
  return { list: D, progress, ready, claim, rwText };
})();
