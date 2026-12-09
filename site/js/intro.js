(function () {
  let layer, suhoEl, songEl, hintEl;
  let doneFired = false;
  let started = false;
  let touchY = null;
  let rafPending = false;
  const eIn3 = t => t * t * t;
  function calcFontSize() {
    return Math.max(80, Math.min(innerWidth * 0.28, innerHeight * 0.30));
  }
  function makeLabel(text, top, color) {
    const fs = calcFontSize();
    const el = document.createElement('span');
    el.textContent = text;
    el.style.cssText =
      `position:absolute;top:${top};left:50%;transform:translate(-50%,-50%);` +
      `font-family:"Bebas Neue",sans-serif;font-size:${fs}px;` +
      `font-weight:700;letter-spacing:-0.02em;line-height:1;white-space:nowrap;` +
      `user-select:none;will-change:transform,opacity;color:${color};`;
    return el;
  }
  function resizeLabels() {
    if (!suhoEl || !songEl) return;
    const fs = calcFontSize() + 'px';
    suhoEl.style.fontSize = fs;
    songEl.style.fontSize = fs;
  }
  function build() {
    layer = document.createElement('div');
    layer.id = 'intro-layer';
    layer.style.cssText = 'position:fixed;inset:0;z-index:9;pointer-events:none;overflow:hidden;';
    document.body.appendChild(layer);
    hintEl = document.createElement('div');
    hintEl.id = 'intro-hint';
    hintEl.textContent = 'SCROLL';
    layer.appendChild(hintEl);
    suhoEl = makeLabel('SUHO', '25%', '#141210');
    songEl = makeLabel('SONG', '75%', '#f0ede8');
    layer.appendChild(suhoEl);
    layer.appendChild(songEl);
  }
  let ready = false, pending = false;
  function go() {
    App.S.heroReturnFast = false;
    started = true;
    App.S.heroPTgt = 1;
  }
  function finish() { if (ready) go(); else pending = true; }
  function normDY(e) {
    return e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
  }
  function onWheel(e) { e.preventDefault(); if (normDY(e) > 0) finish(); }
  function onTouchStart(e) { touchY = e.touches[0].clientY; }
  function onTouchMove(e) {
    e.preventDefault();
    if (touchY === null) { touchY = e.touches[0].clientY; return; }
    if (touchY - e.touches[0].clientY > 10) finish();
  }
  function onKey(e) {
    if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); finish(); }
    else if (['ArrowUp', 'PageUp'].includes(e.key))              { e.preventDefault(); }
  }
  function onClick() { finish(); }
  function addInputListeners() {
    addEventListener('wheel',      onWheel,      { passive: false });
    addEventListener('touchstart', onTouchStart, { passive: true  });
    addEventListener('touchmove',  onTouchMove,  { passive: false });
    addEventListener('keydown',    onKey);
  }
  function removeInputListeners() {
    removeEventListener('wheel', onWheel);
    removeEventListener('touchstart', onTouchStart);
    removeEventListener('touchmove', onTouchMove);
    removeEventListener('keydown', onKey);
  }
  function enterIntro() {
    doneFired = false;
    started = false;
    pending = false;
    touchY = null;
    const S = App.S, D = Math.max(1, S.cardFrac);
    S.cardTgt = 0;
    S.returnD = D;
    S.returnDur = Math.min(300, Math.max(120, D * 15));
    S.returnT0 = performance.now();
    S.heroReturnFast = true;
    S.heroPTgt = D > 1.5 ? 1 : 0;
    S.needsDraw = true;
    document.body.classList.add('intro-active');
    addInputListeners();
  }
  function teardown() {
    document.body.classList.remove('intro-active');
    removeInputListeners();
  }
  window.introLayerUpdate = function (hP) {
    if (!layer || !suhoEl || !songEl) return;
    if (doneFired) { if (layer.style.display !== 'none') layer.style.display = 'none'; return; }
    if (started && hP >= 0.95) {
      layer.style.display = 'none';
      doneFired = true; started = false;
      dispatchEvent(new Event('intro-done'));
      teardown();
      return;
    }
    layer.style.display = '';
    hintEl.style.opacity = hP < 0.05 ? '1' : String(Math.max(0, 1 - (hP - 0.05) / 0.08));
    const RM = App.C.reduceMotion;
    let ty, op;
    if (hP <= 0.38) { ty = 0; op = 1; }
    else {
      const t = Math.min((hP - 0.38) / 0.37, 1);
      ty = RM ? 0 : eIn3(t) * innerHeight * 0.55;
      op = Math.max(0, 1 - t / 0.9);
    }
    suhoEl.style.transform = `translate(-50%, calc(-50% + ${-ty}px))`;
    suhoEl.style.opacity   = String(op);
    songEl.style.transform = `translate(-50%, calc(-50% + ${ty}px))`;
    songEl.style.opacity   = String(op);
  };
  function init() {
    document.body.classList.add('intro-active');
    build();
    addInputListeners();
    hintEl.textContent = 'LOADING';
    const onReady = () => {
      if (ready) return;
      ready = true;
      hintEl.textContent = 'SCROLL';
      if (pending) { pending = false; go(); }
    };
    App.cardsReady.then(onReady, onReady);
    addEventListener('resize', () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => { rafPending = false; resizeLabels(); });
    });
    setTimeout(() => { layer.style.pointerEvents = 'auto'; layer.addEventListener('click', onClick); }, 80);
  }
  window.introAPI = {
    complete: finish,
    toStart: enterIntro,
    isActive: () => !doneFired,
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init);
  else init();
})();
