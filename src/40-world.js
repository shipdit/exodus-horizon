// 40-world: what the road is made of. Outposts, the spawn director, pickups, and the per-tick world step.
function outpostList(maxX) { // every ~700 m, plus one 150 m before each boss
  const out = [], O = CFG.OUTPOST;
  for (let b = 1; b < ACT_BOUNDS.length; b++) out.push(ACT_BOUNDS[b] - O.preBoss);
  for (let x = O.every; x < maxX; x += O.every) {
    let ok = true; for (let b = 1; b < ACT_BOUNDS.length; b++) if (Math.abs(x - (ACT_BOUNDS[b] - O.preBoss)) < 260 || Math.abs(x - ACT_BOUNDS[b]) < 120) ok = false;
    if (ok) out.push(x);
  }
  return out.sort(function (a, b) { return a - b; });
}
function nearOutpost(r, x, pad) { for (const o of r.outposts) if (Math.abs(o.x - x) < pad) return o; return null; }

function worldInit(r, opts) {
  r.ents = []; r.picks = []; r.arcs = []; r.combo = 0; r.comboAt = -9; r.slamKills = 0;
  r.siph = { tgt: null, active: false, manual: false, org: { x: 0, y: 0 } };
  r.outposts = outpostList(r.startX + 30000).map(function (x, i) { return { x: x, n: i + 1, used: false }; });
  r.dock = { t: 0, at: null };
  r.chunk = Math.floor(Math.max(r.startX, CFG.SPAWN.startX - 100) / CFG.SPAWN.chunk);
  r.lastTanker = r.startX;
  const s = r.stat; s.shots = 0; s.dmgDealt = 0; s.killsBy = {}; s.bestCombo = 0; s.rams = 0; s.skyHits = 0; s.minesHit = 0; s.tankersDrained = 0; s.dronesDrained = 0; s.latchOff = 0; s.docks = 0; s.pickups = 0;
  projClear();
  r.noDmgSince = 0; r.lastDockX = null;
  if (typeof worldInitExtra === 'function') worldInitExtra(r, opts);
}

