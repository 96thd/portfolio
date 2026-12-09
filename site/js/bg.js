'use strict';
(function () {
  const { C, S, D } = App;
  const RM = C.reduceMotion;
  const DR = 400;
  const dp = new Float32Array(DR);
  let dPh = 0;
  function uDisp() {
    if (RM) return;
    dPh += 0.016;
    for (let i = 0; i < DR; i++) {
      const x = i / DR;
      dp[i] = Math.sin(x * 8.1 + dPh * 2.3) * 3.5
            + Math.sin(x * 21.3 + dPh * 4.1) * 1.8
            + Math.sin(x * 53.7 + dPh * 1.2)
            + (Math.random() < .004 ? (Math.random() - .5) * 18 : 0);
    }
  }
  function bndY(x) {
    const xf = x / S.W;
    const base  = S.H * (0.50 + xf * 0.02);
    const shift = (C.isLight ? 1 : -1) * S.heroP * S.H * 0.80;
    return base + shift + (dp[Math.min(~~(xf * DR), DR - 1)] || 0);
  }
  let gT = .6, gA = false, gL = [];
  function sG() {
    gA = true; gL = [];
    for (let i = 0; i < 3 + ~~(Math.random() * 5); i++)
      gL.push({ x: Math.random() * S.W, w: 1 + Math.random() * 3, a: .14 + Math.random() * .2, life: .04 + Math.random() * .08, age: 0 });
  }
  let scanCV = null, scanW = 0, scanH = 0;
  function scanlines(W, H) {
    if (scanCV && scanW === W && scanH === H) return scanCV;
    scanCV = document.createElement('canvas');
    scanCV.width = W; scanCV.height = H;
    const c = scanCV.getContext('2d');
    c.fillStyle = 'rgba(0,0,0,.018)';
    for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 1);
    scanW = W; scanH = H;
    return scanCV;
  }
  let bgFrame = 0;
  App.drawBg = function () {
    const moving = Math.abs(S.heroPTgt - S.heroP) > 0.0005;
    if (!moving && (bgFrame++ & 1)) { dPh += 0.016; gT -= .016; return; }
    const ctx = D.bgCtx, W = S.W, H = S.H;
    uDisp();
    ctx.fillStyle = C.DOM_BG; ctx.fillRect(0, 0, W, H);
    const ay = C.isLight ? H : 0;
    ctx.beginPath(); ctx.moveTo(0, ay);
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, bndY(x));
    ctx.lineTo(W, ay); ctx.closePath();
    ctx.fillStyle = C.COL_BG; ctx.fill();
   if (!RM) {
    if (S.heroP < 0.98) {
      ctx.fillStyle = 'rgb(128,128,128)';
      for (let x = 0; x < W; x += 4) {
        const s = bndY(x), nh = 10 + Math.sin(dPh * 2 + x * .03) * 5;
        for (let ny = s - nh; ny < s + nh; ny += 4) {
          if (ny < 0 || ny > H) continue;
          ctx.globalAlpha = (1 - Math.abs(ny - s) / nh) * .10 * Math.random();
          ctx.fillRect(x, ny, 2, 2);
        }
      }
      ctx.globalAlpha = 1;
    }
    const gLight = 'rgb(210,210,210)', gDark = 'rgb(30,30,30)';
    for (let i = 0; i < 50; i++) {
      const nx = Math.random() * W, ny = Math.random() * H;
      ctx.globalAlpha = .02 + Math.random() * .06;
      ctx.fillStyle = ny < bndY(nx) ? gLight : gDark;
      ctx.fillRect(nx, ny, 1, 1);
    }
    ctx.globalAlpha = 1;
    gT -= .016;
    if (!gA && gT <= 0) { if (Math.random() < .06) sG(); gT = .12 + Math.random() * .15; }
    if (gA) {
      let done = true;
      ctx.fillStyle = 'rgb(150,150,150)';
      gL.forEach(g => {
        g.age += .016;
        if (g.age < g.life) {
          done = false;
          ctx.globalAlpha = g.a * (1 - g.age / g.life);
          ctx.fillRect(g.x, 0, g.w, H);
        }
      });
      ctx.globalAlpha = 1;
      if (done) { gA = false; gT = 2 + Math.random() * 3; }
    }
   }
    ctx.drawImage(scanlines(W, H), 0, 0);
  };
})();
