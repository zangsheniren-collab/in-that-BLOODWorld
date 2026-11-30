'use strict';

const OPENCHAT_URL = 'https://line.me/ti/g2/YBJdN0lMEcRNhHZN01siFtBR9MtS5yze7j6Mxw?utm_source=invitation&utm_medium=link_copy&utm_campaign=default';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// ------------------------------------------------------------
// Entry sequence
// ------------------------------------------------------------
const entryScreen = $('#entryScreen');
const entryTrigger = $('#entryTrigger');
const threshold = $('#threshold');
const continueButton = $('#continueButton');

function openThreshold() {
  if (!entryScreen || !threshold) return;
  entryScreen.classList.add('is-gone');
  threshold.classList.add('is-visible', 'is-glitching');
  threshold.setAttribute('aria-hidden', 'false');
  sfx('low');
  window.setTimeout(() => threshold.classList.remove('is-glitching'), 700);
  continueButton?.focus({ preventScroll: true });
}

function enterWorld() {
  threshold?.classList.remove('is-visible');
  threshold?.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('locked');
  sfx('impact');
  window.setTimeout(() => {
    if (entryScreen) entryScreen.style.display = 'none';
    $('#story')?.scrollIntoView({ behavior: 'smooth' });
  }, 380);
}

entryTrigger?.addEventListener('click', openThreshold);
continueButton?.addEventListener('click', enterWorld);

// ------------------------------------------------------------
// Navigation drawer (hamburger is available on desktop and mobile)
// ------------------------------------------------------------
const menuToggle = $('#menuToggle');
const siteNav = $('#siteNav');

function closeMenu() {
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'メニューを開く');
  siteNav?.classList.remove('is-open');
}

menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'メニューを開く' : 'メニューを閉じる');
  siteNav?.classList.toggle('is-open', !isOpen);
  sfx('click');
});

$$('a', siteNav || document).forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('pointerdown', (event) => {
  if (!siteNav?.classList.contains('is-open')) return;
  if (!siteNav.contains(event.target) && !menuToggle?.contains(event.target)) closeMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});

