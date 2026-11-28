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
  if (e.boss) { bossHurt(r, e, dmg, cause); return; }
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
    if (e.elite && !e.boss) eliteStep(r, e, dt);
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

