// 50-economy: five resources, twelve upgrade lines, run settlement (reward breakdown), milestones and unlocks.
const RES = ['scrap', 'crude', 'telemetry', 'volt', 'slag'];
const RES_NAME = { scrap: 'Scrap Metal', crude: 'Refined Crude', telemetry: 'Telemetry Data', volt: 'Volt Cores', slag: 'Isotope Slag' };
const RES_SHORT = { scrap: 'SCRAP', crude: 'CRUDE', telemetry: 'TELEM', volt: 'VOLT', slag: 'SLAG' };
const RES_PALETTES = [
  { scrap: '#B8C4D8', crude: '#FFB13B', telemetry: '#FF4FA3', volt: '#39E6F0', slag: '#B4F25A' },   // default
  { scrap: '#DDDDDD', crude: '#E69F00', telemetry: '#CC79A7', volt: '#56B4E9', slag: '#F0E442' },   // deuteranopia/protanopia-safe
  { scrap: '#FFFFFF', crude: '#D55E00', telemetry: '#CC79A7', volt: '#0072B2', slag: '#009E73' },   // tritanopia-safe
  { scrap: '#FFFFFF', crude: '#BBBBBB', telemetry: '#888888', volt: '#DDDDDD', slag: '#666666' },   // high-contrast mono (shapes carry meaning)
];
function RES_COL() { return RES_PALETTES[(state.save && state.save.settings.colorblind) || 0] || RES_PALETTES[0]; }
const RES_BMP = {
  scrap: ['.........', '.#######.', '#hhhhhho#', '#ooooo#o#', '#o#ooooo#', '#ooooooo#', '#sssssss#', '.#######.', '.........'],
  crude: ['....#....', '...#o#...', '...#o#...', '..#hoo#..', '.#hooos#.', '.#oooos#.', '.#oooos#.', '..#sss#..', '...###...'],
  telemetry: ['......###', '......#o#', '...####o#', '...#o##o#', '####o##o#', '#o##o##o#', '#o##o##o#', '#o##o##o#', '#########'],
  volt: ['....###..', '...#hh#..', '..#ho#...', '.#ho####.', '.#ooooo#.', '.####os#.', '...#os#..', '..#ss#...', '..###....'],
  slag: ['..#####..', '.#hoooo#.', '#hooooos#', '#oooooos#', '#oooooos#', '#oooooos#', '#ooooss#.', '.#ssss#..', '..####...'],
};
function resIcon(c, kind, x, y, s) { // distinct shapes so colour is never the only cue
  const col = RES_COL()[kind];
  drawBmp(c, bmp('res' + kind + col, RES_BMP[kind], { '#': K.soot, o: col, h: shade(col, 0.45), s: shade(col, -0.35) }), x, y, s >= 9 ? 2 : 1);
}

