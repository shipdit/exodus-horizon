// 80-dev: debug overlay and the window.__EH test hooks.
function drawDebugOverlay(c) {
  const d = state.debug, r = state.run;
  const lines = [
    'mode ' + state.mode + '  seed ' + state.seed + '  frame ' + d.frameMsAvg.toFixed(2) + ' ms  p95 ' + d.p95.toFixed(1),
    'overflow ' + d.textOverflow + '  nan ' + d.nan + '  hitstopMax ' + d.hitstopWindowMax,
    'pool peak P' + d.poolPeak.particles + ' C' + d.poolPeak.casings + ' J' + d.poolPeak.projectiles,
  ];
  if (r && r.mech) { const m = r.mech; lines.push('x ' + m.x.toFixed(1) + ' y ' + m.y.toFixed(1) + ' v ' + Math.hypot(m.vx, m.vy).toFixed(1) + (m.grounded ? ' GND' : ' AIR') + ' fuel ' + m.fuel.toFixed(1) + ' heat ' + m.heat.toFixed(0)); }
  c.fillStyle = 'rgba(20,16,28,0.75)'; c.fillRect(4, 4, 420, 14 * lines.length + 8);
  for (let i = 0; i < lines.length; i++) txt(c, lines[i], 10, 8 + i * 14, 408, 14, { size: 11, font: 'mono', color: COL.green, weight: 500 });
}

const EH = {
  state: state,
  build: BUILD,
  cfg: CFG,
  step: function (n) { n = n || 1; if (typeof simTick !== 'function' || !state.run) return 0; let k = 0; for (let i = 0; i < n; i++) { if (state.mode !== 'run') break; simTick(); k++; } return k; },
  input: function (o) { input.virt = o ? Object.assign(input.virt || {}, o) : null; if (input.virt) buildCtl(); },
  seed: function (n) { state.seed = n >>> 0; },
  goto: function (m, arg) { setMode(m, arg); },
  dev: {},
  sim: {},
};
window.__EH = EH;

