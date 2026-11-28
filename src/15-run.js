// 15-run: run lifecycle (newRun, simTick, endRun) and the 'run' mode.
function newRun(opts) {
  opts = opts || {};
  const worldSeed = state.seed;
  if (terrain.seed !== (worldSeed >>> 0) || !terrain.ph.length) terrainInit(worldSeed);
  const st = (typeof computeStats === 'function') ? computeStats() : baseStats();
  const L = CFG.LAUNCH, q = opts.launch || 'standard', lq = L[q];
  const startX = opts.startX || 0;
  const r = {
    tick: 0, time: 0, stats: st, launch: q,
    rng: mulberry32(((worldSeed * 7919) ^ ((URL_SEED != null ? 0 : (state.save.runCount | 0)) * 104729)) >>> 0),
    startX: startX, hitstop: 0, over: null, overT: 0, events: [],
    mech: {
      x: startX + 4, y: 0, gy: 0, vx: 0, vy: 0, s: st.launchSpeed * lq.speed, ang: 0, grounded: true, airTime: 0, airStartX: 0, peakAlt: 0,
      fuel: st.fuelMax, heat: 0, cap: st.capMax * lq.cap, mix: 1, hpCore: st.coreHp, hpDrive: st.driveHp,
      trim: 0, slope: 0, vmax: st.topSpeed, wheelRot: 0, sus: 0, pJet: false, pBlow: false,
      lockout: 0, purge: 0, overdrive: q === 'perfect' ? L.perfect.overdrive : 0, blow: 0, blowT: 0, sputterT: q === 'sputter' ? 4 : 0,
      stallT: 0, invuln: 0, hurtT: 0, diving: false, thrusting: false, throttling: false, jetFx: 0,
    },
    stat: {
      maxX: startX, dist: 0, airtime: 0, perfects: 0, goods: 0, oks: 0, roughs: 0, landings: 0, chain: 0, bestChain: 0, bestGlide: 0,
      slams: 0, kills: 0, telePerfect: q === 'perfect' ? L.perfect.telemetry : 0, overheats: 0, blowoffs: 0, blowVented: 0, dmgTaken: 0,
      siphoned: 0, scrap: 0, crude: 0, volt: 0, slag: 0, teleBonus: 0, ecoOnly: true, slamKillsBest: 0,
    },
  };
  r.mech.gy = terrainH(r.mech.x); r.mech.y = r.mech.gy + st.rideH; r.mech.vx = r.mech.s;
  state.run = r;
  ctl.mix = 1; input.cruise = false;
  juiceReset(); fxClear();
  if (typeof worldInit === 'function') worldInit(r, opts);
  if (typeof gridRunInit === 'function') gridRunInit(r);
  if (typeof applyBoosts === 'function') applyBoosts(r);
  if (typeof camSnap === 'function') camSnap(r);
  return r;
}

function simTick() {
  const r = state.run; if (!r || r.over) return;
  if (r.hitstop > 0) { r.hitstop--; juiceTick(true); return; }
  juiceTick(false);
  r.tick++; r.time += CFG.DT;
  if (state.policy) applyPolicyCtl(state.policy(r));
  physStep(r, ctl);
  if (r.over) return;
  if (ctl.mix !== 0 && r.mech.throttling) r.stat.ecoOnly = false;
  if (typeof worldStep === 'function') worldStep(r, ctl);
  r.stat.dist = Math.max(0, r.stat.maxX - r.startX);
}

function endRun(r, reason) {
  if (r.over) return;
  r.over = reason; r.overT = 0;
  r.stat.dist = Math.max(0, r.stat.maxX - r.startX);
  if (reason === 'WRECKED') { sfx('wreck'); addTrauma(0.8); fxShards(r.mech.x, r.mech.y, 20, 10, COL.hull); fxSmoke(r.mech.x, r.mech.y, 14, 0, 2); }
  else sfx('stall');
  if (typeof settleRun === 'function') settleRun(r); else basicSettle(r);
  if (!state.headless) { state.ui.endT = 0; }
}
// Phase 1 settlement: records only. (50-economy replaces this with the reward breakdown.)
function basicSettle(r) {
  const s = state.save; s.runCount++;
  r.newBest = r.stat.maxX > s.records.best;
  r.prevBest = s.records.best;
  if (r.newBest) s.records.best = r.stat.maxX;
  if (r.stat.bestGlide > s.records.glide) s.records.glide = r.stat.bestGlide;
  if (r.stat.bestChain > s.records.chain) s.records.chain = r.stat.bestChain;
  writeSave();
}

MODES.run = {
  enter: function (prev, arg) {
    if (prev === 'run' && !arg) return;
    newRun(arg || {});
    state.paused = false; loop.acc = 0;
    if (arg && arg.launch === 'perfect') { addTrauma(0.3); zoomKick(0.05); }
  },
  update: function (dt) {
    const r = state.run; if (!r) return;
    if (r.over) {
      r.overT += dt;
      if (r.overT > 1.4 || hit('Space')) setMode('summary');
    }
    juiceUpdate(dt); fxUpdate(dt); camUpdate(r, dt, loop.alpha); runFx(r, dt);
    if (!r.over && !state.paused) siphonClick(r);
    const m = r.mech;
    engineUpdate(clamp(Math.abs(m.s) / Math.max(1, m.vmax), 0, 1) * (m.grounded ? 1 : 0.6) + (m.throttling ? 0.15 : 0), m.throttling ? 1 : 0.2, m.mix === 2 && m.throttling, m.sputterT > 0 || m.engHurt || m.fuel < r.stats.fuelMax * 0.15, !r.over);
    musicUpdate(Math.hypot(m.vx, m.vy), actAt(m.x), !r.over);
  },
  exit: function () { engineUpdate(0, 0, false, false, false); state.paused = false; },
  draw: function (c, dt) { renderRun(c, state.run, loop.alpha); },
};