// ---- upgrade lines: cost(L) = base * 1.55^L, effect(L) = max * (1 - 0.82^L) / (1 - 0.82^10) ----
const UPG = [
  { id: 'grid', name: 'Grid Expansion', desc: 'Adds a column or row to the frame. Even levels brace it.', cost: { scrap: 110 }, fx: {} },
  { id: 'susp', name: 'Suspension & Locomotion', desc: 'Torque, speed kept on landing, Drive HP.', cost: { scrap: 104 }, fx: { torque: 0.7, landKeep: 0.25, driveHp: 1.0 } },
  { id: 'aero', name: 'Aero-Fins & Jump-Jets', desc: 'Lift-to-drag, pitch response, jet impulse.', cost: { scrap: 55, telemetry: 65 }, fx: { lift: 1.4, pitch: 0.6, jet: 0.5 } },
  { id: 'tanks', name: 'Fuel Tanks & Plumbing', desc: 'Tank capacity, rupture resistance.', cost: { crude: 60, scrap: 66 }, fx: { fuel: 95, rupture: 0.8 } },
  { id: 'engine', name: 'Engine & Carburetor', desc: 'Top speed, Eco and Nitro efficiency, launch sweet-spot width.', cost: { crude: 60, telemetry: 104 }, fx: { speed: 0.85, eco: 0.35, nitro: 0.4, band: 1.0 } },
  { id: 'alchemy', name: 'Fuel Alchemy', desc: 'Leaner burn. Unlocks Nitro-Slurry (L3), Cryo-Diesel (L6), Bio-Scrap Converter (L9).', cost: { crude: 60, slag: 3 }, fx: { burn: 0.22 } },
  { id: 'reactor', name: 'Reactor & Power Grid', desc: 'Wattage cap, synergy multiplier.', cost: { volt: 4 }, fx: { watts: 90, synergy: 0.6 } },
  { id: 'cooling', name: 'Cooling Vents', desc: 'Passive venting, purge speed, shorter overheat lockout.', cost: { scrap: 45, volt: 1 }, fx: { vent: 0.9, lockout: 0.6 } },
  { id: 'armor', name: 'Plows, Shields & Auto-Repair', desc: 'Ram damage, part HP, nanite rate.', cost: { scrap: 70, slag: 2 }, fx: { ram: 1.5, partHp: 0.8, repair: 1.6 } },
  { id: 'kinetic', name: 'Kinetic Turrets', desc: 'Damage, fire rate, range.', cost: { scrap: 60, telemetry: 50 }, fx: { kDmg: 1.3, kRate: 0.6, kRange: 0.4 } },
  { id: 'energy', name: 'Energy Turrets', desc: 'Damage, chain count, less beam heat.', cost: { volt: 4, slag: 2 }, fx: { eDmg: 1.3, chain: 3, beamHeat: 0.6 } },
  { id: 'rnd', name: 'Siphons & R&D', desc: 'Siphon range and speed, Market slots (4 → 6), reroll discount, gauge tiers.', cost: { volt: 3, slag: 1, telemetry: 60 }, fx: { siphonRange: 0.8, siphonRate: 1.6, reroll: 0.5 } },
];
const UPG_BY = {}; for (const u of UPG) UPG_BY[u.id] = u;
const UPG_KEYS = {}; for (const u of UPG) for (const k in u.fx) UPG_KEYS[k] = u;
function upgLevel(id) { return state.save.upgrades[id] | 0; }
function upgCurve(L) { return (1 - Math.pow(0.82, L)) / (1 - Math.pow(0.82, 10)); }
function upgFx(key) { const u = UPG_KEYS[key]; if (!u) return 0; return u.fx[key] * upgCurve(upgLevel(u.id)); }
function upgCost(u, L) { const o = {}, m = Math.pow(1.55, L == null ? upgLevel(u.id) : L); for (const k in u.cost) o[k] = Math.ceil(u.cost[k] * m); return o; }
function canAfford(cost) { const r = state.save.res; for (const k in cost) if ((r[k] || 0) < cost[k]) return false; return true; }
function pay(cost) { if (!canAfford(cost)) return false; const r = state.save.res; for (const k in cost) r[k] -= cost[k]; return true; }
function grant(res) { const s = state.save; for (const k in res) { if (s.res[k] == null) continue; s.res[k] += res[k]; if (res[k] > 0) s.seen[k] = true; } }
function upgBuy(id) {
  const u = UPG_BY[id]; if (!u || upgLevel(id) >= 10) return false;
  if (!pay(upgCost(u))) return false;
  state.save.upgrades[id] = upgLevel(id) + 1; hg.dirty = true; return true;
}
function upgAffordable() { for (const u of UPG) if (upgLevel(u.id) < 10 && canAfford(upgCost(u))) return true; return false; }
function upgNextText(u) {
  const L = upgLevel(u.id); if (L >= 10) return 'MAXED';
  if (u.id === 'grid') { const ch = state.save.chassis, A = chassisSize(ch, Math.min(4, Math.ceil(L / 2))), B = chassisSize(ch, Math.min(4, Math.ceil((L + 1) / 2))); return (A[0] !== B[0] || A[1] !== B[1]) ? 'Next: frame ' + A[0] + '×' + A[1] + ' → ' + B[0] + '×' + B[1] : 'Next: +6% part and Drive HP'; }
  if (u.id === 'alchemy' && (L + 1 === 3 || L + 1 === 6 || L + 1 === 9)) return 'Next: ' + (L + 1 === 3 ? 'NITRO-SLURRY (Nitro burns 25% less)' : L + 1 === 6 ? 'CRYO-DIESEL (Standard runs cold)' : 'BIO-SCRAP CONVERTER (kills trickle fuel)');
  if (u.id === 'rnd' && (L + 1 === 3 || L + 1 === 6)) return 'Next: Market slot ' + (L + 1 === 3 ? 5 : 6);
  if (u.id === 'rnd' && (L + 1 === 4 || L + 1 === 8)) return 'Next: ' + (L + 1 === 4 ? 'MIL-SPEC digital gauges' : 'HOLOGRAPHIC gauges');
  const k = Object.keys(u.fx)[0], d = u.fx[k] * (upgCurve(L + 1) - upgCurve(L));
  return 'Next: +' + (u.fx[k] > 5 ? d.toFixed(0) : Math.round(d * 100) + '%') + ' ' + UPG_LABEL[k];
}
const UPG_LABEL = { torque: 'torque', lift: 'glide lift', fuel: 'fuel', speed: 'top speed', burn: 'fuel efficiency', watts: 'W reactor', vent: 'venting', ram: 'ram damage', kDmg: 'kinetic damage', eDmg: 'energy damage', siphonRange: 'siphon range' };
function marketSlots() { const L = upgLevel('rnd'); return L >= 6 ? 6 : L >= 3 ? 5 : 4; }
function gaugeTier() { const L = upgLevel('rnd'); return L >= 8 ? 2 : L >= 4 ? 1 : 0; }

