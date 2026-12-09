'use strict';
(function () {
  const { C, S, U, D } = App;
  const { N, PX_PER_CARD } = C;
  const { clamp, $ } = U;
  const curView = () => (history.state && history.state.v) || 'intro';
  const introActive = () => document.body.classList.contains('intro-active');
  function navPush(v, i) { try { history.pushState({ v: v, i: i }, ''); } catch (e) {} }
  function navReplace(v, i) { try { history.replaceState({ v: v, i: i }, ''); } catch (e) {} }
  navReplace('intro');
  function goCard(i) { S.heroPTgt = 1; snapTo(i); }
  addEventListener('popstate', () => {
    const v = curView();
    const i = history.state && history.state.i;
    if (v === 'video') {
      if (!isModalOpen() && Number.isFinite(i)) openVideo(i);
      return;
    }
    if (isModalOpen()) doClose();
    if (v === 'card')    { goCard(Number.isFinite(i) ? i : 0); return; }
    if (v === 'gallery') {
      if (introActive()) introAPI.complete();
      else goCard(0);
      return;
    }
    if (!introActive()) introAPI.toStart();
  });
  const inMain = () => !introActive() && !isModalOpen();
  function snapTo(i) {
    S.cardTgt = clamp(Math.round(i), 0, N - 1);
    S.needsDraw = true;
  }
  const OVER = 0.35;
  const INPUT_PX = PX_PER_CARD * 1.1;
  const MOMENTUM_MS = 380;
  let tY = null, tStart = 0, tLastY = 0, tLastT = 0, tVel = 0, dragging = false;
  addEventListener('touchstart', e => {
    if (!inMain() || e.touches.length !== 1) { tY = null; return; }
    tY = tLastY = e.touches[0].clientY;
    tLastT = performance.now();
    tStart = S.cardTgt; tVel = 0; dragging = false;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!inMain()) return;
    e.preventDefault();
    if (tY === null || e.touches.length !== 1) return;
    const y = e.touches[0].clientY, now = performance.now();
    if (!dragging && Math.abs(y - tY) < 6) return;
    dragging = true;
    S.cardTgt = clamp(tStart + (tY - y) / INPUT_PX, -OVER, N - 1 + OVER);
    const dt = Math.max(1, now - tLastT);
    tVel = 0.7 * ((tLastY - y) / dt) + 0.3 * tVel;
    tLastY = y; tLastT = now;
    S.needsDraw = true;
  }, { passive: false });
  function endTouch() {
    if (tY === null) return;
    tY = null;
    if (!dragging) return;
    dragging = false;
    const v = performance.now() - tLastT < 90 ? tVel : 0;
    snapTo(S.cardTgt + v * MOMENTUM_MS / INPUT_PX);
  }
  addEventListener('touchend',    endTouch, { passive: true });
  addEventListener('touchcancel', endTouch, { passive: true });
  let wheelTO = 0, lastWheelT = 0, swallowInertia = false;
  addEventListener('wheel', e => {
    const now = performance.now(), gap = now - lastWheelT;
    lastWheelT = now;
    if (!inMain()) return;
    e.preventDefault();
    if (swallowInertia) { if (gap < 150) return; swallowInertia = false; }
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    S.cardTgt = clamp(S.cardTgt + dy / INPUT_PX, -OVER * 0.5, N - 1 + OVER * 0.5);
    S.needsDraw = true;
    clearTimeout(wheelTO);
    wheelTO = setTimeout(() => snapTo(S.cardTgt), S.cardTgt < 0.3 ? 150 : 80);
  }, { passive: false });
  document.querySelector('#left h1').addEventListener('click', () => {
    if (introActive()) return;
    if (isModalOpen()) doClose();
    clearTimeout(wheelTO);
    navReplace('intro');
    introAPI.toStart();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { window.closeModal(); return; }
    if (isModalOpen()) { if (e.key === ' ') e.preventDefault(); return; }
    if (introActive()) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); snapTo(Math.round(S.cardTgt) + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); snapTo(Math.round(S.cardTgt) - 1); }
  });
  const YT_ORIGIN = 'https://www.youtube-nocookie.com';
  const isModalOpen = () => $('modal-bg').classList.contains('open');
  function swapIframe(url) {
    const old = $('modal-iframe');
    const f = document.createElement('iframe');
    f.id = 'modal-iframe';
    f.setAttribute('title', '영상 재생');
    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    f.allowFullscreen = true;
    if (url) f.src = url;
    old.replaceWith(f);
  }
  D.cWrap.addEventListener('click', e => {
    if (S.heroP < .92) return;
    if (isModalOpen()) return;
    const card = e.target.closest('.card');
    if (!card) return;
    const i = parseInt(card.dataset.idx, 10);
    if (!Number.isFinite(i) || !works[i]) return;
    if (Math.abs(i - S.cardFrac) >= .5) { snapTo(i); return; }
    if (card.dataset.dummy || !works[i].id) return;
    if (i === 0) {
      if (curView() === 'card') navReplace('gallery', 0);
    } else if (curView() === 'card') {
      navReplace('card', i);
    } else if (curView() === 'gallery') {
      navPush('card', i);
    }
    openVideo(i);
    navPush('video', i);
  });
  function openVideo(i) {
    if (!works[i] || !works[i].id) return;
    swapIframe(`${YT_ORIGIN}/embed/${works[i].id}?autoplay=1`);
    $('modal-title').textContent = works[i].title;
    $('modal-bg').classList.add('open');
    document.body.style.overflow = 'hidden';
    $('stage-ui').inert = true;
    $('modal-close').focus();
  }
  function doClose() {
    if (!isModalOpen()) return;
    swapIframe('');
    $('modal-bg').classList.remove('open');
    document.body.style.overflow = '';
    $('stage-ui').inert = false;
  }
  let closing = false;
  window.closeModal = function (e) {
    const t = e && e.target;
    if (t && t !== $('modal-bg') && !t.closest('#modal-close')) return;
    if (!isModalOpen() || closing) return;
    if (curView() === 'video') {
      closing = true;
      setTimeout(() => { closing = false; }, 400);
      history.back();
      setTimeout(() => { if (isModalOpen()) doClose(); }, 350);
      return;
    }
    doClose();
  };
  addEventListener('resize', () => {
    S.needsDraw = true;
    clearTimeout(S.rsTO);
    S.rsTO = setTimeout(() => { App.rsz(); }, 120);
  });
  addEventListener('intro-done', () => {
    S.heroP = 1; S.heroPTgt = 1;
    S.cardTgt = 0;
    swallowInertia = true;
    if (curView() === 'intro') navPush('gallery');
  });
  App.startLoop();
  (async () => {
    const link = $('pdf-download');
    try {
      const r = await fetch('portfolio.pdf', { method: 'HEAD', cache: 'no-store' });
      const lm = r.headers.get('Last-Modified');
      if (lm) {
        const d = new Date(lm);
        const pad = n => String(n).padStart(2, '0');
        link.setAttribute('download',
          `SUHOSONG_PD_Portfolio_${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}.pdf`);
      }
    } catch {}
  })();
})();
