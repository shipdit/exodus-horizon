// 03-audio: procedural Web Audio. Everything is synthesized; no samples, no speech.
let AC = null, aMaster = null, aSfx = null, aMusic = null, aNoise = null;
let aVoices = 0;
const aLast = {};
const aEng = { on: false };
const aMus = { next: 0, step: 0, on: false };

function audioInit() {
  if (AC || state.headless) { if (AC && AC.state === 'suspended') AC.resume(); return; }
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    AC = new A();
    aMaster = AC.createGain(); aMaster.connect(AC.destination);
    aSfx = AC.createGain(); aSfx.connect(aMaster);
    aMusic = AC.createGain(); aMusic.connect(aMaster);
    const len = AC.sampleRate * 1.5; aNoise = AC.createBuffer(1, len, AC.sampleRate);
    const d = aNoise.getChannelData(0); const r = mulberry32(99);
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
    audioVolumes(); engineStart();
  } catch (e) { AC = null; }
}
function audioVolumes() {
  if (!AC) return;
  const s = state.save ? state.save.settings : { master: 0.8, sfx: 0.8, music: 0.5, mute: false };
  aMaster.gain.value = s.mute ? 0 : s.master;
  aSfx.gain.value = s.sfx; aMusic.gain.value = s.music * 0.6;
}
function aTake() { if (aVoices >= CFG.AUDIO.maxVoices) return false; aVoices++; return true; }
function aDone() { aVoices = Math.max(0, aVoices - 1); }

