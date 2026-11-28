// 31-weapons: pooled projectiles (400, recycle oldest), auto turrets with lead targeting, beams/chains/cones.
const PROJ = { p: [], i: 0, live: 0 };
(function () { for (let i = 0; i < CFG.POOL.projectiles; i++) PROJ.p.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, dmg: 0, en: false, type: 0, aoe: 0, pierce: 0, g: 0, fuse: 0, last: null, col: '#fff', side: '' }); })();
// types: 0 bullet, 1 flak (fused burst), 2 rail (pierce), 3 mortar shell (ballistic, AOE on ground), 4 enemy shell, 5 enemy shot/glob
function projSpawn(type, x, y, vx, vy, dmg, life, en) {
  const p = PROJ.p[PROJ.i]; PROJ.i = (PROJ.i + 1) % PROJ.p.length;
  p.on = true; p.type = type; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.dmg = dmg; p.life = life; p.en = !!en;
  p.aoe = 0; p.pierce = 0; p.g = 0; p.fuse = 0; p.last = null; p.col = en ? COL.red : '#FFE9A8';
  return p;
}
function projClear() { for (const p of PROJ.p) p.on = false; PROJ.live = 0; }

function projStep(r, dt) {
  const m = r.mech, st = r.stats, ents = r.ents; let live = 0;
  const hx = m.x, hy = m.y + st.hullCy, hr = Math.max(st.hullW, st.hullH) * 0.42;
  for (let i = 0; i < PROJ.p.length; i++) {
    const p = PROJ.p[i]; if (!p.on) continue;
    p.life -= dt; if (p.life <= 0) { if (p.aoe && !p.en) projBurst(r, p); p.on = false; continue; }
    live++;
    const sub = p.type === 2 ? 3 : 1, h = dt / sub;
    for (let s = 0; s < sub && p.on; s++) {
      p.vy -= p.g * h; p.x += p.vx * h; p.y += p.vy * h;
      if (p.en) {
        const dx = p.x - hx, dy = p.y - hy;
        if (dx * dx + dy * dy < hr * hr) { damageMech(r, p.dmg, Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy > 0 ? 'top' : 'under') : (dx > 0 ? 'front' : 'rear')); fxSparks(p.x, p.y, 6, 6, COL.amber); p.on = false; break; }
      } else if (p.type !== 3) {
        for (let k = 0; k < ents.length; k++) {
          const e = ents[k]; if (e.dead || e === p.last || e.noHit) continue;
          const dx = p.x - e.x, dy = p.y - e.y, rr2 = e.r + 0.25;
          if (dx * dx + dy * dy < rr2 * rr2) {
            if (p.aoe) { projBurst(r, p); p.on = false; }
            else { hurtEnemy(r, e, p.dmg, 'shot'); fxSparks(p.x, p.y, 3, 5, COL.amber); if (p.pierce > 0) { p.pierce--; p.last = e; } else p.on = false; }
            break;
          }
        }
        if (p.on && r.boss && typeof bossHitTest === 'function' && bossHitTest(r, p)) { if (p.pierce > 0) p.pierce--; else p.on = false; }
      }
      if (!p.on) break;
      const gy = groundY(p.x);
      if (gy != null && p.y <= gy) {
        if (p.en && p.aoe) enemyBlast(r, p.x, gy, p.aoe, p.dmg);
        else if (p.aoe) { p.y = gy; projBurst(r, p); }
        else fxDust(p.x, gy, 2, 1.5);
        p.on = false;
      }
    }
  }
  PROJ.live = live; if (live > state.debug.poolPeak.projectiles) state.debug.poolPeak.projectiles = live;
}
function projBurst(r, p) { // player AOE
  fxRing(p.x, p.y, 0.4, p.aoe * 2.6, 0.3, COL.amber); fxSparks(p.x, p.y, 8, 8, '#FFE9A8'); sfx('boomS');
  for (const e of r.ents) { if (e.dead || e.noHit) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < p.aoe + e.r) hurtEnemy(r, e, p.dmg * (1 - 0.5 * d / (p.aoe + e.r)), 'blast'); }
  if (r.boss && typeof bossBlast === 'function') bossBlast(r, p.x, p.y, p.aoe, p.dmg);
}
function enemyBlast(r, x, gy, aoe, dmg) { // enemy AOE on the ground
  const m = r.mech;
  fxRing(x, gy + 0.1, 0.5, aoe * 2.8, 0.35, COL.red); fxDust(x, gy, 10, 4); fxShards(x, gy + 0.2, 5, 7, COL.duneShadow); sfx('boomS'); addTrauma(0.12);
  if (Math.abs(m.x - x) < aoe + 1 && m.y - r.stats.rideH - gy < 3) damageMech(r, dmg, m.grounded ? 'under' : 'top');
}

