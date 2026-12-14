/* Wayfarer namespace and shared helpers. Every file adds to WF. Works in the browser and in Node (tests). */
var WF = globalThis.WF = globalThis.WF || {};
WF.util = {
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  rand: () => (WF.util._rng ? WF.util._rng() : Math.random()),
  ri(a, b) { return a + Math.floor(WF.util.rand() * (b - a + 1)); },
  chance(p) { return WF.util.rand() < p; },
  pick(arr) { return arr[Math.floor(WF.util.rand() * arr.length)]; },
  /* weighted pick: list of [value, weight] or objects with .w */
  wpick(list, wf = x => x.w) {
    let tot = 0; for (const x of list) tot += Math.max(0, wf(x));
    let r = WF.util.rand() * tot;
    for (const x of list) { r -= Math.max(0, wf(x)); if (r <= 0) return x; }
    return list[list.length - 1];
  },
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  hav(a, b, c, d) { const t = Math.PI / 180, x = (c - a) * t, y = (d - b) * t, h = Math.sin(x / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(y / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(h)); },
  seed(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; },
  rng(str) { let a = WF.util.seed(String(str)); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  uid: () => Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36),
  fmtM: m => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m',
  today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },
  isNight() { const h = new Date().getHours(); return h >= 20 || h < 6; },
  clone: o => JSON.parse(JSON.stringify(o))
};
