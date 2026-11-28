// 32-siphon: the Siphon Harpoon. Click a tanker or drone to lock; it drains while in range. Auto-locks when idle.
function siphonable(e) { return !e.dead && ((e.t === 'tanker' && e.crude > 0.01) || e.t === 'drone' || e.t === 'zeppelin'); }
function siphonRange(r) { return CFG.SIPHON.range * (1 + U('siphonRange')); }
function siphonLock(r, e) { if (!r.siph || !r.stats.siphon || !siphonable(e)) return false; r.siph.tgt = e; r.siph.manual = true; sfx('siphon'); return true; }
function siphonStep(r, dt) {
  const S = r.siph, st = r.stats, m = r.mech; if (!S || !st.siphon || !r.parts) return;
  const part = r.parts[st.siphonPi], f = partFactor(part);
  S.active = false;
  if (f <= 0) { S.tgt = null; return; }
  partWorld(r, part, S.org);
  const range = siphonRange(r);
  let e = S.tgt;
  if (e && (!siphonable(e) || Math.hypot(e.x - S.org.x, e.y - S.org.y) > range * 1.25)) { e = S.tgt = null; S.manual = false; }
  if (!e) { // auto-lock the nearest drainable machine in range
    let bd = range; for (const q of r.ents) { if (!siphonable(q)) continue; const d = Math.hypot(q.x - S.org.x, q.y - S.org.y); if (d < bd) { bd = d; e = q; } }
    if (e) { S.tgt = e; sfx('siphon'); }
  }
  if (!e) return;
  const d = Math.hypot(e.x - S.org.x, e.y - S.org.y); if (d > range) return;
  S.active = true; part.aim = Math.atan2(e.y - S.org.y, e.x - S.org.x);
  const rate = CFG.SIPHON.rate * st.siphon * (1 + U('siphonRate')) * (f < 1 ? 0.7 : 1) * st.powerF * dt;
  if (e.t === 'tanker') {
    const n = Math.min(e.crude, rate); e.crude -= n; r.stat.crude += n * (r.rewardMul || 1); r.stat.siphoned += n;
    m.fuel = Math.min(st.fuelMax, m.fuel + n * CFG.SIPHON.fuelShare);
    if (r.tick % 20 === 0) sfx('siphon');
    if (e.crude <= 0.01) { e.crude = 0; r.stat.tankersDrained++; stamp('TANKER DRAINED', COL.amber, { size: 18, y: 130, life: 1 }); dropPickups(r, e.x, e.y + 0.5, 'scrap', 3); killEnemy(r, e, 'siphon'); S.tgt = null; }
  } else { // drones and zeppelins bleed capacitor charge, then pop a Volt Core
    m.cap = Math.min(Math.max(m.cap, st.capMax), m.cap + CFG.SIPHON.capPerSec * dt);
    hurtEnemy(r, e, rate * 2.2, 'siphon'); if (e.dead) { r.stat.dronesDrained++; S.tgt = null; }
  }
}
function siphonDraw(c, r) {
  const S = r.siph; if (!S || !S.tgt || !S.active) return;
  const e = S.tgt, x0 = SX(S.org.x), y0 = SY(S.org.y), x1 = SX(e.x), y1 = SY(e.y), sag = 18;
  c.lineCap = 'round';
  c.strokeStyle = COL.ink; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); c.stroke();
  c.strokeStyle = '#B38AE8'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); c.stroke();
  for (let i = 0; i < 4; i++) { // flow blobs travel toward the mech
    const u = 1 - ((state.t * 1.6 + i / 4) % 1), a = 1 - u;
    const bx = a * a * x0 + 2 * a * u * ((x0 + x1) / 2) + u * u * x1, by = a * a * y0 + 2 * a * u * ((y0 + y1) / 2 + sag) + u * u * y1;
    c.fillStyle = e.t === 'tanker' ? COL.amber : COL.cyan; c.beginPath(); c.arc(bx, by, 3.5, 0, TAU); c.fill(); c.lineWidth = 1; c.strokeStyle = COL.ink; c.stroke();
  }
  // lock reticle
  c.strokeStyle = COL.amber; c.lineWidth = 2; const rr2 = e.r * camZ() + 8 + Math.sin(state.t * 8) * 2;
  for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x1, y1, rr2, k * Math.PI / 2 + 0.25, k * Math.PI / 2 + 1.1); c.stroke(); }
}
// Mouse: click a drainable machine to lock the harpoon on it.
function siphonClick(r) {
  if (!r.siph || !input.mouse.pressed || input.mouse.used) return;
  let best = null, bd = 46;
  for (const e of r.ents) { if (!siphonable(e)) continue; const d = Math.hypot(SX(e.x) - input.mouse.x, SY(e.y) - input.mouse.y); if (d < bd + e.r * camZ()) { bd = d; best = e; } }
  if (best) { input.mouse.used = true; siphonLock(r, best); }
}