// ---- spawn director: a point budget per 100 m chunk that rises with the act ----
const SPAWN_TABLE = [ // [type, weight per act I..V, min distance]
  ['mine', [3, 2.5, 2, 2, 2], 0], ['raider', [3, 3, 3, 3, 3], 0], ['barricade', [1.6, 1.4, 1.2, 1.6, 1.4], 320], ['tanker', [1.3, 1.3, 1.2, 1.2, 1.4], 220], ['drone', [1.6, 1.6, 1.6, 1.6, 1.6], 300],
  ['mortar', [1.1, 1.4, 1.6, 1.8, 1.8], 520], ['zeppelin', [0.5, 0.8, 0.9, 1, 1], 1200], ['latcher', [0, 1.6, 1.6, 2, 2], 2500], ['spire', [0, 1.1, 0.4, 1.8, 1.4], 2700],
];
function spawnChunk(r, ci) {
  const S = CFG.SPAWN, x0 = ci * S.chunk, act = actAt(x0), rng = r.rng;
  if (x0 < S.startX || (r.boss && typeof bossZone === 'function' && bossZone(r, x0))) return;
  let alive = 0; for (const e of r.ents) if (!e.dead) alive++;
  const cap = S.maxAlive[act];
  let budget = S.budget[act] * (1 + S.growth * ((x0 - ACT_BOUNDS[act]) / 500)) * (r.density || 1) * (0.8 + rng() * 0.4);
  if (x0 < 400) budget *= 0.6; // gentle opening
  let guard = 0;
  // a tanker at least every ~450 m so the harpoon always has work
  // roadside salvage: scrap debris and crude barrels to scoop up
  for (let k = 0; k < 1; k++) { const x = x0 + rng() * S.chunk; if (!gapAt(x) && !nearOutpost(r, x, 20)) r.picks.push({ kind: rng() < 0.3 ? 'crude' : 'scrap', n: 0, x: x, y: terrainH(x) + 0.35, vx: 0, vy: 0, t: 999, home: false, still: true }); }
  for (const p of r.picks) if (p.still && !p.n) p.n = p.kind === 'crude' ? CFG.PICKUP.barrel : CFG.PICKUP.debris;
  if (x0 - r.lastTanker > (r.lastTanker <= r.startX ? 280 : 450) * (r.tankerMul ? 0.5 : 1) && x0 >= 220) { placeEnemy(r, 'tanker', x0 + rng() * S.chunk); r.lastTanker = x0; budget -= CFG.ENEMY.tanker.cost; alive++; }
  while (budget > 0.5 && alive < cap && guard++ < 30) {
    let tot = 0; for (const row of SPAWN_TABLE) if (x0 >= row[2] && CFG.ENEMY[row[0]].cost <= budget + 0.5) tot += row[1][act];
    if (tot <= 0) break;
    let pick = rng() * tot, type = null;
    for (const row of SPAWN_TABLE) { if (x0 < row[2] || CFG.ENEMY[row[0]].cost > budget + 0.5) continue; pick -= row[1][act]; if (pick <= 0) { type = row[0]; break; } }
    if (!type) break;
    const x = x0 + rng() * S.chunk;
    if (nearOutpost(r, x, 45) || gapAt(x)) { budget -= 0.5; continue; }
    placeEnemy(r, type, x); if (type === 'tanker') r.lastTanker = x0;
    budget -= CFG.ENEMY[type].cost; alive++;
  }
}
function placeEnemy(r, type, x) {
  const rng = r.rng, g = terrainH(x), o = {};
  if (r.eliteChance && rng() < r.eliteChance) o.elite = true;
  if (type === 'drone') { o.baseY = g + 7 + rng() * 9 + actAt(x) * 4; return entSpawn(r, type, x, o.baseY, o); }
  if (type === 'zeppelin') { o.baseY = g + 20 + rng() * 16 + actAt(x) * 12; return entSpawn(r, type, x, o.baseY, o); }
  if (type === 'raider' && rng() < 0.4) return entSpawn(r, type, r.mech.x - 26 - rng() * 10, terrainH(r.mech.x - 30) + 0.7, o); // ambush from behind
  if (type === 'mortar') { // sit it on a nearby ridge
    let bx = x, bh = g; for (let k = -20; k <= 20; k += 4) { const h = terrainH(x + k); if (h > bh && !gapAt(x + k)) { bh = h; bx = x + k; } }
    return entSpawn(r, type, bx, bh + 0.5, o);
  }
  return entSpawn(r, type, x, g + (type === 'mine' ? 0.1 : type === 'tanker' ? 1.3 : 0.7), o);
}

// ---- pickups ----
function dropPickups(r, x, y, kind, n) {
  n = Math.max(0, Math.round(n)); if (!n) return;
  const per = n > 8 ? Math.ceil(n / 8) : 1;
  for (let left = n; left > 0; left -= per) {
    if (r.picks.length >= CFG.PICKUP.max) { const old = r.picks.shift(); r.stat[old.kind] += old.n; }
    r.picks.push({ kind: kind, n: Math.min(per, left), x: x, y: y, vx: (r.rng() - 0.3) * 7 + r.mech.vx * 0.6, vy: 4 + r.rng() * 5, t: CFG.PICKUP.life, home: false });
  }
}
function picksStep(r, dt) {
  const m = r.mech, st = r.stats, rad = CFG.PICKUP.radius * st.magnet * (r.magnetBoost || 1), hy = m.y + st.hullCy;
  for (let i = r.picks.length - 1; i >= 0; i--) {
    const p = r.picks[i]; p.t -= dt;
    const dx = m.x - p.x, dy = hy - p.y, d = Math.hypot(dx, dy);
    if (d < 1.4) { r.stat[p.kind] += p.n * (p.kind === 'scrap' && r.scrapBoost ? r.scrapBoost : 1); r.stat.pickups++; sfx('pickup'); r.picks.splice(i, 1); continue; }
    if (d < rad) p.home = true;
    if (p.home) { const sp = 16 + Math.hypot(m.vx, m.vy) * 1.3; p.vx = dx / d * sp; p.vy = dy / d * sp; }
    else if (!p.still) { p.vy -= 16 * dt; p.vx *= (1 - 1.2 * dt); }
    p.x += p.vx * dt; p.y += p.vy * dt;
    const g = p.still ? null : groundY(p.x); if (!p.home && g != null && p.y < g + 0.25) { p.y = g + 0.25; p.vy = Math.abs(p.vy) > 2 ? -p.vy * 0.4 : 0; p.vx *= 0.7; }
    if (p.t <= 0 || p.x < m.x - 50) r.picks.splice(i, 1);
  }
}
const PICK_COL = { scrap: '#B8C4D8', crude: '#FFB13B', volt: '#39E6F0', slag: '#B4F25A', telemetry: '#FF4FA3' };
function resColor(kind) { return (typeof RES_COL !== 'undefined' ? RES_COL()[kind] : null) || PICK_COL[kind] || '#fff'; }

