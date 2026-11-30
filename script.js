'use strict';

/*
 * オープンチャットの招待URLを設定するときは、下の空文字部分にURLを入れてください。
 * 例: const OPENCHAT_URL = 'https://line.me/ti/g2/xxxxxxxx';
 */
const OPENCHAT_URL = '';

const entryScreen = document.getElementById('entryScreen');
const entryTrigger = document.getElementById('entryTrigger');
const threshold = document.getElementById('threshold');
const continueButton = document.getElementById('continueButton');
const menuToggle = document.getElementById('menuToggle');
const siteNav = document.getElementById('siteNav');
const joinLink = document.getElementById('joinLink');
const joinHelp = document.getElementById('joinHelp');

function openThreshold() {
  if (!entryScreen || !threshold) return;
  entryScreen.classList.add('is-gone');
  threshold.classList.add('is-visible', 'is-glitching');
  threshold.setAttribute('aria-hidden', 'false');
  window.setTimeout(() => threshold.classList.remove('is-glitching'), 700);
  continueButton?.focus({ preventScroll: true });
}

function enterWorld() {
  threshold?.classList.remove('is-visible');
  threshold?.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('locked');
  window.setTimeout(() => {
    if (entryScreen) entryScreen.style.display = 'none';
    document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' });
  }, 380);
}

entryTrigger?.addEventListener('click', openThreshold);
continueButton?.addEventListener('click', enterWorld);

// モバイル用ナビゲーション
menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'メニューを開く' : 'メニューを閉じる');
  siteNav?.classList.toggle('is-open', !isOpen);
});

siteNav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    siteNav.classList.remove('is-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'メニューを開く');
  });
});

// 招待URLが設定されている場合だけ参加リンクを有効化
if (joinLink && OPENCHAT_URL.trim()) {
  joinLink.href = OPENCHAT_URL.trim();
  joinLink.target = '_blank';
  joinLink.rel = 'noopener noreferrer';
  joinLink.removeAttribute('aria-disabled');
  if (joinHelp) joinHelp.textContent = '※外部のLINEオープンチャットへ移動します。';
} else if (joinLink) {
  joinLink.addEventListener('click', (event) => event.preventDefault());
  joinLink.classList.add('is-unavailable');
}

// スクロールに合わせて各セクションを表示
const revealTargets = document.querySelectorAll(
  '.intro-heading, .intro-text, .section-heading, .city-card, .fact-card, .system-note, .society-layout, .society-strip, .black-market, .rank-card, .rank-caution, .rules-heading, .rule-block, .rules-note'
);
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

// 初回表示時は入口演出に集中できるようにスクロールを止める
if (entryScreen && !entryScreen.classList.contains('is-gone')) {
  document.body.classList.add('locked');
}
