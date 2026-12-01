// Sunnypatch Garden — every sound is synthesized live with WebAudio: soft
// pops for planting, a splash for watering, a little arpeggio for harvest.
// No audio files, no network, nothing to load.
let audioContext = null;
let soundOn = true;

function ensureAudioContext() {
  if (audioContext) return audioContext;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

/** Call from the first user gesture so the browser lets sound play. */
export function unlockSound() {
  const ctx = ensureAudioContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function setSoundOn(on) {
  soundOn = on;
}

export function isSoundOn() {
  return soundOn;
}

function playTone(freq, seconds, type, volume, when = 0, slideTo = null) {
  if (!soundOn) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function playNoise(seconds, volume, filterFreq, when = 0) {
  if (!soundOn) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

/** A seed drops into the soil. */
export function playPlantSound() {
  playTone(320, 0.09, 'sine', 0.16, 0, 180);
  playNoise(0.06, 0.1, 900, 0.02);
}

/** Water splashes over a plot. */
export function playWaterSound() {
  playNoise(0.28, 0.16, 2400);
  playTone(620, 0.12, 'sine', 0.05, 0.05, 420);
}

/** A ripe crop comes off the plant. */
export function playHarvestSound() {
  playTone(523, 0.1, 'triangle', 0.16);
  playTone(659, 0.1, 'triangle', 0.16, 0.08);
  playTone(784, 0.16, 'triangle', 0.18, 0.16);
}

/** Coins land in the purse. */
export function playCoinSound() {
  playTone(988, 0.08, 'sine', 0.14);
  playTone(1319, 0.14, 'sine', 0.14, 0.07);
}

/** The day ends and night falls. */
export function playEndDaySound() {
  playTone(392, 0.18, 'sine', 0.12);
  playTone(330, 0.18, 'sine', 0.12, 0.15);
  playTone(262, 0.3, 'sine', 0.12, 0.3);
}

/** A soft error buzz for an action that cannot happen. */
export function playErrorSound() {
  playTone(180, 0.12, 'square', 0.06, 0, 140);
}

/** A bright chime when a season goal is met. */
export function playGoalSound() {
  playTone(523, 0.12, 'triangle', 0.16);
  playTone(659, 0.12, 'triangle', 0.16, 0.1);
  playTone(784, 0.12, 'triangle', 0.16, 0.2);
  playTone(1047, 0.22, 'triangle', 0.18, 0.3);
}
