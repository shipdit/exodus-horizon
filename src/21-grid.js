// 21-grid: the mech grid. Interior cols x rows plus a one-cell exterior ring. Placement rules, adjacency synergies,
// stat computation, the per-part HP/damage/repair model, and the baked mech body sprite.
function U(name) { return (typeof upgFx === 'function') ? upgFx(name) : 0; }

// Grid Expansion: odd levels open more of the frame (4 steps, per-chassis lvl map); even levels brace it (+6% structure).
function gridLevel() { return (state.save.upgrades.grid | 0); }
function gridStep() { return Math.min(4, Math.ceil(gridLevel() / 2)); }
function gridL(G) { return chassisLayout(G.ch, gridStep()); }
function cellT(L, x, y) { return (y >= 0 && y < L.H && x >= 0 && x < L.W) ? L.t[y][x] : null; }
function inGrid(G, x, y) { return !!cellT(gridL(G), x, y); }
function isRing(G, x, y) { const L = gridL(G), t = cellT(L, x, y); return !!t && t !== 'i'; } // a special mount

// Part 0 is always the cockpit: a real block in the cockpit bay. It can be swapped or moved, never removed.
function cockpitSpot(G, id) { // best free bay position: top row first, then as far forward as it fits
  const L = gridL(G), occ = gridOcc(G, 0); let best = null, bs = 1e9;
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { const ck = gridCheck(G, id, x, y, 0, 0, occ); if (!ck.ok) continue; const sc = y * 10 - x + ck.evict.length * 100; if (sc < bs) { bs = sc; best = [x, y]; } }
  return best;
}
// Fit a cockpit at x,y: stows any blocks standing in its bay cells, then replaces part 0. Returns the check (with .stowed).
function cockpitSet(G, id, x, y) {
  const ck = gridCheck(G, id, x, y, 0, 0); if (!ck.ok) return ck;
  ck.stowed = ck.evict.length; ck.evict.sort(function (a, b) { return b - a; }); for (const j of ck.evict) if (j > 0) G.parts.splice(j, 1);
  G.parts[0] = { id: id, x: x, y: y, rot: 0 }; return ck;
}
function gridNew(ch) { const G = { v: 5, ch: ch, parts: [] }, sp = cockpitSpot(G, COCKPIT_DEFAULT); G.parts.push({ id: COCKPIT_DEFAULT, x: sp[0], y: sp[1], rot: 0 }); return G; }
function gridOcc(G, skip) { // [y][x] -> part index or -1
  const L = gridL(G), occ = [];
  for (let y = 0; y < L.H; y++) { const row = []; for (let x = 0; x < L.W; x++) row.push(-1); occ.push(row); }
  for (let i = 0; i < G.parts.length; i++) {
    if (i === skip) continue;
    const p = G.parts[i];
    for (const c of partCells(p.id, p.rot)) { const x = p.x + c[0], y = p.y + c[1]; if (y >= 0 && y < L.H && x >= 0 && x < L.W) occ[y][x] = i; }
  }
  return occ;
}
// Placement rules: a block fits any free socket, except thrusters need a REAR mount (◀), plows a FRONT mount (▶),
// fins and wings a TOP mount (▲). Returns { ok, reason, cells:[[x,y,bad]] } for id at x,y (top-left of its rotated box).
function gridCheck(G, id, x, y, rot, skip, occ) {
  const d = PARTS[id], cells = partCells(id, rot), L = gridL(G); occ = occ || gridOcc(G, skip);
  const out = { ok: true, reason: '', cells: [], evict: [] };
  function fail(reason) { if (out.ok) { out.ok = false; out.reason = reason; } }
  for (const c of cells) {
    const cx = x + c[0], cy = y + c[1], t = cellT(L, cx, cy); let bad = false;
    if (!t) { bad = true; fail('No socket there'); }
    else if (d.slot === 'cockpit' && t !== 'c') { bad = true; fail('The cockpit goes in the cockpit bay (the ◆ sockets)'); }
    else if (occ[cy][cx] >= 0 && d.slot === 'cockpit' && t === 'c') { if (out.evict.indexOf(occ[cy][cx]) < 0) out.evict.push(occ[cy][cx]); } // the bay is the cockpit's first: blocks in the way get stowed
    else if (occ[cy][cx] >= 0) { bad = true; fail('Overlaps ' + PARTS[G.parts[occ[cy][cx]].id].name); }
    else if (d.slot === 'front' && t !== 'f') { bad = true; fail('Plows need a FRONT mount (the ▶ sockets)'); }
    else if (d.slot === 'rear' && t !== 'r') { bad = true; fail('Thrusters need a REAR mount (the ◀ sockets)'); }
    else if (d.slot === 'top' && t !== 't') { bad = true; fail('Fins and wings need a TOP mount (the ▲ sockets)'); }
    out.cells.push([cx, cy, bad]);
  }
  return out;
}
function gridPlace(G, id, x, y, rot) {
  if (!PARTS[id] || PARTS[id].fixed) return { ok: false, reason: 'Unknown part' };
  if (!partOwned(id)) return { ok: false, reason: 'Blueprint not owned' };
  if (PARTS[id].cat === 'core') return cockpitSet(G, id, x, y); // a cockpit replaces the one fitted
  if (partPlaced(G, id) >= partLimit(id)) return { ok: false, reason: 'No spare ' + PARTS[id].name + ': buy its blueprint in the Market for unlimited copies' };
  const chk = gridCheck(G, id, x, y, rot | 0);
  if (chk.ok) G.parts.push({ id: id, x: x, y: y, rot: (rot | 0) & 3 });
  return chk;
}
function gridPartAt(G, x, y) { if (!inGrid(G, x, y)) return -1; return gridOcc(G)[y][x]; }
function gridRemove(G, idx) { if (idx <= 0 || idx >= G.parts.length) return null; return G.parts.splice(idx, 1)[0]; }
// First valid spot, scanning the cells that suit the slot first. Used for the default kit, tests and the balance bot.
function autoPlace(G, id) {
  if (PARTS[id].cat === 'core') { if (!partOwned(id)) return false; const sp = cockpitSpot(G, id); if (!sp) return false; return cockpitSet(G, id, sp[0], sp[1]).ok; }
  if (!partOwned(id) || partPlaced(G, id) >= partLimit(id)) return false;
  const d = PARTS[id], occ = gridOcc(G), L = gridL(G), TW = L.W, TH = L.H, cp = L.core;
  let best = null, bestScore = 1e9;
  const nrot = (d.shape === '1x1' || d.shape === '2x2') ? 1 : (d.shape === 'L' || d.shape === 'T') ? 4 : 2;
  for (let rot = 0; rot < nrot; rot++) {
    for (let y = -1; y < TH; y++) for (let x = -1; x < TW; x++) {
      if (!gridCheck(G, id, x, y, rot, -1, occ).ok) continue;
      // score: interior parts hug the core; turrets like the top/front; armour likes the front; others anywhere
      let sc = rot * 0.1;
      { const kk = cellT(L, x, y); // leave the special mounts for what needs them (armour is welcome up front)
        if (kk === 'c') sc += 12; // keep the cockpit bay clear until the hull is full
        if ((kk === 'f' || kk === 'r') && d.slot !== 'front' && d.slot !== 'rear' && !(kk === 'f' && (d.cat === 'armor' || d.cat === 'shield'))) sc += 8;
        if (kk === 't' && d.slot !== 'top' && d.cat !== 'turret' && d.cat !== 'siphon' && d.cat !== 'magnet') sc += 5; if (kk === 'b' && d.cat !== 'tank') sc += 2; }
      if (d.slot === 'int') sc += Math.abs(x - cp[0]) + Math.abs(y - cp[1]) * 1.5 + (cellT(L, x, y) !== 'i' ? 4 : 0); // keep hull kit off the special mounts
      else if (d.cat === 'turret' || d.cat === 'siphon' || d.cat === 'magnet') sc += y * 3 + (TW - x) * 0.5;
      else if (d.cat === 'armor' || d.cat === 'shield') sc += (TW - x) * 2 + Math.abs(y - TH / 2);
      else sc += Math.abs(y - TH / 2);
      if (sc < bestScore) { bestScore = sc; best = [x, y, rot]; }
    }
  }
  if (!best) return false;
  G.parts.push({ id: best ? id : id, x: best[0], y: best[1], rot: best[2] }); return true;
}
function gridDefault(ch) { const G = gridNew(ch); for (const id of START_KIT) autoPlace(G, id); return G; }
// The saved grid for a chassis, created with the starting kit on first use.
function gridGet(ch) {
  const s = state.save; ch = ch || s.chassis;
  let G = s.grids[ch];
  if (G && G.v === 4 && G.ch === ch && G.parts) { // older save: the cockpit was not a block. Fit the default cab, keep every block that still fits.
    const N = gridNew(ch); for (const p of G.parts) if (PARTS[p.id] && PARTS[p.id].cat !== 'core' && gridCheck(N, p.id, p.x, p.y, p.rot).ok) N.parts.push({ id: p.id, x: p.x, y: p.y, rot: p.rot });
    G = s.grids[ch] = N;
  }
  if (!G || G.v !== 5 || G.ch !== ch || !G.parts || !G.parts.length || !PARTS[G.parts[0].id] || PARTS[G.parts[0].id].cat !== 'core') G = s.grids[ch] = gridDefault(ch);
  return G;
}

