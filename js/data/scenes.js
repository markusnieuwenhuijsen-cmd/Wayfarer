/* Battle backdrops: a painted landscape behind your foe, one per biome plus the dungeon.
   Muted, layered silhouettes so the figures in front stay readable. 400 × 260, ground at y ≈ 215.
   night() darkens the sky and adds stars and a moon (or a red moon on a Blood Moon). */
var WF = globalThis.WF = globalThis.WF || {};
WF.SCENES = (() => {
  const P = (d, c, op = 1) => `<path d="${d}" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const sky = (id, a, b, c) => `<defs><linearGradient id="sk${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".65" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="400" height="260" fill="url(#sk${id})"/>`;
  const trees = (xs, y, h, c, w = 1) => xs.map(x => P(`M${x} ${y}l${-9 * w} 0l${9 * w} ${-h}l${9 * w} ${h}Z M${x - 2} ${y}h4v8h-4Z`, c)).join('');
  const blades = (y, c, n = 34) => { let d = ''; for (let i = 0; i < n; i++) { const x = (i * 397 / n + (i * 37) % 11); d += `M${x} ${y}l2 -${6 + (i * 7) % 8}l2 ${6 + (i * 7) % 8}Z`; } return P(d, c, .8); };
  const S = {
    marches: () => sky('m', '#9cc0d8', '#d8e4d0', '#e8e0c0') +
      `<circle cx="320" cy="58" r="22" fill="#fff6d8" opacity=".9"/>` +
      P('M0 150Q60 118 130 134Q200 110 270 132Q340 116 400 136V260H0Z', '#9fb4a6') + trees([40, 58, 300, 318, 336], 146, 26, '#7e978a') +
      P('M352 136V104h10v-10h6v10h10v32Z', '#86998e') + P('M350 104h30l-15-14Z', '#86998e') +
      P('M0 176Q90 150 190 168Q290 150 400 172V260H0Z', '#8fae6a') +
      P('M0 205Q100 186 200 200Q300 188 400 204V260H0Z', '#7a9a52') + P('M150 260Q190 220 236 205L250 205Q214 222 196 260Z', '#c8b488', .8) +
      `<path d="M20 196V178M60 192V176M20 184H60M20 190H60" stroke="#6b5a40" stroke-width="2.5" fill="none"/>` + blades(214, '#5e7e3e'),
    elderwoods: () => sky('e', '#2e4a36', '#5e7a52', '#8a9a6a') +
      P('M0 0H400V40Q340 70 280 46Q220 72 160 44Q100 70 40 46Q20 54 0 50Z', '#22382a') +
      [30, 110, 190, 270, 350].map((x, i) => P(`M${x - 6} 230V0h12v230Z`, '#3e5240', .9)).join('') +
      P('M120 0L150 0L230 260H170Z', '#fffbe0', .1) + P('M250 0L268 0L320 260H286Z', '#fffbe0', .08) +
      [0, 70, 150, 230, 320, 390].map((x, i) => P(`M${x - 14} 260V${10 + i * 7}q14-10 28 0V260Z`, '#24301f')).join('') +
      P('M10 60q8 30-2 54M80 40q6 40-4 70M300 50q10 30 0 60', 'none') + `<path d="M8 60q8 30-2 54M82 42q6 40-4 70M302 52q10 30 0 60" stroke="#6a8a4a" stroke-width="3" fill="none" opacity=".7"/>` +
      P('M0 208Q100 196 200 204Q300 196 400 206V260H0Z', '#3a4a2a') + P('M40 206q6-12 14 0ZM340 210q5-10 12 0Z', '#c8584a') + P('M44 206h6v6h-6ZM343 210h5v5h-5Z', '#e8dcc0') + blades(212, '#2e3e22', 40),
    marshes: () => sky('h', '#8a9a96', '#b8c2b4', '#c8ccb8') +
      P('M0 140Q100 128 200 136Q300 126 400 138V260H0Z', '#8a988a') +
      `<path d="M60 140V96M60 112L44 98M60 104L74 92M330 138V88M330 104L316 94M330 112L348 100M346 100L352 92" stroke="#5e6a5e" stroke-width="3" fill="none"/>` +
      P('M0 160Q100 150 200 156Q300 148 400 160V176H0Z', '#e6ece4', .45) +
      P('M0 184Q120 172 240 182Q330 176 400 184V260H0Z', '#5e6e52') +
      P('M60 214Q160 200 270 212Q200 226 90 224Z', '#7c9494') + `<path d="M100 214H150M180 218H240M120 221H170" stroke="#b8cccc" stroke-width="1.5" opacity=".7"/>` +
      `<path d="M12 214V178M18 214V172M24 214V182M368 214V176M374 214V170M380 214V180M300 214V186M306 214V180" stroke="#4a5a3a" stroke-width="2.4"/>` +
      P('M16 172h4v8h-4ZM372 170h4v8h-4ZM304 180h4v7h-4Z', '#6a4a2a') +
      P('M0 120Q100 112 200 118Q300 110 400 122V134H0Z', '#f0f4f0', .35),
    ashen: () => sky('a', '#5a2a22', '#a05a3a', '#c88a5a') +
      `<circle cx="96" cy="70" r="26" fill="#ffd8a0" opacity=".25"/>` +
      P('M250 0Q230 50 262 90Q240 130 270 160L300 160Q272 120 292 90Q266 50 290 0Z', '#3a2420', .35) +
      P('M0 160Q80 140 160 152L180 120L196 152Q280 136 400 156V260H0Z', '#5a3a30') +
      P('M70 158V108h16v50ZM66 108h24v-8H66ZM300 160V122h14v38ZM296 122h22v-6h-22ZM318 160V140h10v20Z', '#3e2a24') +
      P('M150 160V118Q166 92 184 118V160H174V124Q166 112 160 124V160Z', '#3e2a24') +
      P('M0 196Q120 180 240 192Q330 186 400 196V260H0Z', '#2e2220') +
      `<path d="M40 210L70 216L84 206L120 214M200 204L230 214L262 206L290 218M320 210L350 204L380 214" stroke="#ff8a3a" stroke-width="2.4" fill="none" opacity=".85"/><path d="M40 210L70 216L84 206L120 214M200 204L230 214L262 206L290 218M320 210L350 204L380 214" stroke="#fff1b0" stroke-width=".8" fill="none"/>`,
    peaks: () => sky('p', '#8aa6c8', '#c8d6e4', '#e4e8ec') +
      P('M0 150L60 70L100 118L150 40L210 120L250 84L300 140L350 60L400 120V260H0Z', '#8e98a8') +
      P('M60 70L74 88L66 92L58 86L50 94ZM150 40L168 66L156 70L148 62L136 72ZM250 84L262 98L252 100L244 96ZM350 60L366 82L354 84L346 78L336 86Z', '#f4f8fc') +
      P('M0 180L50 130L90 166L140 118L200 170L250 136L310 176L360 128L400 160V260H0Z', '#6e7684') +
      trees([30, 44, 220, 236, 380], 186, 22, '#4e5a5a', .8) +
      P('M0 206Q100 194 200 202Q300 192 400 204V260H0Z', '#8a8478') +
      P('M30 212l20-18 26 6 8 14ZM300 214l18-22 30 10 6 14ZM180 214l10-8 14 2 4 8Z', '#6a655c'),
    dungeon: () => `<rect width="400" height="260" fill="#2a241e"/>` +
      `<path d="M0 30H400M0 64H400M0 98H400M0 132H400M0 166H400M40 0V30M120 0V30M200 0V30M280 0V30M360 0V30M80 30V64M160 30V64M240 30V64M320 30V64M40 64V98M120 64V98M280 64V98M360 64V98M80 98V132M320 98V132M40 132V166M360 132V166" stroke="#1a1612" stroke-width="2.5" opacity=".9"/>` +
      P('M140 200V110Q200 50 260 110V200Z', '#0e0b09') + `<path d="M140 200V110Q200 50 260 110V200" stroke="#4a4036" stroke-width="8" fill="none"/>` +
      [70, 330].map(x => `<circle cx="${x}" cy="96" r="40" fill="url(#wfGlowY)" opacity=".7"/><path d="M${x - 4} 112h8l-2 20h-4Z" fill="#5a4030"/><path d="M${x} 82q-10 12 0 28q10-16 0-28Z" fill="#ffb35a"/><path d="M${x} 92q-4 8 0 16q4-8 0-16Z" fill="#fff1b0"/>`).join('') +
      P('M0 200H400V260H0Z', '#3a3128') + `<path d="M0 220H400M0 242H400M60 200V220M160 200V220M260 200V220M360 200V220M110 220V242M210 220V242M310 220V242" stroke="#241e18" stroke-width="2"/>`
  };
  function night(blood) {
    let st = ''; for (let i = 0; i < 26; i++) st += `<circle cx="${(i * 151) % 400}" cy="${(i * 67) % 120}" r="${i % 4 ? .9 : 1.5}" fill="#fff" opacity="${.4 + (i % 3) * .2}"/>`;
    return `<rect width="400" height="260" fill="#0a1024" opacity=".58"/>${st}<circle cx="300" cy="46" r="15" fill="${blood ? '#d8322a' : '#f0ecd8'}" opacity=".95"/><circle cx="300" cy="46" r="34" fill="${blood ? '#d8322a' : '#f0ecd8'}" opacity=".12"/>`;
  }
  let uid = 0;
  function html(kind, isNight, blood) {
    const k = S[kind] ? kind : 'marches';
    /* each copy gets its own gradient id: a copy inside a hidden dialog would otherwise blank the sky of every other copy */
    const u = 'x' + (++uid);
    return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" class="scene" aria-hidden="true">${S[k]().replace(/id="sk/g, `id="${u}sk`).replace(/url\(#sk/g, `url(#${u}sk`)}${isNight && k !== 'dungeon' ? night(blood) : ''}</svg>`;
  }
  return { html, kinds: Object.keys(S) };
})();
