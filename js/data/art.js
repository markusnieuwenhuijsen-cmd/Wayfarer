/* Art: monster silhouettes (woodcut style), class emblems, item / status / intent / place icons.
   Monster art: viewBox 0 0 100 100, drawn in one ink colour with glowing eyes. */
var WF = globalThis.WF = globalThis.WF || {};
WF.ART = (() => {
  const st = (d, w = 4) => `<path d="${d}" fill="none" stroke="var(--ink-c)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const f = d => `<path d="${d}" fill="var(--ink-c)"/>`;
  const eye = (x, y, r = 1.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--eye-c)"/>`;
  const M = {
    wolf: f('M8 50L19 44L22 31L28 41L31 32L35 42L44 40L66 38Q78 38 84 44L95 39L91 48Q87 52 82 54L82 75L77 75L75 59L67 59L66 75L61 75L60 59L46 59L45 75L40 75L38 59L33 61L31 75L26 75L27 59Q20 57 16 55L8 53Z') + eye(23, 46),
    spider: st('M42 56L26 40L14 48M42 60L22 58L12 70M44 64L30 74L26 88M58 56L74 40L86 48M58 60L78 58L88 70M56 64L70 74L74 88', 3.5) + `<ellipse cx="50" cy="62" rx="15" ry="14" fill="var(--ink-c)"/><circle cx="50" cy="42" r="9" fill="var(--ink-c)"/>` + eye(46, 41, 1.6) + eye(54, 41, 1.6) + eye(48, 45, 1.1) + eye(52, 45, 1.1),
    bear: f('M10 58Q10 46 20 43L24 35L30 40Q40 33 56 33Q78 31 86 44Q92 53 89 63L87 78L80 78L79 66L69 66L67 78L60 78L59 66L45 66L43 78L36 78L35 64Q26 64 22 62Q12 62 10 58Z') + eye(21, 48),
    boar: f('M8 60L15 51Q22 42 34 40L39 33L44 39Q60 35 74 39Q87 43 89 56L87 74L81 74L79 63L69 63L67 74L61 74L59 63L45 63L43 74L37 74L35 63Q24 63 17 63L8 62Z') + st('M44 39L48 32L52 38L56 31L60 38L64 31L68 39', 2.5) + `<path d="M13 60Q8 52 15 48" fill="none" stroke="var(--eye-c)" stroke-width="2.5" stroke-linecap="round"/>` + eye(24, 50),
    goblin: f('M50 22Q60 22 62 32L80 25L66 38Q64 44 58 46L66 52L70 70L62 70L60 84L54 84L52 70L48 70L46 84L40 84L38 70L30 70L34 52L42 46Q36 44 34 38L20 25L38 32Q40 22 50 22Z') + f('M69 52L85 36L87 38L72 55Z') + eye(45, 34) + eye(55, 34),
    orc: f('M50 13Q61 13 62 26Q62 32 58 35L73 38Q81 40 81 51L79 67L71 67L69 55L67 71L65 92L55 92L52 73L48 73L45 92L35 92L33 71L31 55L29 67L21 67L19 51Q19 40 27 38L42 35Q38 32 38 26Q39 13 50 13Z') + st('M84 26L81 72', 3.5) + f('M80 22Q96 28 90 44L82 38Z') + eye(45, 24) + eye(55, 24) + `<path d="M45 31l-2-5M55 31l2-5" stroke="var(--eye-c)" stroke-width="1.8" stroke-linecap="round"/>`,
    bandit: f('M50 11Q65 11 65 30L67 40L77 46L79 70L71 70L69 56L67 93L57 93L53 71L47 71L43 93L33 93L31 56L29 70L21 70L23 46L33 40L35 30Q35 11 50 11Z') + st('M79 68L92 22', 3) + st('M76 62L86 66', 3) + eye(45, 28, 1.5) + eye(55, 28, 1.5),
    cultist: f('M50 8L61 27Q63 35 61 40L70 45L79 29L84 31L75 54L71 52L76 93L24 93L31 52L25 66L18 64L29 43L39 40Q37 35 39 27Z') + `<circle cx="82" cy="24" r="6" fill="var(--eye-c)" opacity=".85"/>` + eye(46, 30, 1.5) + eye(54, 30, 1.5),
    skeleton: `<circle cx="50" cy="20" r="11" fill="var(--ink-c)"/><rect x="44" y="28" width="12" height="6" rx="2" fill="var(--ink-c)"/>` + st('M50 34V66M38 42H62M39 49H61M41 56H59M38 68H62M42 68L36 94M58 68L64 94M38 40L26 60L30 70M62 40L74 58L80 52', 4) + st('M80 52L90 14', 3) + eye(45, 19, 2.6) + eye(55, 19, 2.6),
    spirit: `<path d="M50 12Q71 12 73 37Q75 56 86 75Q75 71 71 82Q65 73 58 86Q52 75 46 88Q40 75 33 84Q29 73 20 78Q29 58 27 39Q27 12 50 12Z" fill="var(--ink-c)" opacity=".88"/>` + `<ellipse cx="43" cy="34" rx="4" ry="6" fill="var(--eye-c)"/><ellipse cx="57" cy="34" rx="4" ry="6" fill="var(--eye-c)"/><ellipse cx="50" cy="50" rx="4" ry="7" fill="var(--bg-c)"/>`,
    knight: f('M50 8Q61 8 62 21L62 30L57 32L73 36Q79 38 79 46L77 63L71 63L69 51L67 67L69 93L59 93L55 71L45 71L41 93L31 93L33 67L31 51L29 63L23 63L21 46Q21 38 27 36L43 32L38 30L38 21Q39 8 50 8Z') + f('M50 8Q56 0 64 4Q56 4 54 10Z') + st('M81 58V95', 3.5) + st('M75 62H87', 3) + `<rect x="42" y="19" width="16" height="2.6" fill="var(--eye-c)"/>`,
    golem: f('M37 12H63V33H77L86 40V67H75V57H71V70L75 93H58L56 73H44L42 93H25L29 70V57H25V67H14V40L23 33H37Z') + `<path d="M44 40L50 50L46 60M60 38L56 48" fill="none" stroke="var(--eye-c)" stroke-width="1.6" opacity=".8"/><rect x="42" y="20" width="5" height="3" fill="var(--eye-c)"/><rect x="53" y="20" width="5" height="3" fill="var(--eye-c)"/>`,
    wraith: f('M50 7Q67 9 69 30L86 44L81 49L69 41Q71 61 81 89L71 83L64 93L56 83L50 95L44 83L36 93L29 83L19 89Q29 61 31 41L19 49L14 44L31 30Q33 9 50 7Z') + `<ellipse cx="50" cy="27" rx="9" ry="11" fill="var(--bg-c)"/>` + eye(46, 27, 1.9) + eye(54, 27, 1.9),
    ember: `<path d="M50 5Q58 22 66 26Q62 16 71 11Q82 36 77 57Q75 77 58 87Q64 72 56 64Q56 77 46 85Q29 81 25 62Q21 46 34 29Q34 42 40 44Q38 26 50 5Z" fill="#c8531f"/><path d="M50 40Q58 52 56 64Q54 76 46 78Q38 72 40 60Q42 50 50 40Z" fill="#f3b04a"/>` + eye(46, 60, 1.6) + eye(53, 60, 1.6),
    frost: `<path d="M50 5L61 30L57 48L73 25L77 52L67 70L71 93H29L33 70L23 52L27 25L43 48L39 30Z" fill="#8fc6df"/><path d="M50 5L57 30L50 46L43 30ZM50 52L58 66L50 90L42 66Z" fill="#d7f0fb" opacity=".8"/>` + `<circle cx="45" cy="60" r="1.8" fill="#123"/><circle cx="55" cy="60" r="1.8" fill="#123"/>`,
    troll: f('M44 15Q58 13 60 25L64 29Q82 31 86 49L89 73L81 75L79 57L75 61L77 93L62 93L58 73L48 73L46 93L31 93L31 63L26 75L13 73L17 46Q21 33 36 31L38 27Q36 17 44 15Z') + st('M15 70L5 94', 7) + eye(45, 22, 1.5) + eye(53, 22, 1.5),
    hydra: f('M18 92Q20 66 50 64Q80 66 82 92Z') + st('M36 70Q22 52 28 32M50 66Q49 42 53 20M64 70Q81 53 74 33', 8) + `<ellipse cx="26" cy="28" rx="8" ry="5" transform="rotate(-25 26 28)" fill="var(--ink-c)"/><ellipse cx="54" cy="16" rx="8" ry="5" transform="rotate(-10 54 16)" fill="var(--ink-c)"/><ellipse cx="76" cy="29" rx="8" ry="5" transform="rotate(25 76 29)" fill="var(--ink-c)"/>` + eye(23, 27, 1.5) + eye(51, 15, 1.5) + eye(79, 28, 1.5),
    drake: f('M40 58L29 14L45 29L54 9L60 33L73 18L71 58Z') + f('M16 66Q30 55 52 57Q70 57 80 65Q92 69 97 60Q95 77 80 77L76 88L70 88L68 77L46 77L44 88L38 88L36 75Q25 75 21 71Z') + f('M31 61Q17 45 21 32L8 30L12 25L23 23Q31 21 33 30Q33 44 42 56Z') + eye(17, 27, 1.6),
    giant: f('M50 7Q63 7 63 20Q63 26 59 28L77 32Q89 36 89 53L87 77L77 77L75 57L71 61L73 95H56L52 71H48L44 95H27L29 61L25 57L23 77L13 77L11 53Q11 36 23 32L41 28Q37 26 37 20Q37 7 50 7Z') + eye(45, 18, 1.6) + eye(55, 18, 1.6)
  };
  const monster = (k, opts = {}) => {
    const fam = opts.tint || '#17130f';
    return `<svg viewBox="0 0 100 100" class="mart" style="--ink-c:${fam};--eye-c:${opts.eye || '#f0c35a'};--bg-c:${opts.bg || '#d9c9a3'}" aria-hidden="true">${M[k] || M.goblin}</svg>`;
  };

  const EMB = {
    guardian: '<path d="M24 5L40 10V24Q40 36 24 43Q8 36 8 24V10Z" fill="currentColor"/><path d="M24 12V36M16 20H32" stroke="var(--bg-c,#1b1712)" stroke-width="3.5"/>',
    ranger: '<path d="M14 6Q38 24 14 42" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M14 6L14 42" stroke="currentColor" stroke-width="1.5"/><path d="M8 24H42M36 18L42 24L36 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    arcanist: '<path d="M24 3L28 18L42 12L32 24L42 36L28 30L24 45L20 30L6 36L16 24L6 12L20 18Z" fill="currentColor"/><circle cx="24" cy="24" r="5" fill="var(--bg-c,#1b1712)"/>',
    rogue: '<path d="M10 8L30 34M38 8L18 34" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M26 34L34 42M22 34L14 42" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M7 5L13 11M41 5L35 11" stroke="currentColor" stroke-width="3"/>',
    warden: '<path d="M24 4Q40 14 36 30Q32 40 24 44Q16 40 12 30Q8 14 24 4Z" fill="currentColor"/><path d="M24 12V44M24 22L17 17M24 30L31 24M24 36L18 32" stroke="var(--bg-c,#1b1712)" stroke-width="2.4" stroke-linecap="round"/>'
  };
  const emblem = (k, size = 40) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${EMB[k]}</svg>`;

  /* 24px line icons */
  const I = {
    sword: 'M18 3l3 3L9 18l-3-3zM5 14l5 5M3 21l3-3',
    greatsword: 'M19 2l3 3L10 17l-3-3zM5 13l6 6M2 22l4-4',
    axe: 'M14 3l7 7-4 2-5-5zM12 7L3 21',
    greataxe: 'M12 2c6 0 10 4 10 10l-6-2-2-6zM4 2c-2 6 0 10 6 10l-2-6 2-2zM13 11L4 22',
    mace: 'M14 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 10L3 21M14 1v2M20 7h2M14 11v2',
    hammer: 'M10 2h10v7H10zM15 9v13',
    dagger: 'M16 3l4 4-9 9-3-1-1-3zM6 14l4 4M3 21l3-3',
    bow: 'M6 2c10 4 10 16 0 20M6 2v20M3 12h18M18 9l3 3-3 3',
    crossbow: 'M3 7c6-4 12-4 18 0M12 5v17M3 7l9 6 9-6M9 19h6',
    staff: 'M6 22L17 5M17 5a3 3 0 1 1 3-3',
    wand: 'M4 20L16 8M16 8l2-4 2 2-4 2zM20 12l1 1M12 4l1 1',
    shield: 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z',
    helm: 'M4 14a8 8 0 0 1 16 0v5H4zM8 14h8M12 6V3',
    chest: 'M7 3l5 3 5-3 4 4-3 4v10H6V11L3 7z',
    legs: 'M7 3h10l1 18h-5l-1-10-1 10H6z',
    glove: 'M7 21V11l-2-4 2-1 2 3V4h2v6V3h2v7V4h2v8l2-3 2 1-3 7v4z',
    boot: 'M8 3h6v10l6 3v5H5v-5l3-3z',
    cloak: 'M8 3h8l2 4-2 2 4 12H4L8 9 6 7z',
    amulet: 'M6 3l6 9 6-9M12 13a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
    ring: 'M12 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM9 3h6l-3 5z',
    crown: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z',
    potion: 'M9 2h6M10 2v6l-5 8a4 4 0 0 0 4 6h6a4 4 0 0 0 4-6l-5-8V2',
    flask: 'M9 2h6M10 2v6L5 19a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3L14 8V2',
    pouch: 'M7 6h10l3 13a2 2 0 0 1-2 3H6a2 2 0 0 1-2-3zM9 6l3-4 3 4'
  };
  const icon = (k, size = 24, cls = '') => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[k] || I.pouch}"/></svg>`;

  const SI = {
    drop: 'M8 2C8 2 3 8 3 11a5 5 0 0 0 10 0c0-3-5-9-5-9z', flask: 'M6 1h4M6 1v4L2 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2L10 5V1',
    flame: 'M8 1c1 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z', flake: 'M8 1v14M2 4l12 8M14 4L2 12',
    star: 'M8 1l2 5h5l-4 3 2 6-5-4-5 4 2-6-4-3h5z', down: 'M8 2v11M3 8l5 6 5-6', target: 'M8 2a6 6 0 1 1 0 12A6 6 0 0 1 8 2zM8 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
    leaf: 'M3 13C3 5 8 2 14 2c0 6-3 11-11 11zM3 13l6-6', shield: 'M8 1l6 2v5c0 3-3 6-6 7-3-1-6-4-6-7V3z', tower: 'M3 15V5h2V2h2v3h2V2h2v3h2v10z',
    eye: 'M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5zM8 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z', crown: 'M2 5l3 3 3-5 3 5 3-3-1 8H3z', skull: 'M8 1a6 6 0 0 0-4 10v3h8v-3A6 6 0 0 0 8 1zM6 7h.01M10 7h.01'
  };
  const sicon = (k, color) => `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="${SI[k]}" fill="${['flake', 'down', 'target', 'eye'].includes(k) ? 'none' : color}" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const II = {
    heavy: 'M12 2v14M6 11l6 7 6-7M4 21h16', quick: 'M4 6l6 6-6 6M12 6l6 6-6 6', guard: 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z',
    cast: 'M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 17l1 3 3 1-3 1-1 3', heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', prepare: 'M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10',
    hidden: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18v.01', stun: 'M12 3l1.5 4H18l-3.5 2.5L16 14l-4-3-4 3 1.5-4.5L6 7h4.5z',
    attack: 'M12 3v12M7 10l5 6 5-6', magic: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', brace: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z'
  };
  const iicon = (k, size = 26) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${II[k] || II.hidden}"/></svg>`;

  const P = {
    shrine: '<path d="M20 6l2.2 4.6 5 .6-3.7 3.4 1 5L20 17l-4.5 2.6 1-5-3.7-3.4 5-.6z" fill="#e6c34d"/><path d="M12 31v-8h16v8M10 23h20" stroke="#f2e7cd" stroke-width="2.4" fill="none"/>',
    forest: '<path d="M20 6l8 12h-4l6 9H10l6-9h-4z" fill="#cfe3b0"/><rect x="18.5" y="27" width="3" height="6" fill="#cfe3b0"/>',
    lake: '<path d="M9 15q2.75-3 5.5 0t5.5 0 5.5 0 5.5 0M9 21q2.75-3 5.5 0t5.5 0 5.5 0 5.5 0M9 27q2.75-3 5.5 0t5.5 0 5.5 0 5.5 0" stroke="#d6ecfa" stroke-width="2.4" fill="none"/>',
    trader: '<path d="M9 19l11-9 11 9v12H9z" fill="#f2e7cd"/><rect x="17" y="23" width="6" height="8" fill="#5a3b22"/>',
    ruins: '<path d="M9 31V16h5v15M18 31V12h5v19M27 31V19h5v12" fill="#e2d2ab"/><path d="M7 31h26" stroke="#e2d2ab" stroke-width="2.4"/>'
  };
  const PC = { shrine: '#6b5320', forest: '#2f5a33', lake: '#24506e', trader: '#6e3b1f', ruins: '#3e3628' };
  const place = k => `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="${PC[k]}" stroke="#c9a253" stroke-width="2.5"/>${P[k]}</svg>`;

  return { monster, emblem, icon, sicon, iicon, place, M };
})();

