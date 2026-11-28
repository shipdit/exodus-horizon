// 41-hazards: chasms + winch rescue, thermals, geysers, EM storms, Glass Flats heat, Latchers, Storm Spires, Act V tiers and mutators.
const MUTATORS = [
  { id: 'lowg', name: 'LOW GRAVITY', desc: 'Everything floats.' },
  { id: 'sand', name: 'SANDSTORM', desc: 'Headwind and haze.' },
  { id: 'glass', name: 'GLASS RAIN', desc: 'Shards fall where the sky glints.' },
  { id: 'tank', name: 'DOUBLE TANKERS', desc: 'Twice the crude on the road.' },
  { id: 'night', name: 'NIGHT RUN', desc: 'Lights out.' },
  { id: 'over', name: 'OVERCLOCKED ENEMIES', desc: 'Machines move and fire faster.' },
];
function worldInitExtra(r, opts) {
  r.haz = []; r.hazChunk = Math.floor(r.startX / 100); r.updraft = 0; r.storm = 0; r.heatAmb = 0; r.gMul = 1;
  r.tier = 0; r.mut = null; r.tierHp = 1; r.tierDmg = 1; r.density = 1; r.rewardMul = 1; r.maxAct = actAt(r.startX);
  r.gapSeen = {}; r.glassT = 0; r.shards = [];
  const s = r.stat; s.winches = 0; s.gapsCleared = 0; s.bossDmg = 0; s.bossPct = 0;
  r.stats.insulated = (typeof upgLevel === 'function' && upgLevel('rnd') >= 5) || r.stats.shieldMax > 0;
  if (typeof bossInit === 'function') bossInit(r);
}
// Deterministic hazard placement per 100 m chunk (independent of run RNG, so geography is stable).
function hazChunk(r, ci) {
  const x0 = ci * 100, act = actAt(x0), seed = terrain.seed, h = hash2(ci, seed + 11), h2 = hash2(ci, seed + 29);
  if (x0 < 300) return;
  for (let b = 1; b < ACT_BOUNDS.length; b++) if (Math.abs(x0 + 50 - ACT_BOUNDS[b]) < 200) return;
  const x = x0 + 15 + h2 * 60;
  if (gapAt(x) || gapAt(x + 14)) return;
  if ((act === 0 && h < 0.2) || (act === 1 && h < 0.1) || (act === 4 && h < 0.16)) r.haz.push({ t: 'thermal', x0: x, x1: x + 14, seed: h2 });
  else if ((act === 2 && h < 0.3) || (act === 4 && h > 0.84)) r.haz.push({ t: 'geyser', x0: x, x1: x + 7, seed: h2 });
  if (act === 3 && (ci % 5) === 2) r.haz.push({ t: 'storm', x0: x0, x1: x0 + CFG.HAZ.stormLen, seed: h2 });
}
function hazardsStep(r, dt) {
  const m = r.mech, st = r.stats, H = CFG.HAZ;
  const want = Math.floor((m.x + 140) / 100);
  while (r.hazChunk < want) { r.hazChunk++; hazChunk(r, r.hazChunk); }
  while (r.haz.length && r.haz[0].x1 < m.x - 80) r.haz.shift();
  const act = actAt(m.x); if (act > r.maxAct) { r.maxAct = act; if (typeof onActEnter === 'function') onActEnter(r, act); }
  // ambient heat on the Glass Flats (+3 heat/s)
  r.heatAmb = act === 1 ? CFG.HEAT.glassFlats : 0;
  // updrafts + storms
  let up = 0, storm = 0;
  const alt = mechAlt(r);
  for (const z of r.haz) {
    if (m.x < z.x0 || m.x > z.x1) continue;
    if (z.t === 'thermal') { if (!m.grounded && alt < 60) up = Math.max(up, H.thermalLift * (st.thermal || 1)); }
    else if (z.t === 'geyser') {
      const ph = (r.time + z.seed * 5) % (H.geyserOn + H.geyserOff), on = ph < H.geyserOn; z.on = on;
      if (on) { if (m.grounded && alt < 0.5) { m.vx = m.s * Math.cos(m.slope); m.vy = H.geyserPop; setAir(m); sfx('steam'); } else if (alt < 70) up = Math.max(up, H.geyserLift); r.inGeyser = r.time; }
    } else if (z.t === 'storm') storm = 1;
  }
  r.updraft = up; r.storm = storm;
  // chasms: count clean crossings; falling in is handled by winchRescue (called from physics)
  const g = terrain.gaps;
  if (m.x > H.gapFrom - 50) for (let i = 0; i < g.length; i++) { if (g[i][0] > m.x + 5) break; if (g[i][1] < m.x && g[i][1] > m.x - 30 && !r.gapSeen[i]) { r.gapSeen[i] = 1; if (r.winchGap !== i) r.stat.gapsCleared++; } }
  // Act V: tiers every 2,500 m, one mutator each
  if (m.x >= 10000) {
    const t = Math.floor((m.x - 10000) / CFG.ACT5.tierLen) + 1;
    if (t !== r.tier) {
      r.tier = t; const A = CFG.ACT5;
      r.tierHp = Math.pow(A.hp, t); r.tierDmg = Math.pow(A.dmg, t); r.density = Math.min(A.densityCap, 1 + A.density * t); r.rewardMul = Math.pow(A.reward, t);
      r.mut = MUTATORS[Math.floor(hash2(t, terrain.seed + 3) * MUTATORS.length)];
      r.gMul = r.mut.id === 'lowg' ? 0.6 : 1; r.tankerMul = r.mut.id === 'tank'; r.overclock = r.mut.id === 'over' ? 1.3 : 1; r.eliteChance = Math.min(0.5, 0.1 + t * 0.04);
      stamp('RIFT TIER ' + t, COL.magenta, { size: 30, y: 120, life: 2.4, sub: r.mut.name + ' — ' + r.mut.desc }); sfx('warn');
    }
    if (r.mut && r.mut.id === 'sand' && !m.grounded) m.vx -= 2.2 * dt;
    if (r.mut && r.mut.id === 'sand' && m.grounded) m.s -= 0.8 * dt;
    if (r.mut && r.mut.id === 'glass') { // telegraphed shard falls ahead of the mech
      r.glassT -= dt;
      if (r.glassT <= 0) { r.glassT = 1.6; const tx = m.x + 6 + r.rng() * 22 + m.vx * 0.9; r.shards.push({ x: tx, t: 0.9 }); }
      for (let i = r.shards.length - 1; i >= 0; i--) { const sh = r.shards[i]; sh.t -= dt; if (sh.t <= 0) { const gy = terrainH(sh.x); enemyBlast(r, sh.x, gy, 2.4, 10 * r.tierDmg); r.shards.splice(i, 1); } }
    }
  } else if (r.tier) { r.tier = 0; r.mut = null; r.gMul = 1; }
  if (act >= 1 && act < 4) r.eliteChance = 0.06 + act * 0.03; else if (act === 0) r.eliteChance = m.x > 1200 ? 0.05 : 0;
}
// Fell into a chasm: winched back to the near edge. -20% Drive HP, -40% speed.
function winchRescue(r) {
  const m = r.mech, st = r.stats, g = terrain.gaps; let gi = -1;
  for (let i = 0; i < g.length; i++) if (m.x > g[i][0] - 2 && m.x < g[i][1] + 2) { gi = i; break; }
  const edge = gi >= 0 ? g[gi][0] - 2.5 : m.x - 6, sp = Math.max(2, Math.hypot(m.vx, m.vy) * CFG.HAZ.winchSpeed);
  m.x = edge; m.gy = terrainH(edge); m.y = m.gy + st.rideH; m.s = Math.min(sp, 6); m.vx = m.s; m.vy = 0; m.grounded = true; m.ang = 0; m.diving = false;
  hurtDrive(r, st.driveHp * CFG.HAZ.winchDrive); r.stat.winches++; r.winchGap = gi; r.stat.chain = 0; m.invuln = 1;
  stamp('WINCH RESCUE', COL.amber, { size: 24, y: 130, life: 1.4, sub: '−20% DRIVE · −40% SPEED' }); sfx('clunk'); sfx('hiss'); addTrauma(0.4);
}

