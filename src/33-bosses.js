// 33-bosses: the four act bosses. Each blocks the road at its act boundary, keeps its damage between runs,
// telegraphs three attacks and has a weak point tied to a mechanic. Hull and weak points are entities in r.ents
// (so every turret, beam and blast works on them); all damage lands on one shared, persistent HP pool.
CFG.ENEMY.bosshull = { name: 'Boss hull', hp: 1, r: 4, scrap: 0 };
CFG.ENEMY.bossweak = { name: 'Boss weak point', hp: 1, r: 1.2, scrap: 0 };
const BOSSES = [
  { id: 'bulwark', name: 'THE IRON BULWARK', half: 9, hover: 0, hull: [2.25, 6.75, 5.2], atk: ['shock', 'volley', 'charge'], muzzle: [-2.25, 11.4], part: 'railgun', chassis: 'skiff',
    next: 'ACT II · GLASS & ASH FLATS', tip: 'NITRO-RAM THE PLOW · METEOR SLAM NEAR IT TO CRACK THE RADAR' },
  { id: 'colossus', name: 'CINDER COLOSSUS', half: 8.25, hover: 0, hull: [1.5, 11.25, 5.7], atk: ['heat', 'volley', 'shock'], muzzle: [-7.5, 9.3], part: 'cryo_core', chassis: 'strider',
    next: 'ACT III · SALT CRUST & RIFT CANYONS', tip: 'ITS COOLING VENTS OPEN AFTER EVERY HEAT WAVE' },
  { id: 'dreadnought', name: 'RIFT DREADNOUGHT', half: 13.5, hover: 6, hull: [-6, 12.6, 6], atk: ['volley', 'swarm', 'shock'], muzzle: [-4.5, 8], part: 'isotope_heart', chassis: 'gyro',
    next: 'ACT IV · SCRAP-STORM BADLANDS', tip: 'GET AIRBORNE: GEYSER STEAM STRIPS ITS SHIELD FAST, GLIDING STRIPS IT SLOWLY' },
  { id: 'citadel', name: 'THE CITADEL WALL', half: 9.75, hover: 0, hull: [0.75, 10.5, 7.5], atk: ['volley', 'pulse', 'swarm'], muzzle: [-6.6, 22.2], part: null, chassis: null,
    next: 'ACT V · THE ENDLESS RIFT', tip: 'SLAM THE RAMPART CANNONS, THEN NITRO-RAM THE GATE' },
];
const BOSS_WARN = { shock: 'SHOCKWAVE · JUMP IT', volley: 'INCOMING SHELLS', charge: 'PLOW CHARGE · NITRO-RAM IT', heat: 'HEAT WAVE', swarm: 'MACHINES DEPLOYED', pulse: 'EM PULSE · GET AIRBORNE' };

