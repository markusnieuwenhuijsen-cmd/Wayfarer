/* Sound and touch: small synthesized effects (no audio files) and short vibrations.
   Off when the player turns sound off in the Menu. The setting belongs to this device. */
var WF = globalThis.WF = globalThis.WF || {};
WF.Sfx = (() => {
  let ac = null, master = null;
  const KEY = 'wf_sound';
  const on = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
  const buzzOn = () => { try { return localStorage.getItem(KEY + '_buzz') !== 'off'; } catch (e) { return true; } };
  function ctx() {
    if (!on()) return null;
    if (!ac) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return null; ac = new C(); master = ac.createGain(); master.gain.value = .32; master.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  /* building blocks */
  function tone(f, t0, dur, { type = 'sine', vol = .5, to = null, at = .005 } = {}) {
    const a = ac, o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function noise(t0, dur, { vol = .5, f = 1200, q = .8, to = null, type = 'lowpass' } = {}) {
    const a = ac, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0;
    s.buffer = buf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t);
  }
  const SFX = {
    hit: () => { noise(0, .12, { vol: .6, f: 1800, to: 300 }); tone(140, 0, .12, { type: 'triangle', vol: .5, to: 60 }); },
    crit: () => { noise(0, .16, { vol: .7, f: 2600, to: 400 }); tone(180, 0, .16, { type: 'triangle', vol: .55, to: 50 }); tone(1320, .02, .22, { vol: .18 }); },
    hurt: () => { tone(110, 0, .2, { type: 'sawtooth', vol: .25, to: 45 }); noise(0, .14, { vol: .45, f: 700, to: 120 }); },
    block: () => { tone(520, 0, .18, { type: 'square', vol: .12, to: 380 }); tone(1240, 0, .14, { type: 'triangle', vol: .18 }); noise(0, .06, { vol: .3, f: 4000, type: 'highpass' }); },
    dodge: () => noise(0, .22, { vol: .35, f: 400, to: 3000, type: 'bandpass', q: 2 }),
    miss: () => noise(0, .16, { vol: .2, f: 900, to: 2200, type: 'bandpass', q: 1.5 }),
    heal: () => { [523, 659, 784].forEach((f, i) => tone(f, i * .07, .3, { vol: .2 })); },
    mom: () => tone(660, 0, .12, { type: 'triangle', vol: .15, to: 990 }),
    coin: () => { tone(1568, 0, .12, { type: 'square', vol: .08 }); tone(2093, .07, .2, { type: 'square', vol: .08 }); },
    chime: () => { tone(880, 0, .6, { vol: .15 }); tone(1318, .09, .6, { vol: .12 }); },
    win: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * .09, .35, { type: 'triangle', vol: .22 })); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, i * .14, .4, { type: 'triangle', vol: .2 })); },
    /* creature voices */
    growl: () => { noise(0, .7, { vol: .5, f: 260, to: 140, type: 'lowpass', q: 4 }); tone(70, 0, .7, { type: 'sawtooth', vol: .12, to: 55 }); },
    screech: () => { tone(1800, 0, .35, { type: 'sawtooth', vol: .07, to: 2600 }); noise(0, .3, { vol: .25, f: 3000, type: 'bandpass', q: 3 }); },
    wail: () => { const a = ac, o = a.createOscillator(), v = a.createOscillator(), vg = a.createGain(), g = a.createGain(), t = a.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(300, t + 1); v.frequency.value = 6; vg.gain.value = 18; v.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .2); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(g); g.connect(master); o.start(t); v.start(t); o.stop(t + 1.2); v.stop(t + 1.2); },
    grunt: () => { tone(150, 0, .22, { type: 'sawtooth', vol: .14, to: 95 }); noise(0, .2, { vol: .25, f: 500, type: 'bandpass', q: 2 }); },
    roar: () => { noise(0, 1.2, { vol: .7, f: 400, to: 120, type: 'lowpass', q: 6 }); tone(60, 0, 1.2, { type: 'sawtooth', vol: .18, to: 40 }); tone(90, .1, 1, { type: 'square', vol: .05, to: 60 }); },
    hum: () => { [220, 277, 330].forEach((f, i) => tone(f, i * .05, .8, { type: 'sine', vol: .08 })); noise(0, .6, { vol: .12, f: 1500, type: 'bandpass', q: 8 }); },
    /* moments outside battle */
    brew: () => { for (let i = 0; i < 6; i++) tone(300 + Math.random() * 500, i * .06, .09, { vol: .1, to: 600 + Math.random() * 600 }); },
    forge: () => { [0, .22].forEach(t => { tone(1900, t, .35, { type: 'triangle', vol: .14, to: 1700 }); tone(2900, t, .25, { vol: .06 }); noise(t, .08, { vol: .35, f: 5000, type: 'highpass' }); }); },
    equip: () => { noise(0, .14, { vol: .3, f: 1400, to: 500, type: 'bandpass', q: 1.2 }); tone(760, .05, .14, { type: 'triangle', vol: .1, to: 980 }); },
    restore: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, i * .12, .9, { vol: .1 })); },
    fanfare: () => { [523, 659, 784].forEach((f, i) => tone(f, i * .08, .3, { type: 'triangle', vol: .16 })); tone(1047, .26, .6, { type: 'triangle', vol: .18 }); },
    horn: () => { tone(196, 0, 1.1, { type: 'sawtooth', vol: .05, at: .2 }); tone(294, .05, 1.1, { type: 'triangle', vol: .09, at: .25 }); tone(392, .1, 1, { type: 'triangle', vol: .07, at: .25 }); },
    drop: () => { tone(220, 0, .1, { type: 'triangle', vol: .2, to: 90 }); tone(1568, .14, .12, { type: 'square', vol: .06 }); tone(2093, .2, .18, { type: 'square', vol: .06 }); },
    level: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .1, i === 5 ? .7 : .25, { type: 'triangle', vol: .24 })); }
  };
  const BUZZ = { hurt: 35, crit: [20, 30, 20], level: [60, 60, 120], lose: [200], win: 30 };
  function play(k) {
    try { if (buzzOn() && BUZZ[k] && navigator.vibrate) navigator.vibrate(BUZZ[k]); } catch (e) { }
    if (!ctx() || !SFX[k]) return; try { SFX[k](); } catch (e) { }
  }
  /* one floating-number event from the combat screen */
  function ev(e) {
    if (e.heal) return play('heal');
    if (e.mom) return play('mom');
    if (e.dodge) return play('dodge');
    if (e.miss) return play('miss');
    if (e.block) return play('block');
    if (e.v && !e.dot) return play(e.to === 'P' ? 'hurt' : e.crit ? 'crit' : 'hit');
  }
  function set(v) { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { } if (v) play('coin'); }
  function setBuzz(v) { try { localStorage.setItem(KEY + '_buzz', v ? 'on' : 'off'); } catch (e) { } }
  /* the voice that fits a creature */
  function voice(key) {
    const M = WF.MONSTERS[key] || {}, tier = (M.tiers || [])[0];
    if (tier === 'boss' || M.fam === 'large') return 'roar';
    if (['bat', 'harpy'].includes(M.art)) return 'screech';
    return { beast: 'growl', undead: 'wail', humanoid: 'grunt', magical: 'hum' }[M.fam] || 'growl';
  }
  return { play, ev, on, set, buzzOn, setBuzz, voice };
})();
