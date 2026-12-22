// Tiny WebAudio synth: engine hum, item jingles, boosts, hits, fanfares.
// No audio files, so the game stays fully offline.
let ctx = null;
let engineOsc = null;
let engineGain = null;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  return ctx;
}
function tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.08),
  count: (go) => tone(go ? 880 : 440, go ? 0.35 : 0.14, 'square', 0.1),
  coin: () => { tone(1180, 0.07, 'sine', 0.1); tone(1560, 0.1, 'sine', 0.09, null, 0.05); },
  itemBox: () => { tone(720, 0.08, 'triangle', 0.11); tone(1080, 0.1, 'triangle', 0.11, null, 0.07); },
  roulette: () => tone(520 + Math.random() * 500, 0.05, 'square', 0.05),
  boost: () => tone(220, 0.42, 'sawtooth', 0.1, 980),
  drift: () => tone(300, 0.16, 'sawtooth', 0.04, 520),
  hit: () => tone(160, 0.25, 'square', 0.14, 60),
  spin: () => tone(700, 0.4, 'triangle', 0.12, 180),
  shield: () => tone(520, 0.2, 'sine', 0.1, 880),
  lightning: () => tone(1400, 0.3, 'sawtooth', 0.12, 120),
  lap: () => { tone(784, 0.12, 'triangle', 0.12); tone(1046, 0.18, 'triangle', 0.12, null, 0.1); },
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.14)),
  pop: () => tone(900, 0.1, 'square', 0.12, 300),
};
export function setEngine(speedRatio, racing) {
  if (!ensureAudio()) return;
  if (!engineOsc) {
    engineOsc = ctx.createOscillator(); engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth'; engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  }
  engineOsc.frequency.setTargetAtTime(70 + Math.abs(speedRatio) * 190, ctx.currentTime, 0.05);
  engineGain.gain.setTargetAtTime(racing ? 0.028 : 0, ctx.currentTime, 0.1);
}
export function stopEngine() { setEngine(0, false); }