function bossMake(r, i) {
  const D = BOSSES[i], B = CFG.BOSS, sv = state.save.boss[D.id] || {}, max = B.hp[D.id], x = ACT_BOUNDS[i + 1], hp = sv.hp != null && !sv.dead ? sv.hp : max;
  const b = {
    d: D, i: i, x: x, front: x - D.half, gy: terrainH(x), max: max, hp: hp, hp0: hp, dead: false, seen: false, on: false, intro: 0, card: 0, cd: 2.2, seq: 0, atk: null, q: [],
    lunge: 0, lv: 0, lt: 0, waves: [], marks: [], ents: null, hitT: 0, fireT: 0, ramAt: -9, band: 0, vent: 0, scram: 0, deadT: 0,
    plow: D.id === 'bulwark' ? max * B.plowHp * (sv.plow == null ? 1 : sv.plow) : 0,
    can: D.id === 'citadel' ? [max * B.cannonHp * (sv.can ? sv.can[0] : 1), max * B.cannonHp * (sv.can ? sv.can[1] : 1)] : null,
    shield: D.id === 'dreadnought' ? B.shieldPool : 0, shieldT: 0,
  };
  r.bosses.push(b); return b;
}
function bossInit(r) {
  r.bosses = []; r.boss = null; r.wrecks = [];
  for (let i = 0; i < BOSSES.length; i++) {
    const sv = state.save.boss[BOSSES[i].id];
    if (sv && sv.dead) { r.wrecks.push({ d: BOSSES[i], x: ACT_BOUNDS[i + 1], dead: true, plow: 0, can: [0, 0], vent: 0 }); continue; }
    if (!r.boss && ACT_BOUNDS[i + 1] - BOSSES[i].half > r.startX + 40) r.boss = bossMake(r, i);
  }
}
function bossZone(r, x0) { const b = r.boss; return x0 > b.front - CFG.BOSS.arena - 60 && x0 < b.x + 90; }
function bossArm(r, b) { // spawn the targetable pieces once the rig is close
  const D = b.d, mk = function (type, role, ox, oy, rad, k) { const e = entSpawn(r, type, b.x + ox, b.gy + oy, { boss: b, role: role, ox: ox, oy: oy, r: rad, k: k || 0 }); e.hp = e.max = 1e9; return e; };
  b.ents = [mk('bosshull', 'hull', D.hull[0], D.hull[1], D.hull[2])];
  if (D.id === 'bulwark') b.ents.push(mk('bossweak', 'radar', 2.25, 12.15, 1.6));
  if (D.id === 'colossus') b.ents.push(mk('bossweak', 'vent', -4.65, 13.8, 2.2));
  if (D.id === 'citadel') { b.ents.push(mk('bossweak', 'can', -4.1, 20.6, 1.8, 0)); b.ents.push(mk('bossweak', 'can', 3.4, 20.6, 1.8, 1)); }
  if (D.id === 'dreadnought' && r.haz) { r.haz.push({ t: 'geyser', x0: b.front - 9, x1: b.front - 1, seed: 0.2, top: 8, lift: 15, pop: 7 }); r.haz.push({ t: 'geyser', x0: b.front - 34, x1: b.front - 27, seed: 0.55, top: 8, lift: 15, pop: 7 }); }
}
function bossApply(r, b, n) {
  if (b.dead || n <= 0) return;
  b.hp -= n; b.hitT = 0.14; r.stat.bossDmg += n; r.stat.dmgDealt += n; r.stat.bossPct = Math.max(r.stat.bossPct || 0, (b.hp0 - Math.max(0, b.hp)) / b.max);
  if (b.hp <= 0) bossBreach(r, b);
}
// Called from hurtEnemy for anything with e.boss: turret fire, beams, blasts.
function bossHurt(r, e, dmg, cause) {
  const b = e.boss, B = CFG.BOSS; if (b.dead) return;
  e.hitT = 0.14;
  let k = 1 - B.armor;
  if (e.role === 'hull') { if (b.d.id === 'bulwark' && b.plow <= 0) k = 0.85; if (b.d.id === 'dreadnought' && b.shield <= 0) k = B.exposed; }
  else if (e.role === 'radar') k = B.shotWeak;
  else if (e.role === 'vent') k = B.ventMult;
  else if (e.role === 'can') { k = 1; b.can[e.k] -= dmg; if (b.can[e.k] <= 0) bossCannonDown(r, b, e); }
  if (b.shield > 0) { k *= 1 - B.shieldBlock; if (r.tick % 20 === 0) fxRing(e.x, e.y, 1, 6, 0.2, COL.cyan); }
  bossApply(r, b, dmg * k);
}
function bossCannonDown(r, b, e) {
  b.can[e.k] = 0; e.dead = true; fxShards(e.x, e.y, 14, 9, '#7A726A'); fxSmoke(e.x, e.y, 8, 0, 2); hitStop(5); addTrauma(0.4); sfx('boomS');
  stamp(b.can[0] <= 0 && b.can[1] <= 0 ? 'CANNONS DOWN · NITRO-RAM THE GATE' : 'RAMPART CANNON DOWN', COL.amber, { size: 18, y: 130, life: 1.6 });
}
function bossSlam(r, x, gy, radius, dmg) {
  const b = r.boss, B = CFG.BOSS; if (!b || b.dead || !b.ents || Math.abs(x - (b.front - b.lunge)) > radius + 5) return;
  if (b.d.id === 'bulwark') { bossApply(r, b, dmg * B.slamMult); stamp('RADAR CRACKED', COL.amber, { size: 18, y: 130, life: 1 }); fxSparks(b.x + 2.25, b.gy + 12, 12, 9, COL.cyan); }
  else if (b.d.id === 'citadel' && (b.can[0] > 0 || b.can[1] > 0)) { for (const e of b.ents) if (e.role === 'can' && !e.dead) { const n = dmg * B.slamMult; bossApply(r, b, n); b.can[e.k] -= n; fxSparks(e.x, e.y, 8, 8, COL.amber); if (b.can[e.k] <= 0) bossCannonDown(r, b, e); } }
  else bossApply(r, b, dmg * (1 - B.armor));
}
function bossBlast(r, x, y, aoe, dmg) { /* blasts already hit the hull/weak entities through r.ents */ }
function bossHitTest(r, p) { return false; }
function bossRam(r, b, sp) {
  const m = r.mech, st = r.stats, B = CFG.BOSS, nitro = m.mix === 2 && m.throttling;
  let dmg = st.ramDmg * (nitro ? CFG.MIX[2].ram : 1) * (1 + sp * 0.03), k = 1 - B.armor, weak = false;
  if (b.d.id === 'bulwark' && b.plow > 0 && nitro) { k = B.ramMult; weak = true; }
  if (b.d.id === 'citadel' && b.can[0] <= 0 && b.can[1] <= 0 && nitro) { k = B.ramMult; weak = true; }
  dmg *= k; r.stat.rams = (r.stat.rams || 0) + 1;
  fxSparks(m.x + st.hullW * 0.5, m.y, weak ? 16 : 6, 9, COL.amber); addTrauma(weak ? 0.5 : 0.2); sfx('clunk'); if (weak) { hitStop(4); sfx('slam'); }
  if (b.d.id === 'bulwark' && weak) { b.plow -= dmg; if (b.plow <= 0) { b.plow = 0; fxShards(b.front, b.gy + 3, 22, 11, '#9C4E28'); hitStop(6); stamp('PLOW BROKEN · HULL EXPOSED', COL.amber, { size: 20, y: 130, life: 1.6 }); } }
  bossApply(r, b, dmg);
}
function bossShell(r, b, k) {
  const D = b.d, B = CFG.BOSS, m = r.mech, T = D.id === 'dreadnought' ? 1.0 : 1.25;
  let ox = b.x + D.muzzle[0] - b.lunge, oy = b.gy + D.muzzle[1];
  if (D.id === 'dreadnought') ox += (k % 4) * 3.9; else if (D.id === 'citadel') { const live = b.can[0] > 0 ? (b.can[1] > 0 ? k % 2 : 0) : 1; ox += live * 7.5; }
  const tx = clamp(m.x + clamp(m.vx, -6, 18) * T * (0.4 + 0.6 * r.rng()) + (r.rng() - 0.5) * 7, b.front - 75, b.front - b.lunge - 2), ty = terrainH(tx);
  const q = projSpawn(4, ox, oy, (tx - ox) / T, (ty - oy) / T + 0.5 * 14 * T, B.shellDmg * (1 + b.i * 0.25), T + 0.4, true); q.g = 14; q.aoe = B.shellAoe; q.col = D.id === 'colossus' ? COL.amber : COL.red;
  b.marks.push({ x: tx, t: T }); fxFlame(ox, oy, -3, 2, 0.5); if (k % 2 === 0) sfx('shot');
}
function bossAttack(r, b) {
  const D = b.d, B = CFG.BOSS;
  let k = D.atk[b.seq++ % D.atk.length];
  if (k === 'charge' && b.plow <= 0) k = 'shock';
  if (k === 'volley' && D.id === 'citadel' && b.can[0] <= 0 && b.can[1] <= 0) k = 'pulse';
  if (k === 'swarm') { let n = 0; for (const e of r.ents) if (!e.dead && !e.boss) n++; if (n > 6) k = D.id === 'citadel' ? 'pulse' : 'shock'; }
  if (k === 'heat') b.band = r.rng() < 0.6 ? 0 : 1;
  b.atk = { k: k, t: k === 'volley' ? 0.6 : k === 'swarm' ? 0.8 : k === 'pulse' || k === 'heat' ? 1.0 : 0.9 };
  sfx('warn'); stamp(k === 'heat' ? (b.band ? 'HEAT WAVE HIGH · STAY LOW' : 'HEAT WAVE LOW · GET AIRBORNE') : BOSS_WARN[k], COL.red, { size: 16, y: 186, life: 1.1 });
}
function bossFire(r, b) {
  const D = b.d, B = CFG.BOSS, m = r.mech, k = b.atk.k, alt = mechAlt(r), tier = 1 + b.i * 0.25;
  if (k === 'shock') { b.waves.push({ x: b.front - b.lunge - 0.5, hit: false }); if (D.id !== 'bulwark') b.q.push({ t: 0.75, k: 'wave' }); sfx('slam'); addTrauma(0.3); fxDust(b.front, b.gy, 14, 5); }
  else if (k === 'volley') { const n = D.id === 'bulwark' ? 4 : D.id === 'colossus' ? 5 : D.id === 'dreadnought' ? 6 : (b.can[0] > 0 ? 3 : 0) + (b.can[1] > 0 ? 3 : 0); for (let i = 0; i < n; i++) b.q.push({ t: i * 0.22, k: 'shell', n: i }); }
  else if (k === 'charge') { b.lv = B.chargeLen / 0.5; b.lt = 0.5; sfx('horn'); }
  else if (k === 'heat') {
    const hit = b.band === 0 ? alt < 3 : (alt > 4 && alt < 16);
    if (hit && m.x > b.front - B.arena) { m.heat = Math.min(CFG.HEAT.max, m.heat + B.heatAdd); damageMech(r, B.heatDmg * tier, 'front'); }
    b.fireT = 0.35; b.vent = B.ventOpen; sfx('steam'); addTrauma(0.25); flash(0.3, COL.amber); stamp('VENTS OPEN · FIRE!', COL.cyan, { size: 16, y: 130, life: 1.2 });
  } else if (k === 'swarm') { const g = b.gy + 0.7; if (D.id === 'citadel') { entSpawn(r, 'latcher', b.front - 3, g); entSpawn(r, 'latcher', b.front - 6, g); } else for (let i = 0; i < 3; i++) entSpawn(r, 'raider', b.front - 3 - i * 3, g); sfx('klaxon'); }
  else if (k === 'pulse') {
    if (alt < 0.8 && m.x > b.front - B.arena) { m.cap = 0; b.scram = B.scram; damageMech(r, B.pulseDmg * tier, 'front'); stamp('SCRAMBLED', COL.cyan, { size: 18, y: 130, life: 1 }); }
    b.fireT = 0.35; sfx('zap'); flash(0.35, COL.cyan); addTrauma(0.3);
  }
  b.atk = null; b.cd = B.cd * (0.7 + 0.5 * b.hp / b.max);
}
function bossStep(r, dt) {
  const b = r.boss, B = CFG.BOSS, m = r.mech, st = r.stats; if (!b) return;
  if (b.dead) { b.deadT += dt; if (b.card > 0) b.card -= dt; if (m.x > b.x + 60 && b.i + 1 < BOSSES.length) r.boss = bossMake(r, b.i + 1); return; }
  const dist = b.front - m.x;
  if (dist > 220) return;
  if (!b.ents || r.ents.indexOf(b.ents[0]) < 0) { if (b.ents) for (const e of b.ents) e.dead = true; bossArm(r, b); }
  if (!b.seen && dist < B.introDist) { b.seen = true; b.intro = B.introTime; sfx('klaxon'); sfx('warn'); addTrauma(0.3); }
  if (b.intro > 0) b.intro -= dt;
  if (b.hitT > 0) b.hitT -= dt; if (b.fireT > 0) b.fireT -= dt; if (b.scram > 0) { b.scram -= dt; r.storm = 1; }
  // lunge (plow charge): out fast, hold, back slow
  if (b.lt > 0) { b.lt -= dt; b.lunge += b.lv * dt; if (b.lt <= 0) { if (b.lv > 0) { b.lv = 0; b.lt = 0.25; b.back = true; } else if (b.back) { b.back = false; b.lv = -B.chargeLen / 1.4; b.lt = 1.4; } else { b.lv = 0; b.lunge = 0; } } }
  // pieces follow the body; vents only count while open
  for (const e of b.ents) { e.x = b.x + e.ox - b.lunge; e.y = b.gy + e.oy; if (e.role === 'vent') e.noHit = !(b.vent > 0); }
  if (b.vent > 0) b.vent -= dt;
  // the road is blocked: nothing passes the front
  const lim = b.front - b.lunge - st.hullW * 0.5 - 0.2;
  if (m.x > lim) {
    const sp = m.grounded ? m.s : m.vx, charging = b.lv > 0;
    m.x = lim;
    if (charging && !(m.mix === 2 && m.throttling) && mechAlt(r) < 3) { damageMech(r, B.chargeDmg, 'front'); addTrauma(0.5); if (m.grounded) m.s = -12; else m.vx = -10; b.ramAt = r.time; }
    else {
      if ((sp > 3 || charging) && r.time - b.ramAt > 0.45) { b.ramAt = r.time; bossRam(r, b, Math.max(sp, charging ? 14 : 0)); }
      if (m.grounded) m.s = -Math.min(B.wallShove, 2 + Math.max(0, sp) * 0.5); else m.vx = Math.min(m.vx, -B.wallShove * 0.5);
    }
  }
  // Rift Dreadnought: airtime in a geyser strips the shield; it comes back after a delay
  if (b.d.id === 'dreadnought') {
    if (b.shield > 0) { const air = !m.grounded && dist < 60 ? (r.updraft > 0 ? 1 : mechAlt(r) > 4 ? B.stripGlide : 0) : 0; if (air > 0) { b.shield -= B.strip * air * dt; if (b.shield <= 0) { b.shield = 0; b.shieldT = B.shieldRegenDelay; stamp('SHIELD DOWN · OPEN FIRE', COL.cyan, { size: 20, y: 130, life: 1.4 }); sfx('zap'); hitStop(4); flash(0.3, COL.cyan); } } }
    else { b.shieldT -= dt; if (b.shieldT <= 0) { b.shield = B.shieldPool; stamp('SHIELD DOME UP', COL.red, { size: 16, y: 130, life: 1 }); sfx('warn'); } }
  }
  // queued shells / second shockwaves
  for (let i = b.q.length - 1; i >= 0; i--) { const q = b.q[i]; q.t -= dt; if (q.t <= 0) { if (q.k === 'shell') bossShell(r, b, q.n); else b.waves.push({ x: b.front - b.lunge - 0.5, hit: false }); b.q.splice(i, 1); } }
  for (let i = b.marks.length - 1; i >= 0; i--) { b.marks[i].t -= dt; if (b.marks[i].t <= 0) b.marks.splice(i, 1); }
  // shockwaves roll down the arena; jump them
  for (let i = b.waves.length - 1; i >= 0; i--) {
    const w = b.waves[i]; w.x -= B.shockV * dt;
    if (!w.hit && Math.abs(w.x - m.x) < 1.3 && mechAlt(r) < 1.0) { w.hit = true; damageMech(r, B.shockDmg * (1 + b.i * 0.25), 'front'); if (m.grounded) m.s *= 0.6; addTrauma(0.3); }
    if (r.tick % 6 === 0) fxDust(w.x, terrainH(w.x), 2, 3);
    if (w.x < b.front - B.arena - 20) b.waves.splice(i, 1);
  }
  // attack clock: only while the rig is in the arena
  b.on = dist < B.arena;
  if (b.atk) { b.atk.t -= dt; if (b.atk.t <= 0) bossFire(r, b); }
  else if (b.on && b.intro <= 0) { b.cd -= dt; if (b.cd <= 0 && b.lt <= 0) bossAttack(r, b); }
  if (b.hp < b.max * 0.5 && r.tick % 24 === 0) fxSmoke(b.x + (r.rng() - 0.5) * b.d.half, b.gy + b.d.hover + 6 + r.rng() * 3, 1, 0, 1.5);
}
function bossBreach(r, b) {
  const B = CFG.BOSS, k = b.i + 1;
  b.dead = true; b.hp = 0; b.atk = null; b.q.length = 0; b.waves.length = 0; b.marks.length = 0; b.lunge = 0; b.lt = 0; b.card = 3.2;
  if (b.ents) for (const e of b.ents) e.dead = true;
  r.stat.scrap += B.reward.scrap * k; r.stat.volt += B.reward.volt * k; r.stat.slag += B.reward.slag * k; r.stat.bossKills = (r.stat.bossKills || 0) + 1; r.stat.bossPct = Math.max(r.stat.bossPct || 0, b.hp0 / b.max);
  hitStop(11); slowMo(0.35, 0.35); addTrauma(0.9); flash(1, '#FFFFFF'); sfx('big'); sfx('wreck'); sfx('stinger');
  for (let i = 0; i < 5; i++) { const x = b.x + (i - 2) * b.d.half * 0.4, y = b.gy + b.d.hover + 2 + (i % 3) * 3; fxShards(x, y, 12, 13, '#7A726A'); fxRing(x, y, 1, 26, 0.6, COL.amber); fxSmoke(x, y, 8, 0, 3); }
  stamp(b.d.name + ' BREACHED', COL.amber, { size: 30, y: 120, life: 3, sub: b.d.next });
}
// Run end: keep the damage, pay the breach, unlock the drop beacon / chassis / part.
function bossSettle(r, row, unlocks) {
  const s = state.save;
  for (const b of r.bosses) {
    if (!b.seen) continue;
    const B = CFG.BOSS, sv = { hp: Math.max(0, Math.round(b.hp)), dead: b.dead };
    if (b.d.id === 'bulwark') sv.plow = clamp(b.plow / (b.max * B.plowHp), 0, 1);
    if (b.can) sv.can = [clamp(b.can[0] / (b.max * B.cannonHp), 0, 1), clamp(b.can[1] / (b.max * B.cannonHp), 0, 1)];
    const was = s.boss[b.d.id]; s.boss[b.d.id] = sv;
    if (b.dead && !(was && was.dead)) {
      unlocks.push(b.d.name + ' BREACHED');
      const bx = b.x + 40; if (s.beacons.indexOf(bx) < 0) { s.beacons.push(bx); unlocks.push('DROP BEACON: ' + b.d.next); }
      if (b.d.chassis && !s.chassisUnlocked[b.d.chassis]) { s.chassisUnlocked[b.d.chassis] = true; unlocks.push('NEW CHASSIS: ' + CHASSIS[b.d.chassis].name); }
      if (b.d.part && !s.blueprints[b.d.part]) { s.blueprints[b.d.part] = 1; unlocks.push('NEW PART: ' + PARTS[b.d.part].name); }
    }
  }
  s.totals.bossDmg = (s.totals.bossDmg || 0) + (r.stat.bossDmg || 0);
}