// ---- outposts: brake to under 2 m/s inside one for 1.5 s to refuel and repair ----
function outpostStep(r, dt) {
  const m = r.mech, O = CFG.OUTPOST, o = nearOutpost(r, m.x, O.width / 2);
  r.dock.at = o;
  if (!o || o.used || !m.grounded) { r.dock.t = 0; return; }
  if (ctl.down) m.s = approach(m.s, 0, 14 * dt); // docking clamps help you stop
  if (Math.abs(m.s) < O.dockSpeed) {
    r.dock.t += dt;
    if (r.dock.t >= O.dockTime) {
      o.used = true; r.dock.t = 0; r.stat.docks++;
      const give = O.refuel[actAt(o.x)] * Math.pow(O.fade, r.stat.docks - 1); // each pump stop in a run gives a little less
      m.fuel = Math.min(r.stats.fuelMax, m.fuel + give); m.heat = 0;
      if (r.lastDockX != null && r.stat.dmgTaken === r.noDmgSince) r.stat.cleanLegs = (r.stat.cleanLegs || 0) + 1;
      gridFullRepair(r); r.stat.crude += O.crude * (r.rewardMul || 1); r.lastDockX = o.x; r.noDmgSince = r.stat.dmgTaken;
      sfx('unlock'); sfx('hiss'); stamp('OUTPOST ' + o.n + ': REFUELED + REPAIRED', COL.green, { size: 20, y: 130, life: 1.6, sub: '+' + O.crude + ' crude' });
      fxSteam(m.x, m.y, 14, 0, 2); if (typeof onDock === 'function') onDock(r, o);
    }
  } else r.dock.t = 0;
}

function worldStep(r, c) {
  const dt = CFG.DT, m = r.mech, S = CFG.SPAWN;
  const want = Math.floor((m.x + S.ahead) / S.chunk);
  while (r.chunk < want) { r.chunk++; spawnChunk(r, r.chunk); }
  if (typeof hazardsStep === 'function') hazardsStep(r, dt);
  entsStep(r, dt);
  if (r.boss && typeof bossStep === 'function') bossStep(r, dt);
  weaponsStep(r, dt);
  projStep(r, dt);
  siphonStep(r, dt);
  picksStep(r, dt);
  outpostStep(r, dt);
  gridRepairStep(r, dt);
  if (typeof progressStep === 'function') progressStep(r, dt);
}
function worldDrawBack(c, r) { if (typeof contentDrawBack === 'function') contentDrawBack(c, r); outpostDraw(c, r, camZ()); if (typeof hazardsDrawBack === 'function') hazardsDrawBack(c, r); }
function worldDraw(c, r) {
  const z = camZ();
  if (typeof hazardsDraw === 'function') hazardsDraw(c, r);
  if (r.boss && typeof bossDraw === 'function') bossDraw(c, r, z);
  for (const e of r.ents) if (!e.dead) entDraw(c, r, e, z);
  picksDraw(c, r, z);
}
function worldDrawFront(c, r) { siphonDraw(c, r); projDraw(c); drawBeams(c, r); if (typeof hazardsDrawFront === 'function') hazardsDrawFront(c, r); if (typeof bossDrawFront === 'function') bossDrawFront(c, r); }
