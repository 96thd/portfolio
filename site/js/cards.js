'use strict';
(function () {
  const { C, S, U, D } = App;
  const { N, R_CARD, STEP, CARD_AX_R, CDEG } = C;
  let isLight = C.isLight;
  const { eOut3, eOut4, clamp, $ } = U;
  function paintDummy(card) {
    card.style.background = isLight ? '#e8e6e0' : '#1e1e1e';
    card._dummyBd.style.cssText = isLight
      ? 'position:absolute;inset:0;border-radius:12px;border:1.5px solid rgba(58,55,51,.18);pointer-events:none;box-sizing:border-box;box-shadow:0 0 24px rgba(58,55,51,.07),inset 0 0 24px rgba(58,55,51,.03);'
      : 'position:absolute;inset:0;border-radius:12px;border:1.5px solid rgba(240,237,232,.38);pointer-events:none;box-sizing:border-box;box-shadow:0 0 24px rgba(240,237,232,.10),inset 0 0 24px rgba(240,237,232,.04);';
    card._dummyTx.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;'
      + 'font-family:"Bebas Neue",sans-serif;font-weight:700;letter-spacing:.20em;line-height:1;'
      + (isLight
        ? 'color:#3a3733;text-shadow:0 0 8px rgba(58,55,51,.18),0 0 20px rgba(58,55,51,.06);'
        : 'color:#f0ede8;text-shadow:0 0 8px rgba(240,237,232,.6),0 0 20px rgba(240,237,232,.2),0 0 44px rgba(240,237,232,.10);')
      + 'user-select:none;pointer-events:none;';
    card._lastDfs = null;
  }
  function makeDummyCard(card) {
    card.dataset.dummy = '1';
    const bd = document.createElement('div');
    card.appendChild(bd);
    card._dummyBd = bd;
    const tx = document.createElement('div');
    tx.textContent = 'NOW WORKING';
    card.appendChild(tx);
    card._dummyTx = tx;
    paintDummy(card);
  }
  function makeImageCard(card, w) {
    const img = document.createElement('img');
    img.dataset.vid = w.id;
    img.onerror = function () { this.onerror = null; this.src = `https://i.ytimg.com/vi/${this.dataset.vid}/hqdefault.jpg`; };
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
    img.decoding = 'async';
    img.draggable = false;
    card.appendChild(img);
    card._thumb = img;
    const ov = document.createElement('div'); ov.className = 'card-overlay';
    ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;will-change:opacity;background:'
      + (isLight ? 'rgb(245,244,240)' : '#000') + ';';
    card.appendChild(ov);
    card._ov = ov;
    const bd = document.createElement('div'); bd.className = 'card-border';
    bd.style.cssText = 'position:absolute;inset:0;border-radius:12px;border:1px solid rgba(255,255,255,.07);pointer-events:none;box-sizing:border-box;';
    card.appendChild(bd);
    card._bd = bd;
  }
  const wheel = document.createElement('div');
  wheel.id = 'card-wheel';
  wheel.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;will-change:transform;';
  D.cWrap.appendChild(wheel);
  const cardEls = works.map((w, i) => {
    const card = document.createElement('div');
    card.className = 'card'; card.dataset.idx = i;
    (w.id ? makeImageCard : makeDummyCard)(card, w);
    card.style.transformOrigin = '0 0';
    card.style.transform = `rotate(${180 - i * STEP}deg) translate3d(${R_CARD}px,0,0) rotate(180deg) translate(-50%,-50%)`;
    card.style.display = 'none';
    wheel.appendChild(card);
    return card;
  });
  C._themeCbs.push(function (light) {
    isLight = light;
    for (const card of cardEls) {
      if (card.dataset.dummy) paintDummy(card);
      else { card._lastCenter = null; card._ov.style.background = light ? 'rgb(245,244,240)' : '#000'; }
    }
    S.needsDraw = true;
  });
  let lastCW = -1, lastCH = -1;
  let lastCi = -1, lastSc = -1, lastRv = '';
  let lvCache = null, lvW = 0, lvH = 0;
  function getLV() {
    const vw = innerWidth, vh = innerHeight;
    if (lvCache && vw === lvW && vh === lvH) return lvCache;
    lvW = vw; lvH = vh;
    const cw = Math.min(Math.min(Math.round(vw * .91), 910), Math.round(vh * .65 * 16 / 9));
    const ch = Math.round(cw * 9 / 16);
    const wax = Math.round(vw * CARD_AX_R);
    const narrow = (wax - cw / 2) - 48 < 230 || (vw - (wax + cw / 2)) < 200 || ((vh - ch) / 2) < 80;
    lvCache = { cw, ch, ax: narrow ? Math.round(vw / 2) : wax, narrow };
    return lvCache;
  }
  let lastLayoutKey = '', lastUiOp = '';
  function posUI(CW, CH, narrow, hP) {
    const L = $('left'), wl = $('works-label'), inf = $('info');
    const cl = S.AX - CW / 2, ct = S.AY - CH / 2, cb = S.AY + CH / 2;
    const uiOpNum = hP < 0.85 ? 0 : eOut3((hP - 0.85) / 0.15);
    const uiOp = uiOpNum.toFixed(3);
    const uiPE = uiOpNum > 0.1 ? 'auto' : 'none';
    const layoutKey = CW + ',' + CH + ',' + S.AX + ',' + S.AY + ',' + narrow + ',' + uiPE;
    if (layoutKey !== lastLayoutKey) {
      lastLayoutKey = layoutKey;
      const wfs = Math.max(20, Math.round(64 * (CW / 680)));
      wl.textContent  = 'WORKS';
      wl.style.fontSize = wfs + 'px';
      wl.style.width    = CW + 'px';
      wl.style.left     = cl + 'px';
      wl.style.top      = Math.max(16, ct - wfs) + 'px';
      if (!narrow) {
        const cr = S.AX + CW / 2, lw = Math.max(100, cl - 32);
        L.style.cssText   = `position:absolute;width:${lw}px;left:${cl - lw - 16}px;top:50%;transform:translateY(-50%);text-align:right;pointer-events:${uiPE};z-index:10;`;
        inf.style.cssText = `position:absolute;left:${cr + 24}px;width:${Math.max(0, innerWidth - cr - 32)}px;top:${S.AY}px;transform:translateY(-50%);z-index:10;pointer-events:none;max-height:${CH}px;overflow:hidden;text-align:left;`;
        L.classList.remove('narrow'); inf.classList.remove('narrow');
      } else {
        L.style.cssText   = `position:fixed;top:16px;left:16px;width:auto;text-align:left;transform:none;pointer-events:${uiPE};z-index:10;`;
        inf.style.cssText = `position:absolute;left:${cl}px;width:${CW}px;top:${cb + 12}px;transform:none;z-index:10;pointer-events:none;text-align:center;`;
        L.classList.add('narrow'); inf.classList.add('narrow');
      }
      lastUiOp = '';
    }
    if (uiOp !== lastUiOp) {
      lastUiOp = uiOp;
      wl.style.opacity  = uiOp;
      L.style.opacity   = uiOp;
      inf.style.opacity = uiOp;
    }
  }
  const COARSE = (() => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } })();
  const THUMB_AHEAD = COARSE ? 10 : 14;
  function ensureThumb(card) {
    const img = card._thumb;
    if (!img || img.dataset.loaded) return null;
    img.dataset.loaded = '1';
    const url = `https://i.ytimg.com/vi/${img.dataset.vid}/maxresdefault.jpg`;
    const pre = new Image();
    pre.decoding = 'async';
    pre.src = url;
    const done = (pre.decode ? pre.decode() : Promise.reject())
      .then(() => { img.src = url; },
            () => { img.src = url; });
    return done;
  }
  App.cardsReady = new Promise(resolve => {
    const first = [];
    for (let i = 0; i < Math.min(N, THUMB_AHEAD); i++) { const p = ensureThumb(cardEls[i]); if (p) first.push(p); }
    Promise.all(first).then(resolve, resolve);
    setTimeout(resolve, 4000);
  });
  function dimAlpha(abs) {
    return isLight ? (abs > 9 ? Math.min(.97, abs * .08 + .56) : Math.min(.92, abs * .10 + .52))
                   : (abs > 9 ? Math.min(.95, abs * .08 + .5)  : Math.min(.88, abs * .07 + .5));
  }
  const VIS = COARSE ? 6 : 9;
  let visLo = -1, visHi = -2, lastWT = '';
  let smCW = 0, smAX = 0, smAY = 0, smInit = false;
  App.drawCards = function (frac, hP, f) {
    const { ax, cw, narrow } = getLV();
    const tAY = innerHeight / 2 + (narrow ? 24 : 0);
    if (!smInit) { smCW = cw; smAX = ax; smAY = tAY; smInit = true; }
    const ks = f ? 1 - Math.pow(1 - 0.16, f) : 0.16;
    smCW += (cw - smCW) * ks;
    smAX += (ax - smAX) * ks;
    smAY += (tAY - smAY) * ks;
    if (Math.abs(cw - smCW) < .5 && Math.abs(ax - smAX) < .5 && Math.abs(tAY - smAY) < .5) {
      smCW = cw; smAX = ax; smAY = tAY;
    } else {
      S.needsDraw = true;
    }
    const CW = Math.round(smCW), CH = Math.round(CW * 9 / 16);
    S.AX = Math.round(smAX); S.AY = Math.round(smAY);
    const CX = S.AX + R_CARD, CY = S.AY;
    posUI(CW, CH, narrow, hP);
    if (CW !== lastCW || CH !== lastCH) {
      const wpx = CW + 'px', hpx = CH + 'px';
      for (let i = 0; i < N; i++) { cardEls[i].style.width = wpx; cardEls[i].style.height = hpx; }
      lastCW = CW; lastCH = CH;
    }
    const introOff   = (1 - eOut4(hP)) * CDEG * (S.heroReturnFast ? -1 : 1);
    const revStart   = S.heroReturnFast ? 0.15 : 0.55;
    const cardReveal = hP < revStart ? 0 : eOut4((hP - revStart) / (1 - revStart));
    const uiReveal   = hP < 0.85 ? 0 : eOut3((hP - 0.85) / 0.15);
    const wt = `translate3d(${CX}px,${CY}px,0) rotate(${(frac * STEP + introOff).toFixed(3)}deg)`;
    if (wt !== lastWT) { wheel.style.transform = wt; lastWT = wt; }
    const c  = frac + introOff / STEP;
    const lo = Math.max(0, Math.floor(c - VIS)), hi = Math.min(N - 1, Math.ceil(c + VIS));
    if (lo !== visLo || hi !== visHi) {
      for (let i = Math.max(0, visLo); i <= visHi; i++) if (i < lo || i > hi) cardEls[i].style.display = 'none';
      for (let i = lo; i <= hi; i++) if (i < visLo || i > visHi) cardEls[i].style.display = '';
      visLo = lo; visHi = hi;
    }
    for (let i = Math.max(0, Math.floor(c - THUMB_AHEAD)); i <= Math.min(N - 1, Math.ceil(c + THUMB_AHEAD)); i++) ensureThumb(cardEls[i]);
    for (let i = lo; i <= hi; i++) {
      const card = cardEls[i], abs = Math.abs(i - frac);
      const z = Math.round(20 - abs);
      if (z !== card._lastZ) { card.style.zIndex = z; card._lastZ = z; }
      const op = hP >= 1 ? '1' : String(Math.max(0, cardReveal - abs * 0.08));
      if (op !== card._lastOp) { card.style.opacity = op; card._lastOp = op; }
      if (card.dataset.dummy) {
        if (card._dummyTx) {
          const dfs = Math.round(clamp(CW * 0.075, 18, 52)) + 'px';
          if (dfs !== card._lastDfs) { card._dummyTx.style.fontSize = dfs; card._lastDfs = dfs; }
        }
        continue;
      }
      const isCenter = abs < .5;
      const ov = isCenter ? '0' : dimAlpha(abs).toFixed(3);
      if (ov !== card._lastOv) { card._ov.style.opacity = ov; card._lastOv = ov; }
      if (isCenter !== card._lastCenter) {
        card._lastCenter = isCenter;
        if (isCenter) {
          card._bd.style.border  = isLight ? '2px solid rgba(20,18,16,.30)' : '2px solid rgba(255,255,255,.62)';
          card.style.boxShadow   = isLight ? '0 0 40px rgba(0,0,0,.06)' : '0 0 40px rgba(255,255,255,.08)';
        } else {
          card._bd.style.border  = isLight ? '1px solid rgba(20,18,16,.06)' : '1px solid rgba(255,255,255,.07)';
          card.style.boxShadow   = 'none';
        }
      }
    }
    const ci = ((Math.round(frac) % N) + N) % N;
    const sc = clamp(CW / 680, .65, 1);
    const rv = uiReveal.toFixed(3);
    const it = $('info-title'), ir = $('info-role');
    if (it && (ci !== lastCi || sc !== lastSc)) {
      it.textContent = works[ci].title || '';
      it.style.fontSize = Math.round(18 * sc) + 'px';
      if (ir) ir.style.fontSize = Math.round(13 * sc) + 'px';
      lastCi = ci; lastSc = sc;
    }
    if (rv !== lastRv) {
      if (it) it.style.opacity = rv;
      if (ir) ir.style.opacity = rv;
      lastRv = rv;
    }
  };
})();
