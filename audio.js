/* BLOODWORLD original audio controller.
   Music is original, local MP3. Sound effects are generated with Web Audio. */
(() => {
  'use strict';
  const music = document.getElementById('backgroundMusic');
  const button = document.getElementById('soundToggle') || document.getElementById('dreamSound');
  const volumeInput = document.getElementById('audioVolume');
  const volumeOutput = document.getElementById('audioVolumeValue');
  if (!music || !button) return;

  const isDream = document.body.classList.contains('dream-locked');
  const defaultVolume = isDream ? 0.30 : 0.36;
  let enabled = false;
  let audioContext = null;
  let sfxBus = null;

  music.loop = true;
  music.preload = 'none';
  music.volume = defaultVolume;
  if (volumeInput) volumeInput.value = String(Math.round(defaultVolume * 100));
  if (volumeOutput) volumeOutput.value = String(Math.round(defaultVolume * 100));

  function updateControl() {
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'BGMを停止' : 'BGMを再生');
    button.classList.toggle('is-on', enabled);
    const label = button.querySelector('.sound-label, small');
    if (label) label.textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
  }

  function getContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioContext) {
      audioContext = new Ctx();
      sfxBus = audioContext.createGain();
      sfxBus.gain.value = 0.64;
      sfxBus.connect(audioContext.destination);
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  }

  function tone(freq, duration, type, gainValue, endFreq = null, panValue = 0) {
    const ctx = getContext();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'triangle' ? 1800 : 2600, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), now + Math.min(0.04, duration * 0.16));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(filter).connect(gain);
    if (panner) { panner.pan.value = panValue; gain.connect(panner).connect(sfxBus); }
    else gain.connect(sfxBus);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  function noiseSweep(duration = 0.42, gainValue = 0.025) {
    const ctx = getContext();
    if (!ctx || !sfxBus) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    source.buffer = buffer;
    gain.gain.value = gainValue;
    source.connect(filter).connect(gain).connect(sfxBus);
    source.start();
  }

  function sfx(name = 'click') {
    if (!enabled) return;
    switch (name) {
      case 'low': tone(110, 0.42, 'sine', 0.065, 38); break;
      case 'impact': tone(92, 0.56, 'triangle', 0.09, 31); noiseSweep(0.22, 0.012); break;
      case 'stain': tone(164, 0.3, 'triangle', 0.035, 48); noiseSweep(0.55, 0.04); break;
      case 'dream': tone(392, 1.6, 'sine', 0.027, 196, -0.25); tone(587.33, 2.1, 'sine', 0.014, 440, 0.25); break;
      case 'snow': tone(880, 1.1, 'sine', 0.018, 659, 0.15); break;
      case 'click': tone(530, 0.075, 'sine', 0.012, 380); break;
      default: tone(440, 0.16, 'sine', 0.012, 330);
    }
  }

  function chime(frequency = 660, duration = 1.1, volume = 0.035) {
    if (!enabled) return;
    tone(frequency, duration, 'sine', Math.max(0.006, volume * 0.55), frequency * 0.995, -0.12);
    tone(frequency * 2.01, duration * 0.76, 'sine', Math.max(0.003, volume * 0.22), frequency * 1.99, 0.18);
  }

  button.addEventListener('click', async () => {
    if (!enabled) {
      try {
        // Start media playback synchronously inside the user's click for iOS Safari.
        const playPromise = music.play();
        const ctx = getContext();
        if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
        await playPromise;
        enabled = true;
        updateControl();
        sfx(isDream ? 'snow' : 'low');
      } catch (error) {
        enabled = false;
        updateControl();
        const label = button.querySelector('.sound-label, small');
        if (label) label.textContent = 'TAP TO RETRY';
        console.warn('BGM could not start:', error);
      }
    } else {
      enabled = false;
      music.pause();
      updateControl();
    }
  });

  volumeInput?.addEventListener('input', () => {
    const value = Math.max(0, Math.min(100, Number(volumeInput.value) || 0));
    music.volume = value / 100;
    if (volumeOutput) volumeOutput.value = String(value);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && enabled) music.pause();
    else if (!document.hidden && enabled) music.play().catch(() => {});
  });

  window.BWAudio = {
    sfx,
    chime,
    isEnabled: () => enabled,
    setVolume: (value) => { music.volume = Math.max(0, Math.min(1, value)); },
    getVolume: () => music.volume
  };
  updateControl();
})();
