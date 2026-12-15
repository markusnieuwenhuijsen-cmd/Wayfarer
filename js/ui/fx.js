/* Finishing touches that need a little script: ghost bars that drain after damage,
   gold that counts up, and a burst of light when you level up. Purely visual. */
var WF = globalThis.WF = globalThis.WF || {};
WF.FX = (() => {
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* a pale "ghost" behind each health bar that catches up a moment after a hit */
  function ghost(main) {
    if (!main || main.dataset.g) return; main.dataset.g = 1;
    const lag = document.createElement('i'); lag.className = 'lag'; main.before(lag); lag.style.width = main.style.width || '100%';
    new MutationObserver(() => {
      const w = parseFloat(main.style.width) || 0, l = parseFloat(lag.style.width) || 0;
      if (w < l) lag.style.width = main.style.width;
      else { lag.style.transition = 'none'; lag.style.width = main.style.width; void lag.offsetWidth; lag.style.transition = ''; }
    }).observe(main, { attributes: true, attributeFilter: ['style'] });
  }
  /* gold that rolls up or down instead of jumping; ignores the text it writes itself */
  function counter(el) {
    if (!el || calm) return; let shown = null, mine = '', raf = 0;
    new MutationObserver(() => {
      if (el.textContent === mine) return;
      const m = /^(\d+)(.*)$/.exec(el.textContent); if (!m) return; const to = +m[1], rest = m[2];
      if (shown === null || shown === to) { shown = to; return; }
      const from = shown, t0 = performance.now(), dur = Math.min(900, 250 + Math.abs(to - from) * 4); shown = to;
      cancelAnimationFrame(raf); el.classList.remove('gain', 'spend'); el.classList.add(to > from ? 'gain' : 'spend');
      const step = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); mine = v + rest; if (el.textContent !== mine) el.textContent = mine; if (k < 1) raf = requestAnimationFrame(step); else setTimeout(() => el.classList.remove('gain', 'spend'), 300); };
      mine = from + rest; el.textContent = mine; raf = requestAnimationFrame(step);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }
  function levelUp(lvl) {
    if (calm) return; const d = document.createElement('div'); d.className = 'lvlup';
    d.innerHTML = `<div class="rays"></div><div class="lv"><small>Level up</small><b>${lvl}</b></div>`;
    document.body.append(d); setTimeout(() => d.remove(), 2500);
  }
  function init() { for (const id of ['bHp', 'eHp', 'pHp']) ghost(document.getElementById(id)); counter(document.getElementById('hGold')); }
  if (typeof document !== 'undefined') document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
  return { levelUp, ghost };
})();