// ---- targeting ----
const TGT_PRI = { latcher: 0, raider: 1, mortar: 2, spire: 2, node: 2, barricade: 3, drone: 3, zeppelin: 3, mine: 4, tanker: 6, bossweak: 1, bosshull: 5 };
function pickTarget(r, w, ox, oy, range) {
  let best = null, bs = 1e9; const hasS = r.stats.siphon > 0;
  for (const e of r.ents) {
    if (e.dead || e.noHit) continue;
    if (e.t === 'tanker' && hasS && e.crude > 0.5) continue;      // hold fire: let the harpoon drain it first
    if (e.t === 'drone' && r.siph && r.siph.tgt === e) continue;
    if (!e.boss) { if (w.air && !e.air) continue; if (w.ground && e.air) continue; }
    const dx = e.x - ox, dy = e.y - oy, d = Math.hypot(dx, dy);
    if (d > range) continue; if (e.t === 'mine' && d > 15) continue;
    const sc = (e.latched ? 0 : (TGT_PRI[e.t] == null ? 3 : TGT_PRI[e.t])) * 100 + d;
    if (sc < bs) { bs = sc; best = e; }
  }
  return best;
}
// Intercept time for a projectile of speed s against a target at D moving with V (relative to the muzzle).
function leadTime(dx, dy, vx, vy, s) {
  const a = vx * vx + vy * vy - s * s, b = 2 * (dx * vx + dy * vy), c = dx * dx + dy * dy;
  if (Math.abs(a) < 1e-6) return b < 0 ? -c / b : -1;
  const disc = b * b - 4 * a * c; if (disc < 0) return -1;
  const q = Math.sqrt(disc), t1 = (-b - q) / (2 * a), t2 = (-b + q) / (2 * a);
  const t = t1 > 0 && t2 > 0 ? Math.min(t1, t2) : Math.max(t1, t2);
  return t > 0 ? t : -1;
}
const _wp = { x: 0, y: 0 };
function weaponsStep(r, dt) {
  const st = r.stats, m = r.mech; if (!st.weapons || !r.parts) return;
  const storm = r.storm || 0;
  for (let wi = 0; wi < st.weapons.length; wi++) {
    const W = st.weapons[wi], p = r.parts[W.pi], w = W.w, f = partFactor(p);
    p.firing = false;
    if (f <= 0) continue;
    if (storm > 0 && !r.stats.insulated && ((r.tick + wi * 37) % 240) < 72 * storm) continue; // EM storm: 30% downtime
    const energy = w.kind === 'energy';
    const dmgMul = mkMul(W.mk) * (1 + U(energy ? 'eDmg' : 'kDmg')) * (r.dmgBoost || 1);
    const range = w.range * (1 + (energy ? 0 : U('kRange')));
    partWorld(r, p, _wp); const ox = _wp.x, oy = _wp.y;
    if (p.cool > 0) p.cool -= dt;
    if (w.type === 'beam' || w.type === 'plasma') {
      const e = pickTarget(r, w, ox, oy, range); if (!e) { p.beamX = null; continue; }
      p.aim = Math.atan2(e.y - oy, e.x - ox); p.firing = true; p.beamX = e.x; p.beamY = e.y;
      const dps = w.dmg * dmgMul * st.powerF * (f < 1 ? 0.7 : 1);
      if (w.type === 'beam') hurtEnemy(r, e, dps * dt, 'beam');
      else for (const q of r.ents) { if (q.dead || q.noHit) continue; const d = Math.hypot(q.x - ox, q.y - oy); if (d < range + q.r && Math.abs(angDiff(Math.atan2(q.y - oy, q.x - ox), p.aim)) < w.cone) hurtEnemy(r, q, dps * dt * (q.t === 'latcher' ? 2 : 1), 'plasma'); }
      m.heat = Math.min(CFG.HEAT.max, m.heat + w.heat * (1 - U('beamHeat')) * dt);
      if (r.tick % 14 === 0) sfx('zap');
      continue;
    }
    if (p.cool > 0) continue;
    const rate = w.rate * W.rate * st.powerF * (f < 1 ? 0.7 : 1) * (1 + (energy ? 0 : U('kRate')));
    const e = pickTarget(r, w, ox, oy, range); if (!e) continue;
    p.cool = 1 / rate;
    let dx = e.x - ox, dy = e.y - oy;
    if (w.type === 'tesla') {
      p.aim = Math.atan2(dy, dx);
      let from = { x: ox, y: oy }, cur = e; const hitL = [];
      const chain = w.chain + Math.round(U('chain'));
      for (let k = 0; k < chain && cur; k++) {
        hurtEnemy(r, cur, w.dmg * dmgMul, 'tesla'); hitL.push(cur); addArc(r, from.x, from.y, cur.x, cur.y);
        from = cur; let nx = null, nd = 9;
        for (const q of r.ents) { if (q.dead || q.noHit || hitL.indexOf(q) >= 0) continue; const d = Math.hypot(q.x - cur.x, q.y - cur.y); if (d < nd) { nd = d; nx = q; } }
        cur = nx;
      }
      sfx('zap'); continue;
    }
    const spd = w.speed, evx = (e.vx || 0), evy = (e.vy || 0);
    if (w.type === 'mortar') { // ballistic lob onto the target's predicted ground position
      const T = clamp(Math.hypot(dx, dy) / spd, 0.6, 2.2), tx = e.x + evx * T, ty = e.y;
      const q = projSpawn(3, ox, oy, (tx - ox) / T, (ty - oy) / T + 0.5 * 14 * T, w.dmg * dmgMul, T + 0.5, false); q.g = 14; q.aoe = w.aoe; q.col = COL.amber;
      p.aim = Math.atan2(q.vy, q.vx); sfx('boomS'); fxSmoke(ox, oy, 2, 0, 2, '#5E5852'); continue;
    }
    let t = leadTime(dx, dy, evx, evy, spd); if (t < 0) t = Math.hypot(dx, dy) / spd;
    dx += evx * t; dy += evy * t;
    let a = Math.atan2(dy, dx);
    if (storm > 0 && !st.insulated) a += (r.rng() - 0.5) * 0.7 * storm; // +-20 deg spread in an EM storm
    p.aim = a; p.kick = 1;
    const q = projSpawn(w.type === 'flak' ? 1 : w.type === 'rail' ? 2 : 0, ox + Math.cos(a) * 0.5, oy + Math.sin(a) * 0.5, Math.cos(a) * spd, Math.sin(a) * spd, w.dmg * dmgMul, (range + 6) / spd, false);
    if (w.type === 'flak') { q.aoe = w.aoe; q.life = Math.max(0.08, t); q.col = COL.amber; }
    if (w.type === 'rail') { q.pierce = w.pierce; q.col = COL.cyan; sfx('zap'); addTrauma(0.06); }
    r.stat.shots++;
    addTrauma(0.02); sfx('shot', w.type === 'rail' ? 0.5 : w.type === 'flak' ? 0.7 : 1);
    if (!state.headless && w.kind === 'kinetic') { fxCasing(ox, oy, m.vx * 0.6, m.vy * 0.5); fxFlame(ox + Math.cos(a) * 0.7, oy + Math.sin(a) * 0.7, Math.cos(a) * 6, Math.sin(a) * 6, 0.22, '#FFE9A8'); }
  }
}
function addArc(r, x0, y0, x1, y1) { if (state.headless) return; r.arcs.push({ x0: x0, y0: y0, x1: x1, y1: y1, t: 0.12 }); if (r.arcs.length > 24) r.arcs.shift(); }