// ---- telemetry + settlement ----
function runTelemetry(r) { const s = r.stat, T = CFG.TELE; return (s.dist * T.perMeter + s.airtime * T.perAirSec) * (1 + (r.stats.teleMul || 0)) + s.telePerfect + s.teleBonus; }
const MILESTONE_UNLOCK = { 1500: { chassis: 'crawler' }, 2000: { part: 'glider_wing' }, 2500: { part: 'nanite_hive' }, 3000: { part: 'turbine_howler' }, 4000: { chassis: 'glider' } };
function milestoneReward(d) { const k = d / 500; return { scrap: 12 + 6 * k, telemetry: 8 + 3 * k, crude: k >= 2 ? 4 * k : 0 }; }

function settleRun(r) {
  const s = state.save, st = r.stat, T = CFG.TELE, rows = [], unlocks = [];
  function row(label, res, n) { n = Math.floor(n); if (n > 0) rows.push({ label: label, res: res, n: n }); }
  s.runCount++;
  row('Salvage: ' + st.kills + ' machines', 'scrap', st.scrap);
  row('Siphon + barrels', 'crude', st.crude);
  row('Distance ' + Math.floor(st.dist) + ' m', 'telemetry', st.dist * T.perMeter);
  row('Airtime ' + st.airtime.toFixed(0) + ' s', 'telemetry', st.airtime * T.perAirSec);
  if (r.stats.teleMul) row(PARTS[r.stats.cockpit].name + ' uplink', 'telemetry', (st.dist * T.perMeter + st.airtime * T.perAirSec) * r.stats.teleMul);
  row('Smooth landings ×' + st.perfects + (r.launch === 'perfect' ? ' + ignition' : ''), 'telemetry', st.telePerfect + st.teleBonus);
  row('Volt Cores recovered', 'volt', st.volt);
  row('Isotope Slag recovered', 'slag', st.slag);
  // distance milestones every 500 m (one time each)
  for (let d = 500; d <= st.maxX; d += 500) {
    if (s.milestones[d]) continue; s.milestones[d] = Date.now();
    const rw = milestoneReward(d); for (const k in rw) row('Milestone ' + d + ' m', k, rw[k]);
    const U2 = MILESTONE_UNLOCK[d];
    if (U2 && U2.chassis && !s.chassisUnlocked[U2.chassis]) { s.chassisUnlocked[U2.chassis] = true; unlocks.push('NEW CHASSIS: ' + CHASSIS[U2.chassis].name); }
    if (U2 && U2.part && !s.blueprints[U2.part]) { s.blueprints[U2.part] = 1; unlocks.push('NEW BLUEPRINT: ' + PARTS[U2.part].name); }
  }
  // contracts
  let conRows = [];
  if (typeof contractsSettle === 'function') conRows = contractsSettle(r, row, unlocks);
  if (typeof bossSettle === 'function') bossSettle(r, row, unlocks);
  if (typeof featsSettle === 'function') featsSettle(r, unlocks);
  for (const q of rows) { s.res[q.res] += q.n; s.seen[q.res] = true; }
  // records
  r.prevBest = s.records.best; r.newBest = st.maxX > s.records.best;
  if (r.newBest) s.records.best = st.maxX;
  if (st.bestGlide > s.records.glide) s.records.glide = st.bestGlide;
  if (st.bestChain > s.records.chain) s.records.chain = st.bestChain;
  s.records.runs.push({ d: Math.floor(st.maxX), t: Date.now(), ch: s.chassis, k: st.kills, p: st.perfects });
  s.records.runs.sort(function (a, b) { return b.d - a.d; }); if (s.records.runs.length > 10) s.records.runs.length = 10;
  const tt = s.totals; tt.dist += st.dist; tt.kills += st.kills; tt.perfects += st.perfects; tt.siphoned += st.siphoned; tt.slams += st.slams; tt.airtime += st.airtime;
  if (r.maxAct != null && r.maxAct > (s.deepAct | 0)) s.deepAct = r.maxAct;
  s.deepAct = Math.max(s.deepAct | 0, actAt(st.maxX));
  s.boosts = {};
  s.market.forRun = -1; // restock when the hangar is next entered
  r.summary = { rows: rows, unlocks: unlocks, con: conRows, tip: summaryTip(r) };
  writeSave();
}

