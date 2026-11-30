'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// ------------------------------------------------------------
// Dream entry sequence
// ------------------------------------------------------------
const dreamEntry = $('#dreamEntry');
const dreamEnter = $('#dreamEnter');
let dreamStarted = false;

dreamEnter?.addEventListener('click', () => {
  if (dreamStarted) return;
  dreamStarted = true;
  dreamEntry?.classList.add('is-falling');
  window.setTimeout(() => {
    dreamEntry?.classList.add('is-leaving');
    document.body.classList.remove('dream-locked');
    document.body.classList.add('dream-awake');
  }, 720);
});

// ------------------------------------------------------------
// Event navigation
// ------------------------------------------------------------
const menuToggle = $('#dreamMenuToggle');
const dreamNav = $('#dreamNav');
function closeDreamMenu() {
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'メニューを開く');
  dreamNav?.classList.remove('is-open');
}
menuToggle?.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!open));
  menuToggle.setAttribute('aria-label', open ? 'メニューを開く' : 'メニューを閉じる');
  dreamNav?.classList.toggle('is-open', !open);
});
$$('a', dreamNav || document).forEach((anchor) => anchor.addEventListener('click', closeDreamMenu));
document.addEventListener('pointerdown', (event) => {
  if (dreamNav?.classList.contains('is-open') && !dreamNav.contains(event.target) && !menuToggle?.contains(event.target)) closeDreamMenu();
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeDreamMenu(); });

// ------------------------------------------------------------
// Procedural winter soundscape - no external audio assets
// ------------------------------------------------------------
let audioContext = null;
let soundEnabled = false;
let ambience = [];
const soundButton = $('#dreamSound');

function getAudio() {
  const AudioClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioClass) return null;
  if (!audioContext) audioContext = new AudioClass();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function chime(frequency = 660, duration = 1.1, volume = 0.035) {
  if (!soundEnabled) return;
  const ctx = getAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1, 2.01].forEach((multiple, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.type = 'sine';
    osc.frequency.value = frequency * multiple;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume / (index + 1), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    if (pan) {
      pan.pan.value = index ? 0.22 : -0.12;
      osc.connect(gain).connect(pan).connect(ctx.destination);
    } else {
      osc.connect(gain).connect(ctx.destination);
    }
    osc.start(now);
    osc.stop(now + duration + 0.03);
  });
}

function startWinterAmbience() {
  const ctx = getAudio();
  if (!ctx || ambience.length) return;
  [174.61, 220, 261.63].forEach((hz, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = index === 1 ? 'triangle' : 'sine';
    osc.frequency.value = hz;
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    gain.gain.value = [0.005, 0.0025, 0.0018][index];
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start();
    ambience.push(osc, gain, filter);
  });
}

function stopWinterAmbience() {
  ambience.forEach((node) => {
    try { if (node.stop) node.stop(); } catch (_) { /* already stopped */ }
    try { node.disconnect(); } catch (_) { /* already disconnected */ }
  });
  ambience = [];
}

soundButton?.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.classList.toggle('is-on', soundEnabled);
  $('small', soundButton).textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
  if (soundEnabled) {
    startWinterAmbience();
    chime(587.33, 1.25, 0.025);
  } else {
    stopWinterAmbience();
  }
});

// ------------------------------------------------------------
// Ambient page snow
// ------------------------------------------------------------
const pageSnowCanvas = $('#pageSnow');
const pageSnowCtx = pageSnowCanvas?.getContext('2d');
let pageSnow = [];
let pageWidth = 0;
let pageHeight = 0;
const pagePixelRatio = Math.min(window.devicePixelRatio || 1, 2);

function resizePageSnow() {
  if (!pageSnowCanvas || !pageSnowCtx) return;
  pageWidth = window.innerWidth;
  pageHeight = window.innerHeight;
  pageSnowCanvas.width = Math.floor(pageWidth * pagePixelRatio);
  pageSnowCanvas.height = Math.floor(pageHeight * pagePixelRatio);
  pageSnowCanvas.style.width = `${pageWidth}px`;
  pageSnowCanvas.style.height = `${pageHeight}px`;
  pageSnowCtx.setTransform(pagePixelRatio, 0, 0, pagePixelRatio, 0, 0);
  const count = prefersReducedMotion ? 20 : Math.floor(pageWidth / 10);
  pageSnow = Array.from({ length: count }, () => ({
    x: Math.random() * pageWidth,
    y: Math.random() * pageHeight,
    r: Math.random() * 1.8 + 0.35,
    speed: Math.random() * 0.45 + 0.18,
    drift: Math.random() * 0.45 - 0.225,
    alpha: Math.random() * 0.45 + 0.18
  }));
}

