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
      if (on) { if (m.grounded && alt < 0.5) { m.vx = m.s * Math.cos(m.slope); m.vy = z.pop || H.geyserPop; setAir(m); sfx('steam'); } else if (alt < (z.top || 70)) up = Math.max(up, z.lift || H.geyserLift); r.inGeyser = r.time; }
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
      const alt = mechAlt(r), lo = alt < E.band, hi = alt > 4 && alt < 4 + E.band * 2, inBand = e.elite ? (lo || hi) : (e.band === 0 ? lo : hi); // elites fire both bands: hop into the gap
      if (Math.abs(e.x - m.x) < 30 && inBand) damageMech(r, E.dmg * e.dm * (e.elite ? 1.4 : 1), m.x < e.x ? 'front' : 'rear');
      e.st = 2; e.tm = E.cd / oc; e.zap = 0.25; sfx('zap'); addTrauma(0.15); flash(0.25, COL.cyan);
    } else if (e.st === 2) { if (e.zap > 0) e.zap -= dt; if (e.tm <= 0) e.st = 0; }
  }
}
// ---- drawing (pixel layer) ----
// Full-screen ordered-dither overlays are baked once; drawing 100k single pixels a frame is not an option.
function ditherSpr(key, col, hole) {
  return spr('dither|' + key, hole ? 960 : PIX.W, hole ? 540 : PIX.H, function (c) {
    const w = c.canvas.width, h = c.canvas.height, img = c.createImageData(w, h), d = img.data, rgb = hexRgb(col), cx = w / 2, cy = h / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let lvl = 1; // 0 none, 1 = 25%, 2 = 50%, 3 = 75%
      if (hole) { const q = Math.hypot((x - cx) * 0.8, y - cy); lvl = q < 70 ? 0 : q < 110 ? 1 : q < 160 ? 2 : 3; }
      const on = lvl === 1 ? !(x & 1) && !(y & 1) : lvl === 2 ? !((x + y) & 1) : lvl === 3 ? ((x & 1) || (y & 1)) : false;
      if (on) { const i = (y * w + x) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; }
    }
    c.putImageData(img, 0, 0);
  });
}
function hazardsDrawBack(c, r) { // the dark of a chasm under the terrain cut, with stepped rock ledges
  const g = terrain.gaps, wl = WX(-40), wr = WX(CFG.W + 40); if (wr < CFG.HAZ.gapFrom) return;
  art(c, function (cc) {
    for (let i = 0; i < g.length; i++) {
      if (g[i][1] < wl) continue; if (g[i][0] > wr) break;
      const x0 = AXw(g[i][0]), x1 = AXw(g[i][1]), y = Math.min(AYw(terrainH(g[i][0])), AYw(terrainH(g[i][1]))) + 2;
      pr(cc, x0, y, x1 - x0, PIX.H - y, K.dk); pr(cc, x0, y + 34, x1 - x0, PIX.H, K.soot);
      for (let k = 0; k < 7; k++) { const w0 = 3 + ((hash2(i, k) * 7) | 0), w1 = 3 + ((hash2(i, k + 20) * 7) | 0); pr(cc, x0, y + 3 + k * 9, w0, 5, K.i1); pr(cc, x0, y + 3 + k * 9, w0, 1, K.i2); pr(cc, x1 - w1, y + 6 + k * 9, w1, 5, K.i1); pr(cc, x1 - w1, y + 6 + k * 9, w1, 1, K.i2); }
      pr(cc, x0 - 1, y - 2, 2, PIX.H, K.soot); pr(cc, x1 - 1, y - 2, 2, PIX.H, K.soot);
      for (let xx = x0 - 10 - ((state.frame >> 4) & 1); xx < x0 - 2; xx += 4) pr(cc, xx, y - 4, 2, 2, K.am); // warning studs on the near lip
    }
  });
}
function hazardsDraw(c, r) {
  const z = AZ(), t = state.t, fr = state.frame, H = CFG.HAZ;
  art(c, function (cc) {
    for (const h of r.haz) {
      const x0 = AXw(h.x0), x1 = AXw(h.x1); if (x1 < -20 || x0 > PIX.W + 20) continue;
      const gy = AYw(terrainH((h.x0 + h.x1) / 2)), w = x1 - x0;
      if (h.t === 'thermal') { // vent grate with heat ticks climbing off it
        pr(cc, x0, gy - 2, w, 4, K.soot); pr(cc, x0 + 1, gy - 1, w - 2, 2, K.i1); for (let xx = x0 + 3; xx < x1 - 4; xx += 6) pr(cc, xx, gy - 1, 3, 2, K.am);
        for (let k = 0; k < 12; k++) { const ph = (t * 0.6 + hash2(k, 3)) % 1; if (ph > 0.6 && ((k + fr) & 1)) continue; pr(cc, x0 + 2 + Math.floor(hash2(k, 7) * (w - 4)) + (((fr >> 3) + k) & 1), gy - 6 - Math.floor(ph * 11 * z), 1, ph < 0.4 ? 3 : 2, ph < 0.5 ? K.v7 : K.v6); }
      } else if (h.t === 'geyser') {
        ppoly(cc, [x0 - 5, gy + 2, x0 + 2, gy - 6, x1 - 2, gy - 6, x1 + 5, gy + 2], K.soot); ppoly(cc, [x0 - 3, gy + 2, x0 + 3, gy - 5, x1 - 3, gy - 5, x1 + 3, gy + 2], K.i3); pr(cc, x0 + 3, gy - 5, w - 6, 1, K.i5); pr(cc, x0 + 4, gy - 4, w - 8, 2, K.soot);
        const cyc = H.geyserOn + H.geyserOff, ph = (r.time + h.seed * 5) % cyc;
        if (ph < H.geyserOn) { const hh = Math.min(gy + 10, Math.round(22 * z)), j = (fr >> 1) & 1; const q = w >> 2; cc.drawImage(ditherSpr('steam', K.bone), 0, 0, w - 6, hh - 5, x0 + 3, gy - hh + j, w - 6, hh - 5); pchecker(cc, x0 + q + j, gy - hh, w - q * 2, hh - 5, K.wh); pr(cc, x0 + (w >> 1) - 2, gy - hh, 4, hh - 5, K.wh); for (let k = 0; k < 6; k++) pr(cc, x0 + 2 + ((hash2(k, fr >> 2) * (w - 6)) | 0), gy - hh - 3 - ((hash2(k, 5) * 8) | 0), 3, 3, K.bone); if (!state.paused && (fr & 3) === 0) fxSteam((h.x0 + h.x1) / 2 + vr(-1.5, 1.5), terrainH(h.x0) + vr(2, 16), 1, 0, 6); }
        else if (ph > cyc - 0.7) { pr(cc, x0 + (w >> 1) - 2, gy - 12 - ((fr >> 1) & 3), 4, 7, K.wh); for (let xx = x0 + ((fr >> 2) & 1) * 3; xx < x1; xx += 6) pr(cc, xx, gy - 8, 3, 1, K.red); }
      }
    }
    if (r.shards) for (const s of r.shards) { const x = AXw(s.x), y = AYw(terrainH(s.x)), rx = Math.round(2.4 * z); for (let i = 0; i < 12; i++) { if ((i + (fr >> 2)) & 1) continue; const a = i * TAU / 12; pr(cc, x + Math.round(Math.cos(a) * rx), y + Math.round(Math.sin(a) * rx * 0.3), 2, 1, K.rdh); } pr(cc, x - 1, y - 30 - Math.round(s.t * 160), 2, 10, K.cyh); }
  });
}
function hazardsDrawFront(c, r) {
  const fr = state.frame;
  if (r.storm > 0) { // EM storm: the sky dims, static crawls across the screen
    const flick = Math.sin(state.t * 7.3) > 0.93 && !state.save.settings.reduceFlashes;
    art(c, function (cc) { cc.drawImage(ditherSpr('storm', K.soot), 0, 0); if (flick) cc.drawImage(ditherSpr('stormF', K.cy), 0, 0); for (let i = 0; i < 12; i++) pr(cc, hash2(i, fr >> 2) * PIX.W, hash2(i + 9, fr >> 2) * PIX.H, 18, 1, K.cy); });
    txt(c, 'EM STORM · TURRETS SCRAMBLED' + (r.stats.insulated ? ' (INSULATED)' : ''), CFG.W / 2 - 200, 96, 400, 18, { size: 12, align: 'center', weight: 900, color: COL.cyan, stroke: COL.ink, strokeW: 4 });
  }
  if (r.mut && r.mut.id === 'sand') art(c, function (cc) { cc.drawImage(ditherSpr('sand', K.s3), (fr >> 1) & 1, 0); const t = state.t * 460; for (let i = 0; i < 26; i++) pr(cc, PIX.W - ((t * (0.5 + hash2(i, 1)) + hash2(i, 2) * PIX.W) % (PIX.W + 40)), hash2(i, 4) * PIX.H, 10 + hash2(i, 6) * 16, 1, K.s5); });
  if (r.mut && r.mut.id === 'night') art(c, function (cc) { const x = AXw(cam.mx != null ? cam.mx : r.mech.x) + 40, y = AYw(cam.my != null ? cam.my : r.mech.y) - 10; cc.drawImage(ditherSpr('night', K.soot, true), x - 480, y - 270); pr(cc, 0, 0, x - 480, PIX.H, K.soot); pr(cc, x + 480, 0, PIX.W, PIX.H, K.soot); pr(cc, 0, 0, PIX.W, y - 270, K.soot); pr(cc, 0, y + 270, PIX.W, PIX.H, K.soot); });
}
