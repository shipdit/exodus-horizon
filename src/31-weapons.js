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
const TGT_PRI = { latcher: 0, raider: 1, mortar: 2, spire: 2, node: 2, barricade: 3, drone: 3, zeppelin: 3, mine: 4, tanker: 6 };
function pickTarget(r, w, ox, oy, range) {
  let best = null, bs = 1e9; const hasS = r.stats.siphon > 0;
  for (const e of r.ents) {
    if (e.dead || e.noHit) continue;
    if (e.t === 'tanker' && hasS && e.crude > 0.5) continue;      // hold fire: let the harpoon drain it first
    if (e.t === 'drone' && r.siph && r.siph.tgt === e) continue;
    if (w.air && !e.air) continue; if (w.ground && e.air) continue;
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
      p.aim = Math.atan2(q.vy, q.vx); sfx('boomS'); fxSmoke(ox, oy, 2, 0, 2, '#6B6070'); continue;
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

function projDraw(c) {
  const z = camZ(), lag = (1 - loop.alpha) * CFG.DT;
  for (let i = 0; i < PROJ.p.length; i++) {
    const p = PROJ.p[i]; if (!p.on) continue;
    const x = SX(p.x - p.vx * lag), y = SY(p.y - p.vy * lag);
    if (x < -40 || x > CFG.W + 40) continue;
    if (p.type === 3 || p.type === 4) { c.fillStyle = p.en ? COL.red : COL.amber; c.beginPath(); c.arc(x, y, 0.22 * z, 0, TAU); c.fill(); c.lineWidth = 1.5; c.strokeStyle = COL.ink; c.stroke(); }
    else if (p.type === 5) { c.fillStyle = p.col; c.beginPath(); c.arc(x, y, 0.3 * z, 0, TAU); c.fill(); c.lineWidth = 1.5; c.strokeStyle = COL.ink; c.stroke(); }
    else {
      const k = (p.type === 2 ? 0.05 : 0.022) * z, tx = p.vx * k, ty = -p.vy * k;
      c.strokeStyle = COL.ink; c.lineWidth = p.type === 2 ? 5 : 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - tx, y - ty); c.stroke();
      c.strokeStyle = p.col; c.lineWidth = p.type === 2 ? 3 : 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - tx, y - ty); c.stroke();
    }
  }
}
// Live turret barrels, beams and tesla arcs on top of the baked body (mech-local px, body-rotated frame).
function drawTurretsLive(c, r, z, cell, w, h) {
  const st = r.stats; if (!st.weapons) return;
  const m = r.mech;
  for (const W of st.weapons) {
    const p = r.parts[W.pi]; if (p.hp <= 0) continue;
    const k = p.cells[0], cx = -w / 2 + (k[0] + 0.5) * cell, cy = -h / 2 + (k[1] + 0.5) * cell;
    const a = -(p.aim || 0) + m.ang; // into the rotated body frame (screen y is down)
    if (p.kick > 0) p.kick -= 0.12;
    const len = cell * (W.w.type === 'rail' || W.w.type === 'beam' ? 1.5 : 1.0) - Math.max(0, p.kick || 0) * cell * 0.25;
    c.save(); c.translate(cx, cy); c.rotate(a);
    c.fillStyle = COL.ink; c.fillRect(0, -cell * 0.17, len, cell * 0.34);
    c.fillStyle = W.w.kind === 'energy' ? COL.cyan : COL.steelHi; c.fillRect(1, -cell * 0.1, len - 2.5, cell * 0.2);
    c.restore();
    celCircle(c, cx, cy, cell * 0.24, COL.steel, { ink: 1.2 });
  }
}
function drawBeams(c, r) {
  const st = r.stats; if (!st.weapons) return;
  for (const W of st.weapons) {
    const p = r.parts[W.pi]; if (!p.firing || p.beamX == null) continue;
    partWorld(r, p, _wp); const x0 = SX(_wp.x), y0 = SY(_wp.y);
    if (W.w.type === 'beam') {
      const x1 = SX(p.beamX), y1 = SY(p.beamY);
      c.strokeStyle = COL.magenta; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = COL.white; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    } else if (vrand() < 0.7) fxFlame(_wp.x + Math.cos(p.aim) * vr(1, W.w.range * 0.8), _wp.y + Math.sin(p.aim) * vr(1, W.w.range * 0.8), Math.cos(p.aim) * 8, Math.sin(p.aim) * 8, 0.5, vrand() < 0.5 ? COL.magenta : COL.cyan);
  }
  c.lineCap = 'round';
  for (let i = r.arcs.length - 1; i >= 0; i--) {
    const a = r.arcs[i]; a.t -= 1 / 60; if (a.t <= 0) { r.arcs.splice(i, 1); continue; }
    const x0 = SX(a.x0), y0 = SY(a.y0), x1 = SX(a.x1), y1 = SY(a.y1);
    c.strokeStyle = a.col || COL.cyan; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0);
    for (let k = 1; k < 5; k++) { const u = k / 5; c.lineTo(lerp(x0, x1, u) + vr(-7, 7), lerp(y0, y1, u) + vr(-7, 7)); }
    c.lineTo(x1, y1); c.stroke();
  }
}
