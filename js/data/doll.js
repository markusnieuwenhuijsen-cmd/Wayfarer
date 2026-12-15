/* The hero as a paper doll: an ordinary traveller in shirt and trousers, with every piece of
   equipment drawn on top. Each armour weight × slot, cloaks, amulets, crowns, every weapon type
   and every shield tier has its own look. Item level picks the material colour, rarity the trim,
   and an element (frost, fire, holy…) makes a weapon glow.
   Layers, back to front: cloak · legs · torso · amulet · arms · head · weapons · hands.
   The leg groups (.lg.l / .lg.r) are animated by the walk cycle in game.css. */
var WF = globalThis.WF = globalThis.WF || {};
(() => {
  const { s, f, l, circ, ell, ground, svg, O } = WF.SPRITES._h;

  const LOOKS = {
    skin: ['#f1d3b8', '#e0b08a', '#c68a5e', '#8e5b3a', '#5e3b24'],
    hair: ['#2a1d14', '#5a3a20', '#a86a32', '#d9b46a', '#b8b0a4', '#8a2e1a'],
    style: ['Short', 'Long', 'Tied', 'Shaved'],
    beard: ['None', 'Stubble', 'Full']
  };
  const BASE = { shirt: '#d3c6a6', trousers: '#5e4b36', shoes: '#3b2a1a', belt: '#4a3220' };
  const METAL = ['#8d949a', '#bcc5cd', '#555b64', '#e2ebf5'];
  const WOOD = ['#8a5a2b', '#b08a5a', '#4e3a2a', '#6a4a72'];
  const LEATHER = ['#7a5a3a', '#8a5530', '#5f4a30', '#5a2a30'];
  const DYE = { common: '#8b7d6b', uncommon: '#3f6e45', rare: '#2f4d8a', epic: '#5b3a86' };
  const TRIM = { common: null, uncommon: '#7fcf72', rare: '#6ab0ff', epic: '#d29bff' };
  const GLOW = { fire: 'R', frost: 'B', storm: 'B', holy: 'Y', nature: 'G', arcane: 'P' };
  const GLOWC = { R: '#ffb07a', B: '#cdefff', Y: '#fff1b0', G: '#d8ffb0', P: '#f0d0ff' };
  const NAMED = { emberweave_robes: { dye: '#8e2a1e' }, heart_elderwood: { gem: '#7fe08a' }, dawnsever: { metal: '#f2e3b0' }, nightweavers_fang: { metal: '#4a3a5e' }, frostveil_blade: { metal: '#d8f0ff' }, stormforged_warhammer: { metal: '#7c8aa0' }, oathkeepers_bulwark: { metal: '#c9a253' } };

  const tier = it => Math.min(3, Math.floor(((it && it.ilvl) || 1) - 1) / 8 | 0);
  const N = it => (it && it.named && NAMED[it.named]) || {};
  const metal = it => N(it).metal || METAL[tier(it)];
  const wood = it => WOOD[tier(it)];
  const leather = it => LEATHER[tier(it)];
  const dye = it => N(it).dye || DYE[it.r];
  const trim = it => TRIM[it.r];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = x => Math.max(0, Math.min(255, Math.round(x * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => c(v).toString(16).padStart(2, '0')).join(''); };
  const glow = (x, y, r, g) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#wfGlow${g})"/>`;
  const sheen = (d, op = .22) => f(d, '#fff', op);
  const stitch = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray="2 2" opacity=".7"/>`;
  const gem = (x, y, r, c) => c ? circ(x, y, r, c, 1.2) + `<circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .35}" fill="#fff" opacity=".7"/>` : '';

  /* ---------- cloak (back) ---------- */
  function cloak(it) {
    if (!it) return '';
    const c = it.r === 'common' ? ['#6b5a46', '#5a5040', '#4a4038', '#3a3440'][tier(it)] : dye(it);
    return s('M70 76Q58 124 52 174Q100 186 148 174Q142 124 130 76Q100 70 70 76Z', c) +
      f('M58 160Q100 172 142 160L148 174Q100 186 52 174Z', shade(c, .75)) + (trim(it) ? l('M53 172Q100 184 147 172', trim(it), 2.2) : '');
  }
  const cloakFront = it => it ? s('M74 74Q100 86 126 74Q122 68 100 68Q78 68 74 74Z', it.r === 'common' ? '#6b5a46' : dye(it), 1.8) + gem(100, 80, 3.4, trim(it) || '#b08d57') : '';

  /* ---------- legs and feet ---------- */
  const LEG = { l: 'M86 136Q81 158 83 180H96Q97 160 99 140Z', r: 'M101 140Q103 160 104 180H117Q119 158 114 136Z' };
  function leg(side, legs, feet) {
    let o = '';
    if (!legs) o += s(LEG[side], BASE.trousers);
    else if (legs.wt === 'cloth') o += s(LEG[side], dye(legs)) + (trim(legs) ? l(side === 'l' ? 'M84 176L88 140' : 'M116 176L112 140', trim(legs), 1.4, .8) : '');
    else if (legs.wt === 'leather') o += s(LEG[side], leather(legs)) + ell(side === 'l' ? 90 : 110, 156, 6, 7, shade(leather(legs), .75), 1.6) + l(side === 'l' ? 'M85 168L96 168' : 'M104 168L115 168', shade(leather(legs), .6), 1.2);
    else o += s(LEG[side], metal(legs)) + l(side === 'l' ? 'M86 140L84 176' : 'M106 140L107 176', '#fff', 1.4, .4) + l(side === 'l' ? 'M84 148H97M83 166H96' : 'M103 148H115M104 166H117', shade(metal(legs), .6), 1.4) + circ(side === 'l' ? 90 : 110, 156, 5.5, shade(metal(legs), 1.08), 1.6) + (trim(legs) ? gem(side === 'l' ? 90 : 110, 156, 1.8, trim(legs)) : '');
    const L = side === 'l';
    if (!feet) o += s(L ? 'M78 182H98V174H80Z' : 'M102 182H122L120 174H104Z', BASE.shoes, 1.6);
    else if (feet.wt === 'cloth') o += s(L ? 'M76 182H98V176H82Q77 176 76 180Z' : 'M102 182H124Q123 176 118 176H104Z', dye(feet), 1.6);
    else if (feet.wt === 'leather') o += s(L ? 'M81 162L79 182H99L98 162Z' : 'M102 162L101 182H121L119 162Z', leather(feet), 1.6) + s(L ? 'M80 160H99V166H80Z' : 'M101 160H120V166H101Z', shade(leather(feet), 1.2), 1.4);
    else o += s(L ? 'M78 182H99V168H81Z' : 'M101 182H122L119 168H102Z', metal(feet), 1.6) + l(L ? 'M80 174H99M80 178H99' : 'M101 174H120M101 178H121', shade(metal(feet), .55), 1);
    return `<g class="lg ${side}">${o}</g>`;
  }

  /* ---------- torso ---------- */
  const TORSO = 'M72 78Q100 69 128 78Q132 108 125 140Q100 148 75 140Q68 108 72 78Z';
  function torso(ch, look) {
    const skin = LOOKS.skin[look.skin] || LOOKS.skin[1];
    const belt = (c = BASE.belt, b = '#c9a253') => s('M74 118Q100 124 126 118V126Q100 132 74 126Z', c, 1.8) + s('M96 119H104V128H96Z', b, 1.2);
    if (!ch) return s(TORSO, BASE.shirt) + f('M93 75L100 90L107 75Z', skin) + l('M96 80L104 84M96 86L104 82', '#7a6a50', 1) + l('M86 100Q100 106 114 100M80 110Q84 124 80 136M120 110Q116 124 120 136', shade(BASE.shirt, .82), 1.2) + belt();
    if (ch.wt === 'cloth') {
      const c = dye(ch), t = trim(ch) || '#c9a253';
      return s('M70 76Q100 64 130 76L148 176Q100 186 52 176Z', c) + f('M93 80H107L112 178H88Z', shade(c, .8)) +
        sheen('M74 80Q84 74 90 78L76 170Q64 168 58 166Z', .1) + l('M66 120Q62 150 60 170M134 120Q138 150 140 170', shade(c, .75), 1.2, .7) + l('M54 172Q100 182 146 172', t, 2.5) + l('M93 80V176M107 80V176', t, 1.2, .7) + s('M78 74Q100 88 122 74L118 70Q100 80 82 70Z', shade(c, .85), 1.6) + belt(shade(c, .6), t);
    }
    if (ch.wt === 'leather') {
      const c = leather(ch);
      return s(TORSO, BASE.shirt) + s('M74 80Q88 72 96 76L97 142Q84 146 75 141Z', c) + s('M126 80Q112 72 104 76L103 142Q116 146 125 141Z', c) +
        l('M96 84L104 90M104 84L96 90M96 96L104 102M104 96L96 102M96 108L104 114M104 108L96 114', shade(c, .55), 1.2) +
        l('M78 90Q80 120 77 138M122 90Q120 120 123 138', shade(c, .7), 1, .8) + stitch('M77 84Q87 77 94 80V138M123 84Q113 77 106 80V138', shade(c, 1.45)) + sheen('M78 84Q86 78 92 80L90 100Q82 100 78 96Z', .14) + (trim(ch) ? l('M75 141Q86 146 97 142M103 142Q114 146 125 141', trim(ch), 1.6) : '') + belt();
    }
    const m = metal(ch);
    const chain = ch.named === 'reinforced_chainmail';
    return s('M70 78Q100 66 130 78L128 142Q100 152 72 142Z', m) +
      (chain ? l('M76 90H124M75 100H125M75 110H125M75 120H125M75 130H125', shade(m, .7), 1.2, .8) : l('M100 74V144', shade(m, 1.15), 2.4) + l('M78 98Q100 106 122 98', shade(m, .65), 1.4)) +
      sheen('M76 84Q86 76 96 76L94 138Q84 140 76 134Z', .2) + l('M78 82Q90 76 98 76', '#fff', 1.6, .55) +
      (ch.r !== 'common' ? s('M86 104H114L111 150Q100 156 89 150Z', shade(dye(ch), .9), 1.8) + l('M100 112V144M92 124H108', trim(ch), 2.2) : '') + belt('#3a2a1c');
  }
  function amulet(it) {
    if (!it) return '';
    const c = N(it).gem || trim(it) || '#c9a253';
    return l('M88 76Q100 94 112 76', '#c9a253', 1.2) + (it.r === 'epic' ? glow(100, 94, 9, 'Y') : '') + gem(100, 94, 3.6, c);
  }

  /* ---------- arms ---------- */
  const ARM = { l: 'M74 80Q58 92 54 120L64 124Q66 106 78 96Z', r: 'M126 80Q142 92 146 120L136 124Q134 106 122 96Z' };
  const BELL = { l: 'M74 80Q54 92 48 128L68 128Q68 106 78 96Z', r: 'M126 80Q146 92 152 128L132 128Q132 106 122 96Z' };
  function arms(ch, hands) {
    let o = '';
    for (const side of ['l', 'r']) {
      if (!ch) o += s(ARM[side], BASE.shirt);
      else if (ch.wt === 'cloth') o += s(BELL[side], dye(ch)) + (trim(ch) ? l(side === 'l' ? 'M49 126L67 126' : 'M133 126L151 126', trim(ch), 2) : '');
      else if (ch.wt === 'leather') o += s(ARM[side], BASE.shirt) + s(side === 'l' ? 'M62 76Q74 72 80 80L76 92Q66 88 60 86Z' : 'M138 76Q126 72 120 80L124 92Q134 88 140 86Z', leather(ch), 1.6);
      else o += s(ARM[side], shade(metal(ch), .92)) + l(side === 'l' ? 'M57 106L67 110' : 'M143 106L133 110', shade(metal(ch), .6), 1.2) +
        s(side === 'l' ? 'M56 74Q60 60 80 64L82 86L58 92Z' : 'M144 74Q140 60 120 64L118 86L142 92Z', metal(ch)) + l(side === 'l' ? 'M60 72Q64 64 76 66' : 'M140 72Q136 64 124 66', '#fff', 1.6, .5) + l(side === 'l' ? 'M58 82L81 76' : 'M142 82L119 76', shade(metal(ch), .65), 1.2) + (trim(ch) ? l(side === 'l' ? 'M60 88L80 82' : 'M140 88L120 82', trim(ch), 1.6) : '');
      if (hands && hands.wt === 'leather') o += s(side === 'l' ? 'M53 108L66 112L64 123L52 119Z' : 'M147 108L134 112L136 123L148 119Z', leather(hands), 1.6);
    }
    return o;
  }
  function hand(side, look, hands, ring) {
    const x = side === 'l' ? 59 : 141, y = 124, skin = LOOKS.skin[look.skin] || LOOKS.skin[1];
    let o;
    if (!hands || hands.wt === 'leather') o = circ(x, y, 6, skin, 1.4);
    else if (hands.wt === 'cloth') o = circ(x, y, 6.3, dye(hands), 1.4);
    else o = s(side === 'l' ? 'M51 114L67 116L66 122L52 120Z' : 'M149 114L133 116L134 122L148 120Z', shade(metal(hands), 1.05), 1.4) + circ(x, y + 1, 7, metal(hands), 1.4);
    if (ring && (!hands || hands.wt === 'leather')) o += circ(x + (side === 'l' ? 3 : -3), y + 3, 1.8, trim(ring) || '#c9a253', .8);
    return o;
  }

  /* ---------- head ---------- */
  const FACE = 'M100 36Q118 38 118 54Q116 68 100 70Q84 68 82 54Q82 38 100 36Z';
  function head(look, hd) {
    const skin = LOOKS.skin[look.skin] ?? LOOKS.skin[1], hair = LOOKS.hair[look.hair] ?? LOOKS.hair[1], st = look.style | 0, bd = look.beard | 0;
    const helm = hd && hd.wt === 'plate', hood = hd && hd.wt === 'cloth';
    let o = '';
    if (hood) o += s('M72 62Q70 30 100 28Q130 30 128 62L128 80H72Z', shade(dye(hd), .7));
    else if (st === 1) o += s('M80 50Q78 30 100 30Q122 30 120 50L126 90Q114 86 112 66H88Q86 86 74 90Z', hair);
    o += s('M94 62H106V78H94Z', skin, 1.6);
    if (!helm) {
      o += ell(82, 56, 3.4, 5, skin, 1.4) + ell(118, 56, 3.4, 5, skin, 1.4) + s(FACE, skin);
      o += f('M87 61a4 2.4 0 1 0 8 0a4 2.4 0 1 0-8 0ZM105 61a4 2.4 0 1 0 8 0a4 2.4 0 1 0-8 0Z', '#e07a6a', .25) + f('M89.5 55a3.5 2.6 0 1 0 7 0a3.5 2.6 0 1 0-7 0ZM103.5 55a3.5 2.6 0 1 0 7 0a3.5 2.6 0 1 0-7 0Z', '#fff', .9) + l('M98 56Q100 61 102 59', shade(skin, .75), 1.2);
      o += circ(93, 55, 2, '#1b130c', .1) + circ(107, 55, 2, '#1b130c', .1) + f('M92.3 54.2a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0-1.6 0ZM106.3 54.2a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0-1.6 0Z', '#fff', .8);
      o += l('M89 50L96 49M104 49L111 50', shade(hair, .9), 1.8) + l('M96 64Q100 66 104 64', shade(skin, .6), 1.4);
      if (bd === 1) o += f('M85 58Q86 70 100 72Q114 70 115 58Q112 68 100 69Q88 68 85 58Z', hair, .55);
      if (bd === 2) o += s('M84 56Q86 84 100 86Q114 84 116 56Q112 66 100 66Q88 66 84 56Z', hair, 1.8) + f('M95 63Q100 61 105 63Q100 66 95 63Z', skin);
      if (!hood) {
        if (st === 3) o += f('M83 50Q82 36 100 35Q118 36 117 50Q112 42 100 42Q88 42 83 50Z', hair, .45);
        else o += (st === 2 ? circ(100, 27, 7.5, hair, 1.8) + l('M94 32Q100 35 106 32', shade(hair, .6), 2) : '') +
          s('M81 55Q76 34 92 29Q100 26 108 29Q124 34 119 55Q117 47 114 42Q111 48 106 44Q102 49 98 44Q93 49 90 43Q85 47 81 55Z', hair) +
          l('M88 33Q95 30 102 31M92 37Q99 34 108 36', shade(hair, 1.55), 1.4, .55) + l('M96 44Q97 40 100 38M105 43Q107 39 110 39', shade(hair, .7), 1.1, .6);
      }
    }
    if (!hd) return o;
    if (hood) return o + s('M100 26Q130 28 130 64Q122 42 100 42Q78 42 70 64Q72 28 100 26Z', dye(hd)) + (trim(hd) ? l('M74 58Q78 40 100 40Q122 40 126 58', trim(hd), 1.6) : '');
    if (hd.wt === 'leather') return o + s('M81 47Q81 29 100 29Q119 29 119 47Z', leather(hd)) + stitch('M100 30V46M86 44Q86 34 100 32', shade(leather(hd), 1.45)) + l('M79 47H121', shade(leather(hd), .6), 3) + (trim(hd) ? f('M114 34l8-10 2 3-7 9Z', trim(hd)) : '');
    if (helm) {
      const m = metal(hd);
      return o + s('M100 24Q123 26 123 50Q123 72 100 74Q77 72 77 50Q77 26 100 24Z', m) + f('M83 47H117V53H83Z', '#05070a') + l('M100 28V72', shade(m, .7), 1.5) + sheen('M84 40Q86 30 96 27L95 44H84Z', .28) + l('M80 56Q80 66 88 70', '#fff', 1.2, .35) +
        l('M86 60l2 2M92 60l2 2M106 60l2 2M112 60l2 2', '#05070a', 1.4) + (hd.r !== 'common' ? s('M100 24Q108 4 126 6Q114 12 111 26Z', shade(dye(hd), 1.2), 1.6) : '');
    }
    /* crown */
    return o + s('M83 40L85 25L92 33L100 20L108 33L115 25L117 40Z', '#e6c34d', 1.8) + gem(100, 33, 2.6, '#b3261e') + gem(88, 36, 1.8, '#3f8fe0') + gem(112, 36, 1.8, '#3f8fe0') + glow(100, 30, 14, 'Y');
  }

  /* ---------- weapons ---------- */
  const lineW = (d, c, w) => l(d, O, w + 2.4) + l(d, c, w);
  function weapon(it) {
    if (!it) return '';
    const b = it.base, m = metal(it), w = wood(it), t = trim(it), g = GLOW[it.el], gc = g && GLOWC[g];
    const halo = (d, wd) => g ? l(d, gc, wd, .35) : '';
    switch (b) {
      case 'sword1': return halo('M146 128L174 48', 12) + lineW('M146 126L174 48', gc || m, 4.5) + l('M150 116L172 54', '#fff', 1, .5) + s('M136 126L156 118L158 124L138 132Z', t || '#8a6a3a', 1.4) + lineW('M147 126L142 138', '#4a3220', 3.5) + gem(141, 140, 3.2, t || '#b08d57');
      case 'sword2': return halo('M154 116L157 8', 16) + s('M149 116L153 10L157 4L161 10L159 116Z', gc || m, 2) + l('M155 110L156 14', '#fff', 1, .5) + s('M134 114H172V121H134Z', t || '#8a6a3a', 1.6) + lineW('M154 122L152 146', '#3a2a1c', 4) + gem(152, 149, 3.8, t || '#b08d57');
      case 'axe': return lineW('M138 150L160 60', w, 4) + s('M152 64Q176 56 182 82Q170 78 158 86Z', gc || m) + l('M160 64Q174 66 178 78', '#fff', 1, .5) + s('M156 66L148 60L150 70Z', shade(m, .8), 1.2) + (t ? gem(157, 70, 2, t) : '');
      case 'greataxe': return lineW('M136 178L162 24', w, 4.5) + s('M158 30Q188 20 192 58Q178 52 165 58Z', gc || m) + s('M156 36Q134 24 126 58Q140 54 153 58Z', gc || m) + s('M153 26L166 22L168 34L155 38Z', shade(m, .7), 1.4) + (t ? gem(161, 30, 2.4, t) : '');
      case 'mace': return lineW('M142 136L157 82', w, 4) + s('M151 66L157 58L163 66L170 72L163 80L157 88L151 80L144 72Z', gc || m, 2) + circ(157, 73, 7.5, shade(m, 1.1), 1.6) + (t ? gem(157, 73, 2.4, t) : '');
      case 'warhammer': return lineW('M138 178L160 30', w, 5) + s('M140 26H178V48H140Z', gc || m) + s('M178 30L190 37L178 44Z', shade(m, .8), 1.6) + l('M146 26V48M172 26V48', shade(m, .6), 1.4) + (g ? glow(159, 37, 26, g) : '') + (t ? gem(159, 37, 3, t) : '');
      case 'dagger': return halo('M150 118L168 84', 10) + s('M148 116L166 82L170 86L152 120Z', gc || m, 1.6) + lineW('M141 115L157 124', t || '#8a6a3a', 2.6) + gem(143, 128, 2.4, t || '#5a3d22');
      case 'bow': return `<path d="M150 30Q186 96 150 162" fill="none" stroke="${O}" stroke-width="6.5" stroke-linecap="round"/><path d="M150 30Q186 96 150 162" fill="none" stroke="${w}" stroke-width="4" stroke-linecap="round"/>` + l('M150 30V162', '#efe3c6', 1) + (t ? l('M161 86Q168 96 161 106', t, 2.4) : '') + l('M150 96L182 96', '#d9cbb0', 1.6) + f('M182 96l-6-3v6Z', m);
      case 'crossbow': return s('M126 134L168 108L172 114L130 140Z', w, 1.8) + `<path d="M158 92Q178 100 184 126" fill="none" stroke="${O}" stroke-width="5.5" stroke-linecap="round"/><path d="M158 92Q178 100 184 126" fill="none" stroke="${m}" stroke-width="3" stroke-linecap="round"/>` + l('M158 92L170 111L184 126', '#efe3c6', 1) + lineW('M150 121L176 105', '#d9cbb0', 1.4) + (t ? gem(140, 129, 2.4, t) : '');
      case 'staff': { const sg = g || (t ? 'P' : 'B'); return lineW('M150 184L162 32', w, 4.5) + l('M156 112L157 100', shade(w, .6), 6) + glow(163, 24, 24, sg) + s('M156 30Q163 10 170 30Q163 38 156 30Z', shade(w, 1.1), 1.6) + circ(163, 24, 6.5, GLOWC[sg], 1.4); }
      case 'wand': { const sg = g || 'P'; return lineW('M144 128L164 92', w, 3.2) + (t ? l('M150 117L154 110', t, 4) : '') + glow(165, 90, 14, sg) + circ(165, 90, 3.6, GLOWC[sg], 1.2); }
      case 'totem': return lineW('M146 152L153 68', w, 4.5) + glow(153, 58, 20, 'G') + s('M143 70Q144 46 153 44Q162 46 163 70L159 80H147Z', shade(w, 1.15)) + f('M147 56h4v3h-4ZM155 56h4v3h-4Z', '#d8ffb0') + l('M148 66Q153 70 158 66', shade(w, .5), 1.4) +
        f('M142 52q-10-4-8-12q8 2 9 10ZM164 52q10-4 8-12q-8 2-9 10ZM152 44q-2-10 6-12q2 8-4 12Z', '#7fb04f') + (t ? gem(153, 76, 2.2, t) : '');
    }
    return '';
  }
  function offhand(it) {
    if (!it) return '';
    if (it.base === 'dagger') { const m = metal(it); return s('M52 126L34 160L38 162L56 128Z', m, 1.6) + lineW('M46 122L60 130', trim(it) || '#8a6a3a', 2.6); }
    if (it.base !== 'shield') return '';
    const k = tier(it), t = trim(it), m = N(it).metal;
    if (k === 0 && !m) return circ(46, 112, 24, '#8a5a2b') + l('M30 100V126M38 92V132M46 89V135M54 92V132M62 100V126', '#5a3a1c', 1.4, .8) + circ(46, 112, 24, 'none', 3) + (t ? `<circle cx="46" cy="112" r="21" fill="none" stroke="${t}" stroke-width="2"/>` : '') + circ(46, 112, 5.5, '#8d949a', 1.6);
    if (k === 1 && !m) return circ(46, 112, 24, '#8d949a') + `<circle cx="46" cy="112" r="19" fill="none" stroke="${t || '#5f666d'}" stroke-width="2.2"/>` + f('M34 101l2 2-2 2-2-2ZM58 101l2 2-2 2-2-2ZM34 121l2 2-2 2-2-2ZM58 121l2 2-2 2-2-2Z', '#5f666d') + circ(46, 112, 6.5, '#bcc5cd', 1.6);
    const c = m || (k === 2 ? '#bcc5cd' : '#555b64');
    return s('M24 90Q46 80 68 90V128Q48 152 24 128Z', c) + s('M30 96Q46 89 62 96V126Q47 142 30 126Z', t ? shade(dye(it), .9) : '#8e2a1e', 1.4) +
      sheen('M28 94Q38 88 46 88V136Q36 132 28 124Z', .16) +
      (k === 3 ? glow(46, 112, 18, 'B') + l('M46 100V124M38 108L54 116M54 108L38 116', '#cdefff', 2) : l('M46 98V130M34 110H58', m ? '#fff1b0' : '#e9dcbc', 3));
  }

  /* ---------- assembly ---------- */
  function doll(hero) {
    const e = hero.eq || {}, look = { ...WF.Char.LOOK, ...(hero.look || {}) }, two = e.main && WF.WEAPONS[e.main.base] && WF.WEAPONS[e.main.base].hands === 2;
    /* the best rarity worn sets an aura; rare and epic pieces catch the light now and then */
    const RK = { common: 0, uncommon: 1, rare: 2, epic: 3 }, best = Math.max(0, ...Object.values(e).filter(Boolean).map(it => RK[it.r] || 0));
    const aura = best >= 2 ? `<ellipse class="aura" cx="100" cy="183" rx="44" ry="9" fill="${best === 3 ? '#b67cf0' : '#5aa0f0'}" opacity=".35"/>` +
      (best === 3 ? [70, 100, 128].map((x, i) => `<circle class="mote" cx="${x}" cy="176" r="2.2" fill="#e8d0ff" style="animation-delay:${-i * 1.1}s"/>`).join('') : '') : '';
    const MP = { sword1: [164, 58], sword2: [150, 22], axe: [170, 70], greataxe: [178, 40], mace: [151, 75], warhammer: [153, 39], dagger: [158, 88], bow: [166, 98], crossbow: [172, 112], staff: [157, 26], wand: [159, 92], totem: [147, 60] };
    const GP = { main: MP[(e.main || {}).base] || [164, 60], chest: [116, 88], head: [112, 30], off: [36, 100], legs: [112, 150], back: [62, 150], amulet: [104, 92] };
    const star = (x, y, i) => `<path class="gl" d="M${x} ${y - 7}L${x + 1.6} ${y - 1.6}L${x + 7} ${y}L${x + 1.6} ${y + 1.6}L${x} ${y + 7}L${x - 1.6} ${y + 1.6}L${x - 7} ${y}L${x - 1.6} ${y - 1.6}Z" fill="#fff" style="animation-delay:${i * 1.3}s"/>`;
    const glints = Object.entries(GP).filter(([k]) => e[k] && RK[e[k].r] >= 2 && !(k === 'off' && two)).map(([k, [x, y]], i) => star(x, y, i)).join('');
    return aura + ground(46) + cloak(e.back) + leg('l', e.legs, e.feet) + leg('r', e.legs, e.feet) + torso(e.chest, look) + amulet(e.amulet) + cloakFront(e.back) +
      arms(e.chest, e.hands) + head(look, e.head) + `<g transform="translate(6 2)">${offhand(two ? null : e.off)}</g><g transform="translate(-6 2)">${weapon(e.main)}</g>` +
      hand('l', look, e.hands, e.ring2) + hand('r', look, e.hands, e.ring1) + glints;
  }
  const key = hero => JSON.stringify([hero.look || {}, ...WF.SLOTS.map(sl => { const it = (hero.eq || {})[sl.id]; return it ? [it.base, it.wt, it.r, tier(it), it.named, it.el] : 0; })]);

  Object.assign(WF.SPRITES, {
    LOOKS,
    doll: (hero, size, cls) => svg(doll(hero), size, cls),
    dollBust: (hero, size) => `<svg viewBox="54 0 92 92" ${size ? `width="${size}" height="${size}"` : ''} class="spr bust" aria-hidden="true">${doll(hero)}</svg>`,
    /* tight crop around the figure; weapons may reach outside (svg overflow is visible) */
    dollFit: (hero, h) => `<svg viewBox="40 12 120 176" ${h ? `height="${h}" width="${Math.round(h * 120 / 176)}"` : ''} class="spr fit" aria-hidden="true">${doll(hero)}</svg>`,
    dollKey: key
  });
})();
