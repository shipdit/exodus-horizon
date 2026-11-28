// 13-fx: pooled particles and casings (visual only; world metres, y up). Updated on frame time so fades run through hit-stop.
const FX = { p: [], pi: 0, c: [], ci: 0, live: 0, cLive: 0 };
(function () {
  for (let i = 0; i < CFG.POOL.particles; i++) FX.p.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, grow: 0, col: '#fff', kind: 0, g: 0, drag: 0, rot: 0, a: 1 });
  for (let i = 0; i < CFG.POOL.casings; i++) FX.c.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, rot: 0, vr: 0, col: '#D9A441' });
})();
// kinds: 0 puff (filled circle), 1 spark (streak), 2 ring (expanding outline), 3 shard (ink-outlined triangle), 4 flame (bright, shrinks), 5 drip
function fxSpawn(kind, x, y, vx, vy, life, size, col, o) {
  if (state.headless) return null;
  const p = FX.p[FX.pi]; FX.pi = (FX.pi + 1) % FX.p.length; // recycle the oldest when full
  p.on = true; p.kind = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.size = size; p.col = col;
  p.grow = o && o.grow || 0; p.g = o && o.g != null ? o.g : 0; p.drag = o && o.drag || 0; p.rot = vrand() * TAU; p.a = o && o.a != null ? o.a : 1;
  return p;
}
function fxDust(x, y, n, speed, col, size) {
  for (let i = 0; i < n; i++) fxSpawn(0, x + vr(-0.3, 0.3), y + vr(0, 0.25), vr(-1, 0.4) * speed, vr(0.3, 1.5) * (0.4 + speed * 0.25), vr(0.35, 0.8), (size || 0.28) * vr(0.7, 1.4), col || COL.sandHi, { grow: 0.6, g: -1.5, drag: 1.6, a: 0.8 });
}
function fxSparks(x, y, n, speed, col) {
  for (let i = 0; i < n; i++) { const a = vr(0, TAU), s = vr(0.4, 1) * speed; fxSpawn(1, x, y, Math.cos(a) * s, Math.sin(a) * s + 2, vr(0.2, 0.5), 0.08, col || COL.amber, { g: -12, drag: 0.6 }); }
}
function fxRing(x, y, r0, grow, life, col) { fxSpawn(2, x, y, 0, 0, life, r0, col || COL.white, { grow: grow }); }
function fxShards(x, y, n, speed, col) {
  for (let i = 0; i < n; i++) { const a = vr(0.15, Math.PI - 0.15), s = vr(0.5, 1) * speed; fxSpawn(3, x, y, Math.cos(a) * s, Math.sin(a) * s, vr(0.5, 1.1), vr(0.14, 0.3), col || COL.steel, { g: -14, drag: 0.3 }); }
}
function fxSteam(x, y, n, vx, vy) {
  for (let i = 0; i < n; i++) fxSpawn(0, x, y, vx + vr(-1.5, 1.5), vy + vr(-0.5, 2.5), vr(0.4, 0.9), vr(0.2, 0.4), '#FFFFFF', { grow: 1.8, g: 1.5, drag: 2.2, a: 0.75 });
}
function fxSmoke(x, y, n, vx, vy, col) {
  for (let i = 0; i < n; i++) fxSpawn(0, x, y, vx + vr(-0.6, 0.6), vy + vr(0.5, 1.6), vr(0.6, 1.2), vr(0.22, 0.38), col || '#3A3340', { grow: 1.1, g: 1.2, drag: 1.2, a: 0.7 });
}
function fxFlame(x, y, vx, vy, size, col) { fxSpawn(4, x, y, vx + vr(-0.8, 0.8), vy + vr(-0.8, 0.8), vr(0.12, 0.26), size * vr(0.7, 1.2), col || COL.amber, { grow: -1.5 }); }
function fxCasing(x, y, vx, vy) {
  if (state.headless) return;
  const c = FX.c[FX.ci]; FX.ci = (FX.ci + 1) % FX.c.length;
  c.on = true; c.x = x; c.y = y; c.vx = vx + vr(-1.5, -0.2); c.vy = vy + vr(2.5, 5); c.life = 1.6; c.rot = vr(0, TAU); c.vr = vr(-20, 20);
}
function fxClear() { for (const p of FX.p) p.on = false; for (const c of FX.c) c.on = false; }