// Continuous visual effects driven by mech state (frame time, never touches the sim).
function runFx(r, dt) {
  const m = r.mech, st = r.stats; if (r.over || r.hitstop > 0) return;
  const lag = (1 - loop.alpha) * CFG.DT;
  const mx = m.x - m.vx * lag, my = m.y - m.vy * lag;
  const sp = Math.hypot(m.vx, m.vy);
  const cs = Math.cos(m.ang), sn = Math.sin(m.ang);
  const rearX = mx - cs * st.wheelbase * 0.55, rearY = my - sn * st.wheelbase * 0.55;
  const acc = state.ui;
  acc.fxA = (acc.fxA || 0) + dt;
  if (m.grounded && sp > 2.5) { // sand wake
    const rate = clamp(sp / 28, 0.1, 1) * (m.throttling ? 46 : 22);
    acc.wake = (acc.wake || 0) + rate * dt;
    while (acc.wake >= 1) { acc.wake -= 1; fxSpawn(0, rearX + vr(-0.3, 0.3), m.gy + vr(0, 0.2), -sp * vr(0.1, 0.35), vr(0.6, 2.4) * (0.6 + sp * 0.06), vr(0.3, 0.7), vr(0.16, 0.34), vrand() < 0.5 ? COL.sandHi : COL.sand, { grow: 0.7, g: -3, drag: 1.4, a: 0.85 }); }
  }
  // exhaust
  const ex = rearX - cs * 0.5, ey = rearY - sn * 0.5 + 0.35;
  if (m.throttling) {
    if (m.overdrive > 0) { for (let i = 0; i < 3; i++) fxFlame(ex, ey, -m.vx * 0.2 - cs * 9, m.vy * 0.2 - sn * 9 + vr(0, 2), 0.5, vrand() < 0.5 ? COL.amber : COL.red); }
    else if (m.mix === 2) fxFlame(ex, ey, -cs * 7, -sn * 7, 0.3, COL.amber);
    else if (acc.fxA > 0.05 && vrand() < 0.3) fxSmoke(ex, ey, 1, -cs * 2, 0.5, '#5E5852');
  }
  if ((m.sputterT > 0 || m.engHurt || m.fuel < st.fuelMax * 0.15) && m.fuel > 0 && vrand() < dt * 9) { fxSmoke(ex, ey, 2, -cs * 2, 1, '#241D1A'); fxSparks(ex, ey, 2, 4, COL.amber); sfx('cough'); }
  if (m.thrusting) { fxFlame(ex, ey - 0.2, -cs * 10 + m.vx * 0.3, -sn * 10 - 4, 0.36, COL.cyan); fxFlame(mx, my - st.rideH * 0.6, vr(-1, 1), -9, 0.3, '#BFF9FF'); }
  if (m.jetFx > 0) { m.jetFx -= dt; fxFlame(mx, my - st.rideH * 0.7, vr(-2, 2), -10, 0.4, COL.cyan); }
  if (m.purge > 0 || m.blowT > 0) { if (vrand() < dt * 40) fxSteam(mx + vr(-1, 1), my + 0.6, 1, -m.vx * 0.3, 3); }
  if (m.diving && !m.grounded && vrand() < dt * 50) fxSpawn(1, mx + vr(-1, 1), my + vr(0, 1), m.vx * 0.5, m.vy * 0.5 + 6, 0.2, 0.06, COL.white, {});
  if (m.hpDrive <= 0 && m.grounded && vrand() < dt * 14) fxSparks(rearX, m.gy + 0.2, 2, 5, COL.amber);
  // mechanical distress: bleeding crude, arcing volt parts, smoking wrecks
  if (r.parts && acc.fxA > 0.05) {
    if (r.leaks > 0 && vrand() < 0.6) fxSpawn(5, mx + vr(-1, 1), my - st.rideH * 0.3, -sp * 0.2, -1, 0.9, 0.1, COL.amber, { g: -14 });
    for (const p of r.parts) {
      if (p.hp >= p.max * 0.5) continue;
      if ((p.cat === 'reactor' || p.cat === 'shield' || p.cat === 'cap') && vrand() < 0.12) { partWorld(r, p, _wp); addArc(r, _wp.x, _wp.y, _wp.x + vr(-1.2, 1.2), _wp.y + vr(-0.4, 1.4)); if (vrand() < 0.3) sfx('zap'); }
      else if (p.hp <= 0 && vrand() < 0.08) { partWorld(r, p, _wp); fxSmoke(_wp.x, _wp.y, 1, -sp * 0.2, 1.2); }
    }
  }
  const lowFuel = m.fuel < st.fuelMax * 0.15;
  if (lowFuel && !acc.lowFuel && m.fuel > 0) { sfx('klaxon'); stamp('FUEL LOW', COL.amber, { size: 16, y: 190, life: 1.2 }); }
  acc.lowFuel = lowFuel;
  if (acc.fxA > 0.05) acc.fxA = 0;
  if (sp > 26) juice.speedLines = Math.max(juice.speedLines, clamp((sp - 26) / 14, 0, 0.8));
}