/* Potion bottles: each brew has its own glass, filled with its own colour, with a little life in it */
WF.ART.bottle = (k, size = 40) => {
  const C = (WF.CONSUMABLES || {})[k] || { color: '#b3261e' }, c = C.color;
  const glass = 'fill="#ffffff0c" stroke="#2a1d0e" stroke-width="1.6" stroke-linejoin="round"';
  const SH = {
    potion: { g: 'M16 6h8v6q8 3 8 12a12 12 0 0 1-24 0q0-9 8-12z', l: 'M9.2 22h21.6a12 12 0 0 1-21.6 0z', n: 'M16 6h8', cork: 'M15 2h10v5H15z', hl: 'M12 20q1-4 5-6' },
    greater: { g: 'M15 5h10v5q10 4 10 14a15 15 0 0 1-30 0q0-10 10-14z', l: 'M5.4 21h29.2a15 15 0 0 1-29.2 3z', n: 'M14 10h12', cork: 'M14 1h12v5H14z', hl: 'M10 19q2-5 6-7', gold: 1 },
    tonic: { g: 'M17 4h6v8l3 4v20a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V16l3-4z', l: 'M14 22h12v14a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z', n: 'M17 12h6', cork: 'M16 1h8v5h-8z', hl: 'M17 19v14' },
    draught: { g: 'M16 5h8v6h6a2 2 0 0 1 2 2v23a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2h6z', l: 'M8 21h24v15a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z', n: 'M16 11h8', cork: 'M15 2h10v5H15z', hl: 'M12 16v16' },
    antidote: { g: 'M17 5h6v7q10 8 10 16a13 13 0 0 1-26 0q0-8 10-16z', l: 'M7.6 25h24.8a13 13 0 0 1-24.8 3z', n: 'M17 12h6', cork: 'M16 2h8v5h-8z', hl: 'M12 24q1-5 6-9' },
    holy: { g: 'M17 6h6v5l5 5v18q0 5-8 5t-8-5V16l5-5z', l: 'M12 22h16v12q0 5-8 5t-8-5z', n: 'M17 11h6', cork: 'M18 0l2 2 2-2v6h-4z', hl: 'M15 18v14', cross: 1 },
    bloodtonic: { g: 'M16 5h8v6l7 5v14l-7 7h-8l-7-7V16l7-5z', l: 'M9 22h22v8l-7 7h-8l-7-7z', n: 'M16 11h8', cork: 'M15 2h10v5H15z', hl: 'M12 18v10' },
    firebomb: { g: 'M20 10a13 13 0 1 1-0.1 0z', l: 'M7.2 25a13 13 0 0 0 25.6 0z', n: '', cork: 'M17 6h6v5h-6z', hl: 'M11 19q2-5 7-6', fuse: 1 }
  };
  const S = SH[k] || SH.potion;
  const clip = `bclip${k}${WF.ART._b = (WF.ART._b || 0) + 1}`;
  return `<svg class="btl" viewBox="0 0 40 42" width="${size}" height="${size}" aria-hidden="true"><defs><clipPath id="${clip}"><path d="${S.g}"/></clipPath></defs>
    <ellipse cx="20" cy="39.5" rx="11" ry="2" fill="#0003"/>
    <g clip-path="url(#${clip})"><rect x="0" y="0" width="40" height="42" fill="${c}" opacity=".18"/><path class="liq" d="${S.l}" fill="${c}"/><path d="${S.l}" fill="#000" opacity=".18" transform="translate(0 4)"/>
    <circle class="bub" cx="16" cy="32" r="1.4" fill="#fff" opacity=".6"/><circle class="bub b2" cx="23" cy="34" r="1" fill="#fff" opacity=".6"/><circle class="bub b3" cx="20" cy="30" r=".8" fill="#fff" opacity=".6"/></g>
    <path d="${S.g}" ${glass}/>${S.hl ? `<path d="${S.hl}" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>` : ''}
    <path d="${S.cork}" fill="#a8855a" stroke="#2a1d0e" stroke-width="1.4"/>${S.gold ? '<path d="M14 10h12" stroke="#c9a253" stroke-width="2.4"/>' : ''}
    ${S.cross ? '<path d="M20 25v8M17 28h6" stroke="#fff8d0" stroke-width="1.8" stroke-linecap="round"/>' : ''}${S.fuse ? '<path d="M20 6q2-4 6-3" stroke="#5a3d22" stroke-width="1.4" fill="none"/><circle class="spark" cx="26" cy="3" r="1.8" fill="#ffd36a"/>' : ''}</svg>`;
};

