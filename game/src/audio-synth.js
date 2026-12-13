// audio-synth.js — tiny WebAudio synth: hits, arrows, fire, lightning, UI.
let ctx = null, muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function ensureCtx() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx?.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx(); if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.14, freq = 900, delay = 0) {
  const ac = ensureCtx(); if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination); src.start(t);
}
export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'select': tone(660, 0.07, 'triangle', 0.06); break;
    case 'move': noise(0.12, 0.05, 500); break;
    case 'sword': noise(0.16, 0.16, 2400); tone(190, 0.14, 'square', 0.07, 90); break;
    case 'arrow': noise(0.2, 0.1, 3200); tone(900, 0.16, 'sine', 0.05, 1400); break;
    case 'fire': noise(0.45, 0.2, 700); tone(140, 0.4, 'sawtooth', 0.08, 60); break;
    case 'lightning': noise(0.28, 0.18, 4200); tone(1500, 0.22, 'sawtooth', 0.07, 300); break;
    case 'hit': tone(150, 0.16, 'square', 0.12, 70); noise(0.12, 0.1, 800); break;
    case 'miss': noise(0.18, 0.07, 1800); break;
    case 'heal': tone(523, 0.18, 'sine', 0.09); tone(784, 0.24, 'sine', 0.09, null, 0.1); break;
    case 'death': tone(220, 0.5, 'triangle', 0.12, 55); break;
    case 'turn': tone(440, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, null, 0.09); break;
    case 'victory': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.14)); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.1, null, i * 0.16)); break;
    case 'click': tone(520, 0.05, 'triangle', 0.05); break;
  }
}