// ---- resources bar ----
function drawResources(c, x, y, cost) {
  const s = state.save; let xx = x;
  for (const k of RES) {
    if (!s.seen[k] && !DEV) { rr(c, xx, y, 84, 28, 6); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fill(); txt(c, '?', xx, y, 84, 28, { size: 14, align: 'center', color: '#7A726A' }); xx += 90; continue; }
    rr(c, xx, y, 84, 28, 6); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill();
    resIcon(c, k, xx + 14, y + 14, 6);
    txt(c, fmt(s.res[k]), xx + 24, y + 10, 54, 18, { size: 13, font: 'mono', align: 'right', color: COL.white });
    txt(c, RES_SHORT[k], xx + 26, y + 1, 52, 10, { size: 9, color: RES_COL()[k], weight: 800 });
    xx += 90;
  }
}
// Cost chips; a resource not yet found shows greyed with "?" as a tease. Returns the width used.
function drawCost(c, cost, x, y, o) {
  const s = state.save; let xx = x;
  for (const k of RES) {
    if (!cost[k]) continue;
    const seen = s.seen[k] || DEV, ok = (s.res[k] || 0) >= cost[k];
    rr(c, xx, y, 50, 18, 5); c.fillStyle = seen ? (ok ? 'rgba(123,227,107,0.16)' : 'rgba(240,80,60,0.2)') : 'rgba(255,255,255,0.07)'; c.fill();
    if (seen) { resIcon(c, k, xx + 9, y + 9, 4.5); txt(c, fmt(cost[k]), xx + 16, y, 31, 18, { size: 11, font: 'mono', align: 'right', color: ok ? COL.white : '#FF9A8A' }); }
    else txt(c, '? ' + fmt(cost[k]), xx + 2, y, 46, 18, { size: 11, font: 'mono', align: 'center', color: '#7A726A' });
    xx += 54;
  }
  return xx - x;
}
function costText(cost) { const a = []; for (const k of RES) if (cost[k]) a.push(cost[k] + ' ' + RES_SHORT[k].toLowerCase()); return a.join(' + '); }

// ---- upgrades overlay ----
function openUpgrades() { state.ui.overlay = { kind: 'upgrades' }; sfx('tick'); }
function drawUpgrades(c) {
  uiPanel(c, 20, 50, 920, 474);
  txt(c, 'UPGRADES', 36, 56, 300, 30, { size: 22, weight: 900, italic: true, color: COL.amber });
  drawResources(c, 330, 58);
  if (uiButton(c, 'CLOSE  Esc', 826, 58, 100, 28, { size: 12, fill: '#5E5852' })) { state.ui.overlay = null; hg.dirty = true; }
  for (let i = 0; i < UPG.length; i++) {
    const u = UPG[i], col = i % 2, rowI = i >> 1, x = 32 + col * 452, y = 94 + rowI * 71, L = upgLevel(u.id), cost = upgCost(u), ok = L < 10 && canAfford(cost);
    celBox(c, x, y, 444, 66, 6, '#3B302A', { shadowFrac: 0.1, hiFrac: 0.02, ink: 1.5 });
    txt(c, (i + 1) + '. ' + u.name, x + 10, y + 3, 250, 20, { size: 14, weight: 900 });
    for (let k = 0; k < 10; k++) { c.fillStyle = k < L ? COL.cyan : '#14110F'; c.fillRect(x + 268 + k * 11, y + 9, 9, 9); c.strokeStyle = COL.ink; c.lineWidth = 1; c.strokeRect(x + 268 + k * 11, y + 9, 9, 9); }
    txt(c, u.desc, x + 10, y + 22, 330, 24, { size: 10, color: '#BDB3A4', wrap: true, weight: 600 });
    txt(c, upgNextText(u), x + 10, y + 46, 210, 16, { size: 10, color: COL.cyan, weight: 700 });
    if (L < 10) drawCost(c, cost, x + 224, y + 45);
    if (uiButton(c, L >= 10 ? 'MAX' : 'BUY', x + 384, y + 8, 52, 30, { size: 13, fill: '#9C4E28', disabled: !ok })) { if (upgBuy(u.id)) { sfx('buy'); writeSave(); } }
  }
}

