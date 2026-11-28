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
EH.dev.unlockAll = function () {
  const s = state.save; for (const id of PART_IDS) if (!s.blueprints[id]) s.blueprints[id] = 1;
  for (const ch of CHASSIS_ORDER) s.chassisUnlocked[ch] = true;
  if (typeof devUnlockMore === 'function') devUnlockMore();
  hg.dirty = true;
};
EH.dev.grant = function (res, n) { const s = state.save; if (s.res[res] == null) return false; s.res[res] += n; if (s.seen) s.seen[res] = true; return true; };
EH.save = { write: writeSave, load: loadSave, exportText: exportSave, importText: importSave, reset: resetSave };
EH.hangar._cellPx = function (cx, cy) { const G = gridGet(), S = hgCell(G), o = hgOrigin(G, S); return [o[0] + (cx + 0.5) * S, o[1] + (cy + 0.5) * S]; };
EH.dev.wreck = function () { const r = state.run; if (!r) return; if (r.parts) hurtPart(r, r.parts[0], 1e9); else { r.mech.hpCore = 0; endRun(r, 'WRECKED'); } };

// ---- balance bot: greedy buying by utility per cost, and a from-scratch loadout builder ----
const BOT_W = { engine: 1.3, tanks: 1.3, susp: 1.0, aero: 0.6, cooling: 0.35, kinetic: 0.6, armor: 0.6, grid: 0.5, reactor: 0.3, rnd: 0.25, alchemy: 0.8, energy: 0.2 };
const BOT_BP = { engine: 4, tank: 3, thruster: 1.6, fin: 1.4, turret: 1.8, armor: 0.8, cap: 1.0, cooler: 0.9, reactor: 0.8, plow: 1.0, magnet: 0.7, repair: 1.3, shield: 1.3, siphon: 1 };
const BOT_EQ = { scrap: 1, crude: 1.2, telemetry: 0.8, volt: 6, slag: 8 };
function botCostEq(cost) { let v = 0; for (const k in cost) v += cost[k] * BOT_EQ[k]; return Math.max(1, v); }
function botBest(cat, score) { let best = null, bs = -1; for (const id of PART_IDS) { const d = PARTS[id]; if (d.cat !== cat || !partOwned(id)) continue; const v = score(d, id) * mkMul(partMk(id)); if (v > bs) { bs = v; best = id; } } return best; }
function botBuild() { // rebuild the current chassis loadout from owned blueprints
  const G = gridGet(); G.parts.length = 1;
  const put = function (id, n) { let k = 0; if (!id) return 0; for (let i = 0; i < (n || 1); i++) if (autoPlace(G, id)) k++; else break; return k; };
  const eng = botBest('engine', function (d) { return d.fx.needCool ? 0.1 : d.fx.tq * d.fx.sp; });
  put(eng, 1);
  put(botBest('thruster', function (d) { return d.fx.thrust; }), 2);
  put('siphon_harpoon', 1);
  const tur = botBest('turret', function (d) { return d.wpn.dmg * (d.wpn.rate || 3) / (d.w + 4); });
  put(tur, 2);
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
  put(tur, 1); put('armor_plate', 2);
  hg.dirty = true;
}
function botShop() {
  const log = []; let guard = 0; marketOnHangar();
  while (guard++ < 80) {
    let best = null, bv = 0;
    for (const u of UPG) { const L = upgLevel(u.id); if (L >= 10) continue; const cost = upgCost(u); if (!canAfford(cost)) continue; const v = BOT_W[u.id] * (upgCurve(L + 1) - upgCurve(L)) * 10 / botCostEq(cost); if (v > bv) { bv = v; best = { up: u.id }; } }
    const st = state.save.market.stock;
    for (let i = 0; i < st.length; i++) { const it = st[i]; if (it.sold) continue; const cost = itemCost(it); if (!canAfford(cost)) continue; const v = (it.type === 'bp' ? (BOT_BP[PARTS[it.id].cat] || 1) * (PARTS[it.id].unlock === 'start' ? (PARTS[it.id].cat === 'tank' ? 1 : 0.4) : 1) : it.type === 'mk' ? 1.0 : it.type === 'boost' ? 0.1 : 0.01) / botCostEq(cost); if (v > bv) { bv = v; best = { mk: i }; } }
    if (!best) break;
    if (best.up) { upgBuy(best.up); log.push('up:' + best.up); } else { const it = st[best.mk]; marketBuy(best.mk); log.push(it.type + ':' + it.id); }
  }
  botBuild();
  return log;
}
EH.econ = { shop: botShop, build: botBuild, res: function () { return Object.assign({}, state.save.res); }, upgrades: function () { return Object.assign({}, state.save.upgrades); } };
EH.ui = { open: function (kind) { state.ui.overlay = kind ? { kind: kind } : null; }, market: function () { return JSON.parse(JSON.stringify(state.save.market)); }, buy: marketBuy, upg: upgBuy, upgList: function () { return UPG.map(function (u) { return { id: u.id, cost: u.cost }; }); }, contracts: function () { return contractsFill().slice(); } };
EH.dev.locoOverlap = function () { const o = {}; for (const ch of CHASSIS_ORDER) o[ch] = locoOverlap(ch); return o; };
EH.dev.locoCells = locoOverlapCells;
EH.dev.locoDump = function (ch, cx, cy) { // ASCII dump of one cell after composing locomotion only
  const L = chassisLayout(ch, 4), G = Math.round(CHASSIS[ch].clear * AM); mechCompose(ch, L, null, G, 0.9, 0, 0.37, false, 1.1, null, null);
  const x0 = MECH.OX - L.W * CS / 2 + cx * CS, y0 = MECH.OY - L.H * CS + cy * CS, d = MECH.c.getImageData(x0 - 8, y0 - 8, 24, 32).data; const rows = [];
  for (let j = 0; j < 32; j++) { let s = ''; for (let i = 0; i < 24; i++) s += d[(j * 24 + i) * 4 + 3] > 0 ? '#' : (i >= 8 && i < 16 && j >= 8 && j < 16 ? '.' : ' '); rows.push(s); }
  return rows;
};
EH.dev.rigSheet = rigSheet;
