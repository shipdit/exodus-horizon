// 14-juice: trauma shake, hit-stop with a strict budget, slow motion, camera kicks, stamps, screen flashes.
const juice = {
  trauma: 0, zoomKick: 0, flash: 0, flashCol: '#FFFFFF', vignette: 0, vigCol: COL.red,
  letterbox: 0, letterTarget: 0, speedLines: 0, stamps: [], slowT: 0,
  win: new Uint8Array(CFG.JUICE.hitstopWindow), wi: 0, frozen: 0,
};
function motionOK() { return !(state.save && state.save.settings.reduceMotion); }
function addTrauma(a) { if (state.headless) return; juice.trauma = clamp(juice.trauma + a * (state.save ? state.save.settings.shake : 1), 0, 1); }
function zoomKick(a) { if (!state.headless && motionOK()) juice.zoomKick += a; }
function flash(a, col) {
  if (state.headless) return;
  const cap = state.save && state.save.settings.reduceFlashes ? 0.35 : 1;
  juice.flash = Math.min(cap, Math.max(juice.flash, a)); juice.flashCol = col || '#FFFFFF';
}
function vignette(a, col) { if (!state.headless) { juice.vignette = Math.max(juice.vignette, a); juice.vigCol = col || COL.red; } }
// Hit-stop is counted in sim ticks and capped to the budget (max 22 frozen ticks in any 60).
function hitStop(ticks) {
  const r = state.run; if (!r) return;
  const room = CFG.JUICE.hitstopBudget - juice.frozen - r.hitstop;
  if (room > 0) r.hitstop += Math.min(ticks, room);
}
function juiceTick(frozen) { // once per sim tick
  const i = juice.wi; juice.frozen += (frozen ? 1 : 0) - juice.win[i]; juice.win[i] = frozen ? 1 : 0;
  juice.wi = (i + 1) % juice.win.length;
  if (juice.frozen > state.debug.hitstopWindowMax) state.debug.hitstopWindowMax = juice.frozen;
}
function slowMo(scale, secs) { if (state.headless) return; loop.timeScale = scale; juice.slowT = secs; }
// Floating stamp ("PERFECT x3"). World-anchored when wx is given, else screen-centred.
function stamp(text, col, o) {
  if (state.headless) return;
  o = o || {};
  if (o.wx != null) for (let i = juice.stamps.length - 1; i >= 0; i--) if (juice.stamps[i].wx != null) juice.stamps.splice(i, 1);
  juice.stamps.push({ text: text, col: col || COL.cyan, t: 0, life: o.life || 1.1, size: o.size || 26, wx: o.wx, wy: o.wy, y: o.y == null ? 150 : o.y, sub: o.sub });
  if (juice.stamps.length > 6) juice.stamps.shift();
}
function juiceReset() {
  juice.trauma = 0; juice.zoomKick = 0; juice.flash = 0; juice.vignette = 0; juice.letterbox = 0; juice.letterTarget = 0;
  juice.speedLines = 0; juice.stamps.length = 0; juice.win.fill(0); juice.wi = 0; juice.frozen = 0; juice.slowT = 0;
  if (typeof loop !== 'undefined') loop.timeScale = 1;
}
function juiceUpdate(dt) { // frame time
  juice.trauma = Math.max(0, juice.trauma - CFG.JUICE.traumaDecay * dt);
  juice.zoomKick = damp(juice.zoomKick, 0, 5, dt);
  juice.flash = Math.max(0, juice.flash - dt * 2.2);
  juice.vignette = Math.max(0, juice.vignette - dt * 1.4);
  juice.speedLines = Math.max(0, juice.speedLines - dt * 1.2);
  juice.letterbox = damp(juice.letterbox, juice.letterTarget, 8, dt);
  if (juice.slowT > 0) { juice.slowT -= dt; if (juice.slowT <= 0) loop.timeScale = 1; }
  for (let i = juice.stamps.length - 1; i >= 0; i--) { const s = juice.stamps[i]; s.t += dt; if (s.t > s.life) juice.stamps.splice(i, 1); }
}
function shakeNow(out) { // shake = max * trauma^2, rotation <= 3 deg
  const s = motionOK() ? juice.trauma * juice.trauma : 0, t = state.t * 37;
  out.x = CFG.JUICE.shakeMaxPx * s * Math.sin(t * 1.3 + 1.7) * Math.cos(t * 0.7);
  out.y = CFG.JUICE.shakeMaxPx * s * Math.sin(t * 1.1 + 4.2);
  out.rot = CFG.JUICE.shakeMaxRot * s * Math.sin(t * 0.9 + 2.5);
  return out;
}
function drawStamps(c, sxOf, syOf) {
  for (let i = 0; i < juice.stamps.length; i++) {
    const s = juice.stamps[i], f = s.t / s.life;
    const pop = motionOK() ? 1 + Math.max(0, 0.6 - s.t * 5) : 1;
    let x = CFG.W / 2, y = s.y - (motionOK() ? f * 24 : 0) + i * 4;
    if (s.wx != null) { x = clamp(sxOf(s.wx), 120, CFG.W - 120); y = clamp(syOf(s.wy) - 60 - f * 30, 70, CFG.H - 120); }
    const size = Math.round(s.size * pop), w = 380;
    txt(c, s.text, x - w / 2, y - 22, w, 44, { size: size, align: 'center', italic: true, weight: 900, color: s.col, stroke: COL.ink, strokeW: 6, alpha: clamp((1 - f) * 3, 0, 1) });
    if (s.sub) txt(c, s.sub, x - w / 2, y + 16, w, 18, { size: 13, align: 'center', weight: 800, color: COL.white, stroke: COL.ink, strokeW: 4, alpha: clamp((1 - f) * 3, 0, 1) });
  }
}
function drawScreenFx(c) {
  if (juice.vignette > 0.01) {
    const g = c.createRadialGradient(CFG.W / 2, CFG.H / 2, CFG.H * 0.35, CFG.W / 2, CFG.H / 2, CFG.H * 0.78);
    g.addColorStop(0, rgba(juice.vigCol, 0)); g.addColorStop(1, rgba(juice.vigCol, 0.55 * Math.min(1, juice.vignette)));
    c.fillStyle = g; c.fillRect(0, 0, CFG.W, CFG.H);
  }
  if (juice.flash > 0.01) { c.globalAlpha = juice.flash; c.fillStyle = juice.flashCol; c.fillRect(0, 0, CFG.W, CFG.H); c.globalAlpha = 1; }
  if (juice.letterbox > 0.01) {
    const h = 54 * juice.letterbox; c.fillStyle = COL.ink; c.fillRect(0, 0, CFG.W, h); c.fillRect(0, CFG.H - h, CFG.W, h);
  }
}
