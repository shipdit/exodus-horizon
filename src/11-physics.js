// 11-physics: one rigid-body model for driving and gliding. Every chassis is this solver with different stats.
// Ground: constrained to the terrain tangent with crest detach (centripetal test). Air: ballistic + lift + thrust.
// Two spring probes (front/rear) set the body angle and suspension travel.
function baseStats() {
  const B = CFG.BASE;
  return {
    chassis: 'buggy', torque: B.torque, topSpeed: B.topSpeed, fuelMax: B.fuel + 30, capMax: CFG.CAP.max, capRegen: CFG.CAP.regen,
    jetImpulse: B.jetImpulse, thrust: B.thrust, thrustLift: B.thrustLift, thrustDrain: CFG.CAP.thrustDrain, lift: B.lift,
    vent: 1, burnMul: 1, ecoMul: 1, nitroMul: 1, nitroHeatMul: 1, lockoutMul: 1,
    driveHp: B.driveHp, coreHp: B.coreHp, launchSpeed: B.launchSpeed, bandMul: 1,
    wheelbase: B.wheelbase, rideH: B.rideH, landKeep: 0, noLandPenalty: false, slamMul: 1, ramDmg: 12,
    glideDrag: 1, gndSpeedMul: 1, climb: 0, sandFric: 1, plowThrough: false, leap: false,
  };
}

function setAir(m) { if (m.grounded) { m.grounded = false; m.airTime = 0; m.airStartX = m.x; m.peakAlt = 0; } }