// ---- run summary with the reward breakdown: each source ticks up one at a time with rising pitch ----
const sumUI = { shown: 0, t: 0, done: false };
function summaryEnter() { sumUI.shown = 0; sumUI.t = 0; sumUI.done = false; }
function summaryUpdate(dt) {
  const r = state.run; if (!r || !r.summary) return false;
  const n = r.summary.rows.length;
  if (!sumUI.done) {
    sumUI.t += dt;
    if (sumUI.t > 0.22) { sumUI.t = 0; if (sumUI.shown < n) { sfx('tally', sumUI.shown * 2); sumUI.shown++; } else { sumUI.done = true; if (r.summary.unlocks.length) sfx('unlock'); } }
    if (hit('Space') || hit('Enter') || input.mouse.pressed) { sumUI.shown = n; sumUI.done = true; input.pressed = {}; return true; } // first press skips the tally
  }
  return false;
}
function summaryDraw(c, r) {
  const S = r.summary, s = state.save;
  uiPanel(c, 60, 24, 840, 492);
  txt(c, r.over || 'RUN OVER', 76, 30, 260, 40, { size: 30, italic: true, weight: 900, color: r.over === 'WRECKED' ? COL.red : COL.amber });
  txt(c, Math.floor(r.stat.dist) + ' m', 330, 28, 250, 44, { size: 38, font: 'mono', weight: 800, align: 'center' });
  if (r.newBest) txt(c, 'NEW BEST!', 590, 34, 150, 30, { size: 18, weight: 900, italic: true, color: COL.cyan });
  txt(c, 'RUN ' + s.runCount, 760, 34, 124, 30, { size: 13, font: 'mono', align: 'right', color: '#BDB3A4' });
  // distance bar against the best-run ghost
  const best = Math.max(r.prevBest || 0, r.stat.maxX, 1), bx = 80, bw = 800, by = 80;
  celBox(c, bx, by, bw, 12, 6, '#14110F', { hiFrac: 0, shadowFrac: 0 });
  celBox(c, bx, by, Math.max(12, bw * clamp(r.stat.maxX / best, 0, 1) * clamp(state.ui.sumT * 1.5, 0, 1)), 12, 6, COL.cyan);
  if (r.prevBest > 0) { const gx = bx + bw * clamp(r.prevBest / best, 0, 1); c.fillStyle = COL.amber; c.fillRect(gx - 1.5, by - 4, 3, 20); txt(c, 'BEST ' + Math.floor(r.prevBest) + ' m', clamp(gx - 60, bx, bx + bw - 120), by + 14, 120, 13, { size: 10, align: 'center', color: COL.amber }); }
  for (const o of r.outposts) { if (o.x > best) break; c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(bx + bw * o.x / best - 1, by + 2, 2, 8); }
  // reward rows
  txt(c, 'REWARDS', 80, 110, 200, 20, { size: 13, weight: 900, color: COL.amber });
  const tot = { scrap: 0, crude: 0, telemetry: 0, volt: 0, slag: 0 };
  const rows = S.rows, maxRows = 11, start = Math.max(0, Math.min(sumUI.shown, rows.length) - maxRows);
  for (let i = 0; i < rows.length; i++) {
    if (i >= sumUI.shown) break; const q = rows[i]; tot[q.res] += q.n;
    if (i < start) continue;
    const y = 132 + (i - start) * 22, pop = (i === sumUI.shown - 1 && !sumUI.done) ? 1 : 0;
    txt(c, q.label, 84, y, 250, 20, { size: 12, color: pop ? COL.white : '#DED3BF', weight: 600 });
    resIcon(c, q.res, 350, y + 10, 5);
    txt(c, '+' + q.n, 360, y, 60, 20, { size: 13 + pop * 2, font: 'mono', align: 'right', color: RES_COL()[q.res] });
  }
  if (!rows.length) txt(c, 'Nothing salvaged this time.', 84, 132, 330, 20, { size: 12, color: '#9A9186' });
  // totals
  let tx = 84; for (const k of RES) { if (!tot[k]) continue; rr(c, tx, 382, 64, 24, 6); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); resIcon(c, k, tx + 12, 394, 5.5); txt(c, '+' + fmt(tot[k]), tx + 20, 382, 40, 24, { size: 13, font: 'mono', align: 'right', color: COL.white }); tx += 68; }
  // right column: stats, contracts, unlocks
  txt(c, 'RUN', 450, 110, 200, 20, { size: 13, weight: 900, color: COL.amber });
  const st = r.stat, lines = [['Airtime', st.airtime.toFixed(1) + ' s'], ['Smooth landings (best FLOW)', st.perfects + '  (×' + st.bestChain + ')'], ['Longest glide', st.bestGlide.toFixed(0) + ' m'], ['Machines wrecked', String(st.kills)], ['Meteor Slams', String(st.slams)]];
  for (let i = 0; i < lines.length; i++) { txt(c, lines[i][0], 454, 132 + i * 19, 250, 18, { size: 12, color: '#DED3BF', weight: 600 }); txt(c, lines[i][1], 700, 132 + i * 19, 180, 18, { size: 12, font: 'mono', align: 'right' }); }
  txt(c, 'CONTRACTS', 450, 232, 200, 20, { size: 13, weight: 900, color: COL.amber });
  for (let i = 0; i < S.con.length; i++) {
    const k = S.con[i], y = 254 + i * 30, f = clamp(k.v / k.goal, 0, 1);
    txt(c, (k.done ? '✔ ' : '') + k.name, 454, y, 190, 16, { size: 12, weight: 800, color: k.done ? COL.green : COL.white });
    celBox(c, 650, y + 3, 150, 10, 5, '#14110F', { hiFrac: 0, shadowFrac: 0, ink: 1.5 }); if (f > 0.02) celBox(c, 650, y + 3, Math.max(8, 150 * f), 10, 5, k.done ? COL.green : COL.cyan, { ink: 1.5 });
    txt(c, fmtGoal(k.v) + '/' + fmtGoal(k.goal), 804, y, 78, 16, { size: 10, font: 'mono', align: 'right', color: '#BDB3A4' });
    txt(c, k.desc, 454, y + 14, 400, 13, { size: 9, color: '#9A9186', weight: 600 });
  }
  if (sumUI.done && S.unlocks.length) {
    const y = 350; celBox(c, 450, y, 434, 20 + S.unlocks.length * 0 + 26, 6, '#2F4A3A', { shadowFrac: 0.1, hiFrac: 0.03, ink: 1.5 });
    txt(c, S.unlocks.join('   ·   '), 458, y + 2, 418, 42, { size: 13, weight: 900, color: COL.green, wrap: true, align: 'center' });
  }
  txt(c, S.tip, 80, 414, 800, 30, { size: 12, align: 'center', color: COL.amber, wrap: true });
  if (uiButton(c, 'SPACE  RELAUNCH', 220, 456, 200, 44, { size: 16, fill: '#9C4E28' })) summaryGo('relaunch');
  if (uiButton(c, 'R  LAST DROP POINT', 430, 456, 170, 44, { size: 13 })) summaryGo('restart');
  if (uiButton(c, 'H  HANGAR', 610, 456, 130, 44, { size: 14 })) summaryGo('hangar');
}

// ---- overlay dispatcher (modal panels over hangar / pause / title) ----
function drawOverlay(c, dt) {
  const o = state.ui.overlay; if (!o) return;
  c.fillStyle = 'rgba(30,26,36,0.72)'; c.fillRect(0, 0, CFG.W, CFG.H);
  if (hit('Escape')) { state.ui.overlay = null; hg.dirty = true; input.pressed = {}; return; }
  if (o.kind === 'upgrades') drawUpgrades(c);
  else if (o.kind === 'contracts') drawContracts(c);
  else if (typeof drawOverlayExtra === 'function') drawOverlayExtra(c, o, dt);
}