// ------------------------------------------------------------
// Procedural audio: no external media files; starts only on request
// ------------------------------------------------------------
let audioContext = null;
let ambientNodes = [];
let audioEnabled = false;
const soundToggle = $('#soundToggle');

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) audioContext = new AudioContextClass();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function sfx(type = 'click') {
  if (!audioEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(type === 'impact' ? 520 : 1400, now);
  const tones = {
    click: [660, 440, 0.075],
    low: [118, 52, 0.35],
    impact: [92, 34, 0.55],
    stain: [190, 76, 0.18]
  };
  const [from, to, duration] = tones[type] || tones.click;
  osc.type = type === 'impact' ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), now + duration);
  gain.gain.setValueAtTime(type === 'impact' ? 0.0001 : 0.0001, now);
  gain.gain.exponentialRampToValueAtTime(type === 'impact' ? 0.12 : 0.045, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function startAmbient() {
  const ctx = getAudioContext();
  if (!ctx || ambientNodes.length) return;
  [55, 82.41, 110].forEach((frequency, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.type = index === 1 ? 'triangle' : 'sine';
    osc.frequency.value = frequency;
    gain.gain.value = index === 2 ? 0.003 : 0.007;
    if (pan) {
      pan.pan.value = index === 0 ? -0.35 : index === 2 ? 0.35 : 0;
      osc.connect(gain).connect(pan).connect(ctx.destination);
      ambientNodes.push(osc, gain, pan);
    } else {
      osc.connect(gain).connect(ctx.destination);
      ambientNodes.push(osc, gain);
    }
    osc.start();
  });
}

function stopAmbient() {
  ambientNodes.forEach((node) => {
    try { if (typeof node.stop === 'function') node.stop(); } catch (_) { /* already stopped */ }
    try { node.disconnect(); } catch (_) { /* disconnected */ }
  });
  ambientNodes = [];
}

soundToggle?.addEventListener('click', () => {
  audioEnabled = !audioEnabled;
  soundToggle.setAttribute('aria-pressed', String(audioEnabled));
  soundToggle.setAttribute('aria-label', audioEnabled ? '環境音を停止' : '環境音を再生');
  const label = $('.sound-label', soundToggle);
  if (label) label.textContent = audioEnabled ? 'SOUND ON' : 'SOUND OFF';
  soundToggle.classList.toggle('is-on', audioEnabled);
  if (audioEnabled) {
    startAmbient();
    sfx('click');
  } else {
    stopAmbient();
  }
});

// ------------------------------------------------------------
// Long press: stylised crimson ink splatters that dry over time
// ------------------------------------------------------------
const bloodHint = $('#bloodHint');
const bloodLayer = $('#bloodLayer');
let holdTimer = null;
let holding = false;
let stainActive = false;
let lastSplatterAt = 0;
let activePointerId = null;
const MAX_STAINS = 28;

function random(min, max) { return Math.random() * (max - min) + min; }

function makeSplatter(x, y, force = 1, bypassThrottle = false) {
  if (!bloodLayer) return;
  const now = performance.now();
  if (!bypassThrottle && now - lastSplatterAt < 65) return;
  lastSplatterAt = now;

  const splat = document.createElement('span');
  splat.className = 'blood-splat';
  const size = random(34, 100) * force;
  splat.style.left = `${Math.max(0, Math.min(window.innerWidth, x))}px`;
  splat.style.top = `${Math.max(0, Math.min(window.innerHeight, y))}px`;
  splat.style.width = `${size}px`;
  splat.style.height = `${size * random(0.68, 1.14)}px`;
  splat.style.setProperty('--splat-rotate', `${random(-75, 75)}deg`);
  splat.style.setProperty('--splat-alpha', random(0.72, 0.96).toFixed(2));
  const droplets = Math.floor(random(3, 8));
  for (let i = 0; i < droplets; i += 1) {
    const drop = document.createElement('i');
    drop.className = 'blood-drop';
    const angle = random(0, Math.PI * 2);
    const distance = random(size * 0.18, size * 0.78);
    drop.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    drop.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
    drop.style.setProperty('--drop-size', `${random(3, 12)}px`);
    drop.style.setProperty('--drop-delay', `${random(0, 180)}ms`);
    splat.appendChild(drop);
  }
  bloodLayer.appendChild(splat);
  window.setTimeout(() => splat.classList.add('is-drying'), 1700);
  window.setTimeout(() => splat.classList.add('is-dry'), 7200);

  while (bloodLayer.children.length > MAX_STAINS) bloodLayer.firstElementChild?.remove();
}

function launchBloodBurst(x, y) {
  stainActive = true;
  document.body.classList.add('is-staining');
  sfx('stain');
  makeSplatter(x, y, 1.25);
  for (let i = 0; i < 7; i += 1) {
    makeSplatter(x + random(-window.innerWidth * 0.22, window.innerWidth * 0.22), y + random(-window.innerHeight * 0.22, window.innerHeight * 0.22), random(0.42, 0.78), true);
  }
  if (bloodHint) {
    bloodHint.classList.add('is-used');
    const prompt = $('span:nth-child(2)', bloodHint);
    if (prompt) prompt.textContent = '痕跡は、やがて乾いていく';
  }
}

bloodHint?.addEventListener('pointerdown', (event) => {
  if (event.button !== undefined && event.button !== 0) return;
  event.preventDefault();
  holding = true;
  activePointerId = event.pointerId;
  const x = event.clientX;
  const y = event.clientY;
  bloodHint.setPointerCapture?.(event.pointerId);
  bloodHint.classList.add('is-holding');
  holdTimer = window.setTimeout(() => {
    if (!holding) return;
    launchBloodBurst(x, y);
  }, 420);
});

bloodHint?.addEventListener('pointermove', (event) => {
  if (!holding || activePointerId !== event.pointerId) return;
  if (!stainActive) return;
  makeSplatter(event.clientX + random(-18, 18), event.clientY + random(-18, 18), random(0.3, 0.6));
});

function releaseBloodHold(event) {
  if (!holding || (event && activePointerId !== event.pointerId)) return;
  holding = false;
  activePointerId = null;
  window.clearTimeout(holdTimer);
  bloodHint?.classList.remove('is-holding');
  if (!stainActive) bloodHint?.classList.remove('is-holding');
}

bloodHint?.addEventListener('pointerup', releaseBloodHold);
bloodHint?.addEventListener('pointercancel', releaseBloodHold);
bloodHint?.addEventListener('lostpointercapture', () => releaseBloodHold());
bloodHint?.addEventListener('contextmenu', (event) => event.preventDefault());

// ------------------------------------------------------------
// Scroll reveal
// ------------------------------------------------------------
const revealTargets = $$('.intro-heading, .intro-text, .section-heading, .city-card, .fact-card, .system-note, .society-layout, .society-strip, .black-market, .chronicle-heading, .timeline article, .tech-grid article, .tech-footnote, .rank-card, .rank-caution, .rules-heading, .rule-block, .full-rules, .rules-note, .event-teaser-copy, .event-teaser-art');
revealTargets.forEach((element) => element.classList.add('reveal'));

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  revealTargets.forEach((element) => observer.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible'));
}

// Accordion icons and subtle click sound
$$('.rule-accordion').forEach((detail) => {
  detail.addEventListener('toggle', () => {
    const mark = $('summary span', detail);
    if (mark) mark.textContent = detail.open ? '−' : '＋';
    if (detail.open) sfx('click');
  });
});

if (entryScreen && !entryScreen.classList.contains('is-gone')) {
  document.body.classList.add('locked');
}