function physStep(r, c) {
  const m = r.mech, st = r.stats, P = CFG.PHYS, dt = CFG.DT;
  // --- edges ---
  const jetTap = c.jet && !m.pJet; m.pJet = c.jet;
  const blowTap = c.blowoff && !m.pBlow; m.pBlow = c.blowoff;
  if (c.mix !== m.mix) { if (c.mix === 2) { addTrauma(0.05); zoomKick(-0.02); sfx('nitro'); } m.mix = c.mix; }
  const mix = CFG.MIX[m.mix];
  // --- timers ---
  if (m.lockout > 0) m.lockout -= dt;
  if (m.overdrive > 0) m.overdrive -= dt;
  if (m.blowT > 0) m.blowT -= dt;
  if (m.sputterT > 0) m.sputterT -= dt;
  if (m.invuln > 0) m.invuln -= dt;
  if (blowTap) tryBlowoff(r);

  const driveF = (m.hpDrive <= 0 ? 0.4 : (m.hpDrive < st.driveHp * 0.5 ? 0.75 : 1)) * (m.engF == null ? 1 : m.engF);
  const boost = (m.blowT > 0 ? CFG.BLOWOFF.thrust : 1) * (m.overdrive > 0 ? 1.15 : 1);
  const canDrive = m.fuel > 0 && m.lockout <= 0;
  const thr = c.throttle && canDrive && m.grounded;
  m.throttling = thr;
  let heatRate = CFG.HEAT.passive;

  if (m.grounded) {
    const sl = terrainSlope(m.x), th = Math.atan(sl), cs = Math.cos(th), sn = Math.sin(th);
    m.slope = th;
    const mixSpeed = m.mix === 2 ? 1 + (mix.speed - 1) * st.nitroMul : mix.speed;
    const mixTorque = m.mix === 2 ? 1 + (mix.torque - 1) * st.nitroMul : mix.torque;
    const vmax = st.topSpeed * st.gndSpeedMul * mixSpeed * driveF * boost;
    m.vmax = vmax;
    let a = -P.g * sn * (sn > 0 ? 1 - st.climb : 1);
    if (thr) a += st.torque * mixTorque * driveF * boost * (c.pitch < 0 && sn > 0.05 ? 1.1 : 1) * clamp(1 - m.s / vmax, 0, 1);
    a -= P.dragGround * m.s * Math.abs(m.s);
    if (m.s > vmax) a -= P.overDrag * (m.s - vmax); // speed above what the drivetrain can hold bleeds off on the ground
    const fr = (P.rolling * st.sandFric + (m.fuel <= 0 ? P.noFuelDrag : 0) + (m.hpDrive <= 0 ? 0.8 : 0));
    if (Math.abs(m.s) < 0.08 && Math.abs(a) <= fr) { m.s = 0; a = 0; }
    else a -= Math.sign(m.s || a) * fr;
    m.s += a * dt;
    if (c.down) m.s = approach(m.s, 0, P.brake * dt);
    if (m.s < -P.reverseMax) m.s = -P.reverseMax;
    m.trim = damp(m.trim, -c.pitch, 8, dt);

    let detached = false, jetGo = jetTap, charge = 0;
    if (st.leap) { // Hydraulic Leap: hold SPACE to crouch and charge, release to spring
      jetGo = false;
      if (c.jet && m.cap >= CFG.CAP.jetCost) { m.leapT = Math.min(P.leapMax, (m.leapT || 0) + dt); m.sus = Math.max(m.sus, m.leapT / P.leapMax); }
      else if (m.leapT > 0) { jetGo = true; charge = m.leapT / P.leapMax; m.leapT = 0; }
    }
    if (jetGo && m.cap >= CFG.CAP.jetCost && m.hpDrive > 0) {
      m.cap -= CFG.CAP.jetCost;
      const J = st.jetImpulse * (1 + P.leapBoost * charge);
      m.vx = m.s * cs + cs * J * P.jetFwd - sn * J * P.jetNorm; m.vy = m.s * sn + sn * J * P.jetFwd + cs * J * P.jetNorm + J * P.jetUp;
      setAir(m); detached = true; m.jetFx = 0.25;
      sfx('jet'); fxDust(m.x - 1, m.y - st.rideH, 10, 2.5); fxRing(m.x, m.y - st.rideH + 0.1, 0.6, 9, 0.3, COL.cyan);
    } else {
      const k = terrainCurv(m.x);
      const bias = P.detachBias * (st.detach || 1) * (m.trim < -0.3 ? P.stickTrim : 1);
      if (m.s > 3 && m.s * m.s * (-k) > P.g * cs * bias) {
        const pop = m.trim > 0.3 ? P.popTrim : 0;
        m.vx = m.s * cs - sn * pop; m.vy = m.s * sn + cs * pop; setAir(m); detached = true;
      } else {
        const nx = m.x + m.s * cs * dt, gy0 = groundY(nx), gy = (gy0 == null && st.hover) ? m.gy : gy0, pred = m.gy + m.s * sn * dt; // a hover frame skims across chasms
        if (gy == null || gy < pred - 0.3) { m.x = nx; m.vx = m.s * cs; m.vy = m.s * sn; setAir(m); detached = true; }
        else if (gy > pred + 0.6) { m.s = -m.s * 0.2; }
        else { m.x = nx; m.gy = gy; m.y = gy + st.rideH; m.vx = m.s * cs; m.vy = m.s * sn; }
      }
    }
    if (!detached) {
      // spring probes -> body angle
      const hw = st.wheelbase / 2, hf = terrainH(m.x + hw), hr = terrainH(m.x - hw);
      const target = Math.atan2(hf - hr, st.wheelbase) * (st.level || 1) + m.trim * 0.07; // legs, pads and rotors keep the pod more level
      m.ang = damp(m.ang, target, 16, dt);
      if (m.cap < st.capMax) m.cap = Math.min(st.capMax, m.cap + st.capRegen * dt);
      // fuel + heat
      if (thr) {
        heatRate += mix.heat > 0 ? (m.mix === 1 && st.cryoDiesel ? 0 : mix.heat * (m.mix === 2 ? st.nitroHeatMul : 1) * (st.heatMul || 1)) : mix.heat;
        if (m.overdrive <= 0) m.fuel -= mix.burn * st.burnMul * (m.mix === 0 ? st.ecoMul : m.mix === 2 ? (st.nitroBurn || 1) : 1) * (r.reg ? r.reg.eff : 1) * dt;
        if (m.fuel < 0) m.fuel = 0;
      } else heatRate += CFG.HEAT.coast;
      m.wheelRot += m.s * dt / 0.6;
      // blowoff charge from fast driving
      if (m.s > CFG.BLOWOFF.minSpeed) addBlow(r, m.s * dt / CFG.BLOWOFF.perMeters);
      // stall check
      if (m.fuel <= 0 && Math.abs(m.s) < P.stallSpeed) { m.stallT += dt; if (m.stallT >= P.stallTime) endRun(r, 'STALLED'); }
      else m.stallT = 0;
    }
  }
  if (!m.grounded) {
    m.airTime += dt; r.stat.airtime += dt;
    heatRate += CFG.HEAT.coast;
    const gMul = r.gMul || 1;
    let ax = 0, ay = -P.g * gMul;
    const liftF = m.liftF == null ? 1 : m.liftF;
    m.diving = c.down;
    if (c.down) { ay -= P.diveAccel; ax += P.diveFwd; }
    m.thrusting = false;
    if (c.jet && !jetTap && m.cap > 0 && st.thrust > 0 && liftF > 0) {
      m.cap = Math.max(0, m.cap - st.thrustDrain * dt); m.thrusting = true;
      ax += st.thrust * boost * (m.thrF == null ? 1 : m.thrF); ay += st.thrustLift * liftF * boost;
    }
    const v = Math.hypot(m.vx, m.vy), va = Math.atan2(m.vy, m.vx);
    if (v > 0.5) {
      const aoa = clamp(angDiff(m.ang, va), -0.5, 0.5);
      const L = st.lift * liftF * v * v * Math.sin(2 * aoa) * (r.thermalLift || 1);
      const D = P.dragAir * st.glideDrag * v * v * (1 + 2.5 * aoa * aoa);
      ax += (-m.vy / v) * L - (m.vx / v) * D; ay += (m.vx / v) * L - (m.vy / v) * D;
    }
    if (r.updraft) ay += r.updraft * (c.pitch < 0 ? 1.6 : 1);
    if (c.pitch !== 0) m.ang -= c.pitch * P.pitchRate * (st.pitchMul || 1) * dt;
    else m.ang = damp(m.ang, va, P.pitchReturn, dt);
    m.ang = va + clamp(angDiff(m.ang, va), -0.55, 0.55);
    m.vx += ax * dt; m.vy += ay * dt;
    if (m.vx < -6) m.vx = -6;
    m.x += m.vx * dt; m.y += m.vy * dt;
    const gy = groundY(m.x);
    if (gy != null) {
      const alt = m.y - st.rideH - gy; if (alt > m.peakAlt) m.peakAlt = alt;
      if (alt <= 0) landMech(r, gy);
    } else if (m.y < terrainH(m.x) - 14) { if (typeof winchRescue === 'function') winchRescue(r); }
    m.wheelRot += Math.hypot(m.vx, m.vy) * dt * 0.3;
  }

  // --- heat ---
  if (r.heatAmb) heatRate += r.heatAmb;
  if (st.heatAmb) heatRate += st.heatAmb;
  if (heatRate < 0) { heatRate *= st.vent; if (m.heat > 0) addBlow(r, Math.min(m.heat, -heatRate * dt) / CFG.BLOWOFF.perHeat); }
  if (m.purge > 0) { m.purge -= dt; m.heat = Math.max(CFG.HEAT.purgeTo, m.heat - (55 / CFG.HEAT.lockout) * dt); }
  m.heat = clamp(m.heat + heatRate * dt, 0, CFG.HEAT.max);
  if (m.heat >= CFG.HEAT.max && m.lockout <= 0) {
    m.lockout = CFG.HEAT.lockout * st.lockoutMul; m.purge = m.lockout; r.stat.overheats++;
    addTrauma(0.1); vignette(1, COL.red); sfx('klaxon'); sfx('steam'); stamp('OVERHEAT', COL.red, { size: 24, sub: 'THROTTLE LOCKED — PURGING' });
    fxSteam(m.x, m.y + 0.5, 16, -m.vx * 0.2, 3);
  }
  if (m.heat > CFG.HEAT.klaxonAt && r.tick % 144 === 0) sfx('klaxon');

  // --- distance + telemetry ---
  if (m.x > r.stat.maxX) { r.stat.maxX = m.x; }
  // --- NaN guard ---
  if (!(m.x === m.x && m.y === m.y && m.vx === m.vx && m.vy === m.vy && m.ang === m.ang && m.s === m.s && m.heat === m.heat && m.fuel === m.fuel)) {
    state.debug.nan++;
    m.x = r.stat.maxX || 0; m.gy = terrainH(m.x); m.y = m.gy + st.rideH; m.vx = 0; m.vy = 0; m.s = 0; m.ang = 0; m.grounded = true;
    if (m.heat !== m.heat) m.heat = 0; if (m.fuel !== m.fuel) m.fuel = 0;
  }
}

