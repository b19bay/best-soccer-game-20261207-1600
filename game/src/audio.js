// FLOODLIGHT DERBY — synthesized sound. One clear job: every sound the
// game makes is built here from WebAudio oscillators and filtered noise.
// No audio files, no borrowed sounds. Audio starts only after a user
// gesture (browser policy); headless screenshot runs stay silent.

let ctx = null;
let muted = false;
let crowdGain = null;
let crowdSource = null;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.05;
  return muted;
}

// Call from a key/pointer handler. Safe to call repeatedly; no-ops when
// the browser refuses audio (headless runs, no gesture yet).
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    // Crowd ambience bed: looped filtered noise, kept very quiet.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    crowdSource = ctx.createBufferSource();
    crowdSource.buffer = buf; crowdSource.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = 0.6;
    crowdGain = ctx.createGain(); crowdGain.gain.value = muted ? 0 : 0.05;
    crowdSource.connect(filter).connect(crowdGain).connect(ctx.destination);
    crowdSource.start();
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur + 0.02);
  } catch (e) { /* audio is decoration, never a crash */ }
}

function noiseBurst(dur, vol, freq) {
  if (!ctx || muted) return;
  try {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start();
  } catch (e) { /* audio is decoration, never a crash */ }
}

export function playKick(power) {
  tone(150 + power * 60, 0.09, 'triangle', 0.25, 60);
  noiseBurst(0.06, 0.12, 500);
}

export function playWhistle(times) {
  // Two-tone pea whistle: short-short-long for full time, one blast for kickoff.
  if (!ctx || muted) return;
  const blasts = times === 2 ? [0, 0.35] : [0];
  blasts.forEach((delay, i) => {
    setTimeout(() => tone(2350, 0.28, 'square', 0.08, 2100), delay * 1000);
    if (i === blasts.length - 1 && times === 2) {
      setTimeout(() => tone(2350, 0.55, 'square', 0.09, 2050), (delay + 0.3) * 1000);
    }
  });
}

export function playGoalSwell() {
  // Crowd roar: the ambience bed swells, then settles.
  if (!ctx || muted || !crowdGain) return;
  try {
    const t = ctx.currentTime;
    crowdGain.gain.cancelScheduledValues(t);
    crowdGain.gain.setValueAtTime(0.05, t);
    crowdGain.gain.linearRampToValueAtTime(0.5, t + 0.25);
    crowdGain.gain.exponentialRampToValueAtTime(0.06, t + 2.2);
    tone(520, 0.5, 'sine', 0.05, 780);
  } catch (e) { /* decoration only */ }
}

export function playPostClang() {
  tone(1240, 0.35, 'triangle', 0.16, 880);
  noiseBurst(0.12, 0.1, 2400);
}

export function playOoh() {
  if (!ctx || muted || !crowdGain) return;
  try {
    const t = ctx.currentTime;
    crowdGain.gain.cancelScheduledValues(t);
    crowdGain.gain.setValueAtTime(0.05, t);
    crowdGain.gain.linearRampToValueAtTime(0.22, t + 0.15);
    crowdGain.gain.exponentialRampToValueAtTime(0.05, t + 0.9);
  } catch (e) { /* decoration only */ }
}