// ---- analysis: adjacency + synergies + power budget ----
function gridAnalyze(G) {
  const occ = gridOcc(G), n = G.parts.length, parts = [], syn = [], warn = [], LL = gridL(G);
  for (let i = 0; i < n; i++) {
    const p = G.parts[i], d = PARTS[p.id];
    parts.push({ i: i, id: p.id, def: d, cat: d.cat, x: p.x, y: p.y, rot: p.rot, cells: partCells(p.id, p.rot).map(function (c) { return [p.x + c[0], p.y + c[1]]; }), adj: [], mk: partMk(p.id), exposed: false, guarded: false, repairAdj: false, capAdj: false, coolAdj: 0, tankAdj: 0 });
  }
  const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  for (const P of parts) {
    for (const c of P.cells) for (let k = 0; k < 4; k++) {
      const x = c[0] + DX[k], y = c[1] + DY[k];
      if (!inGrid(G, x, y)) { if (P.cat === 'tank') P.edge = true; continue; } // sits on the outer edge of the frame
      const j = occ[y][x];
      if (j >= 0 && j !== P.i && P.adj.indexOf(j) < 0) P.adj.push(j);
      // a tank is exposed when one of its cells touches an empty or unarmoured ring cell
      if (P.cat === 'tank' && j >= 0 && (parts[j].cat === 'armor' || parts[j].cat === 'shield')) P.armored = true;
    }
  }
  let supply = 20 + U('watts'), draw = 0;
  for (const P of parts) if (P.cat === 'tank') P.exposed = !!P.edge && !P.armored; // an edge tank with no armour beside it can rupture
  for (const P of parts) {
    const d = P.def;
    if (d.w < 0) supply += -d.w * mkMul(P.mk); else draw += d.w;
    for (const j of P.adj) {
      const Q = parts[j];
      if (Q.cat === 'armor') P.guarded = true;
      if (Q.cat === 'repair') P.repairAdj = true;
      if (Q.cat === 'cap') P.capAdj = true;
      if (Q.cat === 'cooler') P.coolAdj++;
      if (Q.cat === 'tank') P.tankAdj++;
    }
    if (P.cat === 'cooler') { let k = 0; for (const j of P.adj) if (parts[j].cat === 'reactor' || parts[j].cat === 'turret') k++; P.coolSyn = d.fx.loop ? k : Math.min(1, k); if (P.coolSyn) syn.push(d.name + ': +' + (25 * P.coolSyn) + '% venting (next to reactor/turret)'); }
    if (P.cat === 'engine' && P.tankAdj) syn.push(d.name + ': +25% Nitro duration (fuel tank adjacent)');
    if (P.cat === 'turret' && d.wpn.kind === 'energy' && P.capAdj) syn.push(d.name + ': +20% fire rate (capacitor adjacent)');
    if (P.cat === 'thruster' && P.capAdj) syn.push(d.name + ': +20% thrust (capacitor adjacent)');
    if (P.repairAdj && P.cat !== 'repair') syn.push(d.name + ': +50% repair (repair node adjacent)');
    if (P.cat === 'tank' && P.exposed && !d.fx.noRupture) warn.push(d.name + ' sits on the outer edge with no armor beside it: 12% rupture chance per hull hit');
    if (d.fx && d.fx.needCool && P.coolAdj < d.fx.needCool) { P.starved = true; warn.push(d.name + ' needs ' + d.fx.needCool + ' adjacent coolers (running at half power)'); }
  }
  if (!parts.some(function (P) { return P.cat === 'engine'; })) warn.push('NO ENGINE: the mech will barely move');
  if (draw > supply) warn.push('Power deficit: ' + Math.round(draw) + ' W drawn of ' + Math.round(supply) + ' W. Turrets and thrusters slow down.');
  // collapse duplicate lines ("Jerry Can is exposed" x2)
  function dedupe(a) { const m = new Map(); for (const t of a) m.set(t, (m.get(t) || 0) + 1); const o = []; m.forEach(function (n, t) { o.push(n > 1 ? n + '× ' + t : t); }); return o; }
  return { parts: parts, syn: dedupe(syn), warn: dedupe(warn), supply: supply, draw: draw, occ: occ };
}

