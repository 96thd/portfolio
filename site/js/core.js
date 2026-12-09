'use strict';
window.App = (function () {
  const N = works.length;
  const C = {
    N,
    PX_PER_CARD : 160,
    R_CARD      : 1800,
    STEP        : 5.5,
    CARD_AX_R   : 0.47,
    CDEG        : 48,
    DARK_BG     : '#121212',
    LIGHT_BG    : '#f5f4f0',
  };
  const isLight = (() => { try { return matchMedia('(prefers-color-scheme:light)').matches; } catch (e) { return false; } })();
  const reduceMotion = (() => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } })();
  C.isLight = isLight;
  C.reduceMotion = reduceMotion;
  function applyThemeColors(light) {
    C.isLight = light;
    C.COL_BG = light ? C.DARK_BG  : C.LIGHT_BG;
    C.DOM_BG = light ? C.LIGHT_BG : C.DARK_BG;
  }
  applyThemeColors(isLight);
  C._themeCbs = [];
  const S = {
    heroP: 0, heroPTgt: 0, cardFrac: 0, cardTgt: 0, rsTO: null,
    AX: 0, AY: 0, W: 0, H: 0,
  };
  const U = {
    eOut3 : t => 1 - (1 - Math.min(t, 1)) ** 3,
    eOut4 : t => 1 - (1 - Math.min(t, 1)) ** 4,
    clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    $     : id => document.getElementById(id),
  };
  const D = {
    bgCV  : U.$('bg-canvas'),
    cWrap : U.$('cards-wrap'),
  };
  D.bgCtx = D.bgCV.getContext('2d');
  function rsz() { S.W = D.bgCV.width = innerWidth; S.H = D.bgCV.height = innerHeight; S.needsDraw = true; }
  rsz();
  try {
    const mqd = matchMedia('(prefers-color-scheme:dark)');
    const onTheme = () => {
      const light = !mqd.matches;
      if (light === C.isLight) return;
      applyThemeColors(light);
      C._themeCbs.forEach(fn => { try { fn(light); } catch (e) {} });
      S.needsDraw = true;
    };
    mqd.addEventListener ? mqd.addEventListener('change', onTheme) : mqd.addListener(onTheme);
  } catch (e) {}
  return { C, S, U, D, rsz };
})();
(function () {
  const { S, D, U } = App;
  let lastBgFade = -1;
  let prevSettled = false;
  S.needsDraw = false;
  let lastT = 0;
  const HZ60 = 1000 / 60;
  const adj = (k, f) => 1 - Math.pow(1 - k, f);
  function masterLoop(now) {
    now = now || performance.now();
    let dt = lastT ? now - lastT : HZ60;
    lastT = now;
    const f = Math.min(dt, 50) / HZ60;
    const hf = S.heroReturnFast ? f * 2.4 : f;
    if (S.heroReturnFast) {
      const t      = U.clamp((now - S.returnT0) / S.returnDur, 0, 1);
      const smooth = t * t * (3 - 2 * t);
      const pos    = 0.18 * t + 0.82 * smooth;
      S.cardFrac   = S.returnD * (1 - pos);
      if (S.cardFrac <= 1.5 || t >= 1) S.heroPTgt = 0;
      if (S.heroP <= 0.002 && t >= 1) S.heroReturnFast = false;
    } else {
      S.cardFrac += (S.cardTgt - S.cardFrac) * adj(0.115, f);
    }
    S.heroP += (S.heroPTgt - S.heroP) * adj(0.063, hf);
    if (Math.abs(S.heroPTgt - S.heroP) < .0003) S.heroP = S.heroPTgt;
    if (Math.abs(S.cardTgt - S.cardFrac) < .0003) S.cardFrac = S.cardTgt;
    const bgFade = Math.max(0, 1 - Math.max(0, (S.heroP - 0.78) / 0.22));
    const settled = S.heroP === S.heroPTgt && S.cardFrac === S.cardTgt
                 && bgFade <= 0.001 && !S.needsDraw;
    if (settled && prevSettled) { requestAnimationFrame(masterLoop); return; }
    prevSettled = settled;
    S.needsDraw = false;
    if (Math.abs(bgFade - lastBgFade) > .001) {
      D.bgCV.style.opacity = bgFade.toFixed(3);
      lastBgFade = bgFade;
    }
    if (bgFade > 0.001) App.drawBg();
    App.drawCards(S.cardFrac, S.heroP, f);
    if (window.introLayerUpdate) window.introLayerUpdate(S.heroP);
    requestAnimationFrame(masterLoop);
  }
  App.startLoop = masterLoop;
})();