function addBlow(r, n) {
  const m = r.mech; if (m.blowT > 0) return;
  const was = m.blow; m.blow = Math.min(CFG.BLOWOFF.max, m.blow + n);
  if (was < CFG.BLOWOFF.max && m.blow >= CFG.BLOWOFF.max) { sfx('hiss'); stamp('STEAM READY — F', COL.white, { size: 16, y: 190, life: 1.4 }); }
}
function tryBlowoff(r) {
  const m = r.mech, B = CFG.BLOWOFF;
  if (m.blow < B.max || m.blowT > 0) return false;
  m.blow = 0; m.blowT = B.time;
  const vented = Math.min(m.heat, B.vent); m.heat -= vented; r.stat.blowVented += vented; r.stat.blowoffs++;
  addTrauma(0.4); zoomKick(-0.05); sfx('steam'); sfx('horn');
  fxRing(m.x, m.y, 1, 26, 0.45, '#FFFFFF'); fxSteam(m.x, m.y + 0.6, 26, -m.vx * 0.2, 2);
  if (typeof blowoffShock === 'function') blowoffShock(r, B.radius);
  if (typeof cockpitKick === 'function') cockpitKick(0, -6);
  return true;
}

function landMech(r, gy) {
  const m = r.mech, st = r.stats, P = CFG.PHYS;
  const sl = terrainSlope(m.x), th = Math.atan(sl), cs = Math.cos(th), sn = Math.sin(th);
  const v = Math.hypot(m.vx, m.vy), vt = m.vx * cs + m.vy * sn, vn = -m.vx * sn + m.vy * cs;
  m.y = gy + st.rideH; m.gy = gy; m.slope = th;
  const glide = m.x - m.airStartX;
  const slam = m.diving && -m.vy >= P.slamMinVy;
  if (m.airTime < P.minAirLanding) { // short hop: no grade
    m.s = vt; m.grounded = true; m.sus = Math.min(1, -vn * 0.06);
    if (-vn > 3) { sfx('land', 0.2); fxDust(m.x, gy, 4, 1.5); }
    return;
  }
  if (glide > r.stat.bestGlide) r.stat.bestGlide = glide;
  r.stat.landings++;
  const delta = Math.abs(angDiff(Math.atan2(m.vy, m.vx), th)) / DEG;
  const cos2 = Math.cos(delta * DEG) * Math.cos(delta * DEG);
  let grade;
  if (delta <= P.perfectDeg && th < -2 * DEG && vt > 0) grade = 3;
  else if (delta <= P.goodDeg && vt > 0) grade = 2;
  else if (delta <= P.okDeg && vt > 0) grade = 1;
  else grade = 0;
  if (grade === 0 && (slam || st.noLandPenalty)) grade = 1; // a Meteor Slam (or a Strider) never lands ROUGH
  if (r.events.length < 200) r.events.push({ k: 'land', x: m.x, d: delta, th: th / DEG, g: grade, air: m.airTime, v: v, slam: slam });
  const keepBonus = st.landKeep;
  if (grade === 3) {
    r.stat.chain++; r.stat.perfects++; if (r.stat.chain > r.stat.bestChain) r.stat.bestChain = r.stat.chain;
    m.s = v * (P.perfectBoost + (st.perfectBoost || 0)); m.cap = Math.min(Math.max(m.cap, st.capMax), m.cap + P.perfectCap);
    const mult = Math.min(CFG.TELE.chainCap, 1 + CFG.TELE.chainStep * r.stat.chain);
    r.stat.telePerfect += CFG.TELE.perfectBase * mult;
    addBlow(r, CFG.BLOWOFF.perPerfect);
    if (motionOK()) zoomKick(-0.06); juice.speedLines = 1;
    sfx('perfect', r.stat.chain);
    stamp('PERFECT ×' + r.stat.chain, COL.cyan, { wx: m.x, wy: m.y, size: 26 + Math.min(10, r.stat.chain) });
    fxDust(m.x, gy, 8, 3, COL.white); fxRing(m.x, gy + 0.1, 0.5, 14, 0.35, COL.cyan);
    if (typeof onPerfect === 'function') onPerfect(r, r.stat.chain);
  } else if (grade === 2) {
    m.s = Math.max(vt, v * Math.min(1, cos2 + keepBonus)); r.stat.goods++;
    sfx('land', 0.3); stamp('GOOD', COL.green, { wx: m.x, wy: m.y, size: 18, life: 0.7 }); fxDust(m.x, gy, 6, 2);
  } else if (grade === 1) {
    m.s = v * Math.min(1, Math.max(cos2, st.noLandPenalty ? 0.9 : 0.35) + keepBonus); r.stat.chain = 0; r.stat.oks++;
    sfx('land', 0.6); if (!slam) stamp('OK', COL.amber, { wx: m.x, wy: m.y, size: 15, life: 0.6 }); fxDust(m.x, gy, 9, 2.5);
  } else {
    // ROUGH: bounce, -40% speed, hull damage 2 x (impact - 12)
    r.stat.chain = 0; r.stat.roughs++;
    const impact = Math.abs(vn);
    const nvt = vt * P.roughKeep, nvn = impact * P.roughBounce;
    m.vx = nvt * cs - nvn * sn; m.vy = nvt * sn + nvn * cs; m.y = gy + st.rideH + 0.02;
    m.airTime = 0; m.airStartX = m.x; m.diving = false;
    const dmg = P.roughDmgMul * (impact - P.roughDmgBase);
    if (dmg > 0) damageMech(r, dmg, 'under', true);
    addTrauma(0.35); sfx('rough'); stamp('ROUGH', COL.red, { wx: m.x, wy: m.y, size: 20, life: 0.8 }); fxDust(m.x, gy, 14, 4); fxSparks(m.x, gy + 0.3, 8, 6);
    if (typeof cockpitKick === 'function') cockpitKick(0, 8);
    if (nvn < 1.2) { m.s = nvt; m.grounded = true; }
    if (slam) doSlam(r, gy, Math.abs(m.vy));
    return;
  }
  m.grounded = true; m.sus = 1; m.diving = false;
  if (typeof cockpitKick === 'function') cockpitKick(0, 3 + grade);
  if (slam) doSlam(r, gy, -m.vy);
  m.vx = m.s * cs; m.vy = m.s * sn;
}