// ---- stats: chassis x parts x upgrades ----
function computeStats(chOverride) {
  const s = state.save, ch = chOverride || s.chassis, C = CHASSIS[ch], M = C.mods, B = CFG.BASE;
  const G = gridGet(ch), A = gridAnalyze(G), st = baseStats(), CP = PARTS[G.parts[0].id], cf = CP.fx || {}; // CP = the fitted cockpit
  const hpMul = (1 + U('partHp') + 0.06 * Math.floor(gridLevel() / 2)) * (1 + (cf.partHp || 0));
  const LY = gridL(G);
  st.chassis = ch; st.cols = LY.W; st.rows = LY.H; st.an = A; st.hpMul = hpMul;
  let engs = [], fuel = B.fuel, vent = 1, cap = CFG.CAP.max, regen = 1, nitro = 0, nheat = 0, eheat = 0, heatAmb = 0, nitroHeatF = 1;
  let thrust = M.rotor ? 1.1 : 0, drain = 0, lift = 0, gnd = 0, repair = 1, weld = 0, magnet = 1, ram = 12 + (M.ram || 0), bounce = 1, shield = 0, shieldRegen = 0, tankEng = 0, siphon = 0;
  st.weapons = [];
  const synK = 1 + U('synergy') + (cf.syn || 0), alch = (typeof upgLevel === 'function') ? upgLevel('alchemy') : 0;
  const nTank = {};
  for (const P of A.parts) {
    const d = P.def, f = d.fx || {}, k = mkMul(P.mk);
    switch (P.cat) {
      case 'engine': { const half = P.starved ? 0.5 : 1; engs.push({ tq: (1 + (f.tq * k - 1)) * half, sp: (1 + (f.sp * (1 + 0.1 * (P.mk - 1)) - 1)) * half }); nitro += f.nitro || 0; nheat += f.nheat || 0; eheat += f.heat || 0; if (P.tankAdj) tankEng++; break; }
      case 'tank': fuel += f.fuel * k * Math.pow(CFG.TANK_STACK, nTank[d.name] | 0); nTank[d.name] = (nTank[d.name] | 0) + 1; break; // plumbing loss: each extra copy of the same tank holds a little less
      case 'reactor': heatAmb += f.heatAmb || 0; break;
      case 'cooler': vent += f.vent * k * (1 + 0.25 * synK * (P.coolSyn || 0)); if (f.nitroHeat) nitroHeatF *= f.nitroHeat; break;
      case 'cap': cap += f.cap * k; regen += f.regen || 0; break;
      case 'repair': repair += (f.repair || 0) * k; weld += (f.weld || 0) * k; break;
      case 'turret': st.weapons.push({ pi: P.i, w: d.wpn, mk: P.mk, rate: (d.wpn.kind === 'energy' && P.capAdj) ? 1 + 0.2 * synK : 1 }); break;
      case 'siphon': siphon += k; st.siphonPi = P.i; break;
      case 'plow': ram += f.ram * k; bounce *= f.bounce; break;
      case 'thruster': thrust += f.thrust * k * (P.capAdj ? 1 + 0.2 * synK : 1); drain += f.drain || 0; break;
      case 'fin': lift += f.lift * k; gnd += f.gnd || 0; break;
      case 'shield': shield += f.shield * k; shieldRegen += f.shieldRegen; break;
      case 'magnet': magnet += f.magnet * k; break;
      case 'core': magnet += (f.magnet || 0) * k; repair += (f.repair || 0) * k; lift += (f.lift || 0) * k; if (d.wpn) st.weapons.push({ pi: P.i, w: d.wpn, mk: P.mk, rate: 1 }); break;
    }
  }
  engs.sort(function (a, b) { return b.tq * b.sp - a.tq * a.sp; });
  let tq = 0.35, sp = 0.5;
  if (engs.length) { tq = engs[0].tq; sp = engs[0].sp; for (let i = 1; i < engs.length; i++) { tq += 0.3 * engs[i].tq; sp += 0.12 * engs[i].sp; } }
  st.torque = B.torque * (M.torque || 1) * tq * (1 + U('torque')) * (cf.tq || 1);
  st.topSpeed = B.topSpeed * (M.topSpeed || 1) * sp * (1 + U('speed')) * (1 + gnd) * (cf.sp || 1);
  if (cf.rate) for (const w of st.weapons) w.rate *= 1 + cf.rate;
  st.cockpit = G.parts[0].id; st.teleMul = (cf.tele || 0) * mkMul(partMk(G.parts[0].id)); st.coreArmor = cf.armor || 0;
  st.fuelMax = fuel + U('fuel');
  st.capMax = cap; st.capRegen = CFG.CAP.regen * regen;
  st.vent = vent + U('vent'); st.lockoutMul = 1 - U('lockout');
  st.nitroMul = 1 + nitro + U('nitro'); st.nitroHeatMul = (1 + nheat) * nitroHeatF; st.heatMul = 1 + eheat; st.heatAmb = heatAmb;
  st.nitroBurn = (1 / (1 + 0.25 * synK * Math.min(2, tankEng))) * (alch >= 3 ? 0.75 : 1); st.ecoMul = 1 - U('eco'); st.burnMul = 1 - U('burn');
  st.cryoDiesel = alch >= 6; st.bioScrap = alch >= 9 ? 0.4 : 0; st.pitchMul = 1 + U('pitch');
  st.powerF = A.draw > A.supply ? Math.max(0.3, A.supply / A.draw) : 1; st.supply = A.supply; st.draw = A.draw;
  st.thrustUnits = thrust;
  st.thrust = B.thrust * thrust * (1 + U('jet')) * st.powerF; st.thrustLift = thrust > 0 ? B.thrustLift * Math.min(1.5, 0.75 + 0.25 * thrust) : 0;
  st.thrustDrain = (M.rotor ? 13 : CFG.CAP.thrustDrain) * (1 + drain);
  if (M.rotor) st.thrustLift = B.thrustLift * 1.65;
  st.jetImpulse = B.jetImpulse * (1 + U('jet') * 0.6) * (M.jet || 1);
  st.level = M.level || 1; st.hover = !!M.hover; st.stepOver = !!M.stepOver; st.mineMul = M.mineMul || 1; st.perfectBoost = M.perfectBoost || 0; st.rotor = !!M.rotor;
  st.lift = B.lift * (M.lift || 1) * (1 + lift) * (1 + U('lift')); st.glideDrag = (M.glideDrag || 1) * (cf.drag || 1); st.thermal = M.thermal || 1;
  st.driveHp = B.driveHp * (M.driveHp || 1) * (1 + U('driveHp') + (cf.driveHp || 0)) * hpMul; st.coreHp = Math.round(CP.hp * mkMul(partMk(G.parts[0].id)) * hpMul);
  st.landKeep = U('landKeep'); st.noLandPenalty = !!M.noLandPenalty; st.leap = !!M.leap; st.plowThrough = !!M.plowThrough;
  st.climb = M.climb || 0; st.sandFric = M.sandFric || 1; st.slamMul = (M.slamMul || 1); st.detach = M.detach || 1;
  st.repair = 2 * repair * (1 + U('repair')); st.weld = weld; st.magnet = magnet;
  st.ramDmg = ram * (1 + U('ram')); st.bounce = bounce; st.shieldMax = shield; st.shieldRegen = shieldRegen * st.powerF;
  st.siphon = siphon; st.bandMul = 1 + U('band'); st.launchSpeed = B.launchSpeed * (1 + U('speed') * 0.5);
  st.rupture = 0.12 * (1 - U('rupture'));
  const RG = RIGS[ch];
  st.rideH = (RG.ground - RG.oy) / AM; st.wheelbase = Math.max(2.4, RG.w / AM * 0.55);
  st.hullW = RG.w / AM * 0.72; st.hullH = RG.oy / AM * 0.8; st.hullCy = st.hullH / 2; // mech.y is the hull bottom; the hull centre sits above it
  return st;
}
// Compact, comparable summary (tests and the hangar readout).
function statSummary(st) {
  return { torque: +st.torque.toFixed(3), topSpeed: +st.topSpeed.toFixed(3), fuel: +st.fuelMax.toFixed(2), cap: +st.capMax.toFixed(2), vent: +st.vent.toFixed(4), supply: st.supply, draw: st.draw,
    thrust: +st.thrustUnits.toFixed(3), lift: +(st.lift / CFG.BASE.lift).toFixed(3), repair: +st.repair.toFixed(3), nitroBurn: +st.nitroBurn.toFixed(4), weapons: st.weapons.map(function (w) { return PARTS[st.an.parts[w.pi].id].name + ' x' + w.rate; }), syn: st.an.syn.slice(), warn: st.an.warn.slice() };
}