function animatePageSnow() {
  if (!pageSnowCtx) return;
  pageSnowCtx.clearRect(0, 0, pageWidth, pageHeight);
  pageSnow.forEach((flake) => {
    if (!prefersReducedMotion) {
      flake.y += flake.speed;
      flake.x += flake.drift + Math.sin((flake.y + flake.x) * 0.006) * 0.18;
    }
    if (flake.y > pageHeight + 4) { flake.y = -4; flake.x = Math.random() * pageWidth; }
    if (flake.x < -4) flake.x = pageWidth + 4;
    if (flake.x > pageWidth + 4) flake.x = -4;
    pageSnowCtx.beginPath();
    pageSnowCtx.fillStyle = `rgba(237,246,250,${flake.alpha})`;
    pageSnowCtx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
    pageSnowCtx.fill();
  });
  requestAnimationFrame(animatePageSnow);
}
resizePageSnow();
window.addEventListener('resize', resizePageSnow, { passive: true });
requestAnimationFrame(animatePageSnow);

// ------------------------------------------------------------
// Snow globe particle simulation
// Tilt changes gravity direction; swipe adds momentum as fallback.
// ------------------------------------------------------------
const globe = $('#snowGlobe');
const globeCanvas = $('#globeSnow');
const globeCtx = globeCanvas?.getContext('2d');
const tiltButton = $('#tiltButton');
const tiltStatus = $('#tiltStatus');
const snowReset = $('#snowReset');
let globeW = 0;
let globeH = 0;
let globeDpr = Math.min(window.devicePixelRatio || 1, 2);
let flakes = [];
let gravityX = 0;
let gravityY = 0.42;
let manualGravityUntil = 0;
let lastOrientation = null;
let dragState = null;

function createFlake(randomY = true) {
  return {
    x: Math.random() * Math.max(1, globeW),
    y: randomY ? Math.random() * Math.max(1, globeH) : -Math.random() * 25,
    r: Math.random() * 2.2 + 0.6,
    vx: Math.random() * 0.7 - 0.35,
    vy: Math.random() * 0.5 + 0.15,
    alpha: Math.random() * 0.55 + 0.3,
    phase: Math.random() * Math.PI * 2,
    spin: Math.random() * 0.018 + 0.004
  };
}

function resizeGlobe() {
  if (!globe || !globeCanvas || !globeCtx) return;
  const rect = globe.getBoundingClientRect();
  globeW = rect.width;
  globeH = rect.height;
  globeDpr = Math.min(window.devicePixelRatio || 1, 2);
  globeCanvas.width = Math.floor(globeW * globeDpr);
  globeCanvas.height = Math.floor(globeH * globeDpr);
  globeCanvas.style.width = `${globeW}px`;
  globeCanvas.style.height = `${globeH}px`;
  globeCtx.setTransform(globeDpr, 0, 0, globeDpr, 0, 0);
  const count = prefersReducedMotion ? 48 : Math.max(90, Math.floor(globeW * 0.64));
  flakes = Array.from({ length: count }, () => createFlake(true));
}

function applySwipeForce(dx, dy) {
  const impulseX = clamp(dx * 0.045, -2.8, 2.8);
  const impulseY = clamp(dy * 0.045, -2.8, 2.8);
  flakes.forEach((flake) => {
    const distance = Math.hypot(flake.x - dragState.x, flake.y - dragState.y);
    const radius = Math.max(globeW * 0.46, 1);
    const weight = Math.max(0, 1 - distance / radius);
    flake.vx += impulseX * (0.2 + weight);
    flake.vy += impulseY * (0.2 + weight);
  });
  gravityX = clamp(impulseX * 0.2, -0.7, 0.7);
  gravityY = clamp(impulseY * 0.2, -0.75, 0.75);
  manualGravityUntil = performance.now() + 1700;
  if (tiltStatus) tiltStatus.textContent = 'SNOW IS MOVING / SWIPE';
}

function animateGlobeSnow() {
  if (!globeCtx) return;
  globeCtx.clearRect(0, 0, globeW, globeH);
  const now = performance.now();
  if (now > manualGravityUntil && !lastOrientation) {
    gravityX *= 0.985;
    gravityY += (0.42 - gravityY) * 0.008;
  }
  flakes.forEach((flake) => {
    flake.phase += flake.spin;
    flake.vx += gravityX * 0.014 + Math.sin(flake.phase) * 0.006;
    flake.vy += gravityY * 0.018;
    flake.vx *= 0.997;
    flake.vy *= 0.997;
    if (!prefersReducedMotion) {
      flake.x += flake.vx;
      flake.y += flake.vy;
    }
    const margin = 9;
    if (flake.x < -margin) flake.x = globeW + margin;
    if (flake.x > globeW + margin) flake.x = -margin;
    if (flake.y < -margin) { flake.y = globeH + margin; flake.vy = Math.abs(flake.vy) * 0.55; }
    if (flake.y > globeH + margin) { flake.y = -margin; flake.vy = -Math.abs(flake.vy) * 0.55; }
    globeCtx.beginPath();
    globeCtx.fillStyle = `rgba(249,252,253,${flake.alpha})`;
    globeCtx.shadowColor = 'rgba(234,247,253,.45)';
    globeCtx.shadowBlur = flake.r * 3.2;
    globeCtx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
    globeCtx.fill();
  });
  globeCtx.shadowBlur = 0;
  requestAnimationFrame(animateGlobeSnow);
}

