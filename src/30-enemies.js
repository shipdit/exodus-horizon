// 30-enemies: autonomous machines only (drones, robot rigs, turrets). Entities live in r.ents.
function entSpawn(r, type, x, y, o) {
  const E = CFG.ENEMY[type], act = actAt(x), tier = (r.tierHp || 1) * CFG.SPAWN.actHp[act];
  const e = { t: type, x: x, y: y, vx: 0, vy: 0, hp: E.hp * tier, max: E.hp * tier, r: E.r, air: !!E.air, st: 0, tm: 0, hitT: 0, dead: false, born: r.time, dm: CFG.SPAWN.actDmg[act], seed: r.rng(), crude: E.crude || 0, elite: false, latched: false, noHit: false };
  if (o) for (const k in o) e[k] = o[k];
  if (e.elite) { e.max *= CFG.COMBAT.eliteHp; e.hp = e.max; }
  r.ents.push(e); return e;
}
function hurtEnemy(r, e, dmg, cause) {
  if (e.dead) return;
  e.hp -= dmg; e.hitT = 0.14; r.stat.dmgDealt += dmg;
  if (e.hp <= 0) killEnemy(r, e, cause);
}
function killEnemy(r, e, cause) {
  if (e.dead) return; e.dead = true;
  const E = CFG.ENEMY[e.t], mult = (e.elite ? 2.5 : 1) * (r.rewardMul || 1);
  r.stat.kills++; r.stat.killsBy[e.t] = (r.stat.killsBy[e.t] || 0) + 1;
  if (r.time - r.comboAt > CFG.COMBAT.comboTime) r.combo = 0;
  r.combo++; r.comboAt = r.time; if (r.combo > r.stat.bestCombo) r.stat.bestCombo = r.combo;
  if (cause === 'slam') r.slamKills++;
  dropPickups(r, e.x, e.y + 0.3, 'scrap', Math.round(E.scrap * mult));
  if (E.volt && (e.t !== 'drone' || e.x >= CFG.PICKUP.voltFrom)) dropPickups(r, e.x, e.y + 0.3, 'volt', Math.round(E.volt * mult));
  if (E.slag) dropPickups(r, e.x, e.y + 0.3, 'slag', Math.round(E.slag * mult));
  if (e.t === 'tanker' && e.crude > 0.5) dropPickups(r, e.x, e.y + 0.5, 'crude', Math.ceil(e.crude * 0.3)); // most of it burns off
  if (r.stats.bioScrap) r.mech.fuel = Math.min(r.stats.fuelMax, r.mech.fuel + r.stats.bioScrap);
  if (e.latched) e.latched = false;
  addTrauma(0.15); if (e.elite) hitStop(2);
  sfx('ping', r.combo); sfx('boomS');
  fxShards(e.x, e.y, e.t === 'tanker' || e.t === 'zeppelin' ? 14 : 7, 8, e.elite ? '#FFD76A' : '#9C4E28'); fxRing(e.x, e.y, 0.4, 10, 0.3, COL.amber); fxSmoke(e.x, e.y, 4, 0, 1);
  if (typeof onKill === 'function') onKill(r, e, cause);
}
function mechAlt(r) { const m = r.mech; return m.y - r.stats.rideH - terrainH(m.x); }