// Landing-quality score for a ballistic prediction: |velocity angle - slope|, penalised when not a downslope.
const _bp = { va: 0, th: 0, t: 0 };
function botPredictFrom(x, y, vx, vy, st, g, dive) {
  const h = 0.03, P = CFG.PHYS; let i = 0;
  for (; i < 130; i++) { vy -= (g + (dive ? P.diveAccel : 0)) * h; if (dive) vx += P.diveFwd * h; x += vx * h; y += vy * h; if (y - st.rideH <= terrainH(x)) break; }
  const th = Math.atan(terrainSlope(x)), va = Math.atan2(vy, vx), d = Math.abs(va - th);
  _bp.va = va; _bp.th = th; _bp.t = i * h;
  return th < -0.04 ? d : d + 0.5;
}
function botPredict(m, st, g, dive) { return botPredictFrom(m.x, m.y, m.vx, m.vy, st, g, dive); }
// Bot extras: dock when low, hold station on a tanker being drained, vault mines, slam ground machines from height.
function botGround(r, o) {
  const m = r.mech, st = r.stats;
  const op = nearOutpost(r, m.x + 5, 13);
  if (op && !op.used && (m.fuel < st.fuelMax * 0.7 || m.hpDrive < st.driveHp * 0.7 || m.hpCore < st.coreHp * 0.8)) { o.throttle = Math.abs(m.x - op.x) > 6 && m.s < 3; o.down = Math.abs(m.x - op.x) < 7 || m.s > 9; o.jet = false; o.mix = 1; return; }
  const S = r.siph;
  if (S && S.tgt && S.tgt.t === 'tanker' && S.tgt.crude > 0.5) { const dx = S.tgt.x - m.x; if (dx < 5 && m.s > S.tgt.vx) { o.throttle = false; o.down = m.s > S.tgt.vx + 2.5; } o.jet = false; }
  if (m.cap >= CFG.CAP.jetCost) for (const e of r.ents) { if (e.dead || (e.t !== 'mine' && e.t !== 'barricade') || (st.stepOver && e.t === 'mine') || (st.plowThrough && e.t === 'barricade')) continue; const dx = e.x - m.x; if (dx > 1.2 && dx < 2.4 + m.s * 0.3) { o.jet = true; break; } }
}
function botAir(r, o) {
  const m = r.mech; if (mechAlt(r) < 5) return;
  for (const e of r.ents) { if (e.dead || e.air || e.t === 'mine' || e.t === 'tanker') continue; const dx = e.x - m.x; if (dx > 1 && dx < 3 + m.vx * 0.5) { o.down = true; o.pitch = 0; break; } }
}
// Boss fights: keep ramming on Nitro, hop the shockwaves and ground attacks, slam when a weak point wants it.
function botBoss(r, o) {
  const b = r.boss, m = r.mech, alt = mechAlt(r), jet = m.cap >= CFG.CAP.jetCost;
  o.throttle = true; o.down = false; o.pitch = 0; o.jet = false; o.mix = m.heat < 72 && m.fuel > 4 ? 2 : (m.heat > 88 ? 0 : 1);
  if (m.grounded && jet) {
    for (const w of b.waves) { const dx = w.x - m.x; if (!w.hit && dx > 0 && dx < 3 + (m.s + CFG.BOSS.shockV) * 0.1) o.jet = true; }
    if (b.atk && b.atk.t < 0.22 && (b.atk.k === 'pulse' || (b.atk.k === 'heat' && b.band === 0))) o.jet = true;
    const slamIt = (b.d.id === 'bulwark' && b.plow <= 0) || (b.d.id === 'citadel' && (b.can[0] > 0 || b.can[1] > 0));
    if (slamIt && !b.atk && m.cap >= CFG.CAP.jetCost + 2 && b.front - m.x < 9) o.jet = true;
  } else if (!m.grounded) {
    const heatHigh = b.atk && b.atk.k === 'heat' && b.band === 1;
    if (alt > 2.2 && m.vy < 2 && (heatHigh || b.d.id === 'bulwark' || b.d.id === 'citadel')) o.down = true;
  }
}
// ---- scripted policies (used by smoke, balance, and attract/auto modes) ----
const _po = { throttle: true, down: false, pitch: 0, jet: false, mix: 1, blowoff: false };
const POLICIES = {
  idle: function () { _po.throttle = false; _po.down = false; _po.pitch = 0; _po.jet = false; _po.mix = 1; _po.blowoff = false; return _po; },
  // Cruise on Standard, Nitro on climbs, plan hops that land clean, pitch/dive to match the downslope.
  bot: function (r) {
    const m = r.mech, st = r.stats, o = _po, P = CFG.PHYS;
    o.throttle = true; o.down = false; o.pitch = 0; o.jet = false; o.mix = 1; o.blowoff = m.blow >= 100;
    const g = P.g * (r.gMul || 1);
    if (m.grounded) {
      const sl = m.slope;
      if (sl > 0.12 && m.heat < 70 && m.fuel > st.fuelMax * 0.15) o.mix = 2;
      if (m.heat > 86) o.mix = 0;
      if (m.cap >= CFG.CAP.jetCost + 5 && m.s > 4 && r.tick % 3 === 0 && m.hpDrive > 0) { // would a hop right now land clean?
        const cs = Math.cos(sl), sn = Math.sin(sl), J = st.jetImpulse;
        const vx = m.s * cs + cs * J * P.jetFwd - sn * J * P.jetNorm, vy = m.s * sn + sn * J * P.jetFwd + cs * J * P.jetNorm + J * P.jetUp;
        const a = botPredictFrom(m.x, m.y, vx, vy, st, g, false), ta = _bp.t;
        if (a < 0.14 && ta > 0.45) o.jet = true;
      }
      if (typeof botGround === 'function') botGround(r, o);
    } else {
      // compare the no-dive and full-dive touchdowns; re-evaluated every tick this acts as bang-bang control
      const A = botPredict(m, st, g, false), steep = _bp.va < _bp.th, B = botPredict(m, st, g, true);
      if (B < A - 0.01) o.down = true;
      else if (steep && A > 0.06) o.pitch = -1; // too steep for the slope: flare to flatten the arc
      if (A > 0.3 && B > 0.3 && m.cap > 15 && m.y - st.rideH - terrainH(m.x) > 1.2) o.jet = true; // carry past an uphill face
      if (typeof botAir === 'function') botAir(r, o);
    }
    if (r.boss && !r.boss.dead && r.boss.seen && m.x > r.boss.front - 45) botBoss(r, o);
    return o;
  },
};