resizeGlobe();
window.addEventListener('resize', resizeGlobe, { passive: true });
requestAnimationFrame(animateGlobeSnow);

function onGlobePointerDown(event) {
  if (!globe) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  const rect = globe.getBoundingClientRect();
  dragState = { x: event.clientX - rect.left, y: event.clientY - rect.top, lastX: event.clientX, lastY: event.clientY, moved: false };
  globe.classList.add('is-dragging');
  globe.setPointerCapture?.(event.pointerId);
}
function onGlobePointerMove(event) {
  if (!dragState || !globe) return;
  const rect = globe.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const dx = event.clientX - dragState.lastX;
  const dy = event.clientY - dragState.lastY;
  if (Math.abs(dx) + Math.abs(dy) > 1) {
    dragState.moved = true;
    dragState.x = x;
    dragState.y = y;
    applySwipeForce(dx, dy);
  }
  dragState.lastX = event.clientX;
  dragState.lastY = event.clientY;
}
function onGlobePointerUp() {
  if (!dragState) return;
  globe?.classList.remove('is-dragging');
  dragState = null;
  if (soundEnabled) chime(740, 0.65, 0.012);
}
globe?.addEventListener('pointerdown', onGlobePointerDown);
globe?.addEventListener('pointermove', onGlobePointerMove);
globe?.addEventListener('pointerup', onGlobePointerUp);
globe?.addEventListener('pointercancel', onGlobePointerUp);
globe?.addEventListener('lostpointercapture', onGlobePointerUp);

function handleDeviceOrientation(event) {
  if (typeof event.beta !== 'number' || typeof event.gamma !== 'number') return;
  const angle = Number(window.screen?.orientation?.angle ?? window.orientation ?? 0);
  const upsideDown = Math.abs(event.beta) > 145 || angle === 180;
  const gammaRad = event.gamma * Math.PI / 180;
  gravityX = clamp(Math.sin(gammaRad) * 0.8, -0.8, 0.8);
  if (upsideDown) gravityY = -0.68;
  else if (Math.abs(event.beta) > 45 && Math.abs(event.beta) < 135) gravityY = 0.58;
  else gravityY = clamp(Math.cos(event.beta * Math.PI / 180), -0.7, 0.7);
  lastOrientation = { beta: event.beta, gamma: event.gamma, upsideDown };
  manualGravityUntil = performance.now() + 100000;
  globe?.classList.toggle('is-inverted', upsideDown);
  if (tiltStatus) tiltStatus.textContent = upsideDown ? 'INVERTED / SNOW FLOWS UPWARD' : 'TILT ACTIVE / SNOW IS DRIFTING';
}

async function enableTilt() {
  if (!('DeviceOrientationEvent' in window)) {
    if (tiltStatus) tiltStatus.textContent = 'NOT SUPPORTED / PLEASE SWIPE';
    return;
  }
  try {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== 'granted') throw new Error('permission denied');
    }
    window.addEventListener('deviceorientation', handleDeviceOrientation, true);
    if (tiltStatus) tiltStatus.textContent = 'TILT ENABLED / TURN YOUR DEVICE';
    tiltButton?.classList.add('is-enabled');
    if (soundEnabled) chime(880, 0.8, 0.02);
  } catch (_) {
    if (tiltStatus) tiltStatus.textContent = 'PERMISSION UNAVAILABLE / PLEASE SWIPE';
  }
}

tiltButton?.addEventListener('click', enableTilt);
snowReset?.addEventListener('click', () => {
  lastOrientation = null;
  manualGravityUntil = performance.now() + 1000;
  gravityX = 0;
  gravityY = 0.42;
  globe?.classList.remove('is-inverted');
  flakes.forEach((flake) => {
    flake.vx += (Math.random() - 0.5) * 2.8;
    flake.vy -= Math.random() * 2.1;
  });
  if (tiltStatus) tiltStatus.textContent = 'A NEW SNOWFALL / SWIPE TO MOVE';
  if (soundEnabled) chime(659.25, 1.35, 0.026);
});

// Reveal event sections gently after the dream begins
const revealTargets = document.querySelectorAll('.dream-section-index, .story-title, .story-prose, .globe-heading, .globe-stage, .globe-controls, .outline-top, .event-info-grid article, .event-special-note, .program-heading, .act-card');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -28px 0px' });
  revealTargets.forEach((element) => {
    element.classList.add('will-reveal');
    observer.observe(element);
  });
} else {
  revealTargets.forEach((element) => element.classList.add('is-revealed'));
}

$('#backTop')?.addEventListener('click', (event) => {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
});
