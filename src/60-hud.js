// 60-hud: in-run HUD. Classic preset here; Minimal and Cockpit presets join in Phase 6.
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
function drawHudClassic(c, r) {
  const m = r.mech, st = r.stats, s = state.save, sc = s.settings.hudScale || 1;
  // top-left: distance + speed
  c.save(); c.translate(12, 10); c.scale(sc, sc);
  uiPanel(c, 0, 0, 178, 62, { fill: '#2A2433' });
  txt(c, String(Math.floor(r.stat.dist)).padStart(4, '0') + ' m', 10, 4, 120, 34, { size: 28, font: 'mono', weight: 800, color: COL.white });
  txt(c, 'BEST ' + Math.floor(Math.max(0, s.records.best - 0)) + ' m', 10, 38, 110, 18, { size: 11, font: 'mono', color: COL.amber, weight: 600 });
  txt(c, Math.hypot(m.vx, m.vy).toFixed(0), 122, 6, 48, 30, { size: 24, font: 'mono', weight: 800, color: COL.cyan, align: 'right' });
  txt(c, 'm/s', 122, 38, 48, 18, { size: 11, font: 'mono', color: COL.cyan, align: 'right', weight: 600 });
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
    celBox(c, x, 0, 52, 22, 5, on ? (i === 0 ? COL.green : i === 1 ? COL.steelHi : COL.amber) : '#3B3348', { shadowFrac: 0.3 });
    txt(c, (i + 1) + ' ' + CFG.MIX[i].name, x + 3, 0, 46, 22, { size: 11, weight: 800, align: 'center', color: on ? COL.ink : '#A79DB8' });
  }
  celBox(c, 260, 26, 80, 20, 5, input.cruise ? COL.cyan : '#3B3348', { shadowFrac: 0.3 });
  txt(c, 'C CRUISE', 263, 26, 74, 20, { size: 11, weight: 800, align: 'center', color: input.cruise ? COL.ink : '#A79DB8' });
  if (m.overdrive > 0) { celBox(c, 344, 26, 84, 20, 5, COL.red, { shadowFrac: 0.3 }); txt(c, 'OVERDRIVE', 347, 26, 78, 20, { size: 11, weight: 800, align: 'center' }); }
  c.restore();
  // chain
  if (r.stat.chain > 1) txt(c, 'CHAIN ×' + r.stat.chain, CFG.W / 2 - 100, 12, 200, 26, { size: 20, italic: true, weight: 900, align: 'center', color: COL.cyan, stroke: COL.ink, strokeW: 5 });
  // altitude tag when the ground has left the screen
  const alt = m.y - st.rideH - terrainH(m.x);
  if (!m.grounded && alt > 14) txt(c, 'ALT ' + alt.toFixed(0) + ' m', SX(cam.mx) - 50, clamp(SY(cam.my) + 34, 40, CFG.H - 60), 100, 16, { size: 12, font: 'mono', align: 'center', color: COL.white, stroke: COL.ink, strokeW: 3 });
}
function drawRunHints(c, r) {
  if (state.save.runCount > 2 || r.time > 14) return;
  const a = clamp(Math.min(r.time * 2, 14 - r.time), 0, 1);
  const lines = ['W throttle (tap = cruise)  ·  SPACE jump-jets  ·  S dive in the air', 'Land along a DOWNSLOPE for a PERFECT  ·  1/2/3 fuel mix'];
  for (let i = 0; i < 2; i++) txt(c, lines[i], CFG.W / 2 - 300, 64 + i * 20, 600, 18, { size: 13, align: 'center', weight: 700, color: COL.white, stroke: COL.ink, strokeW: 4, alpha: a });
}
function drawHud(c, r) {
  if (state.ui.hideHud) return;
  drawHudClassic(c, r);
  drawRunHints(c, r);
  if (r.over) {
    const a = clamp(r.overT * 3, 0, 1);
    txt(c, r.over, CFG.W / 2 - 300, 190, 600, 80, { size: 64, italic: true, weight: 900, align: 'center', color: r.over === 'WRECKED' ? COL.red : COL.amber, stroke: COL.ink, strokeW: 9, alpha: a });
  }
}