// Meteor Slam: area crush, 45 ms hit-stop, big trauma.
function doSlam(r, gy, vy) {
  const m = r.mech;
  r.stat.slams++;
  hitStop(CFG.JUICE.slamStop); addTrauma(0.6); zoomKick(0.04); sfx('slam');
  fxRing(m.x, gy + 0.15, 1, 22, 0.5, COL.sandHi); fxDust(m.x, gy, 22, 6); fxShards(m.x, gy + 0.3, 10, 9, COL.duneShadow);
  stamp('METEOR SLAM', COL.amber, { wx: m.x, wy: m.y, size: 22, life: 0.8 });
  if (typeof slamDamage === 'function') slamDamage(r, m.x, gy, CFG.PHYS.slamRadius, (18 + vy * 2.2) * r.stats.slamMul);
}

// Phase 1 damage model: everything lands on the Command Core. (Replaced by per-part routing in 21-grid.)
function damageMech(r, dmg, side, self) {
  if (typeof gridDamage === 'function') return gridDamage(r, dmg, side, self);
  const m = r.mech; if (m.invuln > 0) return;
  m.hpCore = Math.max(0, m.hpCore - dmg); m.hurtT = 0.3; r.stat.dmgTaken += dmg;
  sfx('hurt'); vignette(0.5, COL.red);
  if (m.hpCore <= 0) endRun(r, 'WRECKED');
}