// ---- per-run part state ----
function gridRunInit(r) {
  const st = r.stats; if (!st.an) return;
  r.parts = st.an.parts.map(function (P) {
    const max = Math.round(P.def.hp * (P.cat === 'armor' || P.cat === 'core' ? mkMul(P.mk) : 1) * st.hpMul);
    return { i: P.i, id: P.id, def: P.def, cat: P.cat, cells: P.cells, adj: P.adj, mk: P.mk, hp: max, max: max, exposed: P.exposed, guarded: P.guarded, repairAdj: P.repairAdj, leak: false, off: false, cool: 0, aim: 0, flash: 0 };
  });
  r.occ = st.an.occ; r.TW = st.cols; r.TH = st.rows;
  { const sl = rigSlots(st.chassis, gridStep()), at = {}; for (const q of sl) at[q.gx + ',' + q.gy] = q;
    for (const p of r.parts) { p.pxs = []; for (const k of p.cells) { const q = at[k[0] + ',' + k[1]]; if (q) p.pxs.push([q.x, q.y]); } p.px = p.pxs[0] || null; } }
  r.shield = st.shieldMax; r.shieldT = 0; r.leaks = 0; r.repairPick = -1; r.weld = { pi: -1, t: 0 };
  r.mech.hpCore = r.parts[0].hp; r.mech.liftF = 1; r.mech.thrF = 1; r.mech.engF = 1;
  if (!state.headless) r.body = bakeBody(st);
}
function partFactor(p) { return p.hp <= 0 || p.off ? 0 : p.hp < p.max * 0.5 ? 0.7 : 1; }
// Re-derive damage multipliers after any threshold crossing.
function recalcRun(r) {
  const m = r.mech; let thrN = 0, thrS = 0, finN = 0, finS = 0, engBest = -1;
  for (const p of r.parts) {
    const f = partFactor(p);
    if (p.cat === 'thruster') { thrN++; thrS += f; } else if (p.cat === 'fin') { finN++; finS += f; } else if (p.cat === 'engine') engBest = Math.max(engBest, f);
  }
  m.thrF = thrN ? thrS / thrN : 1;
  m.liftF = (thrN + finN) ? (thrS + finS) / (thrN + finN) : 1;
  m.engF = engBest < 0 ? 1 : engBest === 0 ? 0.4 : engBest;
  m.engHurt = engBest >= 0 && engBest < 1;
  let leaks = 0; for (const p of r.parts) if (p.leak) leaks++; r.leaks = leaks;
}
function partWorld(r, p, out) { // world position of a part's first block centre (the cockpit for the core)
  const m = r.mech, st = r.stats, RG = RIGS[st.chassis];
  const lx = p.px ? (p.px[0] + 6 - RG.ox) / AM : RG.w * 0.25 / AM, ly = p.px ? (RG.oy - p.px[1] - 6) / AM : st.hullH * 0.5;
  const cs = Math.cos(m.ang), sn = Math.sin(m.ang);
  out.x = m.x + lx * cs - ly * sn; out.y = m.y + lx * sn + ly * cs; return out;
}
const _pw = { x: 0, y: 0 };
function hurtPart(r, p, dmg) {
  const was = p.hp; p.hp = Math.max(0, p.hp - dmg); p.flash = 0.25;
  const half = p.max * 0.5;
  if ((was >= half && p.hp < half) || (was > 0 && p.hp <= 0)) {
    if (p.hp <= 0) { p.off = true; if (p.def.slot !== 'int') sfx('klaxon'); partWorld(r, p, _pw); fxShards(_pw.x, _pw.y, 6, 7, CAT_COL[p.cat]); fxSmoke(_pw.x, _pw.y, 4, 0, 1); if (p.cat !== 'core') stamp(p.def.name.toUpperCase() + ' OFFLINE', COL.red, { size: 15, y: 210, life: 1.3 }); }
    recalcRun(r);
  }
  if (p.cat === 'tank' && !p.leak && p.def.fx.ruptureAt && p.hp < p.max * p.def.fx.ruptureAt) { p.leak = true; recalcRun(r); sfx('klaxon'); stamp('TANK RUPTURED', COL.amber, { size: 15, y: 210, life: 1.3 }); }
  if (p.cat === 'core') { r.mech.hpCore = p.hp; if (p.hp <= 0) endRun(r, 'WRECKED'); }
}
// A hit strikes the outermost live part along a lane from the impact side; interior parts are shielded by what is outside them.
function gridDamage(r, dmg, side, self) {
  const m = r.mech; if (m.invuln > 0 || r.over || !r.parts) return;
  if (r.shield > 0 && !self) {
    const a = Math.min(r.shield, dmg); r.shield -= a; dmg -= a; r.shieldT = 3; r.shieldFlash = 0.3; sfx('zap');
    if (dmg <= 0.01) return;
  }
  r.stat.dmgTaken += dmg; r.lastHitT = r.time;
  m.hurtT = 0.2; sfx('hurt'); vignette(0.45, COL.red); addTrauma(Math.min(0.3, dmg * 0.012));
  if (typeof cockpitKick === 'function') cockpitKick(side === 'front' ? -5 : side === 'rear' ? 5 : 0, side === 'top' ? 5 : -3);
  if (side === 'under') { const d2 = dmg * 0.6; hurtDrive(r, d2); dmg -= d2; }
  const TW = r.TW, TH = r.TH, rng = r.rng;
  let target = null;
  for (let tries = 0; tries < 3 && !target; tries++) {
    if (side === 'front' || side === 'rear') {
      const y = Math.floor(rng() * TH);
      for (let k = 0; k < TW; k++) { const x = side === 'front' ? TW - 1 - k : k, j = r.occ[y][x]; if (j >= 0 && r.parts[j].hp > 0) { target = r.parts[j]; break; } }
    } else {
      const x = Math.floor(rng() * TW);
      for (let k = 0; k < TH; k++) { const y = side === 'top' ? k : TH - 1 - k, j = r.occ[y][x]; if (j >= 0 && r.parts[j].hp > 0) { target = r.parts[j]; break; } }
    }
  }
  const tub = 1 - (r.stats.coreArmor || 0); // Bunker Cab plating
  if (!target) { hurtDrive(r, dmg * 0.5); hurtPart(r, r.parts[0], dmg * 0.5 * tub); return; } // nothing in the way: the frame and the cockpit take it
  if (target.cat === 'core') dmg *= CFG.COCKPIT.lane * tub; // the cockpit is a block now and can be hit directly; its tub shrugs off part of it
  if (target.guarded && target.cat !== 'armor') { let live = false; for (const j of target.adj) if (r.parts[j].cat === 'armor' && r.parts[j].hp > 0) live = true; if (live) dmg *= 0.7; }
  hurtPart(r, target, dmg);
  if (!self) for (const p of r.parts) { // exposed tanks may rupture on any hull hit
    if (p.cat === 'tank' && p.exposed && !p.leak && p.hp > 0 && !p.def.fx.noRupture && rng() < r.stats.rupture) { p.leak = true; recalcRun(r); sfx('klaxon'); stamp('TANK RUPTURED', COL.amber, { size: 15, y: 210, life: 1.3 }); break; }
  }
}
function hurtDrive(r, dmg) {
  const m = r.mech, was = m.hpDrive; m.hpDrive = Math.max(0, m.hpDrive - dmg);
  if (was > 0 && m.hpDrive <= 0) stamp('DRIVE CRIPPLED — CRAWL MODE', COL.red, { size: 15, y: 210, life: 1.5 });
}
// Nanites: st.repair HP/s to the highest-priority damaged thing: clicked part, Drive, thrusters+fins, then the rest.
function gridRepairStep(r, dt) {
  const st = r.stats, m = r.mech; if (!r.parts) return;
  if (r.leaks > 0) { m.fuel = Math.max(0, m.fuel - 0.4 * r.leaks * dt); }
  if (r.shieldT > 0) r.shieldT -= dt; else if (r.shield < st.shieldMax) r.shield = Math.min(st.shieldMax, r.shield + st.shieldRegen * dt);
  let tgt = null, drive = false;
  const pick = r.repairPick >= 0 ? r.parts[r.repairPick] : null;
  if (pick && pick.hp < pick.max) tgt = pick;
  else if (m.hpDrive < st.driveHp) drive = true;
  else {
    let bestPr = 9, bestF = 2;
    for (const p of r.parts) { if (p.hp >= p.max) continue; const pr = (p.cat === 'thruster' || p.cat === 'fin') ? 0 : p.cat === 'core' ? 1 : 2, f = p.hp / p.max; if (pr < bestPr || (pr === bestPr && f < bestF)) { bestPr = pr; bestF = f; tgt = p; } }
  }
  r.repairTgt = drive ? -2 : tgt ? tgt.i : -1;
  if (drive) m.hpDrive = Math.min(st.driveHp, m.hpDrive + st.repair * dt);
  else if (tgt) healPart(r, tgt, st.repair * (tgt.repairAdj ? 1.5 : 1) * dt);
  if (st.weld > 0) { // weld drone: most damaged part first
    let w = null, wf = 1; for (const p of r.parts) { const f = p.hp / p.max; if (f < wf) { wf = f; w = p; } }
    r.weld.pi = w ? w.i : -1; if (w) healPart(r, w, st.weld * dt);
  }
}
function healPart(r, p, n) {
  const was = p.hp; p.hp = Math.min(p.max, p.hp + n);
  if (p.off && p.hp >= p.max * 0.25) { p.off = false; recalcRun(r); }
  else if (was < p.max * 0.5 && p.hp >= p.max * 0.5) recalcRun(r);
  if (p.cat === 'core') r.mech.hpCore = p.hp;
}
function gridFullRepair(r) { // outposts
  if (!r.parts) return;
  for (const p of r.parts) { p.hp = p.max; p.off = false; p.leak = false; }
  r.mech.hpDrive = r.stats.driveHp; r.mech.hpCore = r.parts[0].hp; r.shield = r.stats.shieldMax; recalcRun(r);
}
