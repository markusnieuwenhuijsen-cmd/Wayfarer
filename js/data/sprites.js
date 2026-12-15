/* Painted miniatures: full-colour figures for monsters, heroes and places.
   Every figure is drawn in a 200 × 200 box standing on the ground at y ≈ 182.
   Shapes get an automatic light-to-shadow overlay (wfShade), so flat colours read as volume. */
var WF = globalThis.WF = globalThis.WF || {};
WF.SPRITES = (() => {
  const O = '#1b130c';
  /* outlined, shaded shape */
  const s = (d, c, w = 2.4) => `<path d="${d}" fill="${c}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="url(#wfShade)"/>`;
  /* flat detail, no outline */
  const f = (d, c, op = 1) => `<path d="${d}" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  /* line */
  const l = (d, c = O, w = 2, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  /* glowing eye */
  const e = (x, y, r = 3, g = 'Y') => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#wfGlow${g})"/><circle cx="${x}" cy="${y}" r="${r}" fill="${{ Y: '#ffe9a0', R: '#ffb0a0', B: '#d8f6ff', G: '#e4ffb0', P: '#f0d0ff' }[g]}"/>`;
  const ground = (rx = 58) => `<ellipse cx="100" cy="183" rx="${rx}" ry="${rx * .17}" fill="url(#wfGround)"/>`;
  const ell = (cx, cy, rx, ry, c, w = 2.4) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${O}" stroke-width="${w}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#wfShade)"/>`;
  const circ = (cx, cy, r, c, w = 2.4) => ell(cx, cy, r, r, c, w);

  /* ---------- beasts ---------- */
  const wolf = (p) => ground(64) +
    s('M150 112Q178 102 190 76Q190 104 160 124Z', p.dark) +
    s('M128 126L140 152L134 180H146L152 150L146 124Z', p.dark) +
    s('M92 134L96 178H106L106 134Z', p.dark) +
    s('M62 98Q92 82 130 88Q160 94 162 118Q160 140 132 142L90 144Q64 140 58 120Z', p.fur) +
    f('M66 122Q90 136 128 132Q120 142 92 144Q70 140 66 122Z', p.belly, .55) +
    s('M118 128L126 156L120 180H132L140 152L136 126Z', p.fur) +
    s('M66 126L62 180H74L80 132Z', p.fur) +
    s('M60 70L68 50L78 64Z', p.dark) + f('M64 64L68 54L72 64Z', '#d9a8a0', .8) +
    s('M74 66L86 48L90 70Z', p.fur) +
    s('M38 74Q52 58 74 62Q92 68 94 88Q92 104 76 108Q64 104 56 96L30 94Q20 90 22 82Q26 76 38 74Z', p.fur) +
    s('M70 70L86 66L100 82L96 102L82 110Z', p.mane, 2) +
    f('M22 84Q20 90 30 94L54 96Q46 102 32 100Q20 96 22 84Z', p.belly, .6) +
    circ(23, 82, 4.2, '#140d08', 1.5) +
    l('M30 95L52 97', O, 2) + f('M36 95l2 5 2-5ZM44 96l2 5 2-5Z', '#f4ecd8') +
    e(53, 77, 2.6, p.eye);

  const spider = (p) => ground(66) +
    l('M78 120Q50 90 30 96Q20 110 14 140', p.leg, 6) + l('M80 130Q46 116 26 130Q18 150 20 176', p.leg, 6) +
    l('M122 120Q150 90 170 96Q180 110 186 140', p.leg, 6) + l('M120 130Q154 116 174 130Q182 150 180 176', p.leg, 6) +
    l('M78 120Q50 90 30 96Q20 110 14 140M80 130Q46 116 26 130Q18 150 20 176M122 120Q150 90 170 96Q180 110 186 140M120 130Q154 116 174 130Q182 150 180 176', O, 1.5, .6) +
    s('M100 84Q138 82 144 116Q148 150 118 160Q100 166 82 160Q52 150 56 116Q62 82 100 84Z', p.body) +
    f('M100 96L110 116L100 140L90 116Z', p.mark) + f('M92 128L100 148L108 128L100 136Z', p.mark, .7) +
    l('M84 142Q60 150 44 168Q40 176 44 180M116 142Q140 150 156 168Q160 176 156 180', p.leg, 6) +
    l('M84 142Q60 150 44 168Q40 176 44 180M116 142Q140 150 156 168Q160 176 156 180', O, 1.5, .6) +
    ell(100, 154, 26, 22, p.head) +
    l('M90 170Q86 178 92 180M110 170Q114 178 108 180', '#d8d0b8', 3) +
    e(92, 148, 3, 'R') + e(108, 148, 3, 'R') + e(96, 140, 2, 'R') + e(104, 140, 2, 'R');

  const bear = (p) => ground(70) +
    s('M44 104Q60 72 104 70Q148 68 166 96Q178 120 170 148L166 180H148L146 156H96L92 180H74L72 150Q50 140 44 104Z', p.fur) +
    s('M150 140L152 180H170L168 140Z', p.dark) +
    s('M56 140L58 180H78L80 144Z', p.fur) +
    f('M68 148Q100 160 140 154Q130 168 100 168Q76 164 68 148Z', p.dark, .45) +
    s('M30 84Q30 64 50 58Q62 54 72 60Q86 70 84 92Q80 108 62 110Q48 110 40 104Q30 98 30 84Z', p.fur) +
    circ(40, 58, 7, p.fur) + circ(66, 54, 7, p.fur) +
    s('M30 86Q22 90 24 98Q30 106 44 104Q50 96 44 88Z', p.muzzle) +
    circ(25, 92, 4, '#130c08', 1.4) + l('M28 101Q34 104 40 102', O, 1.6) +
    e(46, 76, 2.4, 'Y') + l('M58 168l4 8M66 168l4 8M150 168l4 8M158 168l4 8', '#e9dfc6', 2);

  const boar = (p) => ground(66) +
    s('M50 96Q66 74 104 74Q150 74 166 100Q176 120 166 140L160 178H146L144 150H94L90 178H76L74 148Q56 140 50 120Z', p.fur) +
    s('M150 132L154 178H166L164 132Z', p.dark) + s('M62 132L62 178H76L78 136Z', p.fur) +
    l('M70 80L74 66L80 78L86 62L92 76L98 60L104 74L110 60L114 76L122 64L126 80', p.bristle, 3) +
    s('M22 104Q28 80 54 80Q72 82 76 104Q76 124 56 128Q40 130 30 124L18 122Q12 114 22 104Z', p.fur) +
    s('M12 108Q8 118 18 124Q26 124 28 114Q24 106 12 108Z', p.snout) + circ(15, 114, 1.8, O, 1) + circ(21, 115, 1.8, O, 1) +
    s('M34 124Q20 126 18 110Q28 118 38 118Z', '#efe6cf', 1.6) +
    s('M44 82L52 66L60 86Z', p.dark) + e(40, 100, 2.4, 'R') + f('M168 110q12 -6 14 4', 'none') + l('M166 108Q180 100 178 116', p.dark, 3);

  /* ---------- humanoids ---------- */
  const goblin = (p) => ground(50) +
    s('M84 138L80 180H92L96 142Z', p.skin) + s('M110 140L114 180H126L120 138Z', p.skin) +
    s('M78 178H96V184H74ZM110 178H128L130 184H110Z', '#3b2a1a', 1.6) +
    s('M70 104Q100 92 130 104L134 150Q100 158 66 150Z', p.cloth) +
    l('M70 132Q100 140 132 132', '#3b2a1a', 4) + circ(100, 134, 3.5, '#c9a253', 1.2) +
    s('M70 108Q56 120 58 140L66 142Q68 126 78 116Z', p.skin) +
    s('M130 108Q148 116 150 132L142 136Q138 124 124 118Z', p.skin) +
    (p.weapon === 'axe' ? s('M146 132L160 92', '#5a3d22', 4) + s('M152 96Q170 84 176 100L162 108Z', '#9aa3ad', 2) : s('M144 132L160 104L164 106L150 136Z', '#b9c2cc', 1.8) + s('M140 132L150 128L152 136L142 140Z', '#5a3d22', 1.6)) +
    s('M64 62L30 48L58 82Z', p.skin) + s('M136 62L170 48L142 82Z', p.skin) +
    f('M58 62L40 54L58 74Z', '#c98a7a', .7) + f('M142 62L160 54L142 74Z', '#c98a7a', .7) +
    s('M100 40Q130 40 136 70Q136 98 100 104Q64 98 64 70Q70 40 100 40Z', p.skin) +
    (p.hood ? s('M62 74Q60 30 100 28Q140 30 138 74Q130 50 100 48Q70 50 62 74Z', p.hood) : s('M70 52Q100 30 130 52Q120 46 100 46Q80 46 70 52Z', p.helm || '#6b6f74')) +
    s('M96 70Q100 82 104 70L100 88Z', p.skinD, 1.6) +
    l('M84 92Q100 98 116 92', O, 2.2) + f('M88 92l3 5 3-4ZM106 93l3 4 3-5Z', '#f4ecd8') +
    e(85, 70, 3, 'Y') + e(115, 70, 3, 'Y') + l('M76 62L92 66M124 62L108 66', O, 2.4);

  const orc = (p) => ground(62) +
    s('M78 140L72 180H94L96 146Z', p.cloth) + s('M106 146L108 180H130L124 140Z', p.cloth) +
    s('M70 182H96V176H72ZM106 182H132L130 176H108Z', '#2b2218', 1.6) +
    s('M52 92Q100 70 148 92L150 150Q100 162 50 150Z', p.armor) +
    l('M60 110H140M58 128H142', '#2b2b2b', 2, .6) + circ(100, 118, 9, '#8a6a3a', 1.6) + circ(100, 118, 4, '#c9a253', 1) +
    s('M40 86Q44 72 62 74L66 92L46 100Z', p.pauldron) + s('M160 86Q156 72 138 74L134 92L154 100Z', p.pauldron) +
    s('M44 100Q30 120 34 146L48 146Q48 128 58 112Z', p.skin) +
    s('M156 100Q170 116 168 140L154 142Q152 124 142 112Z', p.skin) +
    l('M162 156L176 40', '#5a3d22', 5) + s('M170 52Q198 40 194 80Q186 72 174 74Z', '#a7b0b8', 2) + s('M172 52Q150 44 154 78Q160 70 170 72Z', '#8b939b', 2) +
    circ(162, 140, 8, p.skin) +
    s('M100 30Q126 30 130 56Q132 82 100 88Q68 82 70 56Q74 30 100 30Z', p.skin) +
    s('M70 52Q72 22 100 22Q128 22 130 52Q120 40 100 40Q80 40 70 52Z', p.helm) + l('M100 22V40', '#2b2b2b', 2) +
    l('M78 56L92 60M122 56L108 60', O, 3) + e(87, 64, 2.8, 'R') + e(113, 64, 2.8, 'R') +
    l('M84 80Q100 86 116 80', O, 2.2) + s('M86 82L84 70L92 80Z', '#efe6cf', 1.4) + s('M114 82L116 70L108 80Z', '#efe6cf', 1.4);

  const bandit = (p) => ground(52) +
    s('M84 132L80 180H94L98 136Z', p.pants) + s('M104 136L108 180H122L118 132Z', p.pants) +
    s('M76 180H96V174H78ZM104 180H124L122 174H106Z', '#2b2016', 1.6) +
    s('M66 84Q100 70 134 84L140 140Q100 150 60 140Z', p.coat) +
    l('M100 86V144', '#2b2016', 2) + l('M66 120Q100 128 136 120', '#5a3d22', 4) + s('M92 116h16v10H92Z', '#c9a253', 1.2) +
    s('M66 90Q52 108 56 130L68 128Q68 114 76 104Z', p.coat) + s('M134 90Q156 98 162 84L156 76Q146 84 130 84Z', p.coat) +
    circ(158, 80, 6, '#d6b08c', 1.6) + s('M160 76L186 26L190 28L166 80Z', '#c4ccd4', 1.8) + s('M152 80L168 72L170 78L156 86Z', '#5a3d22', 1.6) +
    s('M100 26Q124 26 128 52Q128 78 100 82Q72 78 72 52Q76 26 100 26Z', '#d6b08c') +
    s('M70 58Q64 18 100 14Q138 18 130 58Q126 36 100 34Q74 36 70 58Z', p.hood) +
    s('M76 62Q100 70 124 62L122 80Q100 90 78 80Z', p.mask, 1.8) +
    e(89, 54, 2.2, 'Y') + e(111, 54, 2.2, 'Y') + l('M82 48L94 50M118 48L106 50', O, 2.2);

  const cultist = (p) => ground(56) +
    s('M66 96Q100 82 134 96L150 182H50Z', p.robe) +
    l('M100 100V182', '#1a1020', 2, .6) + f('M90 120h20v4H90ZM92 140h16v3H92Z', p.trim, .8) +
    s('M66 100Q48 120 48 146L60 148Q62 126 76 112Z', p.robe) +
    s('M134 100Q158 84 162 58L150 54Q144 76 126 90Z', p.robe) +
    circ(156, 50, 6, '#c8b4a0', 1.4) + `<circle cx="160" cy="36" r="18" fill="url(#wfGlowP)"/>` + circ(160, 36, 7, '#e9c8ff', 1.4) +
    s('M100 16L126 50Q132 72 120 86Q100 94 80 86Q68 72 74 50Z', p.hood) +
    f('M86 56Q100 48 114 56Q118 74 100 80Q82 74 86 56Z', '#0b0710') + e(93, 64, 2.3, 'P') + e(107, 64, 2.3, 'P') +
    l('M56 148L44 182', '#3b2a1a', 4) + circ(52, 148, 5, '#c8b4a0', 1.4);

  /* ---------- undead ---------- */
  const skeleton = (p) => ground(50) +
    l('M90 132L84 158L88 180M110 132L116 158L112 180', p.bone, 6) + l('M90 132L84 158L88 180M110 132L116 158L112 180', O, 1.5, .5) +
    s('M80 180h14v4H78ZM106 180h14l2 4H106Z', p.bone, 1.4) +
    s('M86 124Q100 118 114 124L116 136Q100 142 84 136Z', p.bone, 2) +
    l('M100 70V124', p.bone, 6) + l('M100 70V124', O, 1.4, .5) +
    l('M80 80Q100 74 120 80M78 92Q100 86 122 92M80 104Q100 98 120 104', p.bone, 4.5) + l('M80 80Q100 74 120 80M78 92Q100 86 122 92M80 104Q100 98 120 104', O, 1.2, .5) +
    (p.armor ? s('M72 74Q100 62 128 74L126 112Q100 120 74 112Z', p.armor) + l('M76 90H124', '#2a2a2a', 1.5, .5) : '') +
    l('M78 76L64 104L70 126M122 76L138 100L146 84', p.bone, 5) + l('M78 76L64 104L70 126M122 76L138 100L146 84', O, 1.2, .5) +
    (p.shield ? s('M50 98Q66 92 80 98V128Q66 142 50 128Z', p.shield) + circ(65, 113, 4, '#c9a253', 1.2) : '') +
    s('M146 86L160 30L166 32L152 88Z', '#a7aeb5', 1.8) + s('M138 84L156 80L156 88L140 92Z', '#5a3d22', 1.6) +
    s('M100 22Q122 22 124 44Q124 58 116 62V70H84V62Q76 58 76 44Q78 22 100 22Z', p.bone) +
    (p.helm ? s('M74 44Q74 16 100 14Q126 16 126 44Q114 32 100 32Q86 32 74 44Z', p.helm) : '') +
    circ(90, 46, 6, '#120c08', 1) + circ(110, 46, 6, '#120c08', 1) + e(90, 46, 2, 'B') + e(110, 46, 2, 'B') +
    f('M100 52l-3 6h6z', '#120c08') + l('M88 64V70M94 64V70M100 64V70M106 64V70M112 64V70', O, 1.3);

  const spirit = (p) => `<ellipse cx="100" cy="183" rx="34" ry="5" fill="url(#wfGlowB)" opacity=".6"/>` +
    `<path d="M100 20Q140 22 142 70Q144 110 160 150Q140 140 134 160Q124 146 112 170Q104 150 94 176Q86 152 74 164Q70 146 56 152Q66 116 60 74Q60 22 100 20Z" fill="${p.c}" opacity=".82" stroke="${p.edge}" stroke-width="2"/>` +
    `<path d="M100 20Q140 22 142 70Q144 110 160 150Q140 140 134 160Q124 146 112 170Q104 150 94 176Q86 152 74 164Q70 146 56 152Q66 116 60 74Q60 22 100 20Z" fill="url(#wfShade)"/>` +
    l('M64 90Q40 100 30 124M136 90Q160 100 172 122', p.c, 8, .7) +
    f('M84 50Q92 44 96 58Q92 70 84 66Q80 58 84 50ZM116 50Q108 44 104 58Q108 70 116 66Q120 58 116 50Z', '#0d1820') + e(89, 58, 2.6, 'B') + e(111, 58, 2.6, 'B') +
    f('M92 82Q100 76 108 82Q106 98 100 100Q94 98 92 82Z', '#0d1820');

  const knight = (p) => ground(56) +
    s('M82 136L78 180H96L98 140Z', p.steel) + s('M102 140L104 180H122L118 136Z', p.steel) +
    s('M72 182H98V174H76ZM102 182H128L124 174H104Z', p.dark, 1.6) +
    s('M64 72Q100 58 136 72L134 140Q100 152 66 140Z', p.steel) +
    f('M66 80Q100 70 134 80L132 92Q100 84 68 92Z', p.dark, .5) + l('M100 74V146', p.dark, 2, .6) +
    s('M54 66Q58 54 78 58L80 80L58 86Z', p.steel) + s('M146 66Q142 54 122 58L120 80L142 86Z', p.steel) +
    s('M120 26Q128 4 146 2Q134 12 132 28Z', p.plume, 1.6) +
    s('M58 86Q46 110 52 132L64 130Q62 112 70 98Z', p.steel) + s('M142 86Q154 108 150 128L138 128Q138 110 130 98Z', p.steel) +
    l('M146 120V184', '#aab2ba', 5) + l('M146 120V184', O, 1.4, .6) + s('M134 124H158V130H134Z', p.dark, 1.6) + circ(146, 116, 4, '#c9a253', 1.2) +
    s('M100 8Q126 10 126 40Q126 62 100 64Q74 62 74 40Q74 10 100 8Z', p.steel) +
    f('M78 36H122V42H78Z', '#05070a') + `<rect x="80" y="37" width="40" height="3" fill="${p.glow}"/>` + l('M100 12V62', p.dark, 1.5, .5);

  /* ---------- magical ---------- */
  const golem = (p) => ground(68) +
    s('M70 136L62 182H92L94 140Z', p.stone) + s('M108 140L110 182H140L132 136Z', p.stone) +
    s('M52 70L76 56H126L150 70L148 140L104 150L52 140Z', p.stone) +
    f('M60 76L76 66L96 74L88 96L62 92Z', p.light, .35) + f('M108 100L140 92L142 128L112 132Z', p.dark, .35) +
    l('M70 100L84 112L80 128M120 76L112 92L124 104M98 120L104 138', p.crack, 2) +
    s('M30 70L54 64L58 120L46 132L28 124Z', p.stone) + s('M170 70L146 64L142 120L154 132L172 124Z', p.stone) +
    s('M26 124H50V148H24Z', p.dark) + s('M174 124H150V148H176Z', p.dark) +
    s('M80 22H120L126 54H74Z', p.stone) + f('M86 36h10v5H86ZM104 36h10v5h-10Z', '#0a0a0a') +
    `<rect x="87" y="37" width="8" height="3" fill="${p.glow}"/><rect x="105" y="37" width="8" height="3" fill="${p.glow}"/>` +
    l('M96 94L100 104L94 112', p.glow, 2.2) + `<circle cx="100" cy="98" r="10" fill="url(#wfGlowB)" opacity=".5"/>`;

  const wraith = (p) => ground(46) +
    `<path d="M100 14Q134 18 138 54L156 84L148 90L138 80Q142 120 160 176L140 166L130 182L118 168L104 184L92 168L78 182L68 166L46 176Q62 122 62 80L52 90L44 84L62 54Q66 18 100 14Z" fill="${p.c}" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M100 14Q134 18 138 54L156 84L148 90L138 80Q142 120 160 176L140 166L130 182L118 168L104 184L92 168L78 182L68 166L46 176Q62 122 62 80L52 90L44 84L62 54Q66 18 100 14Z" fill="url(#wfShade)"/>` +
    l('M156 84L172 98L178 92M156 84L174 86M44 84L28 98L22 92M44 84L26 86', p.claw, 2.4) +
    l('M76 100Q86 130 80 160M124 100Q114 130 120 160', p.dark, 2, .6) +
    l('M70 46Q60 30 66 22M130 46Q140 30 134 22', p.vine, 3) +
    f('M100 34Q118 36 118 58Q116 74 100 76Q84 74 82 58Q82 36 100 34Z', '#06080a') + e(93, 56, 2.6, p.eye) + e(107, 56, 2.6, p.eye);

  const ember = () => `<ellipse cx="100" cy="183" rx="50" ry="8" fill="url(#wfGlowY)" opacity=".7"/>` +
    `<path d="M100 10Q112 40 128 46Q120 24 136 14Q160 60 150 104Q146 148 112 172Q122 144 108 130Q108 156 90 168Q56 160 50 122Q44 90 70 58Q70 84 82 88Q76 50 100 10Z" fill="url(#wfFire)" stroke="#7a1c08" stroke-width="2.4" stroke-linejoin="round"/>` +
    f('M100 70Q118 94 114 120Q110 144 94 148Q78 140 80 116Q84 94 100 70Z', '#ffe08a', .9) +
    f('M100 100Q108 112 106 124Q104 136 96 136Q90 130 92 118Q94 108 100 100Z', '#fff6d0') +
    e(90, 106, 2.6, 'Y') + e(108, 106, 2.6, 'Y') + l('M92 120Q100 126 108 120', '#7a1c08', 2);

  const frost = () => ground(54) +
    s('M100 8L116 56L108 92L140 46L150 100L132 136L140 182H60L68 136L50 100L60 46L92 92L84 56Z', '#8fc8e2') +
    f('M100 8L110 56L100 88L90 56Z', '#e8f8ff', .9) + f('M140 46L146 96L132 124L124 98Z', '#cdeefa', .6) + f('M60 46L76 98L68 124L54 96Z', '#5e9fc0', .5) +
    f('M100 100L116 120L108 160L100 176L92 160L84 120Z', '#d7f2ff', .8) +
    `<circle cx="100" cy="112" r="16" fill="url(#wfGlowB)"/>` + e(92, 110, 2.4, 'B') + e(108, 110, 2.4, 'B') +
    l('M32 120L44 112M30 104L44 106M168 120L156 112M170 104L156 106', '#cdeefa', 2);

  /* ---------- large ---------- */
  const troll = (p) => ground(72) +
    s('M70 140L64 182H96L98 146Z', p.skin) + s('M110 146L112 182H144L136 140Z', p.skin) +
    s('M46 80Q70 56 110 58Q152 62 162 96L158 148Q106 162 54 148Q40 116 46 80Z', p.skin) +
    s('M62 128Q100 140 140 128L142 156Q100 166 60 156Z', p.cloth) + l('M62 134Q100 146 140 134', '#3b2a1a', 3) +
    f('M60 92Q80 84 96 90Q84 104 62 104Z', p.light, .4) + f('M120 70l4 6 6-2M130 86l5 4 6-3M70 80l3 5 5-2', p.moss) +
    s('M46 86Q22 104 22 140L28 160L42 158L40 134Q48 114 62 104Z', p.skin) + s('M160 92Q182 110 180 146L172 164L160 160L164 138Q160 118 146 106Z', p.skin) +
    s('M24 156L8 186L20 190L40 160Z', '#6b4a2b', 2) + s('M2 178Q4 160 22 170Q30 186 16 194Q4 192 2 178Z', '#7d5a36', 2) +
    s('M100 20Q130 20 132 50Q132 72 104 76Q74 74 70 50Q70 22 100 20Z', p.skin) +
    s('M90 52Q100 44 112 52Q114 62 104 66Q92 64 90 52Z', p.dark, 1.6) +
    f('M78 26Q90 16 104 20Q96 26 84 30Z', p.moss) + e(86, 42, 2.2, 'Y') + e(116, 42, 2.2, 'Y') +
    l('M88 68Q102 74 116 68', O, 2) + s('M92 70L90 62L96 68Z', '#efe6cf', 1.2);

  const hydra = (p) => ground(78) +
    s('M30 182Q34 130 100 124Q166 130 170 182Z', p.body) + f('M60 160Q100 140 140 160Q100 172 60 160Z', p.belly, .5) +
    `<path d="M72 132Q48 100 54 62" fill="none" stroke="${O}" stroke-width="20" stroke-linecap="round"/><path d="M72 132Q48 100 54 62" fill="none" stroke="${p.neck}" stroke-width="15" stroke-linecap="round"/>` +
    `<path d="M128 132Q152 100 146 62" fill="none" stroke="${O}" stroke-width="20" stroke-linecap="round"/><path d="M128 132Q152 100 146 62" fill="none" stroke="${p.neck}" stroke-width="15" stroke-linecap="round"/>` +
    `<path d="M100 126Q98 80 102 40" fill="none" stroke="${O}" stroke-width="22" stroke-linecap="round"/><path d="M100 126Q98 80 102 40" fill="none" stroke="${p.neck}" stroke-width="17" stroke-linecap="round"/>` +
    s('M34 64Q40 46 60 50L72 58Q64 72 46 72L30 70Z', p.head) + e(52, 58, 2.2, 'G') + f('M32 68l3 5 3-4', '#efe6cf') +
    s('M166 64Q160 46 140 50L128 58Q136 72 154 72L170 70Z', p.head) + e(148, 58, 2.2, 'G') + f('M168 68l-3 5-3-4', '#efe6cf') +
    s('M80 36Q86 14 106 16Q124 20 124 36Q118 50 100 52L78 48Z', p.head) + e(108, 30, 2.4, 'G') + f('M80 46l3 6 4-5ZM88 49l3 5 3-5', '#efe6cf') +
    l('M104 18L112 6M116 22L126 12M52 50L50 40M148 50L150 40', p.fin, 3) +
    `<path d="M10 182q12-8 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#6e9894" stroke-width="3"/>`;

  const drake = (p) => ground(82) +
    s('M96 96L70 18L88 42L94 10L112 46L130 20L140 62L128 100Z', p.dark) + l('M96 92L74 24M104 90L94 14M118 92L130 24', '#2a0c06', 1.6, .7) +
    s('M146 140Q176 150 186 126Q192 112 182 100L196 92L192 112Q198 134 182 152Q162 168 140 158Z', p.scale) +
    s('M132 146L140 180H154L150 144Z', p.dark) + s('M70 150L64 180H78L84 152Z', p.dark) +
    s('M58 128Q66 104 100 100Q138 98 152 120Q160 144 140 156Q110 166 80 160Q58 152 58 128Z', p.scale) +
    f('M66 138Q100 156 144 146Q130 160 100 162Q74 158 66 138Z', p.belly, .9) + l('M76 146Q78 154 84 158M92 150V160M108 152V162M124 150L122 160', '#9a5a20', 1.4, .7) +
    f('M78 104l6-10 6 9M96 100l6-11 6 10M114 100l6-10 6 11M132 106l6-9 4 11', p.dark) +
    s('M118 132Q142 126 146 150L142 170L150 182H128L131 168L120 150Z', p.scale) +
    s('M76 136L70 166L60 182H82L86 168L94 144Z', p.scale) +
    l('M60 182l-3 4M66 183v5M72 182l3 4M128 182l-3 4M134 183v5M140 182l3 4', '#efe6cf', 2) +
    s('M74 118Q52 102 52 76L68 70Q68 92 88 108Z', p.scale) + f('M56 92l-6-4 6-2M58 102l-6-3 6-3', p.dark) +
    s('M28 60Q36 44 56 46L72 54Q80 64 72 74Q60 80 44 78L20 78Q12 74 16 66Z', p.scale) +
    s('M20 78L44 80Q38 90 24 88Q16 86 20 78Z', p.dark, 2) + f('M24 80l2 5 2-4ZM31 80l2 5 2-5ZM38 80l2 4 2-4Z', '#f4ecd8') +
    s('M56 48L76 28L66 54Z', '#e7dcc0', 1.8) + s('M48 46L56 24L56 50Z', '#e7dcc0', 1.8) +
    circ(19, 68, 1.6, O, 1) + e(46, 60, 2.6, 'Y') + l('M38 56L52 54', O, 2) +
    s('M100 106L78 38L96 56L104 24L118 60L142 42L148 86L126 112Z', p.wing) + l('M100 104L80 42M106 102L104 28M118 100L142 46', '#3a120a', 1.8, .8) +
    `<path d="M16 72Q2 72 -6 62Q-2 80 14 78Z" fill="url(#wfFire)" opacity=".9"/>`;

  const giant = (p) => ground(72) +
    s('M74 134L66 182H96L98 140Z', p.cloth) + s('M104 140L106 182H136L128 134Z', p.cloth) +
    s('M62 184H98V176H66ZM102 184H140L136 176H104Z', p.dark, 1.6) +
    s('M50 64Q100 40 150 64L148 140Q100 154 52 140Z', p.skin) +
    s('M50 66Q74 56 94 70L100 138H56Z', p.cloth) + l('M52 72L148 120', '#5a3d22', 6) +
    s('M50 66Q26 82 24 120L36 150H54L50 118Q54 96 66 88Z', p.skin) + s('M150 66Q174 82 176 120L164 150H146L150 118Q146 96 134 88Z', p.skin) +
    circ(42, 152, 12, p.skin) + circ(158, 152, 12, p.skin) +
    s('M100 8Q124 8 126 32Q126 52 100 56Q74 52 74 32Q76 8 100 8Z', p.skin) +
    s('M74 36Q76 60 100 64Q124 60 126 36Q120 50 100 52Q80 50 74 36Z', p.beard) +
    l('M84 26L94 28M116 26L106 28', O, 2.6) + e(89, 32, 2.2, 'Y') + e(111, 32, 2.2, 'Y') +
    f('M62 40Q56 34 60 26M138 40Q144 34 140 26', 'none');

  const treant = (p) => ground(76) +
    s('M76 138Q68 166 50 182H82Q86 166 94 150Z', p.bark) + s('M108 150Q114 168 122 182H152Q136 166 126 138Z', p.bark) +
    l('M52 182Q40 180 34 186M150 182Q162 180 168 186', p.dark, 4) +
    s('M70 86Q42 90 30 118L18 124L32 126L26 140L42 128Q52 106 74 102Z', p.bark) +
    s('M130 84Q160 76 172 50L182 42L170 44L176 30L160 44Q152 66 128 98Z', p.bark) +
    circ(66, 50, 26, p.leaf2) + circ(134, 48, 26, p.leaf2) + circ(100, 34, 32, p.leaf) + circ(80, 70, 20, p.leaf) + circ(122, 70, 20, p.leaf) +
    f('M58 40q6-6 12 0M92 22q6-6 12 0M126 38q6-6 12 0M108 60q5-5 10 0', '#a9cf7a', .8) +
    s('M68 70Q62 118 72 150Q100 162 128 150Q138 118 132 70Q100 58 68 70Z', p.bark) +
    l('M80 78Q76 110 82 146M100 72V156M120 78Q124 110 118 146', p.dark, 2, .7) +
    f('M70 120q6 4 4 12M128 96q-6 4-4 10', p.moss) +
    f('M82 92Q90 86 98 94Q92 104 84 102Z', '#0d0a06') + f('M118 92Q110 86 102 94Q108 104 116 102Z', '#0d0a06') +
    e(90, 96, 2.6, 'G') + e(110, 96, 2.6, 'G') +
    s('M86 118Q100 126 114 118Q108 136 100 136Q92 136 86 118Z', '#140e08', 1.8) +
    f('M150 112l3 3 3-3-3-3ZM48 150l3 3 3-3-3-3Z', '#e8b4c8');

  const bat = (p) => ground(40) +
    s('M100 96Q72 54 26 66Q40 80 36 98Q52 92 60 108Q70 98 84 112Z', p.wing) + s('M100 96Q128 54 174 66Q160 80 164 98Q148 92 140 108Q130 98 116 112Z', p.wing) +
    l('M98 98L40 70M96 100L46 96M96 104L64 106M102 98L160 70M104 100L154 96M104 104L136 106', p.bone, 1.4, .8) +
    ell(100, 110, 15, 19, p.body) + s('M89 96L85 74L97 90Z', p.body, 1.8) + s('M111 96L115 74L103 90Z', p.body, 1.8) +
    f('M88 94L86 80L94 90ZM112 94L114 80L106 90Z', p.ear, .8) + f('M92 112Q100 118 108 112Q104 122 100 122Q96 122 92 112Z', p.belly, .7) +
    e(93, 102, 2.4, 'R') + e(107, 102, 2.4, 'R') + f('M95 113l2 6 2-6ZM101 113l2 6 2-6Z', '#f4ecd8') + l('M94 128l-3 8M106 128l3 8', O, 2);

  /* ---------- heroes ---------- */
  const heroBase = (p, body) => ground(46) +
    `<g class="lg l">${s('M86 136L82 180H96L98 140Z', p.legs)}${s('M78 182H98V174H80Z', p.boots, 1.6)}</g>` +
    `<g class="lg r">${s('M102 140L104 180H118L114 136Z', p.legs)}${s('M102 182H122L120 174H104Z', p.boots, 1.6)}</g>` + body;
  const H = {
    guardian: () => heroBase({ legs: '#7d858d', boots: '#4a3a28' },
      s('M70 78Q100 64 130 78L128 142Q100 152 72 142Z', '#9aa3ab') + s('M74 84H126L120 144Q100 150 80 144Z', '#8e2a1e') + l('M100 92V136M88 108H112', '#e9dcbc', 3) +
      s('M58 74Q62 62 80 66L82 86L60 92Z', '#a9b1b8') + s('M142 74Q138 62 120 66L118 86L140 92Z', '#a9b1b8') +
      l('M140 92L150 128', '#9aa3ab', 9) + l('M146 128L176 46', '#cdd4da', 4) + l('M146 128L176 46', O, 1.2, .6) + s('M136 128L156 120L158 126L138 134Z', '#6b4a2b', 1.4) +
      s('M30 94Q46 84 66 92V132Q48 150 30 132Z', '#8e2a1e') + s('M36 100Q48 94 60 100V128Q48 140 36 128Z', '#b08d57', 1.4) + l('M48 102V132M38 114H58', '#5a3d22', 2) +
      s('M100 20Q122 22 122 46Q122 64 100 66Q78 64 78 46Q78 22 100 20Z', '#a9b1b8') + f('M84 42H116V47H84Z', '#05070a') + l('M100 24V64', '#6b737b', 1.5) +
      s('M100 20Q108 2 124 4Q112 10 110 22Z', '#b3261e', 1.6)),
    ranger: () => heroBase({ legs: '#5a4630', boots: '#3b2a1a' },
      s('M64 72Q100 56 136 72L146 150Q100 162 54 150Z', '#3e6b3f') + s('M78 80Q100 72 122 80L120 140Q100 146 80 140Z', '#7a5a3a') + l('M80 112Q100 118 120 112', '#3b2a1a', 4) +
      s('M66 82Q50 100 52 124L62 126Q64 106 74 96Z', '#7a5a3a') +
      `<path d="M150 30Q186 96 150 160" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M150 30Q186 96 150 160" fill="none" stroke="#8a5a2b" stroke-width="3.5" stroke-linecap="round"/>` + l('M150 30V160', '#efe3c6', 1) +
      s('M134 84Q146 96 150 96L148 104Q136 102 128 94Z', '#7a5a3a') +
      l('M56 70L76 40M60 72L84 46M64 74L90 50', '#6b4a2b', 2) + f('M74 38l4-6 2 7ZM82 44l5-5 1 7ZM88 48l5-5 1 7Z', '#e9dcbc') +
      s('M100 18Q130 22 132 60Q120 40 100 40Q80 40 68 60Q70 22 100 18Z', '#2f5530') +
      s('M100 36Q118 38 118 54Q116 68 100 70Q84 68 82 54Q82 38 100 36Z', '#d6b08c') + e(93, 54, 1.8, 'Y') + e(107, 54, 1.8, 'Y') +
      f('M80 54Q80 34 100 32Q120 34 120 54Q114 42 100 42Q86 42 80 54Z', '#1f3a20')),
    arcanist: () => ground(46) +
      s('M68 74Q100 60 132 74L152 182H48Z', '#2f4d8a') + f('M92 80H108L112 182H88Z', '#24396b') + l('M58 140Q100 150 142 140', '#c9a253', 2.5) +
      s('M68 82Q48 100 46 124L58 126Q62 106 76 96Z', '#2f4d8a') + s('M132 82Q152 92 156 112L146 116Q142 100 126 94Z', '#2f4d8a') +
      l('M150 184L162 30', '#6b4a2b', 5) + `<circle cx="164" cy="24" r="22" fill="url(#wfGlowB)"/>` + circ(164, 24, 8, '#bdeaff', 1.6) +
      circ(150, 112, 6, '#e3c4a0', 1.4) + circ(52, 124, 6, '#e3c4a0', 1.4) + `<circle cx="44" cy="116" r="14" fill="url(#wfGlowY)"/>` +
      s('M100 40Q118 42 118 58Q118 70 100 72Q82 70 82 58Q82 42 100 40Z', '#e3c4a0') +
      s('M84 62Q100 100 116 62Q112 76 100 78Q88 76 84 62Z', '#f2efe6', 1.6) + e(93, 56, 1.7, 'Y') + e(107, 56, 1.7, 'Y') +
      s('M66 48Q100 38 134 48Q120 54 100 54Q80 54 66 48Z', '#24396b') + s('M100 2L118 46H80Z', '#2f4d8a') + f('M98 22l2-4 2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3Z', '#e6c34d'),
    rogue: () => heroBase({ legs: '#2b2733', boots: '#1d1a20' },
      s('M68 76Q100 62 132 76L136 142Q100 152 64 142Z', '#3a3346') + l('M74 92L126 130M126 92L74 130', '#24202c', 3) + l('M70 118Q100 124 130 118', '#5a3d22', 4) +
      s('M68 84Q50 96 44 116L54 122Q60 106 76 98Z', '#3a3346') + s('M132 84Q150 96 156 116L146 122Q140 106 124 98Z', '#3a3346') +
      circ(48, 120, 5, '#d6b08c', 1.4) + circ(152, 120, 5, '#d6b08c', 1.4) +
      s('M44 120L30 150L34 152L50 124Z', '#c4ccd4', 1.6) + s('M156 120L170 150L166 152L150 124Z', '#c4ccd4', 1.6) +
      s('M100 14Q132 18 134 64Q122 42 100 40Q78 42 66 64Q68 18 100 14Z', '#2a2533') + s('M70 64Q60 80 66 100L74 96Q70 80 78 68Z', '#2a2533') +
      s('M100 36Q118 38 118 54Q116 68 100 70Q84 68 82 54Q82 38 100 36Z', '#d6b08c') + s('M82 56Q100 64 118 56L116 70Q100 78 84 70Z', '#1d1a20', 1.6) +
      e(93, 50, 1.8, 'P') + e(107, 50, 1.8, 'P')),
    warden: () => heroBase({ legs: '#4a3a28', boots: '#3b2a1a' },
      s('M66 74Q100 60 134 74L144 150Q100 160 56 150Z', '#4f8a6a') + s('M80 80Q100 74 120 80L118 146Q100 152 82 146Z', '#7a5a3a') + l('M80 108Q100 114 120 108', '#3b2a1a', 4) +
      f('M66 74Q58 62 70 58Q74 66 80 70ZM134 74Q142 62 130 58Q126 66 120 70Z', '#6f9a4a') +
      s('M66 84Q50 100 50 124L62 126Q64 106 74 96Z', '#4f8a6a') + s('M134 84Q150 96 152 118L142 122Q138 104 126 96Z', '#4f8a6a') +
      l('M150 184L146 34', '#5a3d22', 6) + l('M146 34Q130 26 136 14M146 34Q162 24 158 12M146 40Q156 34 164 40', '#5a3d22', 3) + f('M134 14q4-8 10-2q-4 6-10 2ZM156 12q6-6 10 2q-6 4-10-2ZM162 40q6-2 8 4q-6 2-8-4Z', '#7fb04f') +
      circ(147, 120, 6, '#d6b08c', 1.4) + circ(56, 124, 6, '#d6b08c', 1.4) + `<circle cx="52" cy="128" r="12" fill="url(#wfGlowG)"/>` +
      s('M100 36Q118 38 118 54Q116 68 100 70Q84 68 82 54Q82 38 100 36Z', '#d6b08c') + e(93, 53, 1.8, 'G') + e(107, 53, 1.8, 'G') +
      s('M80 50Q78 26 100 24Q122 26 120 50Q112 38 100 38Q88 38 80 50Z', '#6b4a2b') + f('M78 38q-8-6-2-12q6 4 6 10ZM122 38q8-6 2-12q-6 4-6 10ZM98 22q2-10 10-8q-4 6-10 8Z', '#7fb04f'))
  };

  /* ---------- places ---------- */
  const P = {
    settlement: () => ground(72) +
      s('M26 182V130H68V182Z', '#c9a679') + s('M20 132L47 106L74 132Z', '#6b4a2b') + s('M40 182V158H54V182Z', '#5a3d22', 1.6) +
      s('M132 182V124H176V182Z', '#d4b48a') + s('M126 126L154 96L182 126Z', '#7a3a22') + s('M146 144H160V158H146Z', '#f0d88a', 1.6) +
      s('M112 86V62H122V96Z', '#7d7666', 1.6) + '<circle cx="118" cy="50" r="6" fill="#d8d2c2" opacity=".6"/><circle cx="124" cy="38" r="8" fill="#d8d2c2" opacity=".42"/><circle cx="133" cy="24" r="10" fill="#d8d2c2" opacity=".26"/>' +
      s('M68 182V112H130V182Z', '#e0c49a') + s('M60 114L99 72L138 114Z', '#8e2a1e') + l('M74 108L99 80L124 108', '#b3261e', 2.5) +
      s('M90 182V148Q90 138 99 138Q108 138 108 148V182Z', '#5a3d22') + s('M76 122H90V136H76ZM108 122H122V136H108Z', '#f0d88a', 1.6) + l('M83 122V136M115 122V136', '#5a3d22', 1.4) +
      l('M130 132H146', '#5a3d22', 2.5) + s('M138 132V148H150V132Z', '#c9a253', 1.4) + '<circle cx="99" cy="160" r="26" fill="url(#wfGlowY)" opacity=".45"/>',
    mine: () => ground(74) + s('M16 184Q34 98 100 80Q166 98 184 184Z', '#8b867a') + f('M36 150Q70 112 100 108Q130 112 160 140', '#a69f8e', .5) + l('M40 128l10-6M150 120l10 8M60 102l8-4', '#5f5a50', 2) +
      s('M70 184V130Q70 114 100 114Q130 114 130 130V184Z', '#140f0a') + '<circle cx="100" cy="142" r="20" fill="url(#wfGlowY)" opacity=".8"/>' +
      s('M62 184V122H74V184Z', '#6b4a2b', 1.6) + s('M126 184V122H138V184Z', '#6b4a2b', 1.6) + s('M56 112H144V124H56Z', '#7a5a3a', 1.6) +
      l('M86 184L95 146M114 184L105 146', '#555b64', 2.2) + l('M88 176H112M91 164H109M93 154H107', '#5a3d22', 1.6) +
      s('M140 172L146 152H180L186 172Z', '#5a4a3a', 1.8) + circ(152, 176, 5, '#3b2f22', 1.4) + circ(174, 176, 5, '#3b2f22', 1.4) +
      f('M150 152l6-9 6 9ZM162 152l5-7 6 7ZM171 152l4-6 5 6Z', '#9aa3ab') + f('M165 147l2-3 2 3Z', '#7fe0ff'),
    watchtower: () => ground(48) + s('M76 184L84 62H116L124 184Z', '#a69f8e') + l('M79 152H121M81 122H119M82 92H118', '#7d7666', 1.6) + l('M92 152V122M108 122V92M100 184V152', '#7d7666', 1.2) +
      s('M70 64H130V48H70Z', '#b8b2a2') + s('M70 48V36H80V48H90V36H100V48H110V36H120V48H130V36', '#b8b2a2', 1.6) +
      s('M90 184V162Q90 152 100 152Q110 152 110 162V184Z', '#5a3d22') + s('M95 98H105V112H95Z', '#f0d88a', 1.4) + '<circle cx="100" cy="105" r="14" fill="url(#wfGlowY)" opacity=".6"/>' +
      l('M100 36V6', '#5a3d22', 2.4) + s('M100 6L128 13L100 20Z', '#b3261e', 1.4),
    cache: () => ground(44) + f('M46 176Q100 158 154 176Q100 190 46 176Z', '#6b5a3e') + '<circle cx="100" cy="140" r="40" fill="url(#wfGlowY)" opacity=".75"/>' +
      s('M62 172V140H138V172Z', '#7a5a3a') + s('M62 142Q62 116 100 116Q138 116 138 142Z', '#8a6a3a') + l('M62 142H138', '#3b2a1a', 3) +
      l('M78 118V172M122 118V172', '#c9a253', 3) + s('M93 134H107V150H93Z', '#c9a253', 1.4) + circ(100, 141, 2, '#3b2a1a', .6) +
      f('M70 112l3-8 3 8-3 3ZM128 106l2-6 2 6-2 2ZM140 128l2-5 2 5-2 2Z', '#fff1b0'),
    caravan: () => ground(76) + s('M46 152H150V118H46Z', '#8a5a2b') + l('M46 134H150', '#5a3d22', 1.4) +
      s('M44 120Q48 72 98 70Q148 72 152 120Z', '#e9dcbc') + l('M68 78V120M98 70V120M128 78V120', '#b8a888', 1.6) +
      circ(70, 160, 15, '#6b4a2b') + circ(70, 160, 4, '#3b2a1a', 1.2) + l('M70 146V174M56 160H84', '#3b2a1a', 1.4) +
      circ(128, 160, 15, '#6b4a2b') + circ(128, 160, 4, '#3b2a1a', 1.2) + l('M128 146V174M114 160H142', '#3b2a1a', 1.4) +
      l('M150 142L182 150', '#5a3d22', 4) + l('M150 118L158 48', '#5a3d22', 2.4) + s('M158 48L186 56L158 64Z', '#c9a253', 1.4) +
      s('M54 110H72V120H54Z', '#b3261e', 1.2) + s('M122 108H142V120H122Z', '#3f6e45', 1.2) + '<circle cx="158" cy="76" r="10" fill="url(#wfGlowY)"/>' + circ(158, 76, 3.5, '#ffe9a0', 1),
    shrine: () => ground(44) + s('M60 182V100Q60 60 100 56Q140 60 140 100V182H124V104Q124 76 100 74Q76 76 76 104V182Z', '#bdb4a0') +
      l('M60 120H76M124 120H140M60 150H76M124 150H140', '#8a8070', 2) + s('M50 182H150V172H50Z', '#a89f8a', 2) +
      `<circle cx="100" cy="128" r="30" fill="url(#wfGlowY)"/>` + s('M100 102L112 128L100 156L88 128Z', '#ffe9a0', 1.8) + s('M90 40L100 22L110 40Z', '#c9a253', 1.8),
    forest: () => ground(64) + s('M40 150L58 92L76 150Z', '#4f6f3a') + s('M44 132L58 74L72 132Z', '#5f8247') + s('M54 184V150H62V184Z', '#5a3d22', 1.6) +
      s('M124 150L144 86L164 150Z', '#4f6f3a') + s('M128 128L144 66L160 128Z', '#5f8247') + s('M140 184V150H148V184Z', '#5a3d22', 1.6) +
      s('M78 160L100 64L122 160Z', '#3f5f2e') + s('M82 130L100 40L118 130Z', '#4f7a3a') + s('M84 104L100 22L116 104Z', '#6a9450') + s('M96 186V160H104V186Z', '#5a3d22', 1.6),
    lake: () => s('M24 150Q30 120 80 118Q120 116 150 124Q182 134 176 156Q160 178 100 178Q40 178 24 150Z', '#5f8f93') +
      f('M40 148Q80 136 120 140Q150 144 162 154Q140 168 100 168Q56 166 40 148Z', '#7fb0b0', .7) +
      l('M60 150q6-4 12 0t12 0M110 160q6-4 12 0t12 0M120 140q6-4 12 0', '#d6ecf0', 2) +
      l('M34 136L30 104M40 134L42 96M46 136L52 108', '#5f7b45', 3) + f('M28 104q2-10 6-2ZM40 96q2-10 6-2Z', '#7a5a3a') +
      s('M136 120L150 76', '#5a3d22', 3) + `<circle cx="100" cy="148" r="30" fill="url(#wfGlowB)" opacity=".35"/>`,
    trader: () => ground(58) + s('M44 182V104H156V182Z', '#c9a679') + s('M36 106L100 50L164 106Z', '#8e2a1e') + l('M52 98L100 58L148 98', '#b3261e', 3) +
      s('M88 182V136Q88 124 100 124Q112 124 112 136V182Z', '#5a3d22') + s('M56 122H78V146H56ZM122 122H144V146H122Z', '#f0d88a', 1.8) + l('M67 122V146M56 134H78M133 122V146M122 134H144', '#5a3d22', 1.6) +
      l('M156 112H178', '#5a3d22', 3) + s('M166 112V140L174 136L170 128L176 120L170 112Z', '#c9a253', 1.6) + circ(100, 92, 6, '#c9a253', 1.6),
    ruins: () => ground(64) + s('M40 182V96H60V182Z', '#a69f8e') + f('M40 96L46 86L54 92L60 84V96Z', '#a69f8e') + l('M40 120H60M40 150H60', '#7d7666', 1.6) +
      s('M140 182V70H160V182Z', '#a69f8e') + s('M132 70H168V60H132Z', '#b8b2a2') + l('M140 100H160M140 130H160M140 160H160', '#7d7666', 1.6) +
      s('M76 182V124Q76 100 100 98Q124 100 124 124V182H112V128Q112 114 100 112Q88 114 88 128V182Z', '#b8b2a2') +
      s('M62 182L70 168H86L92 182Z', '#8f8878', 1.6) + f('M44 104l4 8-2 10M148 84l-3 8 4 8', '#5f7b45') + `<circle cx="100" cy="150" r="22" fill="url(#wfGlowP)" opacity=".7"/>`
  };

  /* palettes: one drawing, several monsters */
  const MON = {
    wolf: () => wolf({ fur: '#86878c', dark: '#55565c', belly: '#d2cbbb', mane: '#6e6f75', eye: 'Y' }),
    direwolf: () => wolf({ fur: '#3c3a40', dark: '#232126', belly: '#6e6770', mane: '#2a282e', eye: 'R' }),
    spider: () => spider({ body: '#3b2f3a', head: '#4d3f4d', leg: '#2a2129', mark: '#b3261e' }),
    bear: () => bear({ fur: '#4b3526', dark: '#2f2118', muzzle: '#8a6a4f' }),
    boar: () => boar({ fur: '#6b4a34', dark: '#43301f', snout: '#c08a7a', bristle: '#2a1c12' }),
    goblin_scout: () => goblin({ skin: '#7fa04a', skinD: '#5f7d36', cloth: '#6b4a2b', hood: '#4a5a2e' }),
    goblin_raider: () => goblin({ skin: '#6a8a3e', skinD: '#4f6b2c', cloth: '#5a5f66', helm: '#7b8189', weapon: 'axe' }),
    orc: () => orc({ skin: '#6f8150', cloth: '#3b3328', armor: '#55575a', pauldron: '#6b6e72', helm: '#4a4c50' }),
    bandit: () => bandit({ coat: '#6b4a2b', pants: '#3b3328', hood: '#3d4a3a', mask: '#2a2a2a' }),
    cultist: () => cultist({ robe: '#3a2346', hood: '#2a1834', trim: '#b3261e' }),
    skeleton: () => skeleton({ bone: '#e6dcc4' }),
    grave_guardian: () => skeleton({ bone: '#d8ceb4', armor: '#5d6266', helm: '#5d6266', shield: '#4a4f54' }),
    spirit: () => spirit({ c: '#b9dbe6', edge: '#6fa8bd' }),
    hollow_knight: () => knight({ steel: '#3d4148', dark: '#24272c', plume: '#6b1a14', glow: '#7fd0ff' }),
    stone_guardian: () => golem({ stone: '#8b867a', light: '#d8d2c2', dark: '#4a463e', crack: '#3a362f', glow: '#7fe0ff' }),
    forest_wraith: () => wraith({ c: '#3f5a3a', dark: '#22331f', claw: '#cfc6a8', vine: '#5f7b45', eye: 'G' }),
    ember_elemental: ember,
    frost_elemental: frost,
    cave_troll: () => troll({ skin: '#7d8f8c', dark: '#5a6b68', light: '#c8d4d0', cloth: '#5a4630', moss: '#5f7b45' }),
    swamp_hydra: () => hydra({ body: '#3f6b55', belly: '#a9c08a', neck: '#4f7d63', head: '#4a7a5e', fin: '#b3261e' }),
    ancient_drake: () => drake({ scale: '#a63a22', dark: '#6b2214', wing: '#7a2a1a', belly: '#e0b060' }),
    elder_treant: () => treant({ bark: '#6b4a2b', dark: '#3b2716', leaf: '#5f8a3a', leaf2: '#4a7030', moss: '#7fa04f' }),
    rust_golem: () => golem({ stone: '#8a5a3a', light: '#c98a5a', dark: '#4a2e1e', crack: '#2e1c12', glow: '#ffb35a' }),
    crag_bat: () => bat({ wing: '#5a4a5e', body: '#3e3242', bone: '#2a2030', ear: '#c08a9a', belly: '#7a6a7e' }),
    bandit_warlord: () => bandit({ coat: '#7a1f1a', pants: '#2a2420', hood: '#8a6a2a', mask: '#1a1a1a' }),
    mountain_giant: () => giant({ skin: '#a38a6c', cloth: '#5a6b7a', dark: '#3b3328', beard: '#6b6158' })
  };

  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="wfShade" x1="0" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
    <radialGradient id="wfGround"><stop offset="0" stop-color="#1b130c" stop-opacity=".55"/><stop offset="1" stop-color="#1b130c" stop-opacity="0"/></radialGradient>
    <radialGradient id="wfGlowY"><stop offset="0" stop-color="#fff2a0"/><stop offset=".35" stop-color="#ffb020" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a00" stop-opacity="0"/></radialGradient>
    <radialGradient id="wfGlowR"><stop offset="0" stop-color="#ffd0c0"/><stop offset=".35" stop-color="#ff3a20" stop-opacity=".75"/><stop offset="1" stop-color="#c00000" stop-opacity="0"/></radialGradient>
    <radialGradient id="wfGlowB"><stop offset="0" stop-color="#f0fcff"/><stop offset=".35" stop-color="#5fd0ff" stop-opacity=".7"/><stop offset="1" stop-color="#2080ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="wfGlowG"><stop offset="0" stop-color="#f4ffd0"/><stop offset=".35" stop-color="#9fe040" stop-opacity=".7"/><stop offset="1" stop-color="#40a020" stop-opacity="0"/></radialGradient>
    <radialGradient id="wfGlowP"><stop offset="0" stop-color="#fbe8ff"/><stop offset=".35" stop-color="#c060ff" stop-opacity=".7"/><stop offset="1" stop-color="#7020c0" stop-opacity="0"/></radialGradient>
    <radialGradient id="wfFire" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".45" stop-color="#ff8a1e"/><stop offset="1" stop-color="#b3261e"/></radialGradient>
    <radialGradient id="wfAuraE"><stop offset=".45" stop-color="#e8c877" stop-opacity=".0"/><stop offset=".7" stop-color="#e8c877" stop-opacity=".55"/><stop offset="1" stop-color="#e8c877" stop-opacity="0"/></radialGradient>
    <radialGradient id="wfAuraB"><stop offset=".45" stop-color="#ff4a2a" stop-opacity="0"/><stop offset=".7" stop-color="#ff4a2a" stop-opacity=".6"/><stop offset="1" stop-color="#ff4a2a" stop-opacity="0"/></radialGradient>
  </defs></svg>`;
  if (typeof document !== 'undefined') {
    const add = () => { if (!document.getElementById('wfShade')) document.body.insertAdjacentHTML('afterbegin', DEFS); };
    document.body ? add() : document.addEventListener('DOMContentLoaded', add);
  }

  const svg = (inner, size, cls = '') => `<svg viewBox="-4 -4 208 196" ${size ? `width="${size}" height="${size}"` : ''} class="spr ${cls}" aria-hidden="true">${inner}</svg>`;
  return {
    monster: (key, size, cls) => MON[key] ? svg(MON[key](), size, cls) : null,
    hero: (cls, size, c2) => svg(H[cls](), size, c2),
    bust: (cls, size) => `<svg viewBox="54 0 92 92" ${size ? `width="${size}" height="${size}"` : ''} class="spr bust" aria-hidden="true">${H[cls]()}</svg>`,
    place: (k, size) => svg(P[k](), size, 'place'),
    has: k => !!MON[k], keys: () => Object.keys(MON),
    _h: { s, f, l, e, ground, ell, circ, svg, O }
  };
})();