EH.sim.runHeadless = function (policy, seconds, opts) {
  opts = opts || {};
  const pol = typeof policy === 'function' ? policy : (POLICIES[policy || 'bot'] || POLICIES.bot);
  const prevRun = state.run, snap = opts.keep ? null : JSON.stringify(state.save);
  state.headless = true;
  let r, err = null;
  try {
    r = newRun(opts); state.policy = pol;
    const n = Math.floor((seconds || 60) * 120);
    for (let i = 0; i < n && !r.over; i++) simTick();
    if (!r.over && opts.finish) endRun(r, 'STALLED');
  } catch (e) { err = String(e && e.stack || e); }
  state.policy = null; state.headless = false;
  if (snap) state.save = JSON.parse(snap);
  state.run = prevRun;
  if (err) return { error: err };
  const out = { dist: r.stat.dist, time: r.time, over: r.over, perfects: r.stat.perfects, landings: r.stat.landings, roughs: r.stat.roughs, kills: r.stat.kills, stat: r.stat, fuel: r.mech.fuel, nan: state.debug.nan, hitstopMax: state.debug.hitstopWindowMax };
  if (opts.detail) out.detail = opts.detail(r);
  return out;
};
EH.policies = POLICIES;
EH.launch = function (q, opts) { setMode('run', Object.assign({ launch: q || 'standard' }, opts || {})); };
EH.auto = function (name) { state.policy = name ? POLICIES[name] : null; };
EH.dev.damage = function (n, side) { if (state.run) damageMech(state.run, n, side || 'front'); };
EH.dev.setFuel = function (n) { if (state.run) state.run.mech.fuel = n; };
EH.hangar = {
  grid: function () { return gridGet(); },
  clear: function () { const G = gridGet(); G.parts.length = 1; hg.dirty = true; },
  place: function (id, x, y, rot) { const r = gridPlace(gridGet(), id, x, y, rot | 0); hg.dirty = true; return { ok: r.ok, reason: r.reason }; },
  auto: function (id) { const ok = autoPlace(gridGet(), id); hg.dirty = true; return ok; },
  removeAt: function (x, y) { const G = gridGet(), i = gridPartAt(G, x, y); hg.dirty = true; return i > 0 ? gridRemove(G, i).id : null; },
  stats: function () { return statSummary(computeStats()); },
  layout: function () { return JSON.parse(JSON.stringify(gridGet())); },
  chassis: function (ch) { if (CHASSIS[ch]) { state.save.chassis = ch; hg.dirty = true; } return state.save.chassis; },
};
EH.dev.gotoAct = function (n, opts) { const i = clamp((n | 0) - 1, 0, 4); setMode('run', Object.assign({ launch: 'standard', startX: i ? ACT_BOUNDS[i] + 40 : 0 }, opts || {})); };
EH.dev.maxAll = function () { for (const u of UPG) state.save.upgrades[u.id] = 10; EH.dev.unlockAll(); if (typeof hg !== 'undefined') hg.dirty = true; };
EH.dev.boss = function () { const b = state.run && state.run.boss; return b ? { id: b.d.id, hp: Math.round(b.hp), max: b.max, dead: b.dead, seen: b.seen, plow: b.plow, can: b.can, shield: b.shield, x: b.x } : null; };
EH.dev.toBoss = function (i, opts) { // start short of boss i (0..3) with the earlier ones already breached and this one fresh
  for (let k = 0; k < BOSSES.length; k++) state.save.boss[BOSSES[k].id] = k < i ? { hp: 0, dead: true } : {};
  setMode('run', Object.assign({ launch: 'standard', startX: ACT_BOUNDS[i + 1] - 170 }, opts || {}));
};
EH.dev.toBossKeep = function (i) { setMode('run', { launch: 'standard', startX: ACT_BOUNDS[i + 1] - 170 }); }; // same start, save untouched
EH.dev.gap = function (x) { for (const g of terrain.gaps) if (g[1] > x) return g; return null; };
EH.dev.groundAt = function (x) { return terrainH(x); };
EH.dev.bossRig = function () { EH.dev.maxAll(); botBuild(['twin_autocannon', 'railgun', 'twin_autocannon', 'lance_laser']); return gridGet().parts.map(function (q) { return q.id; }); };
// ---- Phase 7 audits: every part has an unlock path, fits somewhere and changes the rig; every market item can be bought ----
function devFingerprint(G) { const st = computeStats(); let f = '', hp = 0; for (const k of Object.keys(st).sort()) if (typeof st[k] === 'number' || typeof st[k] === 'boolean') f += k + ':' + st[k] + ','; for (const q of G.parts) hp += PARTS[q.id].hp || 0; return f + 'w' + st.weapons.length + 'hp' + hp + 'syn' + st.an.syn.length; }
EH.dev.partAudit = function () {
  const s = state.save, bad = [], keep = s.chassis; let n = 0;
  for (const id of PART_IDS) {
    if (id === 'core') continue; n++;
    const u = PARTS[id].unlock; let path = false;
    if (u === 'start') path = START_KIT.indexOf(id) >= 0 || partInMarket(id);
    else if (u.indexOf('market') === 0 || u === 'volt') { const d0 = s.deepAct, v0 = s.seen.volt; s.deepAct = 4; s.seen.volt = true; path = partInMarket(id); s.deepAct = d0; s.seen.volt = v0; }
    else if (u[0] === 'm') path = !!(MILESTONE_UNLOCK[+u.slice(1)] && MILESTONE_UNLOCK[+u.slice(1)].part === id);
    else if (u.indexOf('boss') === 0) path = !!(BOSSES[+u.slice(4) - 1] && BOSSES[+u.slice(4) - 1].part === id);
    let placed = false, effect = false;
    for (const ch of CHASSIS_ORDER) {
      s.chassis = ch; const G = gridGet(ch), saved = G.parts.slice(); G.parts.length = 1;
      if (PARTS[id].cat === 'core') autoPlace(G, id === 'cp_cab' ? 'cp_bubble' : 'cp_cab'); // compare a cockpit against a different one
      const a = devFingerprint(G);
      if (autoPlace(G, id)) { placed = true; if (devFingerprint(G) !== a) effect = true; }
      G.parts.length = 0; for (const q of saved) G.parts.push(q);
      if (placed && effect) break;
    }
    if (!path || !placed || !effect) bad.push(id + (path ? '' : ' no-unlock') + (placed ? '' : ' no-fit') + (effect ? '' : ' no-effect'));
  }
  s.chassis = keep; hg.dirty = true; return { n: n, bad: bad };
};
EH.dev.marketAudit = function () {
  const s = state.save, bad = []; let n = 0; marketOnHangar();
  const buy = function (it, okFn, tag) { n++; for (const k of RES) s.res[k] = 1e6; s.market.stock = [it]; const ok = marketBuy(0) && okFn(); if (!ok) bad.push(tag); };
  for (const id of PART_IDS) {
    if (id === 'core') continue;
    const u = PARTS[id].unlock;
    if (u === 'start' || u.indexOf('market') === 0 || u === 'volt') { delete s.blueprints[id]; buy({ type: 'bp', id: id }, function () { return s.blueprints[id] === 1; }, 'bp:' + id); }
    buy({ type: 'mk', id: id, mk: 2 }, function () { return s.blueprints[id] === 2; }, 'mk2:' + id);
    buy({ type: 'mk', id: id, mk: 3 }, function () { return s.blueprints[id] === 3; }, 'mk3:' + id);
  }
  for (const b in BOOSTS) buy({ type: 'boost', id: b }, function () { return s.boosts[b] === true; }, 'boost:' + b);
  for (let i = 1; i < PAINTS.length; i++) if (!PAINTS[i].secret) buy({ type: 'paint', id: i }, function () { return !!s.paintsOwned[i] && s.paint === i; }, 'paint:' + i);
  return { n: n, bad: bad };
};
EH.dev.bodyHash = function (paint, finish) { const s = state.save; s.paint = paint; s.finish = finish; sprClear(); const b = bakeBody(computeStats()), d = b.cv.getContext('2d').getImageData(0, 0, b.w, b.h).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7) | 0; return h; };
EH.dev.content = function () { return { feats: FEATS.length, featNames: FEATS.map(function (f) { return f.name; }), paints: PAINTS.filter(function (p) { return !p.secret; }).length, finishes: FINISHES.length, contracts: (typeof CONTRACTS !== 'undefined') ? CONTRACTS.length : -1, egg: { cut: egg.cut, giant: egg.giant, still: egg.still }, billboard: !!state.debug.billboard }; };
EH.dev.egg = function (k, v) { egg[k] = v; };
EH.dev.elite = function (type, dx) { const r = state.run, x = r.mech.x + (dx || 14), E = CFG.ENEMY[type]; return !!entSpawn(r, type, x, terrainH(x) + (E.air ? 8 : 0.7), { elite: true, baseY: terrainH(x) + 8 }); };
// "Nothing floats": label the connected pixel groups of the last composed rig (MECH.cv). One group = everything is attached.
EH.dev.floatScan = function (mark, src) {
  const cv = src || MECH.cv; if (!cv) return null;
  const w = cv.width, h = cv.height, c = cv.getContext('2d'), img = c.getImageData(0, 0, w, h), d = img.data, lab = new Int32Array(w * h), comps = [], st = [];
  for (let i = 0; i < w * h; i++) {
    if (lab[i] || d[i * 4 + 3] < 40) continue;
    const id = comps.length + 1, q = { n: 0, x0: w, y0: h, x1: 0, y1: 0 }; comps.push(q); lab[i] = id; st.push(i);
    while (st.length) { const k = st.pop(), x = k % w, y = (k / w) | 0; q.n++; if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y < q.y0) q.y0 = y; if (y > q.y1) q.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (!lab[j] && d[j * 4 + 3] >= 40) { lab[j] = id; st.push(j); } } }
  }
  let big = 0; for (let i = 1; i < comps.length; i++) if (comps[i].n > comps[big].n) big = i;
  const loose = comps.filter(function (q, i) { return i !== big; });
  let url = null;
  if (mark) { const m2 = makeCanvas(w, h), g = m2.getContext('2d'); g.fillStyle = '#2E2622'; g.fillRect(0, 0, w, h); g.drawImage(cv, 0, 0); const im = g.getImageData(0, 0, w, h); for (let i = 0; i < w * h; i++) if (lab[i] && lab[i] !== big + 1) { im.data[i * 4] = 255; im.data[i * 4 + 1] = 0; im.data[i * 4 + 2] = 255; } g.putImageData(im, 0, 0); url = m2.toDataURL(); }
  return { groups: comps.length, loose: loose, url: url };
};
// Every baked machine sprite must be one connected piece too (bosses in every state, all machines, world props).
EH.dev.floatSprites = function () {
  const out = [], chk = function (name, cv) { const r = EH.dev.floatScan(false, cv); if (r.loose.length) out.push(name + ': ' + r.loose.length + ' loose ' + JSON.stringify(r.loose.slice(0, 3))); };
  let n = 0;
  for (let i = 0; i < BOSSES.length; i++) for (const st of [{}, { plow: 0 }, { vent: 1 }, { can: [0, 1] }, { can: [0, 0] }, { dead: true }]) for (const f of [0, 1]) {
    const b = Object.assign({ d: BOSSES[i], plow: 1, vent: 0, can: [1, 1], dead: false }, st); chk('boss ' + BOSSES[i].id + ' ' + JSON.stringify(st) + ' f' + f, bossSpr(b, f)); n++;
  }
  for (const t in ENEMY_SPR) for (const f of [0, 1]) for (const el of [0, 1]) { chk('machine ' + t + ' f' + f + ' e' + el, ENEMY_SPR[t](f, el)); n++; }
  chk('billboard', billboardSpr()); n++;
  if (typeof outpostSpr === 'function') { try { chk('outpost', outpostSpr(0)); n++; } catch (e) { out.push('outpost: ' + e.message); } }
  return { n: n, bad: out };
};
// Compose a rig in a given pose (the same call the run and hangar use) so the scan can cover poses a short run may not hit.
EH.dev.pose = function (ch, o) { o = o || {}; const s = state.save; s.chassis = ch; const body = bakeBody(computeStats()); const sl = o.slope || 0; mechCompose(ch, body, { t: o.t || 0, rot: o.rot || 0, spin: o.spin || 0, ang: o.ang || 0, air: !!o.air, sus: o.sus | 0, footY: (RIGS[ch].legs && !o.air) ? function (dxm) { return (RIGS[ch].ground - RIGS[ch].oy) / AM - dxm * sl; } : null }, null); return true; };
EH.dev.cockpits = function () { return { ids: COCKPIT_IDS.slice(), shapes: COCKPIT_IDS.map(function (id) { return PARTS[id].shape; }), cells: COCKPIT_IDS.map(function (id) { return SHAPES[PARTS[id].shape].length; }) }; };
EH.dev.statsRaw = function () { const st = computeStats(); return { tq: +st.torque.toFixed(3), sp: +st.topSpeed.toFixed(3), core: st.coreHp, drive: +st.driveHp.toFixed(1), tele: st.teleMul, mag: st.magnet, armor: st.coreArmor, w: st.weapons.length, sup: st.supply, rep: +st.repair.toFixed(2), lift: +st.lift.toFixed(3), drag: st.glideDrag }; };
EH.dev.unlockAll = function () {
  const s = state.save; for (const id of PART_IDS) if (!s.blueprints[id]) s.blueprints[id] = 1;
  for (const ch of CHASSIS_ORDER) s.chassisUnlocked[ch] = true;
  if (typeof devUnlockMore === 'function') devUnlockMore();
  hg.dirty = true;
};
EH.dev.grant = function (res, n) { const s = state.save; if (s.res[res] == null) return false; s.res[res] += n; if (s.seen) s.seen[res] = true; return true; };
EH.save = { write: writeSave, load: loadSave, exportText: exportSave, importText: importSave, reset: resetSave };
EH.hangar._cellPx = function (gx, gy) { const G = gridGet(), o = hgOrigin(G), fx = gx - Math.floor(gx), fy = gy - Math.floor(gy); for (const q of gridL(G).slots) if (q.gx === Math.floor(gx) && q.gy === Math.floor(gy)) return [o[0] + q.x * 3 + 18 + fx * 36, o[1] + q.y * 3 + 18 + fy * 36]; return null; };
EH.hangar.slots = function () { return gridL(gridGet()).slots.map(function (q) { return { gx: q.gx, gy: q.gy, k: q.k }; }); };
EH.dev.wreck = function () { const r = state.run; if (!r) return; if (r.parts) hurtPart(r, r.parts[0], 1e9); else { r.mech.hpCore = 0; endRun(r, 'WRECKED'); } };