// ---------------- art ----------------
function bossSoot(x, w, h) { x.save(); x.globalCompositeOperation = 'source-atop'; pchecker(x, 0, 0, w, h, K.soot); for (let i = 0; i < 26; i++) pr(x, hash2(i, 3) * w, hash2(i, 5) * h, 6 + hash2(i, 7) * 14, 3 + hash2(i, 9) * 8, K.soot); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) pr(x, hash2(i, 13) * w, hash2(i, 15) * h * 0.5, 8 + hash2(i, 17) * 16, 6 + hash2(i, 19) * 12, '#000'); x.restore(); pxDropLoose(x.canvas); }
// Boss art is authored on a 1x grid and painted at BSC so edges, outlines, bevels and rust stay native-resolution pixels.
const BSC = 1.5;
function _q(v) { return Math.round(v * BSC); }
function qr(c, x, y, w, h, col) { pr(c, _q(x), _q(y), _q(x + w) - _q(x), _q(y + h) - _q(y), col); }
function qd(c, x, y, col) { pr(c, _q(x), _q(y), _q(x + 1) - _q(x), _q(y + 1) - _q(y), col); }
function qpoly(c, pts, col) { const o = []; for (let i = 0; i < pts.length; i++) o.push(_q(pts[i])); ppoly(c, o, col); }
function qline(c, x0, y0, x1, y1, col, th) { pline(c, _q(x0), _q(y0), _q(x1), _q(y1), col, Math.max(1, _q(th || 1))); }
function qdisc(c, cx, cy, r, col) { pdisc(c, _q(cx), _q(cy), _q(r), col); }
function qbox(c, x, y, w, h, base, hi, sh, o) { pbox(c, _q(x), _q(y), _q(x + w) - _q(x), _q(y + h) - _q(y), base, hi, sh, o); }
function qrust(c, x, y, w, h, seed, amt) { prust(c, _q(x), _q(y), _q(w), _q(h), seed, amt); }
function bossSpr(b, f) {
  const id = b.d.id, wr = b.dead ? 1 : 0;
  if (id === 'bulwark') {
    const pl = b.plow > 0 && !wr ? 1 : 0;
    return finSpr('boss|bul|' + f + pl + wr, 288, 216, function (x) {
      qpoly(x, [34, 116, 180, 116, 190, 128, 184, 144, 30, 144, 24, 130], K.i1);            // track housing
      qr(x, 36, 74, 148, 44, K.i3); qpoly(x, [58, 74, 72, 42, 168, 42, 176, 74], K.i4);     // hull + casemate
      qr(x, 146, 12, 10, 30, K.i2); qr(x, 162, 20, 8, 22, K.i2);                             // stacks
      qr(x, 118, 20, 4, 22, K.i5); qpoly(x, [102, 6, 138, 12, 124, 24, 112, 22], K.b2);      // radar mast + dish
      qline(x, 100, 40, 76, 24, K.i2, 6); qr(x, 94, 34, 16, 8, K.i2);                        // scrap launcher
      if (pl) { qline(x, 36, 84, 20, 76, K.i5, 4); qline(x, 36, 108, 20, 118, K.i5, 4); qpoly(x, [14, 54, 30, 54, 30, 140, 4, 140, 0, 128, 6, 100, 10, 74], K.r2); }
      else { qline(x, 36, 84, 25, 80, K.i5, 4); qline(x, 36, 108, 27, 112, K.i5, 4); qpoly(x, [22, 94, 32, 90, 32, 122, 25, 116], K.r1); }
    }, function (x) {
      for (let i = 0; i < 6; i++) { const cx = 46 + i * 27; qdisc(x, cx, 130, 10, K.soot); qdisc(x, cx, 130, 8, K.i2); qdisc(x, cx, 130, 3, K.i5); qd(x, cx, 130, K.soot); }
      for (let xx = 30 + f * 3; xx < 184; xx += 6) qr(x, xx, 141, 3, 3, K.soot); qr(x, 34, 116, 146, 2, K.i0);
      for (const xx of [36, 73, 110, 147]) qbox(x, xx, 78, 37, 30, K.i3, K.i4, K.i2, { rivets: true });
      qr(x, 36, 108, 148, 6, K.soot); for (let xx = 38; xx < 182; xx += 8) qr(x, xx, 109, 4, 4, K.b3);
      qr(x, 72, 54, 30, 6, K.soot); qr(x, 76, 55, 8, 4, wr ? K.i0 : K.red); if (!wr) qd(x, 77, 55, K.wh);
      qr(x, 108, 44, 1, 30, K.i2); qr(x, 140, 44, 1, 30, K.i2); qr(x, 66, 64, 108, 1, K.i5);
      qr(x, 146, 16, 10, 2, K.b1); qr(x, 162, 24, 8, 2, K.b1); qr(x, 145, 10, 12, 3, K.soot); qr(x, 161, 18, 10, 3, K.soot);
      qr(x, 115, 11, 9, 7, K.soot); qr(x, 116, 12, 7, 5, wr ? K.i0 : f ? K.cyh : K.cy);
      qrust(x, 36, 44, 148, 66, 11, 0.02);
      if (pl) { for (let yy = 58; yy < 134; yy += 10) qr(x, 26, yy, 3, 5, K.b3); for (let i = 0; i < 5; i++) qr(x, 3 + i * 5, 137, 3, 6, K.i5); qr(x, 13, 60, 2, 72, K.r4); qrust(x, 2, 56, 28, 82, 5, 0.06); }
      if (wr) bossSoot(x, 288, 216);
    });
  }
  if (id === 'colossus') {
    const op = b.vent > 0 && !wr ? 1 : 0;
    return finSpr('boss|col|' + f + op + wr, 264, 312, function (x) {
      qr(x, 18, 192, 56, 16, K.i2); qr(x, 100, 192, 56, 16, K.i2); qr(x, 30, 126, 30, 68, K.i3); qr(x, 112, 126, 30, 68, K.i3);   // feet + legs
      qr(x, 36, 108, 112, 20, K.i2);                                                                                                // pelvis
      qpoly(x, [22, 42, 150, 42, 162, 62, 162, 110, 18, 110, 12, 62], K.r1);                                                        // boiler
      qr(x, 40, 20, 40, 24, K.i4);                                                                                                  // head
      qr(x, 100, 6, 12, 38, K.i2); qr(x, 118, 12, 12, 32, K.i2); qr(x, 136, 0, 12, 44, K.i2);                                       // chimneys
      qr(x, 0, 60, 14, 52, K.i3); qr(x, 0, 110, 20, 20, K.i2);                                                                      // slag arm
    }, function (x) {
      for (const cx of [45, 127]) { qdisc(x, cx, 152, 10, K.soot); qdisc(x, cx, 152, 8, K.b1); qdisc(x, cx, 152, 3, K.b3); qr(x, cx - 12, 132, 3, 56, K.i5); qr(x, cx + 10, 170, 3, 22, K.i1); }
      for (const fx of [18, 100]) { qr(x, fx, 204, 56, 2, K.soot); for (let i = 0; i < 4; i++) qr(x, fx + 2 + i * 14, 198, 8, 3, K.i4); }
      for (const yy of [50, 100]) { qr(x, 14, yy, 148, 2, K.r0); for (let xx = 20; xx < 160; xx += 10) qd(x, xx, yy - 1, K.b3); }
      qr(x, 62, 62, 52, 34, K.soot); qr(x, 65, 65, 46, 28, wr ? K.i0 : f ? K.am : K.r4); if (!wr) qr(x, 70, 72, 36, 14, f ? K.wh : K.am); for (let xx = 70; xx < 108; xx += 9) qr(x, xx, 64, 3, 30, K.soot);
      qbox(x, 20, 50, 36, 22, K.i1, K.i3, K.soot); for (let j = 0; j < 4; j++) qr(x, 23, 53 + j * 4, 30, 2, op ? (f ? K.wh : K.b4) : K.i0); if (op) { qr(x, 19, 49, 38, 1, K.am); qr(x, 19, 72, 38, 1, K.am); }
      qbox(x, 124, 60, 30, 20, K.i1, K.i3, K.soot); for (let j = 0; j < 4; j++) qr(x, 127, 63 + j * 4, 24, 2, K.i0);
      qr(x, 44, 28, 24, 7, K.soot); qr(x, 47, 29, 9, 5, wr ? K.i0 : K.red); if (!wr) qd(x, 48, 29, K.wh);
      for (const c of [[100, 6], [118, 12], [136, 0]]) { qr(x, c[0] - 1, c[1], 14, 3, K.soot); qr(x, c[0], c[1] + 8, 12, 2, K.b1); }
      qr(x, 2, 112, 16, 3, K.b3); qr(x, 4, 122, 12, 6, wr ? K.i0 : K.am);
      qrust(x, 14, 44, 148, 64, 23, 0.03); if (wr) bossSoot(x, 264, 312);
    });
  }
  if (id === 'dreadnought') {
    return finSpr('boss|dre|' + f + wr, 432, 192, function (x) {
      qpoly(x, [4, 58, 40, 34, 236, 28, 276, 42, 284, 62, 252, 84, 52, 90, 14, 76], K.u1);         // hull
      qr(x, 150, 10, 56, 22, K.u2); qr(x, 172, 0, 4, 12, K.i5);                                    // bridge + mast
      qpoly(x, [262, 32, 288, 4, 288, 54, 272, 48], K.r1);                                         // tail fin
      for (let i = 0; i < 4; i++) qline(x, 78 + i * 44, 84, 64 + i * 44, 108, K.i2, 6);            // broadside barrels
      for (let i = 0; i < 3; i++) qr(x, 96 + i * 60, 82, 28, 20, K.i3);                            // lift pods
      qpoly(x, [0, 60, 24, 50, 24, 74], K.r2);                                                     // prow ram
    }, function (x) {
      qr(x, 30, 50, 240, 1, K.u3); qr(x, 24, 68, 250, 1, K.u0); for (let xx = 48; xx < 260; xx += 30) qr(x, xx, 36, 1, 50, K.u0);
      for (let xx = 60; xx < 250; xx += 20) { qr(x, xx, 56, 5, 4, K.soot); if (!wr) qr(x, xx + 1, 57, 3, 2, K.am); }
      qr(x, 154, 16, 34, 7, K.soot); qr(x, 156, 17, 30, 5, wr ? K.i0 : K.cy); if (!wr) qr(x, 158, 18, 6, 1, K.wh);
      qr(x, 28, 56, 11, 8, K.soot); qr(x, 30, 58, 6, 4, wr ? K.i0 : K.red); if (!wr) qd(x, 31, 58, K.wh);
      for (let i = 0; i < 4; i++) qr(x, 61 + i * 44, 106, 6, 4, K.soot);
      for (let yy = 12; yy < 50; yy += 10) qr(x, 276, yy, 10, 4, K.b3);
      if (!wr) for (let i = 0; i < 3; i++) { qr(x, 100 + i * 60, 102, 20, f ? 12 : 7, K.am); qr(x, 104 + i * 60, 102, 12, f ? 7 : 3, K.wh); }
      qrust(x, 20, 36, 250, 50, 31, 0.02); if (wr) bossSoot(x, 432, 192);
    });
  }
  const c0 = b.can && b.can[0] > 0 && !wr ? 1 : 0, c1 = b.can && b.can[1] > 0 && !wr ? 1 : 0, open = !c0 && !c1 && !wr ? 1 : 0;
  return finSpr('boss|cit|' + f + c0 + c1 + wr, 312, 384, function (x) {
    qr(x, 22, 58, 186, 198, K.i2); for (let i = 0; i < 8; i++) qr(x, 22 + i * 24, 44, 14, 14, K.i2);     // wall + battlements
    qr(x, 160, 10, 40, 48, K.i3); qr(x, 178, 0, 4, 10, K.i5);                                            // emitter tower
    qr(x, 4, 150, 22, 106, K.r1); qr(x, 0, 144, 30, 8, K.i4);                                            // gate slab + lintel
    for (let k = 0; k < 2; k++) { const cx = 60 + k * 80; if (k ? c1 : c0) { qr(x, cx - 12, 32, 24, 14, K.i4); qline(x, cx - 6, 36, cx - 28, 20, K.i3, 6); } else qr(x, cx - 10, 40, 20, 6, K.i1); }
  }, function (x) {
    for (let j = 0; j < 12; j++) { const yy = 62 + j * 16; qr(x, 23, yy, 184, 1, K.i0); for (let xx = 34 + ((j & 1) ? 12 : 0); xx < 206; xx += 24) qr(x, xx, yy, 1, 16, K.i0); qr(x, 23, yy + 1, 184, 1, K.i3); }
    qbox(x, 96, 116, 44, 140, K.i3, K.i4, K.i1, { rivets: true }); qr(x, 104, 130, 28, 6, K.soot); qr(x, 108, 131, 9, 4, wr ? K.i0 : K.red); if (!wr) qd(x, 109, 131, K.wh);
    for (let yy = 158; yy < 250; yy += 14) { qr(x, 6, yy, 18, 5, K.b3); qr(x, 6, yy + 5, 18, 2, K.soot); }
    qr(x, 24, 150, 2, 106, open ? (f ? K.wh : K.am) : K.soot); for (const yy of [160, 200, 240]) qr(x, 20, yy, 8, 5, K.i5);
    for (const yy of [18, 30, 42]) qr(x, 158, yy, 44, 3, K.b1); qr(x, 174, 0, 12, 8, K.soot); qr(x, 175, 1, 10, 6, wr ? K.i0 : f ? K.cyh : K.cy);
    qr(x, 166, 24, 8, 5, K.soot); qr(x, 186, 36, 8, 5, K.soot); if (!wr) { qd(x, 168, 26, K.am); qd(x, 188, 38, K.am); }
    for (let k = 0; k < 2; k++) { const cx = 60 + k * 80; if (k ? c1 : c0) { qr(x, cx - 31, 16, 5, 7, K.soot); qr(x, cx - 10, 42, 20, 2, K.b1); } else { qr(x, cx - 8, 36, 4, 5, K.soot); qr(x, cx + 2, 34, 3, 7, K.soot); } }
    qrust(x, 22, 58, 186, 198, 41, 0.012); if (wr) bossSoot(x, 312, 384);
  });
}
function bossDrawOne(cc, b, k, live) {
  const f = (state.frame >> 3) & 1, cv = bossSpr(b, f);
  let x = AXw(b.x - (b.lunge || 0)), y = AYw(b.gy == null ? terrainH(b.x) : b.gy) - Math.round(b.d.hover * AZ());
  if (live && motionOK()) {
    if (b.d.hover) y += Math.round(Math.sin(state.t * 1.6) * 2);
    if (b.hitT > 0 || (b.atk && b.atk.t < 0.9)) { x += (state.frame & 1) ? 1 : -1; if (b.hitT > 0) y += ((state.frame >> 1) & 1) ? 1 : 0; }
  }
  drawSpr(cc, cv, x, y, { scale: k, ay: cv.height });
  return y;
}
function bossDraw(c, r) {
  const k = AZ() / AM, z = AZ();
  for (const w of r.wrecks) { const sx = SX(w.x); if (sx > -400 && sx < CFG.W + 400) art(c, function (cc) { bossDrawOne(cc, w, k, false); }); }
  const b = r.boss; if (!b) return; const sx = SX(b.x); if (sx < -500 || sx > CFG.W + 600) return;
  const B = CFG.BOSS, on = (state.frame >> 2) & 1, gyA = AYw(b.gy);
  art(c, function (cc) {
    const top = bossDrawOne(cc, b, k, !b.dead);
    if (b.dead) return;
    if (b.shield > 0) { // dome: a dotted ring that thins as it is stripped
      const cx = AXw(b.x), cy = AYw(b.gy + 12.6), R = Math.round(15.5 * z), n = 44, fr = b.shield / B.shieldPool;
      for (let i = 0; i < n; i++) { if (i / n > fr && ((i + state.frame) & 3)) continue; const a = i * TAU / n + state.t * 0.5; pr(cc, cx + Math.round(Math.cos(a) * R), cy + Math.round(Math.sin(a) * R * 0.62), 2, 2, (i + on) & 1 ? K.cy : K.cyh); }
    }
    const a = b.atk, x1 = AXw(b.front - b.lunge), x0 = AXw(b.front - B.arena);
    if (a && a.k === 'shock') for (let xx = x1 - 8 - on * 6; xx > x0; xx -= 12) { pr(cc, xx, gyA - 2, 6, 2, K.red); pd(cc, xx + 1, gyA - 4, K.rdh); pd(cc, xx, gyA - 3, K.rdh); }
    if (a && a.k === 'charge') { const xc = AXw(b.front - B.chargeLen); pchecker(cc, xc, gyA - 4, x1 - xc, 4, K.red); for (let xx = xc + on * 4; xx < x1; xx += 8) pr(cc, xx, gyA - 6, 4, 1, K.rdh); }
    if ((a && a.k === 'heat') || (b.fireT > 0 && b.d.id === 'colossus')) {
      const y0 = b.band === 0 ? AYw(b.gy + 3) : AYw(b.gy + 16), y1 = b.band === 0 ? gyA : AYw(b.gy + 4);
      if (b.fireT > 0) { pr(cc, x0, y0, x1 - x0, y1 - y0, K.am); pchecker(cc, x0, y0, x1 - x0, y1 - y0, K.wh); }
      else { for (let xx = x0 + on * 4; xx < x1; xx += 8) { pr(cc, xx, y0, 4, 1, K.red); pr(cc, xx, y1 - 1, 4, 1, K.red); } pchecker(cc, x0, y0 + 1, x1 - x0, y1 - y0 - 2, K.r1); }
    }
    if ((a && a.k === 'pulse') || (b.fireT > 0 && b.d.id === 'citadel')) {
      const cx = AXw(b.x + 6.9), cy = top + Math.round(6 * k), u = b.fireT > 0 ? 1 : 1 - a.t, R = Math.round((6 + u * 90) * z * 0.6), n = 40;
      for (let i = 0; i < n; i++) { if ((i + on) & 1) continue; const an = i * TAU / n; pr(cc, cx + Math.round(Math.cos(an) * R), cy + Math.round(Math.sin(an) * R * 0.7), 2, 2, b.fireT > 0 ? K.wh : K.cy); }
      if (a) for (let xx = x0 + on * 4; xx < x1; xx += 8) pr(cc, xx, gyA - 2, 4, 1, K.cy);
    }
    if (a && (a.k === 'volley' || a.k === 'swarm') && on) { const mx = AXw(b.x + b.d.muzzle[0]), my = AYw(b.gy + b.d.muzzle[1]); pr(cc, mx - 3, my - 3, 6, 6, K.am); pr(cc, mx - 1, my - 1, 3, 3, K.wh); }
    for (const w of b.waves) { const wx = AXw(w.x), gy = AYw(terrainH(w.x)), h = Math.max(4, Math.round(1.1 * z)); pr(cc, wx - 2, gy - h, 5, h, K.s5); pr(cc, wx - 5, gy - (h * 0.6 | 0), 3, h * 0.6 | 0, K.s4); pr(cc, wx + 3, gy - (h * 0.7 | 0), 3, h * 0.7 | 0, K.s3); pr(cc, wx - 1, gy - h - 2, 3, 2, K.wh); pr(cc, wx + 6, gy - (h * 0.3 | 0), 4, h * 0.3 | 0, K.s2); }
    const rx = Math.round(B.shellAoe * z);
    for (const mk of b.marks) { const tx = AXw(mk.x), ty = AYw(terrainH(mk.x)); for (let i = 0; i < 16; i++) { if ((i + on) & 1) continue; const an = i * TAU / 16; pr(cc, tx + Math.round(Math.cos(an) * rx), ty + Math.round(Math.sin(an) * rx * 0.3), 2, 1, K.rdh); } pr(cc, tx - 1, ty - 1, 2, 2, K.red); }
  });
}
// Front layer: scarred HP bar, WARNING intro, breach title card.
function bossDrawFront(c, r) {
  const b = r.boss; if (!b || !b.seen) return;
  const B = CFG.BOSS, W = 300, X = (PIX.W - W) >> 1, Y = 44;
  if (!b.dead) {
    art(c, function (cc) {
      pr(cc, X - 2, Y - 2, W + 4, 10, K.soot); pr(cc, X - 1, Y - 1, W + 2, 8, K.i1); pr(cc, X, Y, W, 6, K.dk);
      const wh = Math.round(W * clamp(b.hp / b.max, 0, 1)), w0 = Math.round(W * b.hp0 / b.max);
      pr(cc, X, Y, wh, 6, K.red); pr(cc, X, Y, wh, 2, K.rdh); pr(cc, X + wh, Y, w0 - wh, 6, K.r0);
      pchecker(cc, X + w0, Y, W - w0, 6, K.i3); for (let i = 1; i < 10; i++) pr(cc, X + i * 30, Y + 4, 1, 2, K.soot);  // old scars are hatched out
      if (b.d.id === 'dreadnought') { pr(cc, X - 1, Y + 9, W + 2, 4, K.soot); pr(cc, X, Y + 10, Math.round(W * b.shield / B.shieldPool), 2, K.cy); }
      if (b.d.id === 'bulwark' && b.plow > 0) { pr(cc, X - 1, Y + 9, 82, 4, K.soot); pr(cc, X, Y + 10, Math.round(80 * b.plow / (b.max * B.plowHp)), 2, K.am); }
    });
    txt(c, b.d.name, CFG.W / 2 - 200, Y / PIX.s - 20, 400, 16, { size: 12, align: 'center', weight: 900, color: COL.white, stroke: COL.ink, strokeW: 4 });
    if (b.hp0 < b.max) txt(c, 'SCARRED', (X + W) / PIX.s - 70, Y / PIX.s + 11, 70, 10, { size: 9, align: 'right', weight: 800, color: '#BDB3A4', stroke: COL.ink, strokeW: 3 });
  }
  if (b.intro > 0 || b.card > 0) {
    const hgt = 46, off = (state.frame >> 1) % 16, warn = b.intro > 0;
    art(c, function (cc) {
      for (const y of [0, PIX.H - hgt]) { pr(cc, 0, y, PIX.W, hgt, K.soot); if (warn) for (let xx = -32 + off; xx < PIX.W + 16; xx += 16) { ppoly(cc, [xx, y + (y ? 0 : hgt - 8), xx + 8, y + (y ? 0 : hgt - 8), xx + 16, y + (y ? 8 : hgt), xx + 8, y + (y ? 8 : hgt)], K.am); } }
    });
    if (warn) { txt(c, 'WARNING', CFG.W / 2 - 220, 8, 440, 34, { size: 30, align: 'center', weight: 900, italic: true, color: (state.frame >> 3) & 1 ? COL.amber : COL.red }); txt(c, b.d.name + ' BLOCKS THE ROAD', CFG.W / 2 - 300, CFG.H - 62, 600, 20, { size: 16, align: 'center', weight: 900 }); txt(c, b.d.tip, CFG.W / 2 - 340, CFG.H - 40, 680, 16, { size: 11, align: 'center', weight: 800, color: COL.cyan }); }
    else { txt(c, 'ROAD BREACHED', CFG.W / 2 - 220, 14, 440, 20, { size: 14, align: 'center', weight: 900, color: COL.amber }); txt(c, b.d.next, CFG.W / 2 - 340, CFG.H - 58, 680, 30, { size: 24, align: 'center', weight: 900, italic: true }); }
  }
}