function entsStep(r, dt) {
  const m = r.mech, st = r.stats, ents = r.ents, C = CFG.COMBAT;
  const hx = m.x, hy = m.y + st.hullCy, hr = Math.max(st.hullW, st.hullH) * 0.45;
  for (let i = ents.length - 1; i >= 0; i--) {
    const e = ents[i];
    if (e.dead || e.x < m.x - 70 || e.x > m.x + 260) { if (r.siph && r.siph.tgt === e) r.siph.tgt = null; ents.splice(i, 1); continue; }
    const E = CFG.ENEMY[e.t]; if (e.hitT > 0) e.hitT -= dt; e.tm -= dt;
    const dx = e.x - hx, dy = e.y - hy, dist = Math.hypot(dx, dy), touch = dist < hr + e.r;
    switch (e.t) {
      case 'raider': {
        if (e.st === 0) { // chase: close the gap, then ram
          const want = clamp((m.x - e.x) * 1.4, -E.chase * 1.6, E.chase * 1.6);
          e.vx = damp(e.vx, Math.max(2, m.vx * 0.9 + want), 3, dt);
          if (touch) {
            const ramming = (m.mix === 2 && m.throttling) || st.ramDmg > 20 || st.plowThrough;
            if (ramming && Math.abs(m.s) > 6) { hurtEnemy(r, e, st.ramDmg * (m.mix === 2 ? CFG.MIX[2].ram : 1) * (1 + Math.abs(m.s) * 0.03), 'ram'); if (st.ramDmg <= 20) damageMech(r, E.dmg * C.ramSelf, dx > 0 ? 'front' : 'rear'); r.stat.rams++; }
            else damageMech(r, E.dmg * e.dm * (r.tierDmg || 1) * (e.elite ? 1.4 : 1), dx > 0 ? 'front' : 'rear');
            e.st = 1; e.tm = e.elite ? 0.9 : 1.5; e.vx = m.vx + (dx > 0 ? 9 : -9); fxSparks(e.x, e.y, 6, 6, COL.amber);
          }
        } else { e.vx = damp(e.vx, m.vx, 1.2, dt); if (e.tm <= 0) e.st = 0; }
        e.x += e.vx * dt; const g = groundY(e.x); e.y = (g == null ? e.y - 8 * dt : g + 0.7);
        break;
      }
      case 'tanker': {
        e.vx = E.speed * (e.hp < e.max * 0.5 ? 0.6 : 1); e.x += e.vx * dt; const g = groundY(e.x); if (g != null) e.y = g + 1.3;
        if (touch && m.mix === 2 && m.throttling && Math.abs(m.s) > 6 && e.tm <= 0) { hurtEnemy(r, e, st.ramDmg * CFG.MIX[2].ram, 'ram'); e.tm = 0.6; r.stat.rams++; }
        break;
      }
      case 'drone': case 'zeppelin': {
        e.vx = e.t === 'drone' ? -2.5 : -1; e.x += e.vx * dt; e.y = e.baseY + Math.sin(r.time * 1.3 + e.seed * 9) * (e.t === 'drone' ? 0.8 : 0.4);
        if (touch && e.tm <= 0) { // flying into one refills 40% capacitor
          m.cap = Math.min(Math.max(m.cap, st.capMax), m.cap + st.capMax * 0.4); r.stat.skyHits++;
          sfx('zap'); stamp('+40% CAP', COL.cyan, { wx: m.x, wy: m.y, size: 18, life: 0.8 }); fxRing(e.x, e.y, 0.5, 12, 0.3, COL.cyan);
          hurtEnemy(r, e, 30, 'ram'); e.tm = 0.8;
        }
        break;
      }
      case 'barricade': {
        if (touch && m.grounded && e.tm <= 0) { // plowed (crawler, plow, Nitro) or it stops you cold
          const smash = st.plowThrough || st.ramDmg > 20 || (m.mix === 2 && m.throttling);
          if (smash) { hurtEnemy(r, e, 999, 'ram'); r.stat.rams++; if (!st.plowThrough) m.s *= 0.9; }
          else { m.s *= 0.55; damageMech(r, E.dmg * e.dm, 'front'); hurtEnemy(r, e, 14 + Math.abs(m.s), 'ram'); e.tm = 0.5; addTrauma(0.2); }
        }
        break;
      }
      case 'mine': {
        if (e.st === 0 && m.grounded && !st.stepOver && Math.abs(m.x - e.x) < E.trigger) { e.st = 1; e.tm = 0.12; sfx('warn'); }
        if (e.st === 1 && e.tm <= 0) { e.dead = true; r.stat.minesHit++; enemyBlast(r, e.x, e.y, 2.6, E.dmg * e.dm * (st.mineMul || 1) * (r.tierDmg || 1) * (e.elite ? 1.5 : 1)); if (e.elite) for (let k = -1; k <= 1; k += 2) { const q = projSpawn(4, e.x, e.y + 0.3, k * 5, 9, E.dmg * 0.6, 3, true); q.g = 14; q.aoe = 2.2; } }
        break;
      }
      case 'mortar': {
        const ahead = e.x - m.x;
        if (e.st === 0 && e.tm <= 0 && ahead > 5 && ahead < E.range) { // telegraph: red arc + landing ring for >= 0.6 s
          e.st = 1; e.tm = E.tele; const T = E.tele + E.flight;
          e.tx = clamp(m.x + m.vx * T * 0.9, m.x - 4, e.x - 2); const g = groundY(e.tx); e.ty = g == null ? terrainH(e.tx) : g; sfx('warn');
        } else if (e.st === 1 && e.tm <= 0) {
          const T = E.flight, q = projSpawn(4, e.x, e.y + 1, (e.tx - e.x) / T, (e.ty - e.y - 1) / T + 0.5 * 14 * T, E.dmg * e.dm * (r.tierDmg || 1), T + 0.4, true); q.g = 14; q.aoe = E.aoe;
          if (e.elite) { const q2 = projSpawn(4, e.x, e.y + 1, (e.tx - 4 - e.x) / T, (e.ty - e.y - 1) / T + 0.5 * 14 * T, E.dmg, T + 0.4, true); q2.g = 14; q2.aoe = E.aoe; }
          e.st = 2; e.tm = E.cd; e.shellT = T; sfx('boomS'); fxSmoke(e.x, e.y + 1, 3, 0, 2, '#5E5852');
        } else if (e.st === 2) { e.shellT -= dt; if (e.tm <= 0) e.st = 0; }
        break;
      }
      default: if (typeof entStepExtra === 'function') entStepExtra(r, e, E, dt, touch, dx, dy);
    }
  }
}
// Meteor Slam: crush ground machines in the radius.
function slamDamage(r, x, gy, radius, dmg) {
  r.slamKills = 0;
  for (const e of r.ents) { if (e.dead || e.air || e.noHit) continue; if (Math.abs(e.x - x) < radius + e.r && Math.abs(e.y - gy) < 4) hurtEnemy(r, e, dmg * (e.t === 'mortar' || e.t === 'mine' ? 3 : 1), 'slam'); }
  if (r.boss && typeof bossSlam === 'function') bossSlam(r, x, gy, radius, dmg);
  if (typeof worldSlam === 'function') worldSlam(r, x, gy, radius, dmg);
  if (r.slamKills > r.stat.slamKillsBest) r.stat.slamKillsBest = r.slamKills;
  if (r.slamKills >= 2) stamp('CRUSH ×' + r.slamKills, COL.amber, { size: 22, y: 120 });
}
// Steam Blowoff shockwave: knocks latched machines off and shoves the close ones away.
function blowoffShock(r, radius) {
  const m = r.mech;
  for (const e of r.ents) {
    if (e.dead) continue;
    if (e.latched) { e.latched = false; e.st = 1; e.tm = 2; e.vx = m.vx - 12; hurtEnemy(r, e, 12, 'steam'); r.stat.latchOff++; continue; }
    if (Math.hypot(e.x - m.x, e.y - m.y) < radius && !e.air) { hurtEnemy(r, e, 6, 'steam'); if (e.t === 'raider') { e.st = 1; e.tm = 1.5; e.vx = m.vx + (e.x > m.x ? 10 : -10); } }
  }
}

