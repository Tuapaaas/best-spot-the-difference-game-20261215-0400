// Twin Lanterns — tiny WebAudio synth. No audio files, no network:
// every sound is a few oscillators with a short envelope.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  found(combo = 1) {
    const base = 660 * Math.pow(1.059, Math.min(combo - 1, 7));
    tone(base, 0.22, 'sine', 0.18);
    tone(base * 1.5, 0.3, 'sine', 0.14, 0.07);
    tone(base * 2, 0.36, 'triangle', 0.1, 0.14);
  },
  wrong() { tone(180, 0.24, 'sawtooth', 0.07, 0, 110); tone(120, 0.28, 'square', 0.045, 0.02, 90); },
  hint() { tone(1180, 0.4, 'sine', 0.1, 0, 1560); tone(1760, 0.5, 'sine', 0.06, 0.1); },
  click() { tone(520, 0.07, 'triangle', 0.08); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.15, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.13, i * 0.15)); },
  tick() { tone(980, 0.05, 'square', 0.035); },
};
