// 60-hud: in-run HUD. Classic preset and shared pieces here; Minimal, Cockpit and the pull-cord are in 61-cockpit.
function hudBar(c, x, y, w, h, frac, col, label, val, o) {
  o = o || {};
  txt(c, label, x, y, 44, h, { size: 11, weight: 800, color: COL.white, stroke: COL.ink, strokeW: 3 });
  const bx = x + 46, bw = w - 46 - (val != null ? 46 : 0);
  rr(c, bx, y + 1, bw, h - 2, 4); c.fillStyle = 'rgba(30,26,36,0.78)'; c.fill();
  const f = clamp(frac, 0, 1);
  if (f > 0.005) { rr(c, bx + 2, y + 3, Math.max(4, (bw - 4) * f), h - 6, 2.5); c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(bx + 4, y + 4, Math.max(0, (bw - 8) * f), 1.5); }
  if (o.over > 0) { rr(c, bx + 2, y + 3, (bw - 4) * clamp(o.over, 0, 1), h - 6, 2.5); c.fillStyle = COL.white; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1; }
  if (o.mark != null) { c.fillStyle = COL.white; c.fillRect(bx + 2 + (bw - 4) * o.mark - 1, y + 1, 2, h - 2); }
  rr(c, bx, y + 1, bw, h - 2, 4); ink(c, 2);
  if (val != null) txt(c, val, bx + bw + 4, y, 42, h, { size: 11, font: 'mono', color: COL.white, stroke: COL.ink, strokeW: 3 });
}
function hudMini(c, x, y, w, label, f, col, sh) {
  txt(c, label, x, y, 34, 12, { size: 9, weight: 800, color: '#DED3BF' });
  c.fillStyle = COL.ink; c.fillRect(x + 34, y + 2, w - 34, 8);
  f = clamp(f, 0, 1); c.fillStyle = f < 0.3 ? COL.red : col; c.fillRect(x + 35, y + 3, (w - 36) * f, 6);
  if (sh > 0) { c.fillStyle = COL.cyan; c.fillRect(x + 35, y + 3, (w - 36) * clamp(sh, 0, 1), 2); }
}
function hudWaypoint(r) {
  const m = r.mech; let best = null, bd = 1e9;
  for (const o of r.outposts) { const d = o.x - m.x; if (d > -8 && d < bd && !o.used) { bd = d; best = 'OUTPOST ' + o.n; } }
  if (r.boss && !r.boss.dead) { const d = r.boss.x - m.x; if (d > 0 && d < bd) { bd = d; best = 'BOSS'; } }
  else for (let b = 1; b < ACT_BOUNDS.length; b++) { const d = ACT_BOUNDS[b] - m.x; if (d > 0 && d < bd) { bd = d; best = 'ACT ' + ['II', 'III', 'IV', 'V'][b - 1]; } }
  return best ? '▸ ' + best + ' · ' + Math.max(0, Math.round(bd)) + ' m' : null;
}
// Mini grid map: every part's HP at a glance; click a part to prioritise its repair.
function drawGridMap(c, r, x, y, cs) {
  if (!r.parts) return;
  const W = r.TW * cs, H = r.TH * cs;
  rr(c, x - 4, y - 4, W + 8, H + 8, 4); c.fillStyle = 'rgba(30,26,36,0.78)'; c.fill();
  for (const p of r.parts) {
    const f = p.hp / p.max, col = p.hp <= 0 ? '#241D1A' : f < 0.5 ? COL.red : f < 0.999 ? COL.amber : (p.cat === 'core' ? COL.cyan : '#7BE36B');
    for (const k of p.cells) { c.fillStyle = col; c.fillRect(x + k[0] * cs + 0.5, y + k[1] * cs + 0.5, cs - 1, cs - 1); }
    if (p.leak) { c.fillStyle = COL.amber; c.fillRect(x + p.cells[0][0] * cs + cs * 0.3, y + p.cells[0][1] * cs + cs * 0.3, cs * 0.4, cs * 0.4); }
  }
  const tgt = r.repairTgt >= 0 ? r.parts[r.repairTgt] : null;
  if (tgt && Math.sin(state.t * 14) > -0.2) { c.strokeStyle = COL.white; c.lineWidth = 1.5; for (const k of tgt.cells) c.strokeRect(x + k[0] * cs, y + k[1] * cs, cs, cs); c.strokeStyle = COL.cyan; c.beginPath(); c.moveTo(x + W / 2, y + H + 6); c.lineTo(x + (tgt.cells[0][0] + 0.5) * cs, y + (tgt.cells[0][1] + 0.5) * cs); c.stroke(); }
  if (r.repairPick >= 0) { const p = r.parts[r.repairPick]; if (p.hp >= p.max) r.repairPick = -1; }
  if (input.mouse.pressed && !input.mouse.used && inBox(x, y, W, H) && !state.paused) {
    const gx = Math.floor((input.mouse.x - x) / cs), gy = Math.floor((input.mouse.y - y) / cs), j = r.occ[gy] ? r.occ[gy][gx] : -1;
    if (j >= 0) { r.repairPick = j; input.mouse.used = true; sfx('weld'); stamp('REPAIR PRIORITY: ' + r.parts[j].def.name.toUpperCase(), COL.green, { size: 13, y: 210, life: 1 }); }
  }
}
function drawLoot(c, r, x, y) {
  const kinds = ['scrap', 'crude', 'telemetry', 'volt', 'slag'], s = r.stat;
  const tele = (typeof runTelemetry === 'function') ? runTelemetry(r) : s.telePerfect;
  let xx = x;
  for (const k of kinds) {
    const v = k === 'telemetry' ? tele : s[k]; if (!(v >= 1) && k !== 'scrap') continue;
    xx -= 62; rr(c, xx, y, 58, 20, 5); c.fillStyle = 'rgba(30,26,36,0.78)'; c.fill();
    c.fillStyle = resColor(k); c.beginPath(); c.arc(xx + 11, y + 10, 5, 0, TAU); c.fill(); c.lineWidth = 1.5; c.strokeStyle = COL.ink; c.stroke();
    txt(c, fmt(v), xx + 20, y, 34, 20, { size: 12, font: 'mono', color: COL.white, align: 'right' });
  }
}
function drawHudClassic(c, r) {
  const m = r.mech, st = r.stats, s = state.save, sc = s.settings.hudScale || 1;
  // top-left: distance + speed
  c.save(); c.translate(12, 10); c.scale(sc, sc);
  uiPanel(c, 0, 0, 178, 92, { fill: '#2E2622' });
  txt(c, String(Math.floor(r.stat.dist)).padStart(4, '0') + ' m', 10, 4, 120, 34, { size: 28, font: 'mono', weight: 800, color: COL.white });
  txt(c, 'BEST ' + Math.floor(Math.max(0, s.records.best - 0)) + ' m', 10, 38, 110, 18, { size: 11, font: 'mono', color: COL.amber, weight: 600 });
  txt(c, Math.hypot(m.vx, m.vy).toFixed(0), 122, 6, 48, 30, { size: 24, font: 'mono', weight: 800, color: COL.cyan, align: 'right' });
  txt(c, 'm/s', 122, 38, 48, 18, { size: 11, font: 'mono', color: COL.cyan, align: 'right', weight: 600 });
  hudMini(c, 10, 58, 76, 'CORE', m.hpCore / st.coreHp, COL.green, r.shield > 0 ? r.shield / st.shieldMax : 0);
  hudMini(c, 94, 58, 76, 'DRIVE', m.hpDrive / st.driveHp, m.hpDrive < st.driveHp * 0.5 ? COL.amber : COL.green, 0);
  const wp = hudWaypoint(r); if (wp) txt(c, wp, 10, 74, 160, 14, { size: 10, font: 'mono', color: '#DED3BF', weight: 600 });
  c.restore();
  // bottom-left: gauges
  c.save(); c.translate(12, CFG.H - 12); c.scale(sc, sc); c.translate(0, -92);
  const fuelLow = m.fuel < st.fuelMax * 0.15;
  hudBar(c, 0, 0, 250, 18, m.fuel / st.fuelMax, fuelLow && Math.sin(state.t * 10) > 0 ? COL.red : COL.amber, 'FUEL', m.fuel.toFixed(0));
  hudBar(c, 0, 22, 250, 18, m.heat / 100, m.heat > 90 ? COL.red : m.heat > 65 ? '#FF7A3B' : '#E9785A', 'HEAT', m.lockout > 0 ? 'LOCK' : m.heat.toFixed(0), { mark: 0.9 });
  hudBar(c, 0, 44, 250, 18, m.cap / st.capMax, COL.cyan, 'CAP', m.cap.toFixed(0), { over: (m.cap - st.capMax) / st.capMax });
  hudBar(c, 0, 66, 250, 14, m.blow / 100, m.blow >= 100 ? (Math.sin(state.t * 12) > 0 ? COL.white : '#CFE8FF') : '#B8C4D8', 'STEAM', m.blowT > 0 ? 'GO!' : m.blow >= 100 ? '[F]' : null);
  // mix chips
  for (let i = 0; i < 3; i++) {
    const on = m.mix === i, x = 260 + i * 56;
    celBox(c, x, 0, 52, 22, 5, on ? (i === 0 ? COL.green : i === 1 ? COL.steelHi : COL.amber) : '#3B302A', { shadowFrac: 0.3 });
    txt(c, (i + 1) + ' ' + CFG.MIX[i].name, x + 3, 0, 46, 22, { size: 11, weight: 800, align: 'center', color: on ? COL.ink : '#9A9186' });
  }
  celBox(c, 260, 26, 80, 20, 5, input.cruise ? COL.cyan : '#3B302A', { shadowFrac: 0.3 });
  txt(c, 'C CRUISE', 263, 26, 74, 20, { size: 11, weight: 800, align: 'center', color: input.cruise ? COL.ink : '#9A9186' });
  if (m.overdrive > 0) { celBox(c, 344, 26, 84, 20, 5, COL.red, { shadowFrac: 0.3 }); txt(c, 'OVERDRIVE', 347, 26, 78, 20, { size: 11, weight: 800, align: 'center' }); }
  c.restore();
  drawLoot(c, r, CFG.W - 48, 10); // leaves the corner for the pull-cord
  c.save(); c.translate(CFG.W - 12, CFG.H - 12); c.scale(sc, sc); drawGridMapAt(c, r); c.restore();
  if (r.combo > 1 && r.time - r.comboAt < CFG.COMBAT.comboTime) txt(c, 'KILL ×' + r.combo, CFG.W / 2 - 100, 36, 200, 20, { size: 15, italic: true, weight: 900, align: 'center', color: COL.amber, stroke: COL.ink, strokeW: 4 });
  // chain
  if (r.stat.chain > 1 && !(r.boss && r.boss.seen && !r.boss.dead)) txt(c, 'FLOW ×' + r.stat.chain, CFG.W / 2 - 100, 12, 200, 26, { size: 20, italic: true, weight: 900, align: 'center', color: COL.cyan, stroke: COL.ink, strokeW: 5 });
  // altitude tag when the ground has left the screen
  const alt = m.y - st.rideH - terrainH(m.x);
  if (!m.grounded && alt > 14) txt(c, 'ALT ' + alt.toFixed(0) + ' m', SX(cam.mx) - 50, clamp(SY(cam.my) + 34, 40, CFG.H - 60), 100, 16, { size: 12, font: 'mono', align: 'center', color: COL.white, stroke: COL.ink, strokeW: 3 });
}
function drawRunHints(c, r) {
  if (state.save.runCount > 2 || r.time > 14 || r.startX > 0) return;
  const a = clamp(Math.min(r.time * 2, 14 - r.time), 0, 1);
  const lines = ['W throttle (tap = cruise)  ·  SPACE jump-jets  ·  S dive in the air', 'Land ALONG a downslope to keep your speed  ·  1/2/3 fuel mix'];
  for (let i = 0; i < 2; i++) txt(c, lines[i], CFG.W / 2 - 300, 64 + i * 20, 600, 18, { size: 13, align: 'center', weight: 700, color: COL.white, stroke: COL.ink, strokeW: 4, alpha: a });
}
function drawHud(c, r) {
  if (state.ui.hideHud) return;
  const preset = state.save.settings.hud, fdt = Math.min(0.05, loop.frameDt || 1 / 60);
  hudEngine(r, fdt);
  if (preset === 'minimal') drawHudMinimal(c, r); else if (preset === 'cockpit') drawHudCockpit(c, r); else drawHudClassic(c, r);
  if (preset !== 'minimal') drawPullHandle(c, r, fdt); // hidden in MINIMAL
  motionProbe(r); state.debug.hudPreset = preset || 'classic';
  if (typeof drawCutIn === 'function') drawCutIn(c);
  drawRunHints(c, r);
  if (r.over) {
    const a = clamp(r.overT * 3, 0, 1);
    txt(c, r.over, CFG.W / 2 - 300, 190, 600, 80, { size: 64, italic: true, weight: 900, align: 'center', color: r.over === 'WRECKED' ? COL.red : COL.amber, stroke: COL.ink, strokeW: 9, alpha: a });
  }
}

function drawGridMapAt(c, r) { // caller has translated to the bottom-right anchor and applied the HUD scale
  if (!r.parts) return;
  const cs = 9, W = r.TW * cs, H = r.TH * cs, sc = state.save.settings.hudScale || 1;
  const m = input.mouse, ox = m.x, oy = m.y;
  m.x = (ox - (CFG.W - 12)) / sc; m.y = (oy - (CFG.H - 12)) / sc; // mouse into local HUD space
  drawGridMap(c, r, -W, -H, cs);
  m.x = ox; m.y = oy;
}