function fxUpdate(dt) {
  let live = 0;
  for (let i = 0; i < FX.p.length; i++) {
    const p = FX.p[i]; if (!p.on) continue;
    p.life -= dt; if (p.life <= 0) { p.on = false; continue; }
    live++;
    p.vy += p.g * dt; if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.size = Math.max(0.01, p.size + p.grow * dt);
  }
  FX.live = live; if (live > state.debug.poolPeak.particles) state.debug.poolPeak.particles = live;
  let cl = 0;
  for (let i = 0; i < FX.c.length; i++) {
    const c = FX.c[i]; if (!c.on) continue;
    c.life -= dt; if (c.life <= 0) { c.on = false; continue; }
    cl++;
    c.vy -= 22 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    const gy = groundY(c.x);
    if (gy != null && c.y < gy + 0.05) { c.y = gy + 0.05; if (c.vy < -1.5) { c.vy = -c.vy * 0.45; c.vx *= 0.6; c.vr *= 0.5; sfx('casing'); } else { c.vy = 0; c.vx *= 0.9; c.vr = 0; } }
  }
  FX.cLive = cl; if (cl > state.debug.poolPeak.casings) state.debug.poolPeak.casings = cl;
}
// Draw with a world->screen mapper supplied by the renderer.
function fxDraw(c, sxOf, syOf, sc) {
  for (let i = 0; i < FX.p.length; i++) {
    const p = FX.p[i]; if (!p.on) continue;
    const x = sxOf(p.x), y = syOf(p.y);
    if (x < -60 || x > CFG.W + 60 || y < -60 || y > CFG.H + 60) continue;
    const f = p.life / p.max, r = p.size * sc;
    switch (p.kind) {
      case 0: c.globalAlpha = p.a * Math.min(1, f * 1.6); c.fillStyle = p.col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); break;
      case 1: c.globalAlpha = Math.min(1, f * 2); c.strokeStyle = p.col; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * sc * 0.03, y + p.vy * sc * 0.03); c.stroke(); break;
      case 2: c.globalAlpha = f * p.a; c.strokeStyle = p.col; c.lineWidth = 2 + 4 * f; c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, TAU); c.stroke(); break;
      case 3: { c.globalAlpha = Math.min(1, f * 3); const a = p.rot + p.life * 9; c.fillStyle = p.col; c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a + 2.2) * r, y + Math.sin(a + 2.2) * r); c.lineTo(x + Math.cos(a + 4.1) * r, y + Math.sin(a + 4.1) * r); c.closePath(); c.fill(); c.lineWidth = 1.5; c.strokeStyle = COL.ink; c.stroke(); break; }
      case 4: c.globalAlpha = Math.min(1, f * 2); c.fillStyle = f > 0.5 ? '#FFF1B8' : p.col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); break;
      case 5: c.globalAlpha = f; c.fillStyle = p.col; c.fillRect(x - 1.5, y - 1.5, 3, 4); break;
    }
  }
  c.globalAlpha = 1;
  for (let i = 0; i < FX.c.length; i++) {
    const k = FX.c[i]; if (!k.on) continue;
    const x = sxOf(k.x), y = syOf(k.y);
    c.save(); c.translate(x, y); c.rotate(k.rot); c.globalAlpha = Math.min(1, k.life * 3);
    c.fillStyle = k.col; c.fillRect(-3, -1.5, 6, 3); c.strokeStyle = COL.ink; c.lineWidth = 1; c.strokeRect(-3, -1.5, 6, 3); c.restore();
  }
  c.globalAlpha = 1;
}
