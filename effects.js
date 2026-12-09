/* Fine atmospheric effects shared by both BLOODWORLD pages. */
(() => {
  'use strict';
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const progress = document.getElementById('scrollProgress');
  const aura = document.getElementById('cursorAura');
  const transition = document.getElementById('pageTransition');

  let scrollQueued = false;
  function updateProgress() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / max));
    if (progress) progress.style.transform = `scaleX(${ratio})`;
    scrollQueued = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(updateProgress); }
  }, { passive: true });
  updateProgress();

  if (aura && !reducedMotion && matchMedia('(pointer:fine)').matches) {
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
    window.addEventListener('pointermove', (event) => { tx = event.clientX; ty = event.clientY; }, { passive: true });
    function moveAura() {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      aura.style.transform = `translate3d(${x}px,${y}px,0)`;
      requestAnimationFrame(moveAura);
    }
    requestAnimationFrame(moveAura);
  } else if (aura) aura.remove();

  // Slow ember / dust motes on the main page. The event page has its own snow simulation.
  const canvas = document.getElementById('ashCanvas');
  const ctx = canvas?.getContext('2d', { alpha: true });
  if (canvas && ctx) {
    let width = 0, height = 0, dpr = 1, motes = [];
    const makeMote = (randomY = true) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 10,
      r: Math.random() * 1.35 + 0.35,
      vx: Math.random() * 0.18 - 0.09,
      vy: -(Math.random() * 0.25 + 0.08),
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.26 + 0.07
    });
    function resize() {
      width = innerWidth; height = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: Math.min(52, Math.max(18, Math.floor(width / 24))) }, () => makeMote());
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (const m of motes) {
        if (!reducedMotion) {
          m.phase += 0.006; m.x += m.vx + Math.sin(m.phase) * 0.13; m.y += m.vy;
          if (m.y < -12 || m.x < -10 || m.x > width + 10) Object.assign(m, makeMote(false));
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(196,53,67,${m.alpha})`;
        ctx.shadowColor = 'rgba(214,48,67,.55)'; ctx.shadowBlur = 8;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (!reducedMotion) requestAnimationFrame(draw);
    }
    resize(); window.addEventListener('resize', resize, { passive: true }); draw();
  }

  // Cinematic cross-fade between the two local pages.
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || !transition || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href, location.href);
    if (url.origin !== location.origin || !/\.html?$/i.test(url.pathname) || url.pathname === location.pathname) return;
    event.preventDefault();
    document.body.classList.add('page-leaving');
    transition.classList.add('is-active');
    const delay = reducedMotion ? 0 : 520;
    window.setTimeout(() => { location.href = url.href; }, delay);
  });
})();