// One oscillator blip with pitch slide and an exponential tail.
function tone(o) {
  if (!AC || !aTake()) return;
  const t = AC.currentTime + (o.delay || 0), dur = o.dur || 0.15;
  const osc = AC.createOscillator(), g = AC.createGain();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + dur);
  const pk = o.gain == null ? 0.25 : o.gain;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + (o.attack || 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o.dest || aSfx);
  osc.onended = aDone; osc.start(t); osc.stop(t + dur + 0.02);
}
// Filtered noise burst.
function noise(o) {
  if (!AC || !aTake()) return;
  const t = AC.currentTime + (o.delay || 0), dur = o.dur || 0.2;
  const src = AC.createBufferSource(); src.buffer = aNoise; src.loop = true;
  const f = AC.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.8;
  f.frequency.setValueAtTime(o.f || 1200, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + dur);
  const g = AC.createGain(); const pk = o.gain == null ? 0.25 : o.gain;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + (o.attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(o.dest || aSfx);
  src.onended = aDone; src.start(t, (vrand() * 1.2)); src.stop(t + dur + 0.02);
}

const SFX = {
  tick: function () { tone({ type: 'square', f: 880, f2: 660, dur: 0.04, gain: 0.08 }); },
  deny: function () { tone({ type: 'square', f: 160, f2: 110, dur: 0.14, gain: 0.12 }); },
  buy: function () { tone({ type: 'triangle', f: 660, dur: 0.08, gain: 0.18 }); tone({ type: 'triangle', f: 990, dur: 0.14, gain: 0.18, delay: 0.07 }); },
  place: function () { noise({ f: 2600, f2: 900, dur: 0.12, gain: 0.2 }); tone({ type: 'square', f: 220, f2: 140, dur: 0.08, gain: 0.14 }); },
  shot: function (p) { tone({ type: 'square', f: 520 * (p || 1) * vr(0.92, 1.08), f2: 180, dur: 0.05, gain: 0.07 }); noise({ f: 3000, dur: 0.03, gain: 0.06, type: 'highpass' }); },
  casing: function () { tone({ type: 'triangle', f: vr(3200, 4400), dur: 0.05, gain: 0.03 }); },
  zap: function () { tone({ type: 'sawtooth', f: vr(1400, 1900), f2: 300, dur: 0.12, gain: 0.08 }); noise({ f: 5000, dur: 0.08, gain: 0.05, type: 'highpass' }); },
  boomS: function () { noise({ f: 700, f2: 120, dur: 0.25, gain: 0.3, type: 'lowpass' }); tone({ f: 120, f2: 45, dur: 0.22, gain: 0.3 }); },
  ping: function (combo) { const f = 700 * Math.pow(1.0595, Math.min(24, (combo || 0) * 2)); tone({ type: 'triangle', f: f, dur: 0.16, gain: 0.16 }); tone({ type: 'sine', f: f * 2, dur: 0.1, gain: 0.06 }); },
  pickup: function () { tone({ type: 'sine', f: vr(1200, 1500), f2: 1900, dur: 0.06, gain: 0.07 }); },
  perfect: function (chain) {
    const f = 523 * Math.pow(1.0595, Math.min(19, (chain || 1) - 1) * 2);
    tone({ type: 'triangle', f: f, dur: 0.22, gain: 0.2 }); tone({ type: 'triangle', f: f * 1.5, dur: 0.3, gain: 0.16, delay: 0.06 }); tone({ type: 'sine', f: f * 2, dur: 0.4, gain: 0.1, delay: 0.12 });
  },
  land: function (hard) { noise({ f: 300 + 200 * (hard || 0), f2: 90, dur: 0.16 + 0.1 * (hard || 0), gain: 0.14 + 0.16 * (hard || 0), type: 'lowpass' }); tone({ f: 90, f2: 50, dur: 0.12, gain: 0.12 + 0.15 * (hard || 0) }); },
  rough: function () { noise({ f: 900, f2: 150, dur: 0.3, gain: 0.35, type: 'lowpass' }); tone({ type: 'square', f: 140, f2: 50, dur: 0.25, gain: 0.2 }); },
  jet: function () { noise({ f: 500, f2: 2400, dur: 0.28, gain: 0.26 }); tone({ type: 'sawtooth', f: 110, f2: 320, dur: 0.22, gain: 0.1 }); },
  slam: function () { tone({ f: 85, f2: 28, dur: 0.6, gain: 0.6 }); noise({ f: 500, f2: 60, dur: 0.5, gain: 0.4, type: 'lowpass' }); noise({ f: 2400, f2: 600, dur: 0.18, gain: 0.14 }); },
  klaxon: function () { for (let i = 0; i < 2; i++) { tone({ type: 'sawtooth', f: 311, dur: 0.22, gain: 0.16, delay: i * 0.3, attack: 0.03 }); tone({ type: 'sawtooth', f: 233, dur: 0.22, gain: 0.14, delay: i * 0.3, attack: 0.03 }); } },
  horn: function () { tone({ type: 'sawtooth', f: 196, dur: 0.5, gain: 0.2, attack: 0.04 }); tone({ type: 'sawtooth', f: 294, dur: 0.5, gain: 0.16, attack: 0.04 }); },
  steam: function () { noise({ f: 5200, f2: 1800, dur: 0.7, gain: 0.3, type: 'highpass', attack: 0.02 }); },
  hiss: function () { noise({ f: 6000, f2: 3000, dur: 0.25, gain: 0.12, type: 'highpass' }); },
  cough: function () { noise({ f: 260, f2: 90, dur: 0.14, gain: 0.25, type: 'lowpass' }); },
  nitro: function () { tone({ type: 'sawtooth', f: 400, f2: 1500, dur: 0.35, gain: 0.08 }); noise({ f: 1500, f2: 5000, dur: 0.3, gain: 0.08 }); },
  sw: function (i) { tone({ type: 'square', f: 300 + 90 * (i || 0), f2: 200, dur: 0.05, gain: 0.16 }); noise({ f: 2500, dur: 0.03, gain: 0.12, type: 'highpass' }); },
  clunk: function () { tone({ f: 130, f2: 55, dur: 0.2, gain: 0.4 }); noise({ f: 800, f2: 200, dur: 0.12, gain: 0.25, type: 'lowpass' }); },
  ignite: function (q) { // q: 2 perfect, 1 standard, 0 sputter
    if (q === 0) { for (let i = 0; i < 3; i++) noise({ f: 240, f2: 80, dur: 0.12, gain: 0.25, type: 'lowpass', delay: i * 0.13 }); return; }
    noise({ f: 300, f2: 2600, dur: 0.9, gain: 0.3, attack: 0.05 });
    const ch = q === 2 ? [110, 165, 220, 277] : [110, 165];
    for (let i = 0; i < ch.length; i++) tone({ type: 'sawtooth', f: ch[i], f2: ch[i] * 1.5, dur: 0.9, gain: 0.12, attack: 0.05 });
  },
  stall: function () { tone({ type: 'sawtooth', f: 180, f2: 40, dur: 0.9, gain: 0.2 }); },
  wreck: function () { noise({ f: 1200, f2: 60, dur: 1.1, gain: 0.5, type: 'lowpass' }); tone({ f: 70, f2: 25, dur: 1.0, gain: 0.5 }); },
  stinger: function () { const n = [220, 277, 330, 440, 554]; for (let i = 0; i < n.length; i++) tone({ type: 'sawtooth', f: n[i], dur: 0.5, gain: 0.1, delay: i * 0.06 }); },
  big: function () { const n = [110, 165, 220, 330, 440, 660]; for (let i = 0; i < n.length; i++) tone({ type: 'sawtooth', f: n[i], dur: 1.2, gain: 0.12, delay: i * 0.04, attack: 0.02 }); noise({ f: 200, f2: 4000, dur: 1.0, gain: 0.25 }); },
  warn: function () { for (let i = 0; i < 3; i++) tone({ type: 'square', f: 440, dur: 0.16, gain: 0.14, delay: i * 0.25 }); },
  tally: function (p) { tone({ type: 'square', f: 440 * Math.pow(1.0595, p || 0), dur: 0.05, gain: 0.08 }); },
  weld: function () { noise({ f: 4200, dur: 0.07, gain: 0.07, type: 'highpass' }); },
  hurt: function () { noise({ f: 1100, f2: 300, dur: 0.12, gain: 0.2 }); tone({ type: 'square', f: 180, f2: 90, dur: 0.1, gain: 0.12 }); },
  siphon: function () { tone({ type: 'sine', f: 300, f2: 520, dur: 0.12, gain: 0.07 }); },
  unlock: function () { const n = [392, 523, 659, 784]; for (let i = 0; i < 4; i++) tone({ type: 'triangle', f: n[i], dur: 0.3, gain: 0.16, delay: i * 0.09 }); },
};
function sfx(name, a, b) {
  if (!AC || state.headless) return;
  const now = AC.currentTime;
  if (aLast[name] != null && now - aLast[name] < CFG.AUDIO.minRepeat) return;
  aLast[name] = now;
  const f = SFX[name]; if (f) f(a, b);
}

// ---- engine: layered oscillators, pitch follows RPM ----
function engineStart() {
  if (!AC || aEng.on) return;
  const e = aEng;
  e.o1 = AC.createOscillator(); e.o1.type = 'sawtooth';
  e.o2 = AC.createOscillator(); e.o2.type = 'square';
  e.o3 = AC.createOscillator(); e.o3.type = 'sine'; // turbo whine
  e.f = AC.createBiquadFilter(); e.f.type = 'lowpass'; e.f.frequency.value = 400; e.f.Q.value = 2;
  e.g = AC.createGain(); e.g.gain.value = 0;
  e.g3 = AC.createGain(); e.g3.gain.value = 0;
  e.o1.connect(e.f); e.o2.connect(e.f); e.f.connect(e.g); e.g.connect(aSfx);
  e.o3.connect(e.g3); e.g3.connect(aSfx);
  e.o1.start(); e.o2.start(); e.o3.start(); e.on = true;
}
// rpm 0..1, load 0..1 (throttle), nitro bool, sputter bool, active bool
function engineUpdate(rpm, load, nitro, sputter, active) {
  if (!AC || !aEng.on) return;
  const e = aEng, t = AC.currentTime;
  const f = 42 + rpm * 130 + (nitro ? 18 : 0);
  e.o1.frequency.setTargetAtTime(f, t, 0.05);
  e.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
  e.f.frequency.setTargetAtTime(260 + rpm * 1500 + load * 500, t, 0.06);
  let g = active ? 0.05 + 0.07 * load + 0.03 * rpm : 0;
  if (sputter && active && vrand() < 0.25) g *= 0.15;
  e.g.gain.setTargetAtTime(g, t, sputter ? 0.01 : 0.05);
  e.o3.frequency.setTargetAtTime(900 + rpm * 2200, t, 0.1);
  e.g3.gain.setTargetAtTime(active && nitro ? 0.025 : 0, t, 0.12);
}

// ---- music: optional bass + arpeggio pulse, tempo rises with speed, key per act ----
const MUS_ROOTS = [55, 65.41, 73.42, 49, 61.74]; // A1 C2 D2 G1 B1
const MUS_ARP = [0, 7, 12, 15, 19, 15, 12, 7];
const MUS_BASS = [0, 0, 12, 0, 0, 10, 12, 7];
function musicUpdate(speed, act, active) {
  if (!AC) return;
  const s = state.save.settings;
  if (!active || !s.musicOn || s.music <= 0) { aMus.next = 0; return; }
  const now = AC.currentTime;
  if (!aMus.next || aMus.next < now - 0.5) aMus.next = now + 0.05;
  const bpm = 92 + clamp(speed / 40, 0, 1) * 56, stepDur = 60 / bpm / 4;
  while (aMus.next < now + 0.12) {
    const st = aMus.step++, root = MUS_ROOTS[(act || 0) % 5], d = aMus.next - now;
    if (st % 2 === 0) tone({ type: 'sawtooth', f: root * Math.pow(2, MUS_BASS[(st >> 1) % 8] / 12), dur: stepDur * 1.8, gain: 0.16, delay: d, dest: aMusic, attack: 0.01 });
    const semi = MUS_ARP[st % 8] + ((st >> 5) % 2 ? 3 : 0);
    tone({ type: 'square', f: root * 4 * Math.pow(2, semi / 12), dur: stepDur * 0.9, gain: 0.05, delay: d, dest: aMusic });
    if (st % 4 === 2) noise({ f: 7000, dur: 0.04, gain: 0.04, type: 'highpass', delay: d, dest: aMusic });
    aMus.next += stepDur;
  }
}
