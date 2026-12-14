// Synthesized WebAudio sounds: no assets, tiny oscillators and noise bursts.
let ctx = null, muted = false;
export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }
function ensure() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain || 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain, filterFreq) {
  const ac = ensure(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 900;
  const g = ac.createGain(); g.gain.value = gain || 0.1;
  src.connect(f).connect(g).connect(ac.destination); src.start();
}
export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05); },
  move() { tone(330, 0.09, 'sine', 0.04, 440); },
  hit() { noise(0.16, 0.16, 1400); tone(160, 0.14, 'square', 0.06, 70); },
  miss() { noise(0.2, 0.06, 2600); },
  fire() { noise(0.5, 0.14, 700); tone(90, 0.4, 'sawtooth', 0.03, 55); },
  heal() { tone(523, 0.16, 'sine', 0.06); setTimeout(() => tone(784, 0.22, 'sine', 0.06), 90); },
  shove() { tone(220, 0.12, 'square', 0.07, 110); noise(0.12, 0.1, 800); },
  death() { tone(392, 0.3, 'triangle', 0.08, 98); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.08), i * 130)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.08), i * 170)); },
  turn() { tone(880, 0.06, 'sine', 0.035); },
  upgrade() { tone(784, 0.14, 'triangle', 0.07); setTimeout(() => tone(1175, 0.24, 'triangle', 0.07), 100); },
};