/* Gear art: full-colour item pictures for slots, loot and shops. Material and rarity show in the drawing. */
WF.ART.gear = (it, size = 40) => {
  const I = WF.Items.info(it.base), k = it.base === 'totem' ? 'totem' : I.icon, wt = I.wt || I.mat;
  const RG = { uncommon: '#5fd07a', rare: '#5aaaf8', epic: '#c48aff' }[it.r], gold = it.r === 'rare' || it.r === 'epic';
  const O = 'stroke="#2a1d0e" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
  const p = (d, c, extra = '') => `<path d="${d}" fill="${c}" ${O} ${extra}/>`;
  const ln = (d, c, w = 2, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const thick = (d, c, w) => ln(d, '#2a1d0e', w + 2.4) + ln(d, c, w);
  const STEEL = '#c4ccd4', STEELD = '#6a7480', WOOD = '#8a5a2b', LEATH = '#9a6a3a', TRIM = gold ? '#e8c877' : '#9aa3ab';
  const CLOTH = { common: '#a89a7a', uncommon: '#5f8a4a', rare: '#4a6aa8', epic: '#7a4aa8' }[it.r] || '#a89a7a';
  const MAT = wt === 'plate' ? STEEL : wt === 'leather' ? LEATH : CLOTH, MATD = wt === 'plate' ? STEELD : '#00000033';
  const gem = (x, y, r = 2.6) => RG ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${RG}" stroke="#2a1d0e" stroke-width="1.1"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="#fff" opacity=".8"/>` : '';
  const D = {
    sword: () => p('M31 4L36 9L16 29L11 24Z', STEEL) + ln('M33.5 6.5L13.5 26.5', '#fff', 1.2, .7) + thick('M8 21L19 32', TRIM, 3) + thick('M12 28L6 34', LEATH, 3.4) + `<circle cx="5" cy="35" r="2.6" fill="${TRIM}" ${O}/>` + gem(13.5, 26.5, 2.2),
    greatsword: () => p('M34 2L38 6L15 29L11 25Z', STEEL) + ln('M36 4L13 27', '#fff', 1.2, .7) + thick('M7 21L19 33', TRIM, 3.4) + thick('M12 30L5 37', LEATH, 3.6) + gem(13, 27, 2.4),
    axe: () => thick('M9 35L29 9', WOOD, 3.4) + p('M22 7Q31 1 37 11Q35 21 27 20L25 15L23 12Z', STEEL) + ln('M31 4Q37 9 34 18', '#fff', 1.3, .7) + gem(26, 13),
    greataxe: () => thick('M7 37L31 7', WOOD, 3.6) + p('M26 4Q36 -1 38 11Q32 12 28 10Z', STEEL) + p('M22 9Q14 2 26 3Z', STEEL) + p('M24 14Q30 22 38 18Q33 9 28 10Z', STEEL) + gem(27, 9),
    mace: () => thick('M8 34L24 18', WOOD, 3.4) + `<circle cx="27" cy="14" r="7" fill="${STEEL}" ${O}/>` + p('M27 4l2 3h-4zM37 14l-3 2v-4zM27 24l-2-3h4zM17 14l3-2v4z', STEELD) + `<circle cx="25" cy="12" r="2" fill="#fff" opacity=".6"/>` + gem(27, 14, 2),
    hammer: () => thick('M9 35L25 15', WOOD, 3.4) + p('M19 5L35 18L29 25L13 12Z', STEEL) + ln('M21 7L33 17', '#fff', 1.3, .6) + p('M16 9L13 12L19 17L22 14Z', TRIM) + gem(24, 15),
    dagger: () => p('M29 7L33 11L19 25L15 21Z', STEEL) + ln('M31 9L17 23', '#fff', 1.1, .7) + thick('M12 18L22 28', TRIM, 2.8) + thick('M16 24L10 30', LEATH, 3) + `<circle cx="9" cy="31" r="2.2" fill="${TRIM}" ${O}/>` + gem(17, 23, 1.8),
    bow: () => thick('M13 3Q40 20 13 37', WOOD, 3.4) + ln('M13 3L13 37', '#efe3c6', 1.1) + thick('M5 20L33 20', '#8a6a3a', 1.6) + p('M33 20l-5-3v6z', STEEL) + p('M5 20l-3-3h5l2 3-2 3H2z', '#c8584a') + (gold ? `<path d="M22 11l3 2M22 29l3-2" stroke="${TRIM}" stroke-width="2.4"/>` : '') + gem(25, 20, 2),
    crossbow: () => thick('M20 9L20 37', WOOD, 4.4) + thick('M5 15Q20 5 35 15', STEEL, 2.6) + ln('M5 15L20 21L35 15', '#efe3c6', 1.1) + thick('M20 3L20 24', '#8a6a3a', 1.4) + p('M20 3l-3 4h6z', STEEL) + gem(20, 30, 2.2),
    staff: () => thick('M9 37L27 11', WOOD, 3.4) + ln('M24 9Q22 4 27 3M32 13Q36 12 36 7', '#6b4a2b', 2) + `<circle cx="30" cy="8" r="5.4" fill="${RG || '#7ab8ff'}" ${O}/><circle cx="28.4" cy="6.4" r="1.8" fill="#fff" opacity=".85"/><circle cx="30" cy="8" r="10" fill="${RG || '#7ab8ff'}" opacity=".18"/>`,
    wand: () => thick('M11 31L27 15', WOOD, 3) + thick('M11 31L15 27', TRIM, 3) + p('M29 6l1.6 4.4 4.4 1.6-4.4 1.6L29 18l-1.6-4.4-4.4-1.6 4.4-1.6z', RG || '#ffe9a0') + `<circle cx="29" cy="12" r="8" fill="${RG || '#ffe9a0'}" opacity=".2"/>`,
    totem: () => thick('M20 14L20 37', WOOD, 4) + p('M12 4h16v12H12z', '#7a5a2b') + `<circle cx="16.5" cy="9" r="1.8" fill="${RG || '#9fd87a'}"/><circle cx="23.5" cy="9" r="1.8" fill="${RG || '#9fd87a'}"/>` + ln('M16 13h8', '#2a1d0e', 1.4) + p('M10 6l2-3v4zM30 6l-2-3v4z', '#5f8a3e') + ln('M14 22Q20 25 26 22', '#5f8a3e', 2),
    shield: () => p('M20 3L35 8V19Q35 30 20 37Q5 30 5 19V8Z', gold ? '#2f5aa8' : WOOD) + p('M20 7L31 11V19Q31 27 20 33Q9 27 9 19V11Z', gold ? '#3c6fc0' : '#a8743a', 'stroke-width="0"') + ln('M20 3L35 8V19Q35 30 20 37Q5 30 5 19V8Z', TRIM, 2.2) + `<circle cx="20" cy="19" r="4.2" fill="${TRIM}" ${O}/>` + gem(20, 19, 2) + ln('M9 11L14 9', '#fff', 1.4, .6),
    helm: () => wt === 'plate' ? p('M8 26V18Q8 6 20 5Q32 6 32 18V26H24V20H16V26Z', STEEL) + p('M10 17H30V21H10Z', '#1a1f26') + ln('M20 5V16', STEELD, 1.4) + ln('M12 12Q14 8 18 7', '#fff', 1.4, .7) + (gold ? ln('M8 24H32', TRIM, 2) : '') + gem(20, 9, 2) + p('M20 5Q22 0 27 1Q24 3 22 6Z', RG || '#c8584a')
      : wt === 'leather' ? p('M8 25Q8 8 20 8Q32 8 32 25Z', LEATH) + p('M5 24H35V28H5Z', '#5a3d22') + `<path d="M20 9V24M12 13Q16 10 20 10" stroke="#e8c8a0" stroke-width="1" stroke-dasharray="2 2" fill="none"/>` + ln('M11 19Q12 13 16 11', '#fff', 1.3, .4) + gem(20, 26, 1.8)
      : p('M6 34Q5 10 20 4Q35 10 34 34Z', CLOTH) + `<ellipse cx="20" cy="23" rx="7.5" ry="9" fill="#1a120a"/>` + ln('M10 14Q14 8 20 6', '#fff', 1.3, .4) + ln('M7 34Q20 30 33 34', TRIM, 1.6) + gem(20, 34, 2.2),
    crown: () => p('M6 30L8 12L14 20L20 8L26 20L32 12L34 30Z', '#e8c877') + p('M6 30H34V35H6Z', '#c9a253') + `<circle cx="20" cy="26" r="2.6" fill="#c8584a" ${O}/><circle cx="12" cy="27" r="1.8" fill="#5aaaf8"/><circle cx="28" cy="27" r="1.8" fill="#5fd07a"/>`,
    chest: () => p('M11 6L20 9L29 6L35 12L31 18V35H9V18L5 12Z', MAT) + (wt === 'plate' ? p('M5 12Q7 4 14 6L13 14Z', STEEL) + p('M35 12Q33 4 26 6L27 14Z', STEEL) + ln('M20 10V33M12 22H28', MATD, 1.2) + ln('M12 18Q13 12 17 11', '#fff', 1.4, .6)
      : wt === 'leather' ? ln('M20 10V34', '#5a3d22', 1.4) + `<path d="M11 18V33M29 18V33" stroke="#e8c8a0" stroke-width="1" stroke-dasharray="2 2"/>` + p('M9 26H31V29H9Z', '#5a3d22')
      : p('M16 8L20 15L24 8Z', '#e9dcbc') + ln('M9 26Q20 30 31 26', TRIM, 2) + ln('M13 20Q12 28 12 34M27 20Q28 28 28 34', '#00000044', 1.2)) + (gold ? ln('M9 35H31', TRIM, 2.4) : '') + gem(20, 20),
    legs: () => p('M10 5H30L32 36H23L20 17L17 36H8Z', MAT) + p('M10 5H30V10H10Z', wt === 'plate' ? STEELD : '#5a3d22') + (wt === 'plate' ? p('M10 22h8v5h-8zM22 22h8v5h-8z', STEEL) + ln('M12 12V20M28 12V20', '#fff', 1.2, .5) : ln('M14 13V33M26 13V33', '#00000033', 1.2)) + gem(20, 7.5, 1.8),
    glove: () => p('M10 36V20L7 14L10 12L13 16V6Q13 4 15 4Q17 4 17 6V14V4Q17 2 19 2Q21 2 21 4V14V5Q21 3 23 3Q25 3 25 5V15V8Q25 6 27 6Q29 6 29 8V24L26 36Z', MAT) + p('M10 30H27V36H10Z', wt === 'plate' ? STEELD : '#5a3d22') + (gold ? ln('M10 30H27', TRIM, 2) : '') + gem(18.5, 23),
    boot: () => p('M11 3H24V22L34 27Q36 29 35 33H8V24Z', MAT) + p('M8 31H35V35H8Z', '#3b2a16') + p('M11 3H24V8H11Z', wt === 'plate' ? STEELD : '#5a3d22') + (wt === 'plate' ? ln('M13 12V20', '#fff', 1.3, .5) : `<path d="M14 11H21M14 15H21M14 19H21" stroke="#e8c8a0" stroke-width="1"/>`) + gem(17.5, 5.5, 1.8),
    cloak: () => p('M13 4H27L31 12L36 36Q20 39 4 36L9 12Z', CLOTH) + p('M13 4H27L29 9Q20 12 11 9Z', '#00000033', 'stroke-width="0"') + ln('M14 14Q12 26 11 35M26 14Q28 26 29 35M20 13V37', '#00000033', 1.3) + `<circle cx="20" cy="8" r="3.4" fill="${TRIM}" ${O}/>` + gem(20, 8, 1.8),
    amulet: () => ln('M8 3Q20 22 32 3', TRIM, 1.6) + `<path d="M8 3Q20 22 32 3" fill="none" stroke="#2a1d0e" stroke-width=".6" stroke-dasharray="1 2"/>` + p('M20 17L28 25L20 37L12 25Z', '#e8c877') + `<circle cx="20" cy="26" r="4.4" fill="${RG || '#c8584a'}" ${O}/><circle cx="18.6" cy="24.6" r="1.4" fill="#fff" opacity=".85"/>`,
    ring: () => `<ellipse cx="20" cy="25" rx="11" ry="10" fill="none" stroke="#2a1d0e" stroke-width="6.4"/><ellipse cx="20" cy="25" rx="11" ry="10" fill="none" stroke="#e8c877" stroke-width="3.6"/>` + ln('M11 21Q13 17 17 16', '#fff', 1.2, .8) + p('M14 13L20 5L26 13L20 17Z', RG || '#c8584a') + ln('M17 11L20 7', '#fff', 1.2, .8)
  };
  const body = (D[k] || D.ring)();
  return `<svg class="gear" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><ellipse cx="20" cy="37.5" rx="12" ry="2" fill="#0003"/>${body}</svg>`;
};