// ---- Latcher Truck + Storm Spire / Arc-Node (dispatched from 30-enemies) ----
function entStepExtra(r, e, E, dt, touch, dx, dy) {
  const m = r.mech, st = r.stats, oc = r.overclock || 1;
  if (e.t === 'latcher') {
    if (e.latched) { // riding an exterior part and chewing it
      const p = r.parts[e.part];
      if (!p || p.hp <= 0) { let np = -1; for (const q of r.parts) if (q.hp > 0 && q.def.slot !== 'int' && q.cat !== 'core') { np = q.i; break; } if (np < 0) { e.latched = false; e.st = 1; e.tm = 2; return; } e.part = np; }
      partWorld(r, r.parts[e.part], _pw); e.x = _pw.x; e.y = _pw.y + 0.5; e.vx = m.vx;
      hurtPart(r, r.parts[e.part], E.chew * e.dm * (e.elite ? 1.5 : 1) * dt); r.lastHitT = r.time;
      if (r.tick % 30 === 0) { fxSparks(e.x, e.y, 3, 5, COL.amber); sfx('weld'); }
      if (m.mix === 2 && m.throttling && Math.abs(m.s) > 9) { e.shake = (e.shake || 0) + dt; if (e.shake > 0.7) { e.latched = false; e.st = 1; e.tm = 2.5; e.vx = m.vx - 10; hurtEnemy(r, e, 14, 'ram'); r.stat.latchOff++; stamp('LATCHER SHAKEN OFF', COL.green, { size: 15, y: 210, life: 1 }); } } else e.shake = 0;
      return;
    }
    if (e.st === 0) {
      const want = clamp((m.x - e.x) * 1.5, -E.chase * 1.8, E.chase * 1.8);
      e.vx = damp(e.vx, Math.max(2, m.vx * 0.92 + want * oc), 3, dt);
      if (touch || (Math.abs(m.x - e.x) < 1.6 && mechAlt(r) < 1.6 && !st.stepOver)) {
        let pick = -1, n = 0; for (const q of r.parts) if (q.hp > 0 && q.def.slot !== 'int' && q.cat !== 'core') { n++; if (r.rng() < 1 / n) pick = q.i; }
        if (pick >= 0) { e.latched = true; e.part = pick; e.shake = 0; sfx('klaxon'); stamp('LATCHER ON ' + r.parts[pick].def.name.toUpperCase(), COL.red, { size: 15, y: 210, life: 1.4, sub: 'SHOOT IT, NITRO-RAM, OR STEAM BLOWOFF (F)' }); }
        else { e.st = 1; e.tm = 2; }
      }
    } else { e.vx = damp(e.vx, m.vx * 0.8, 1.2, dt); if (e.tm <= 0) e.st = 0; }
    e.x += e.vx * dt; const g = groundY(e.x); e.y = g == null ? e.y - 8 * dt : g + 0.8;
  } else if (e.t === 'spire') { // telegraphed horizontal lightning across a ground band or an air band
    const d = Math.abs(e.x - m.x);
    if (e.st === 0 && e.tm <= 0 && d < 46) { e.st = 1; e.tm = E.tele; e.band = r.rng() < 0.55 ? 0 : 1; sfx('warn'); }
    else if (e.st === 1 && e.tm <= 0) {
      const alt = mechAlt(r), inBand = e.band === 0 ? alt < E.band : (alt > 4 && alt < 4 + E.band * 2);
      if (Math.abs(e.x - m.x) < 30 && inBand) damageMech(r, E.dmg * e.dm * (e.elite ? 1.4 : 1), m.x < e.x ? 'front' : 'rear');
      e.st = 2; e.tm = E.cd / oc; e.zap = 0.25; sfx('zap'); addTrauma(0.15); flash(0.25, COL.cyan);
    } else if (e.st === 2) { if (e.zap > 0) e.zap -= dt; if (e.tm <= 0) e.st = 0; }
  }
}
function entDrawExtra(c, r, e, t, trim, body) { // local 24 px/m space, origin at the entity
  if (e.t === 'latcher') {
    if (!e.latched) { const sl = Math.atan(terrainSlope(e.x)); c.rotate(-sl); }
    celBox(c, -22, -16, 34, 22, 3, '#5E6B3A'); celBox(c, 10, -10, 14, 16, 2, trim || '#3E4A2E');
    drawEye(c, 18, -3, 3);
    c.strokeStyle = COL.ink; c.lineWidth = 3.5; const bite = Math.sin(t * 18) * (e.latched ? 5 : 2);
    c.beginPath(); c.moveTo(22, -8); c.lineTo(34, -12 - bite); c.moveTo(22, 2); c.lineTo(34, 6 + bite); c.stroke();
    c.strokeStyle = COL.steelHi; c.lineWidth = 1.5; c.beginPath(); c.moveTo(22, -8); c.lineTo(34, -12 - bite); c.moveTo(22, 2); c.lineTo(34, 6 + bite); c.stroke();
    if (!e.latched) { drawWheel(c, -14, 9, 8, e.x * 1.6); drawWheel(c, 8, 9, 7, e.x * 1.8); }
  } else if (e.t === 'spire') {
    celBox(c, -14, -8, 28, 12, 2, '#4A4440');
    c.fillStyle = '#5E5852'; polyPath(c, [-9, -8, -4, -92, 4, -92, 9, -8]); c.fill(); ink(c, 2);
    c.fillStyle = COL.brassDk; for (let i = 0; i < 4; i++) c.fillRect(-9 + i * 0.9, -26 - i * 18, 18 - i * 1.8, 5);
    celCircle(c, 0, -100, 9, e.st === 1 ? COL.white : (trim || COL.cyan), { ink: 2 });
    if (e.st === 1 && Math.sin(t * 40) > 0) { c.strokeStyle = COL.cyan; c.lineWidth = 2; c.beginPath(); c.arc(0, -100, 14, 0, TAU); c.stroke(); }
  }
}
function drawSpireBands(c, r, z) { // telegraph + discharge bands in screen space
  for (const e of r.ents) {
    if (e.dead || e.t !== 'spire' || (e.st !== 1 && !(e.zap > 0))) continue;
    const E = CFG.ENEMY.spire, x0 = SX(e.x - 30), x1 = SX(e.x + 30), g = terrainH(e.x);
    const y0 = e.band === 0 ? SY(g + E.band) : SY(g + 4 + E.band * 2), y1 = e.band === 0 ? SY(g - 0.5) : SY(g + 4);
    if (e.zap > 0) { c.fillStyle = rgba(COL.cyan, 0.55); c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = '#FFFFFF'; c.fillRect(x0, (y0 + y1) / 2 - 2, x1 - x0, 4); }
    else { const a = 0.18 + 0.14 * Math.sin(state.t * 30); c.fillStyle = rgba(COL.red, a); c.fillRect(x0, y0, x1 - x0, y1 - y0); c.strokeStyle = rgba(COL.red, 0.8); c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(x0, y0, x1 - x0, y1 - y0); c.setLineDash([]); }
  }
}

