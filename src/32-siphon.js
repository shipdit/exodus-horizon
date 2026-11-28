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
// Mouse: click a drainable machine to lock the harpoon on it.
function siphonClick(r) {
  if (!r.siph || !input.mouse.pressed || input.mouse.used) return;
  let best = null, bd = 46;
  for (const e of r.ents) { if (!siphonable(e)) continue; const d = Math.hypot(SX(e.x) - input.mouse.x, SY(e.y) - input.mouse.y); if (d < bd + e.r * camZ()) { bd = d; best = e; } }
  if (best) { input.mouse.used = true; siphonLock(r, best); }
}