// ---- balance bot: greedy buying by utility per cost, and a from-scratch loadout builder ----
const BOT_W = { engine: 1.3, tanks: 1.3, susp: 1.0, aero: 0.6, cooling: 0.35, kinetic: 0.6, armor: 0.6, grid: 0.5, reactor: 0.3, rnd: 0.25, alchemy: 0.8, energy: 0.2 };
const BOT_BP = { engine: 2.5, tank: 3, thruster: 1.2, fin: 1.0, turret: 1.0, armor: 0.5, cap: 0.7, cooler: 0.6, reactor: 0.5, plow: 0.7, magnet: 0.5, repair: 1.0, shield: 1.0, siphon: 0.6 };
const BOT_EQ = { scrap: 1, crude: 1.2, telemetry: 0.8, volt: 6, slag: 8 };
function botCostEq(cost) { let v = 0; for (const k in cost) v += cost[k] * BOT_EQ[k]; return Math.max(1, v); }
function botBest(cat, score) { let best = null, bs = -1; for (const id of PART_IDS) { const d = PARTS[id]; if (d.cat !== cat || !partOwned(id)) continue; const v = score(d, id) * mkMul(partMk(id)); if (v > bs) { bs = v; best = id; } } return best; }
function botBuild(turs) { // rebuild the current chassis loadout from owned blueprints (turs: explicit turret list)
  const G = gridGet(); G.parts.length = 1;
  const put = function (id, n) { let k = 0; if (!id) return 0; for (let i = 0; i < (n || 1); i++) if (autoPlace(G, id)) k++; else break; return k; };
  const eng = botBest('engine', function (d) { return d.fx.needCool ? 0.1 : d.fx.tq * d.fx.sp; });
  put(eng, 1);
  put(botBest('thruster', function (d) { return d.fx.thrust; }), 2);
  put('siphon_harpoon', 1);
  const tur = botBest('turret', function (d) { return d.wpn.dmg * (d.wpn.rate || 3) / (d.w + 4); });
  if (turs) for (const id of turs) put(id, 1); else put(tur, 2);
  put('radiator_fin', 1); if (partOwned('nanite_hive')) put('nanite_hive', 1);
  if (partOwned('cap_bank')) put('cap_bank', 1);
  put(botBest('fin', function (d) { return d.fx.lift; }), 2);
  if (partOwned('ram_plow')) put('ram_plow', 1);
  put('armor_plate', 3); if (partOwned('magnet_coil')) put('magnet_coil', 1);
  // power: add reactors until the budget closes
  for (let i = 0; i < 4; i++) { const A = gridAnalyze(G); if (A.draw <= A.supply) break; if (!put(botBest('reactor', function (d) { return -d.w / SHAPES[d.shape].length; }), 1)) break; }
  // then pack the rest of the bays with fuel, densest tank first
  const tanks = PART_IDS.filter(function (id) { return PARTS[id].cat === 'tank' && partOwned(id); }).sort(function (a, b) { return PARTS[b].fx.fuel / SHAPES[PARTS[b].shape].length - PARTS[a].fx.fuel / SHAPES[PARTS[a].shape].length; });
  for (const id of tanks) put(id, 12);
  if (!turs) put(tur, 1); put('armor_plate', 2);
  hg.dirty = true;
}
function botShop() {
  const log = []; let guard = 0; marketOnHangar();
  while (guard++ < 80) {
    let best = null, bv = 0;
    for (const u of UPG) { const L = upgLevel(u.id); if (L >= 10) continue; const cost = upgCost(u); if (!canAfford(cost)) continue; const v = BOT_W[u.id] * (upgCurve(L + 1) - upgCurve(L)) * 10 / botCostEq(cost); if (v > bv) { bv = v; best = { up: u.id }; } }
    const st = state.save.market.stock;
    for (let i = 0; i < st.length; i++) { const it = st[i]; if (it.sold) continue; const cost = itemCost(it); if (!canAfford(cost)) continue; const v = (it.type === 'bp' ? (BOT_BP[PARTS[it.id].cat] || 1) * (PARTS[it.id].unlock === 'start' ? (PARTS[it.id].cat === 'tank' ? 1 : 0.4) : 1) : it.type === 'mk' ? 0.6 : it.type === 'boost' ? 0.04 : 0.002) / botCostEq(cost); if (v > bv) { bv = v; best = { mk: i }; } }
    if (!best) break;
    if (best.up) { upgBuy(best.up); log.push('up:' + best.up); } else { const it = st[best.mk]; marketBuy(best.mk); log.push(it.type + ':' + it.id); }
  }
  botBuild();
  return log;
}
EH.econ = { shop: botShop, build: botBuild, res: function () { return Object.assign({}, state.save.res); }, upgrades: function () { return Object.assign({}, state.save.upgrades); } };
EH.ui = { open: function (kind) { if (kind === 'settings') openSettings(); else if (kind === 'fame') openFame(); else if (kind === 'how') openHow(); else state.ui.overlay = kind ? { kind: kind } : null; }, tier: function (t) { hud.devTier = t == null ? -1 : t; return hudTier(); }, cord: function () { return { a: cord.a, grab: cord.grab, pull: cord.pull }; }, mouse: function () { return { x: Math.round(input.mouse.x), y: Math.round(input.mouse.y), down: input.mouse.down }; }, probe: function () { juice.flash = 0; flash(1); const f = juice.flash; juice.flash = 0; return { flash: f, scrapCol: RES_COL().scrap, hud: state.debug.hudPreset, cord: cord.a, blowT: state.run ? state.run.mech.blowT : 0 }; }, motion: function (reset) { if (reset) state.debug.motion = null; return state.debug.motion; }, market: function () { return JSON.parse(JSON.stringify(state.save.market)); }, buy: marketBuy, upg: upgBuy, upgList: function () { return UPG.map(function (u) { return { id: u.id, cost: u.cost }; }); }, contracts: function () { return contractsFill().slice(); } };
EH.dev.locoOverlap = function () { const o = {}; for (const ch of CHASSIS_ORDER) o[ch] = locoOverlap(ch); return o; };
EH.dev.rigSheet = rigSheet;