// ---- drawing (camera-relative; z = px per metre) ----
function drawEye(c, x, y, rad, col) { c.fillStyle = COL.ink; c.beginPath(); c.arc(x, y, rad * 1.5, 0, TAU); c.fill(); c.fillStyle = col || COL.red; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); c.fillStyle = '#FFFFFF'; c.fillRect(x - rad * 0.5, y - rad * 0.6, rad * 0.5, rad * 0.5); }
function entDraw(c, r, e, z) {
  const lag = (1 - loop.alpha) * CFG.DT;
  let x = SX(e.x - (e.vx || 0) * lag), y = SY(e.y);
  if (x < -120 || x > CFG.W + 120) return;
  if (e.hitT > 0 && motionOK()) { x += vr(-2, 2); y += vr(-2, 2); } // a struck enemy shakes; it is never frozen
  const u = z / 24, trim = e.elite ? '#FFD76A' : null, body = '#9C4E28', t = state.t;
  c.save(); c.translate(x, y); c.scale(u, u); c.lineJoin = 'round';
  switch (e.t) {
    case 'raider': {
      const sl = Math.atan(terrainSlope(e.x)); c.rotate(-sl);
      c.fillStyle = body; polyPath(c, [-20, 2, -16, -12, 4, -14, 22, -2, 20, 6, -18, 6]); c.fill();
      c.fillStyle = '#7A3B22'; polyPath(c, [-19, 3, 21, 1, 20, 6, -18, 6]); c.fill();
      c.fillStyle = trim || '#D08040'; c.fillRect(-14, -12, 16, 2.5);
      polyPath(c, [-20, 2, -16, -12, 4, -14, 22, -2, 20, 6, -18, 6]); ink(c, 2);
      drawEye(c, 10, -5, 3);
      c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, -12); c.lineTo(-16, -24); c.stroke(); celCircle(c, -16, -25, 2.5, COL.amber, { ink: 1 });
      drawWheel(c, -12, 9, 8, e.x * 1.6); drawWheel(c, 13, 9, 7, e.x * 1.8);
      break;
    }
    case 'tanker': {
      const sl = Math.atan(terrainSlope(e.x)); c.rotate(-sl);
      celBox(c, -38, -22, 52, 30, 14, '#D9A441', { shadowFrac: 0.35 });
      const fr = clamp(e.crude / CFG.ENEMY.tanker.crude, 0, 1);
      c.fillStyle = '#14110F'; c.fillRect(-30, -6, 36, 6); c.fillStyle = COL.amber; c.fillRect(-29, -5, 34 * fr, 4);
      c.fillStyle = COL.ink; for (let i = 0; i < 4; i++) polyPath(c, [-34 + i * 12, -22, -28 + i * 12, -22, -32 + i * 12, -16, -38 + i * 12, -16]), c.fill();
      celBox(c, 14, -18, 24, 26, 4, trim || '#8A5A3A');
      drawEye(c, 30, -8, 3.4);
      c.fillStyle = COL.ink; c.fillRect(-36, 8, 72, 5);
      for (let i = 0; i < 4; i++) drawWheel(c, -28 + i * 19, 16, 8, e.x * 1.2);
      break;
    }
    case 'drone': {
      c.strokeStyle = COL.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-16, -8); c.lineTo(16, -8); c.stroke();
      const sp = Math.sin(t * 40) * 9;
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(-16 - Math.abs(sp), -11, Math.abs(sp) * 2, 2); c.fillRect(16 - Math.abs(sp), -11, Math.abs(sp) * 2, 2);
      celBox(c, -10, -8, 20, 14, 4, trim || '#8FA3B8'); drawEye(c, 0, -1, 3, COL.cyan);
      celBox(c, -7, 8, 14, 10, 2, '#C9A24B', { ink: 1.5 }); c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-5, 6); c.lineTo(-5, 8); c.moveTo(5, 6); c.lineTo(5, 8); c.stroke();
      break;
    }
    case 'zeppelin': {
      c.fillStyle = '#E9D9B0'; c.beginPath(); c.ellipse(0, -8, 54, 22, 0, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.ellipse(0, -8, 54, 22, 0, 0, TAU); c.clip(); c.fillStyle = '#C9B48A'; c.fillRect(-60, -2, 120, 30); c.fillStyle = trim || body; c.fillRect(-12, -32, 10, 50); c.fillRect(20, -32, 10, 50); c.fillStyle = '#FFF6E4'; c.fillRect(-50, -26, 100, 3); c.restore();
      c.beginPath(); c.ellipse(0, -8, 54, 22, 0, 0, TAU); ink(c, 2);
      c.fillStyle = body; polyPath(c, [-52, -8, -68, -22, -66, -8, -68, 6]); c.fill(); ink(c, 2);
      celBox(c, -16, 14, 32, 12, 4, '#5E5852'); drawEye(c, 8, 20, 3, COL.amber);
      c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-12, 12); c.lineTo(-14, 6); c.moveTo(12, 12); c.lineTo(14, 6); c.stroke();
      break;
    }
    case 'barricade': {
      const sl = Math.atan(terrainSlope(e.x)); c.rotate(-sl);
      celBox(c, -22, -20, 44, 26, 3, '#8A6248', { shadowFrac: 0.3 });
      c.fillStyle = COL.amber; for (let i = 0; i < 4; i++) polyPath(c, [-20 + i * 11, -18, -14 + i * 11, -18, -18 + i * 11, -10, -24 + i * 11, -10]), c.fill();
      c.strokeStyle = COL.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, 6); c.lineTo(-26, 12); c.moveTo(18, 6); c.lineTo(26, 12); c.moveTo(-12, -20); c.lineTo(-16, -30); c.moveTo(10, -20); c.lineTo(15, -32); c.stroke();
      c.fillStyle = trim || '#5E5852'; c.fillRect(-20, -4, 40, 4);
      break;
    }
    case 'mine': {
      const blink = e.st === 1 || Math.sin(t * 6 + e.seed * 9) > 0.3;
      c.fillStyle = '#4A4440'; c.beginPath(); c.arc(0, 2, 11, Math.PI, 0); c.closePath(); c.fill(); ink(c, 2);
      c.fillStyle = trim || '#241D1A'; c.fillRect(-11, -1, 22, 3);
      c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -7); c.lineTo(-9, -13); c.moveTo(6, -7); c.lineTo(9, -13); c.stroke();
      celCircle(c, 0, -9, 3.5, blink ? COL.red : '#5A2A2A', { ink: 1.2 });
      break;
    }
    case 'mortar': {
      for (let i = -1; i <= 1; i++) celBox(c, -20 + (i + 1) * 13, -6, 14, 9, 4, '#B9A27A', { ink: 1.5 });
      c.save(); c.translate(0, -8); c.rotate(-0.9);
      celBox(c, -16, -6, 30, 12, 3, trim || '#5E5852'); c.fillStyle = COL.ink; c.fillRect(-18, -4, 4, 8); c.restore();
      drawEye(c, 8, -4, 3);
      break;
    }
    default: if (typeof entDrawExtra === 'function') entDrawExtra(c, r, e, t, trim, body);
  }
  c.restore();
  // HP pip for anything damaged
  if (e.hp < e.max && e.t !== 'mine') { const w = 26 * u; c.fillStyle = COL.ink; c.fillRect(x - w / 2 - 1, y - (e.r * z + 13) - 1, w + 2, 5); c.fillStyle = e.elite ? '#FFD76A' : COL.red; c.fillRect(x - w / 2, y - (e.r * z + 13), w * clamp(e.hp / e.max, 0, 1), 3); }
  // mortar telegraph: arc + landing ring
  if (e.t === 'mortar' && (e.st === 1 || (e.st === 2 && e.shellT > 0))) {
    const tx = SX(e.tx), ty = SY(e.ty), pulse = 0.6 + 0.4 * Math.sin(t * 20);
    c.strokeStyle = 'rgba(240,80,60,' + (0.55 + 0.4 * pulse) + ')'; c.lineWidth = 2.5; c.setLineDash([7, 6]);
    c.beginPath(); c.moveTo(x, y - 14 * u); c.quadraticCurveTo((x + tx) / 2, Math.min(y, ty) - 130 * u, tx, ty); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.ellipse(tx, ty, CFG.ENEMY.mortar.aoe * z, CFG.ENEMY.mortar.aoe * z * 0.3, 0, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(240,80,60,' + (0.18 * pulse) + ')'; c.fill();
  }
}
