// 52-contracts: three active contracts on the hangar board; finished ones pay out on the run summary and are replaced.
// v(r) returns this run's progress value; cum:true accumulates across runs.
const CONTRACTS = [
  { id: 'c01', name: 'Clean Touchdown', desc: 'Stick 3 smooth downslope landings in one run.', goal: 3, v: function (r) { return r.stat.perfects; }, rw: { telemetry: 20 } },
  { id: 'c02', name: 'Scrap Run', desc: 'Wreck 6 machines in one run.', goal: 6, v: function (r) { return r.stat.kills; }, rw: { scrap: 20 } },
  { id: 'c03', name: 'First Tap', desc: 'Siphon 15 crude in one run.', goal: 15, v: function (r) { return r.stat.siphoned; }, rw: { crude: 15 } },
  { id: 'c04', name: 'Long Haul', desc: 'Reach 800 m.', goal: 800, v: function (r) { return r.stat.maxX; }, rw: { scrap: 24, telemetry: 10 } },
  { id: 'c05', name: 'Featherweight', desc: 'Spend 12 s airborne in one run.', goal: 12, v: function (r) { return r.stat.airtime; }, rw: { telemetry: 25 } },
  { id: 'c06', name: 'Five Alive', desc: 'Stick 5 smooth downslope landings in one run.', goal: 5, v: function (r) { return r.stat.perfects; }, rw: { telemetry: 35 } },
  { id: 'c07', name: 'Mine Sweeper', desc: 'Pass 600 m without tripping a mine.', goal: 600, v: function (r) { return r.stat.minesHit ? 0 : r.stat.maxX; }, rw: { scrap: 30 } },
  { id: 'c08', name: 'Cool Runnings', desc: 'Pass 700 m without overheating.', goal: 700, v: function (r) { return r.stat.overheats ? 0 : r.stat.maxX; }, rw: { scrap: 30, crude: 10 } },
  { id: 'c09', name: 'Thirsty Work', desc: 'Siphon 40 crude in one run.', goal: 40, v: function (r) { return r.stat.siphoned; }, rw: { crude: 30 }, bp: 'drum_tank' },
  { id: 'c10', name: 'Hammer Time', desc: 'Land 3 Meteor Slams in one run.', goal: 3, v: function (r) { return r.stat.slams; }, rw: { scrap: 40 } },
  { id: 'c11', name: 'Chain Gang', desc: 'Build FLOW to ×6.', goal: 6, v: function (r) { return r.stat.bestChain; }, rw: { telemetry: 50 } },
  { id: 'c12', name: 'Sky Tag', desc: 'Fly into 2 drones or zeppelins in one run.', goal: 2, v: function (r) { return r.stat.skyHits; }, rw: { volt: 4 } },
  { id: 'c13', name: 'Eco Warrior', desc: 'Reach 1,800 m on Eco only.', goal: 1800, v: function (r) { return r.stat.ecoOnly ? r.stat.maxX : 0; }, rw: { crude: 60, telemetry: 30 } },
  { id: 'c14', name: 'Triple Crush', desc: 'Wreck 3 machines with one Meteor Slam.', goal: 3, v: function (r) { return r.stat.slamKillsBest; }, rw: { scrap: 60 }, bp: 'ram_plow' },
  { id: 'c15', name: 'Long Glide', desc: 'Glide 150 m in one jump.', goal: 150, v: function (r) { return r.stat.bestGlide; }, rw: { telemetry: 60 }, bp: 'aero_fin' },
  { id: 'c16', name: 'Pit Stop Pro', desc: 'Drive outpost to outpost without taking damage.', goal: 1, v: function (r) { return r.stat.cleanLegs || 0; }, rw: { scrap: 50, crude: 20 } },
  { id: 'c17', name: 'Boss Chipper', desc: 'Chip 15% off a boss in one run.', goal: 15, v: function (r) { return (r.stat.bossPct || 0) * 100; }, rw: { slag: 6, scrap: 60 } },
  { id: 'c18', name: 'Pressure Valve', desc: 'Vent 300 heat with Steam Blowoff (adds up across runs).', goal: 300, cum: true, v: function (r) { return r.stat.blowVented; }, rw: { volt: 5, telemetry: 40 } },
  { id: 'c19', name: 'Latch Breaker', desc: 'Shake off 4 Latchers in one run.', goal: 4, v: function (r) { return r.stat.latchOff; }, rw: { scrap: 60, volt: 4 } },
  { id: 'c20', name: 'Storm Chaser', desc: 'Topple 3 Storm Spires in one run.', goal: 3, v: function (r) { return r.stat.killsBy.spire || 0; }, rw: { volt: 8, slag: 6 } },
  { id: 'c21', name: 'Deep Run', desc: 'Reach 5,000 m.', goal: 5000, v: function (r) { return r.stat.maxX; }, rw: { scrap: 150, slag: 10 } },
  { id: 'c22', name: 'Demolition Derby', desc: 'Wreck 25 machines in one run.', goal: 25, v: function (r) { return r.stat.kills; }, rw: { scrap: 120 } },
  { id: 'c23', name: 'Chasm Dancer', desc: 'Clear 5 chasms with no winch rescue in one run.', goal: 5, v: function (r) { return r.stat.winches ? 0 : (r.stat.gapsCleared || 0); }, rw: { telemetry: 80, slag: 8 } },
  { id: 'c24', name: 'Horizon Bound', desc: 'Reach 10,000 m.', goal: 10000, v: function (r) { return r.stat.maxX; }, rw: { scrap: 300, slag: 20, volt: 20 } },
];
const CON_BY = {}; for (const k of CONTRACTS) CON_BY[k.id] = k;
function contractsFill() { // keep three active: the lowest-tier contracts not yet done
  const cs = state.save.contracts; if (!cs.prog) cs.prog = {};
  cs.active = cs.active.filter(function (id) { return CON_BY[id] && !cs.done[id]; });
  for (const k of CONTRACTS) { if (cs.active.length >= 3) break; if (!cs.done[k.id] && cs.active.indexOf(k.id) < 0) cs.active.push(k.id); }
  return cs.active;
}
function contractProgress(k, r) { const cs = state.save.contracts; const base = k.cum ? (cs.prog[k.id] || 0) : 0; return base + (r ? Math.max(0, k.v(r)) : 0); }
// Called from settleRun: pays finished contracts, replaces them, returns rows for the summary.
function contractsSettle(r, row, unlocks) {
  const s = state.save, cs = s.contracts, out = [];
  for (const id of contractsFill().slice()) {
    const k = CON_BY[id], v = contractProgress(k, r), done = v >= k.goal;
    if (k.cum) cs.prog[k.id] = v; else cs.prog[k.id] = Math.max(cs.prog[k.id] || 0, Math.min(v, k.goal));
    out.push({ name: k.name, desc: k.desc, v: Math.min(v, k.goal), goal: k.goal, done: done, rw: k.rw });
    if (done) {
      cs.done[id] = Date.now();
      for (const res in k.rw) row('Contract: ' + k.name, res, k.rw[res]);
      if (k.bp && !s.blueprints[k.bp]) { s.blueprints[k.bp] = 1; unlocks.push('NEW BLUEPRINT: ' + PARTS[k.bp].name); }
    }
  }
  contractsFill();
  return out;
}
function contractsBadge() { return false; }
function openContracts() { contractsFill(); state.ui.overlay = { kind: 'contracts' }; sfx('tick'); }
function fmtGoal(v) { return v >= 100 ? Math.floor(v) : (Math.round(v * 10) / 10); }
function drawContractCard(c, x, y, w, k, v, done) {
  celBox(c, x, y, w, 84, 6, done ? '#2F4A3A' : '#3B302A', { shadowFrac: 0.1, hiFrac: 0.02, ink: 1.5 });
  txt(c, k.name, x + 12, y + 4, w - 150, 22, { size: 15, weight: 900, color: done ? COL.green : COL.amber });
  txt(c, k.desc, x + 12, y + 26, w - 24, 20, { size: 12, color: '#E9DFF6', weight: 600 });
  const f = clamp(v / k.goal, 0, 1);
  celBox(c, x + 12, y + 52, w - 190, 12, 6, '#14110F', { hiFrac: 0, shadowFrac: 0, ink: 1.5 });
  if (f > 0.01) celBox(c, x + 12, y + 52, Math.max(10, (w - 190) * f), 12, 6, done ? COL.green : COL.cyan, { ink: 1.5 });
  txt(c, done ? 'DONE' : fmtGoal(v) + ' / ' + fmtGoal(k.goal), x + 12, y + 65, w - 190, 16, { size: 10, font: 'mono', color: '#BDB3A4' });
  txt(c, 'REWARD', x + w - 170, y + 6, 60, 14, { size: 9, weight: 800, color: '#9A9186' });
  drawCostPlain(c, k.rw, x + w - 170, y + 22);
  if (k.bp) txt(c, '+ ' + PARTS[k.bp].name + ' blueprint', x + w - 170, y + 46, 160, 16, { size: 10, color: COL.cyan, weight: 700 });
}
function drawCostPlain(c, rw, x, y) { let xx = x; for (const res of RES) { if (!rw[res]) continue; resIcon(c, res, xx + 7, y + 9, 4.5); txt(c, '+' + rw[res], xx + 14, y, 34, 18, { size: 11, font: 'mono', color: COL.white }); xx += 52; } }
function drawContracts(c) {
  uiPanel(c, 200, 80, 560, 400);
  txt(c, 'CONTRACT BOARD', 216, 86, 300, 30, { size: 22, weight: 900, italic: true, color: COL.amber });
  if (uiButton(c, 'CLOSE  Esc', 646, 88, 100, 28, { size: 12, fill: '#5E5852' })) state.ui.overlay = null;
  const act = contractsFill(), cs = state.save.contracts;
  for (let i = 0; i < act.length; i++) { const k = CON_BY[act[i]]; drawContractCard(c, 216, 126 + i * 92, 528, k, cs.prog[k.id] || 0, false); }
  let n = 0; for (const k in cs.done) n++;
  txt(c, n + ' of ' + CONTRACTS.length + ' contracts complete. Finished contracts pay out on the run summary.', 216, 410, 528, 40, { size: 12, color: '#BDB3A4', wrap: true, align: 'center' });
}