// ---- drawing ----
function hazardsDrawBack(c, r) {
  // the dark of a chasm behind the terrain cut
  const g = terrain.gaps, wl = WX(-40), wr = WX(CFG.W + 40);
  if (wr > CFG.HAZ.gapFrom) for (let i = 0; i < g.length; i++) {
    if (g[i][1] < wl) continue; if (g[i][0] > wr) break;
    const x0 = SX(g[i][0]) - 2, x1 = SX(g[i][1]) + 2, y = SY(Math.max(terrainH(g[i][0]), terrainH(g[i][1]))) - 4;
    c.fillStyle = '#241D1A'; c.fillRect(x0, y, x1 - x0, CFG.H - y); c.fillStyle = '#14110F'; c.fillRect(x0, y + 50, x1 - x0, CFG.H);
    c.fillStyle = rgba(COL.rust, 0.5); for (let k = 0; k < 4; k++) c.fillRect(x0 + (k % 2 ? 2 : (x1 - x0) - 8), y + 12 + k * 22, 6, 10);
  }
}
function hazardsDraw(c, r) {
  const z = camZ(), t = state.t;
  for (const h of r.haz) {
    const x0 = SX(h.x0), x1 = SX(h.x1); if (x1 < -40 || x0 > CFG.W + 40) continue;
    const gy = SY(terrainH((h.x0 + h.x1) / 2));
    if (h.t === 'thermal') { // shimmering heat column over a vent grate
      c.fillStyle = '#3B302A'; c.fillRect(x0, gy - 3, x1 - x0, 6); c.fillStyle = COL.amber; for (let k = 0; k < 5; k++) c.fillRect(x0 + (x1 - x0) * (k + 0.25) / 5, gy - 2, (x1 - x0) / 10, 3);
      c.strokeStyle = rgba('#F7D8A0', 0.55); c.lineWidth = 2;
      for (let k = 0; k < 5; k++) { const xx = lerp(x0, x1, (k + 0.5) / 5), ph = (t * 1.4 + k * 0.37 + h.seed) % 1; c.beginPath(); for (let j = 0; j < 6; j++) { const yy = gy - 20 - (ph + j) * 60 * cam.zoom; c.moveTo(xx + Math.sin(j + t * 3 + k) * 4, yy); c.lineTo(xx + Math.sin(j + 1 + t * 3 + k) * 4, yy - 22 * cam.zoom); } c.stroke(); }
    } else if (h.t === 'geyser') {
      c.fillStyle = '#5E5852'; polyPath(c, [x0 - 6, gy + 2, x0 + 4, gy - 8, x1 - 4, gy - 8, x1 + 6, gy + 2]); c.fill(); ink(c, 2);
      if (h.on) { const hh = 320 * cam.zoom; c.fillStyle = rgba('#DED3BF', 0.55); c.fillRect(x0 + 3, gy - hh, x1 - x0 - 6, hh - 6); c.fillStyle = rgba('#FFFFFF', 0.6); c.fillRect((x0 + x1) / 2 - 3, gy - hh, 6, hh - 6); if (vrand() < 0.5) fxSteam((h.x0 + h.x1) / 2, terrainH(h.x0) + vr(2, 12), 1, 0, 8); }
      else { const ph = (r.time + h.seed * 5) % (CFG.HAZ.geyserOn + CFG.HAZ.geyserOff); if (ph > CFG.HAZ.geyserOn + CFG.HAZ.geyserOff - 0.7) { c.fillStyle = rgba('#FFFFFF', 0.7); c.fillRect((x0 + x1) / 2 - 4, gy - 22, 8, 14); } }
    }
  }
  if (r.shards) for (const s of r.shards) { const x = SX(s.x), y = SY(terrainH(s.x)); c.strokeStyle = COL.red; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 2.4 * z, 0.7 * z, 0, 0, TAU); c.stroke(); c.fillStyle = COL.cyan; c.fillRect(x - 2, y - (s.t * 520) - 16, 4, 16); }
  drawSpireBands(c, r, z);
}
function hazardsDrawFront(c, r) {
  if (r.storm > 0) { // EM storm: dark sky pulses and scan static
    c.fillStyle = 'rgba(20,17,15,0.28)'; c.fillRect(0, 0, CFG.W, CFG.H);
    const cap = state.save.settings.reduceFlashes ? 0.2 : 0.5;
    if (Math.sin(state.t * 7.3) > 0.93) { c.fillStyle = rgba(COL.cyan, cap * 0.5); c.fillRect(0, 0, CFG.W, CFG.H); }
    c.fillStyle = rgba(COL.cyan, 0.5); for (let i = 0; i < 12; i++) c.fillRect((hash2(i, state.frame >> 2) * CFG.W), hash2(i + 9, state.frame >> 2) * CFG.H, 26, 2);
    txt(c, 'EM STORM — TURRETS SCRAMBLED' + (r.stats.insulated ? ' (INSULATED)' : ''), CFG.W / 2 - 200, 58, 400, 18, { size: 13, align: 'center', weight: 900, color: COL.cyan, stroke: COL.ink, strokeW: 4 });
  }
  if (r.mut && r.mut.id === 'sand') { c.fillStyle = 'rgba(196,155,92,0.3)'; c.fillRect(0, 0, CFG.W, CFG.H); c.fillStyle = 'rgba(235,211,154,0.5)'; const t = state.t * 700; for (let i = 0; i < 26; i++) c.fillRect(CFG.W - ((t * (0.5 + hash2(i, 2)) + hash2(i, 5) * 1200) % (CFG.W + 80)), hash2(i, 7) * CFG.H, 30, 2); }
  if (r.mut && r.mut.id === 'night') { // lights out: a headlamp cone around the mech
    const x = SX(cam.mx), y = SY(cam.my) - 20;
    const g = c.createRadialGradient(x + 60, y, 60, x + 60, y, 420); g.addColorStop(0, 'rgba(20,17,15,0)'); g.addColorStop(1, 'rgba(20,17,15,0.86)');
    c.fillStyle = g; c.fillRect(0, 0, CFG.W, CFG.H);
  }
}
