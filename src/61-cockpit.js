// 61-cockpit: HUD presets (Classic / Minimal / Cockpit), the three gauge tiers, the overhead pull-cord for
// Steam Blowoff, RPM resonance, the settings + accessibility drawer and the Hall of Fame.
const hud = { rpm: 0.12, psi: 0.1, flow: 0, pFuel: -1, jit: 0, jx: 0, jy: 0, devTier: -1 };
const cord = { a: 0, av: 0, pvx: 0, grab: false, pull: 0 };
function hudTier() { return hud.devTier >= 0 ? hud.devTier : (typeof gaugeTier === 'function' ? gaugeTier() : 0); }

// The HUD lives on the main canvas. Round shapes and needles are drawn with the integer painter in device pixels.
function hudDev(c, fn) {
  const m = c.getTransform(), al = c.globalAlpha;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = al;
  fn(function (x) { return Math.round(m.a * x + m.e); }, function (y) { return Math.round(m.d * y + m.f); }, m.a);
  c.restore();
}
// Engine read-outs for the instruments (frame time, visual only).
function hudEngine(r, dt) {
  const m = r.mech, st = r.stats, sp = Math.abs(m.grounded ? m.s : m.vx);
  const rpmT = m.throttling ? clamp(0.25 + 0.75 * sp / Math.max(1, m.vmax || st.topSpeed), 0.25, 1) * (m.mix === 2 ? 1.08 : 1) : (m.thrusting ? 0.7 : 0.12);
  hud.rpm = damp(hud.rpm, m.fuel > 0 ? rpmT : 0, 5, dt);
  hud.psi = damp(hud.psi, m.overdrive > 0 ? 1 : m.throttling && m.fuel > 0 ? [0.38, 0.58, 0.9][m.mix] : 0.1, 6, dt);
  if (hud.pFuel < 0 || state.paused || dt <= 0) hud.pFuel = m.fuel;
  hud.flow = damp(hud.flow, clamp((hud.pFuel - m.fuel) / Math.max(dt, 1e-3), 0, 4), 4, dt); hud.pFuel = m.fuel;
  // RPM resonance: the bezel buzzes 0.5-2 px at high revs or on Nitro. Never under REDUCE MOTION.
  const hot = Math.max(0, (hud.rpm - 0.8) / 0.25) + (m.mix === 2 && m.throttling ? 0.5 : 0);
  hud.jit = motionOK() && hot > 0 && !state.paused ? clamp(0.5 + hot * 1.5, 0.5, 2) : 0;
  hud.jx = hud.jit ? ((state.frame & 1) ? hud.jit : -hud.jit) * 0.5 : 0; hud.jy = hud.jit ? (((state.frame >> 1) & 1) ? hud.jit : -hud.jit) * 0.5 : 0;
}
// One instrument, three looks. f is 0..1; o.center draws from the middle (inclinometer).
function hudGauge(c, tier, cx, cy, r, f, label, val, col, o) {
  o = o || {}; f = clamp(f, 0, 1);
  const a0 = Math.PI * 0.75, sw = Math.PI * 1.5, ang = a0 + sw * f;
  if (tier === 0) { // analog scrap dial: brass bezel, soot face, red needle
    hudDev(c, function (X, Y, s) {
      const x = X(cx), y = Y(cy), R = Math.round(r * s), u = Math.max(1, Math.round(s));
      pdisc(c, x, y, R, K.soot); pdisc(c, x, y, R - u, K.b1); pdisc(c, x - u, y - u, R - 3 * u, K.b3); pdisc(c, x, y, R - 3 * u, K.b2); pdisc(c, x, y, R - 5 * u, K.soot); pdisc(c, x, y, R - 6 * u, K.dk);
      for (let i = 0; i <= 8; i++) { const a = a0 + sw * i / 8, r0 = R - 8 * u, r1 = R - (i % 2 ? 11 : 13) * u; pline(c, x + Math.round(Math.cos(a) * r0), y + Math.round(Math.sin(a) * r0), x + Math.round(Math.cos(a) * r1), y + Math.round(Math.sin(a) * r1), i >= 7 && !o.center ? K.red : K.bone, u); }
      pd(c, x - R + 3 * u, y, K.b0); pd(c, x + R - 4 * u, y - 2 * u, K.r1); pr(c, x - Math.round(R * 0.5), y + Math.round(R * 0.55), u * 2, u, K.r1);
      const nl = R - 10 * u; pline(c, x, y, x + Math.round(Math.cos(ang) * nl), y + Math.round(Math.sin(ang) * nl), K.soot, u * 3); pline(c, x, y, x + Math.round(Math.cos(ang) * nl), y + Math.round(Math.sin(ang) * nl), col || K.red, u);
      pdisc(c, x, y, 2 * u, K.b3); pd(c, x, y, K.soot);
    });
    txt(c, label, cx - r, cy + r * 0.52, r * 2, 11, { size: 9, align: 'center', weight: 800, color: '#DED3BF' });
  } else if (tier === 1) { // mil-spec digital: green segments on a black glass
    const w = r * 2 - 4, x = cx - r + 2, y = cy - r + 4, h = r * 2 - 8, n = 10, g = '#7BE36B';
    celBox(c, x, y, w, h, 0, '#0E1A14', { hi: '#2E5A56', shadow: '#000000' });
    txt(c, label, x + 3, y + 2, w - 6, 11, { size: 9, weight: 800, color: '#6FB0A0' });
    txt(c, val, x + 3, y + 13, w - 6, h - 30, { size: 15, font: 'mono', weight: 800, align: 'right', color: col || g });
    const sw2 = (w - 8) / n;
    for (let i = 0; i < n; i++) { const on = o.center ? (f >= 0.5 ? (i / n >= 0.5 && i / n < f) : ((i + 1) / n <= 0.5 && (i + 1) / n > f)) : (i + 0.5) / n <= f; c.fillStyle = on ? (i >= 8 && !o.center ? '#D8402C' : g) : '#1F3B3A'; c.fillRect(_snap(x + 4 + i * sw2), _snap(y + h - 11), Math.max(1.5, _snap(sw2 - 1.5)), 6); }
  } else { // holographic ring: dotted arc, no bezel
    hudDev(c, function (X, Y, s) {
      const x = X(cx), y = Y(cy), R = Math.round((r - 3) * s), u = Math.max(1, Math.round(s)), n = 30, ph = (state.frame >> 3) & 1;
      for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + sw * t, on = o.center ? (t >= Math.min(0.5, f) && t <= Math.max(0.5, f)) : t <= f; if (!on && ((i + ph) & 1)) continue; pr(c, x + Math.round(Math.cos(a) * R) - u, y + Math.round(Math.sin(a) * R) - u, on ? u * 2 : u, on ? u * 2 : u, on ? (col || K.cy) : K.t1); }
      pr(c, x + Math.round(Math.cos(ang) * (R - 5 * u)) - u, y + Math.round(Math.sin(ang) * (R - 5 * u)) - u, u * 3, u * 3, K.wh);
    });
    txt(c, label, cx - r, cy + r * 0.42, r * 2, 11, { size: 9, align: 'center', weight: 800, color: COL.magenta });
  }
  if (tier !== 1) txt(c, val, cx - r, cy - (tier === 0 ? -r * 0.12 : 8), r * 2, tier === 0 ? 13 : 16, { size: tier === 2 ? 14 : 11, font: 'mono', weight: 800, align: 'center', color: tier === 2 ? COL.cyan : COL.white, stroke: tier === 0 ? COL.ink : null, strokeW: 3 });
}
function hudTopLeft(c, r, sc) {
  const m = r.mech, st = r.stats, s = state.save;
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
}
function hudCallouts(c, r) {
  const m = r.mech, st = r.stats;
  if (r.combo > 1 && r.time - r.comboAt < CFG.COMBAT.comboTime) txt(c, 'KILL ×' + r.combo, CFG.W / 2 - 100, 36, 200, 20, { size: 15, italic: true, weight: 900, align: 'center', color: COL.amber, stroke: COL.ink, strokeW: 4 });
  if (r.stat.chain > 1 && !(r.boss && r.boss.seen && !r.boss.dead)) txt(c, 'FLOW ×' + r.stat.chain, CFG.W / 2 - 100, 12, 200, 26, { size: 20, italic: true, weight: 900, align: 'center', color: COL.cyan, stroke: COL.ink, strokeW: 5 });
  const alt = m.y - st.rideH - terrainH(m.x);
  if (!m.grounded && alt > 14) txt(c, 'ALT ' + alt.toFixed(0) + ' m', SX(cam.mx) - 50, clamp(SY(cam.my) + 34, 40, CFG.H - 60), 100, 16, { size: 12, font: 'mono', align: 'center', color: COL.white, stroke: COL.ink, strokeW: 3 });
}
function hudMixChips(c, r, x, y) {
  const m = r.mech;
  for (let i = 0; i < 3; i++) {
    const on = m.mix === i, xx = x + i * 56;
    celBox(c, xx, y, 52, 22, 5, on ? (i === 0 ? COL.green : i === 1 ? COL.steelHi : COL.amber) : '#3B302A', { shadowFrac: 0.3 });
    txt(c, (i + 1) + ' ' + CFG.MIX[i].name, xx + 3, y, 46, 22, { size: 11, weight: 800, align: 'center', color: on ? COL.ink : '#9A9186' });
  }
  celBox(c, x, y + 26, 80, 20, 5, input.cruise ? COL.cyan : '#3B302A', { shadowFrac: 0.3 });
  txt(c, 'C CRUISE', x + 3, y + 26, 74, 20, { size: 11, weight: 800, align: 'center', color: input.cruise ? COL.ink : '#9A9186' });
  if (m.overdrive > 0) { celBox(c, x + 84, y + 26, 84, 20, 5, COL.red, { shadowFrac: 0.3 }); txt(c, 'OVERDRIVE', x + 87, y + 26, 78, 20, { size: 11, weight: 800, align: 'center' }); }
}
// ---- Minimal: numbers and three thin bars, nothing else ----
function drawHudMinimal(c, r) {
  const m = r.mech, st = r.stats, sc = state.save.settings.hudScale || 1;
  c.save(); c.translate(12, 10); c.scale(sc, sc);
  txt(c, Math.floor(r.stat.dist) + ' m', 0, 0, 140, 26, { size: 22, font: 'mono', weight: 800, color: COL.white, stroke: COL.ink, strokeW: 4 });
  txt(c, Math.hypot(m.vx, m.vy).toFixed(0) + ' m/s', 0, 26, 140, 16, { size: 12, font: 'mono', weight: 700, color: COL.cyan, stroke: COL.ink, strokeW: 3 });
  c.restore();
  c.save(); c.translate(12, CFG.H - 12); c.scale(sc, sc); c.translate(0, -44);
  const bar = function (y, f, col, tag) { c.fillStyle = COL.ink; c.fillRect(0, y, 150, 7.5); c.fillStyle = col; c.fillRect(1.5, y + 1.5, 147 * clamp(f, 0, 1), 4.5); txt(c, tag, 154, y - 3, 60, 13, { size: 9, font: 'mono', weight: 700, color: COL.white, stroke: COL.ink, strokeW: 3 }); };
  bar(0, m.fuel / st.fuelMax, m.fuel < st.fuelMax * 0.15 && Math.sin(state.t * 10) > 0 ? COL.red : COL.amber, 'FUEL');
  bar(11, m.heat / 100, m.heat > 90 ? COL.red : '#E9785A', m.lockout > 0 ? 'LOCK' : 'HEAT');
  bar(22, m.cap / st.capMax, COL.cyan, 'CAP');
  bar(33, m.blow / 100, m.blow >= 100 ? COL.white : '#B8C4D8', m.blow >= 100 ? 'F STEAM' : CFG.MIX[m.mix].name);
  c.restore();
  drawLoot(c, r, CFG.W - 8, 10);
  hudCallouts(c, r);
}
// ---- Cockpit: a riveted dash along the bottom with five instruments, bars, mix switches and the grid map ----
function drawHudCockpit(c, r) {
  const m = r.mech, st = r.stats, sc = state.save.settings.hudScale || 1, T = hudTier();
  hudTopLeft(c, r, sc);
  c.save(); c.translate(CFG.W / 2, CFG.H); c.scale(sc, sc); c.translate(-CFG.W / 2 + hud.jx, -CFG.H + hud.jy);
  const y0 = 446;
  celBox(c, -6, y0, CFG.W + 12, 100, 0, T === 2 ? '#1E2838' : '#3B302A', { hi: T === 2 ? '#3A5070' : '#5E5852', shadow: '#14110F' });
  if (T < 2) { c.fillStyle = '#14110F'; for (let x = 12; x < CFG.W; x += 48) c.fillRect(x, y0 + 4.5, 3, 3); c.fillStyle = T ? '#2E5A56' : '#7A3B22'; c.fillRect(0, y0 + 10.5, CFG.W, 1.5); }
  const deg = (m.grounded ? Math.atan(m.slope || 0) : (m.ang || 0)) * 180 / Math.PI, cy = 497;
  hudGauge(c, T, 50, cy, 40, hud.rpm, 'RPM', (hud.rpm * 8).toFixed(1), hud.rpm > 0.9 ? K.red : null);
  hudGauge(c, T, 128, cy + 6, 30, hud.psi, 'PSI', Math.round(hud.psi * 60) + '', null);
  hudGauge(c, T, 194, cy + 6, 30, hud.flow / 3, 'FLOW', hud.flow.toFixed(1), null);
  hudGauge(c, T, 260, cy + 6, 30, 0.5 + clamp(deg, -45, 45) / 90, 'SLOPE', Math.round(deg) + '°', null, { center: true });
  hudGauge(c, T, 326, cy + 6, 30, m.cap / Math.max(1, st.capMax), 'CAP', m.cap.toFixed(0), K.cy);
  const bx = 368, fuelLow = m.fuel < st.fuelMax * 0.15;
  hudBar(c, bx, y0 + 16, 200, 16, m.fuel / st.fuelMax, fuelLow && Math.sin(state.t * 10) > 0 ? COL.red : COL.amber, 'FUEL', m.fuel.toFixed(0));
  hudBar(c, bx, y0 + 35, 200, 16, m.heat / 100, m.heat > 90 ? COL.red : m.heat > 65 ? '#FF7A3B' : '#E9785A', 'HEAT', m.lockout > 0 ? 'LOCK' : m.heat.toFixed(0), { mark: 0.9 });
  hudBar(c, bx, y0 + 54, 200, 14, m.blow / 100, m.blow >= 100 ? (Math.sin(state.t * 12) > 0 ? COL.white : '#CFE8FF') : '#B8C4D8', 'STEAM', m.blowT > 0 ? 'GO!' : m.blow >= 100 ? '[F]' : null);
  hudBar(c, bx, y0 + 71, 200, 14, st.supply ? st.draw / st.supply : 0, st.draw > st.supply ? COL.red : COL.green, 'WATT', Math.round(st.draw) + '/' + Math.round(st.supply));
  hudMixChips(c, r, 580, y0 + 18);
  c.restore();
  drawLoot(c, r, CFG.W - 48, 10);
  c.save(); c.translate(CFG.W - 12, CFG.H - 12); c.scale(sc, sc); drawGridMapAt(c, r); c.restore();
  hudCallouts(c, r);
}

// ---- overhead pull-cord (Steam Blowoff). A spring-damper pendulum; drag it past the detent or press F. ----
function pullStep(r, dt) {
  const m = r.mech, acc = dt > 0 ? (m.vx - cord.pvx) / dt : 0; cord.pvx = m.vx;
  if (!motionOK() || state.paused) { cord.a = 0; cord.av = 0; return; }
  cord.av += (-42 * cord.a - 3.4 * cord.av - clamp(acc, -60, 60) * 0.045) * dt; cord.a = clamp(cord.a + cord.av * dt, -1.1, 1.1);
}
function drawPullHandle(c, r, dt) {
  const m = r.mech, sc = state.save.settings.hudScale || 1, charged = m.blow >= 100 && m.blowT <= 0;
  pullStep(r, dt);
  const ax = CFG.W - 24, ay = 0, L = (62 + cord.pull) * sc, // hangs from a bracket bolted to the top edge of the screen
        rat = charged && motionOK() ? ((state.frame >> 1) & 1 ? 1.5 : -1.5) : 0;
  const hx = ax + Math.sin(cord.a) * L + rat, hy = ay + Math.cos(cord.a) * L, ms = input.mouse;
  // interaction: grab the grip when charged, pull it down past the detent
  if (charged && !state.paused && ms.pressed && !ms.used && Math.hypot(ms.x - hx, ms.y - hy) < 22 * sc) { cord.grab = true; ms.used = true; }
  if (cord.grab) { if (!ms.down || !charged) cord.grab = false; else { cord.pull = clamp((ms.y - (ay + 62 * sc)) / sc, 0, 30); if (cord.pull > 18) { input.pull = true; cord.grab = false; sfx('clunk'); } } }
  if (!cord.grab) cord.pull = damp(cord.pull, 0, 14, dt);
  hudDev(c, function (X, Y, s) {
    const u = Math.max(1, Math.round(s)), x0 = X(ax), y0 = Y(ay), x1 = X(hx), y1 = Y(hy);
    pr(c, x0 - 8 * u, y0, 16 * u, 5 * u, K.soot); pr(c, x0 - 7 * u, y0, 14 * u, 4 * u, K.i4); pr(c, x0 - 7 * u, y0 + 3 * u, 14 * u, u, K.i2); pr(c, x0 - 5 * u, y0 + u, u, u, K.b2); pr(c, x0 + 4 * u, y0 + u, u, u, K.b2); // bracket on the top edge
    for (let i = 0; i < 6; i++) { const ta = i / 6, tb = (i + 1) / 6; pline(c, Math.round(lerp(x0, x1, ta)), Math.round(lerp(y0, y1, ta)), Math.round(lerp(x0, x1, tb)), Math.round(lerp(y0, y1, tb)), K.soot, 3 * u); }
    for (let i = 0; i < 6; i++) { const ta = i / 6, tb = (i + 1) / 6; pline(c, Math.round(lerp(x0, x1, ta)), Math.round(lerp(y0, y1, ta)), Math.round(lerp(x0, x1, tb)), Math.round(lerp(y0, y1, tb)), i % 2 ? K.b3 : K.r2, u); }
    const gw = Math.round(13 * s * sc), gh = Math.round(5 * s * sc), lit = charged && ((state.frame >> 3) & 1);                 // T-grip
    pr(c, x1 - gw - u, y1 - u, gw * 2 + 2 * u, gh + 2 * u, K.soot); pr(c, x1 - gw, y1, gw * 2, gh, charged ? (lit ? K.wh : K.cy) : K.r2); pr(c, x1 - gw, y1, gw * 2, u, charged ? K.wh : K.r4);
    for (let i = -2; i <= 2; i++) pr(c, x1 + i * Math.round(gw * 0.4) - u, y1 + u, u, gh - u, K.soot);
  });
  if (charged) txt(c, cord.grab ? 'PULL!' : 'PULL · F', hx - 40, hy + 8 * sc, 80, 12, { size: 9, align: 'center', weight: 900, color: COL.cyan, stroke: COL.ink, strokeW: 3 });
}
// Called every rendered frame from drawHud: the numbers the REDUCE MOTION gate measures.
function motionProbe(r) {
  const d = state.debug, p = d.motion || (d.motion = { shake: 0, jitter: 0, zoom: 0, squash: 0, cord: 0 });
  p.shake = Math.max(p.shake, Math.abs(cam.shake.x) + Math.abs(cam.shake.y) + Math.abs(cam.shake.rot));
  p.jitter = Math.max(p.jitter, hud.jit); p.zoom = Math.max(p.zoom, Math.abs(juice.zoomKick), motionOK() ? 0 : Math.abs(cam.zoom - 0.8));
  p.squash = Math.max(p.squash, Math.abs(d.sq || 0)); p.cord = Math.max(p.cord, Math.abs(cord.a));
}

// ---------------- settings + accessibility drawer ----------------
function openSettings() { state.ui.overlay = { kind: 'settings', msg: '', confirm: 0, dirty: false }; sfx('tick'); }
function openFame() { state.ui.overlay = { kind: 'fame' }; sfx('tick'); }
function settingsCopy(text) { try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text); return true; } } catch (e) { /* fall through */ } return false; }
function drawSettings(c, o, dt) {
  const S = state.save.settings, X = 96, Y = 40, W = 768, H = 460;
  let ch = false;
  uiPanel(c, X, Y, W, H);
  txt(c, 'SETTINGS', X + 18, Y + 10, 300, 34, { size: 24, italic: true, weight: 900, color: COL.amber });
  if (uiButton(c, 'CLOSE  Esc', X + W - 118, Y + 12, 100, 28, { size: 12, fill: '#5E5852' })) { if (o.dirty) writeSave(); state.ui.overlay = null; if (typeof hg !== 'undefined') hg.dirty = true; return; }
  // left column: display + accessibility
  const lx = X + 22, lw = 340; let y = Y + 56;
  txt(c, 'HUD PRESET', lx, y, 120, 26, { size: 13, weight: 800, color: '#DED3BF' });
  const presets = [['classic', 'CLASSIC'], ['minimal', 'MINIMAL'], ['cockpit', 'COCKPIT']];
  for (let i = 0; i < 3; i++) if (uiButton(c, presets[i][1], lx + 108 + i * 78, y, 74, 26, { size: 11, fill: S.hud === presets[i][0] ? '#2E5A56' : '#4A4440' })) { S.hud = presets[i][0]; ch = true; }
  y += 36; let v = uiSlider(c, 'set.hud', 'HUD scale', lx, y, lw, 26, S.hudScale, 0.75, 1.25, { step: 0.05 }); if (v != null && v !== S.hudScale) { S.hudScale = v; ch = true; }
  y += 30; v = uiSlider(c, 'set.shake', 'Screen shake', lx, y, lw, 26, S.shake, 0, 1.5, { step: 0.05 }); if (v != null && v !== S.shake) { S.shake = v; ch = true; }
  y += 34; if (uiToggle(c, 'REDUCE MOTION  ·  no shake, zoom, jitter or squash', lx, y, lw, 28, S.reduceMotion)) { S.reduceMotion = !S.reduceMotion; ch = true; }
  y += 30; if (uiToggle(c, 'REDUCE FLASHES  ·  flashes capped at 35%', lx, y, lw, 28, S.reduceFlashes)) { S.reduceFlashes = !S.reduceFlashes; ch = true; }
  y += 30; if (uiToggle(c, 'LOW GFX  ·  fewer layers and particles', lx, y, lw, 28, S.lowGfx)) { S.lowGfx = !S.lowGfx; ch = true; }
  y += 40; txt(c, 'RESOURCE COLOURS', lx, y, 200, 18, { size: 13, weight: 800, color: '#DED3BF' });
  y += 22; const pals = ['DEFAULT', 'RED-GREEN', 'BLUE-YELLOW', 'MONO'];
  for (let i = 0; i < 4; i++) if (uiButton(c, pals[i], lx + i * 86, y, 82, 26, { size: 10, fill: (S.colorblind | 0) === i ? '#2E5A56' : '#4A4440' })) { S.colorblind = i; ch = true; }
  y += 36; for (let i = 0; i < RES.length; i++) { resIcon(c, RES[i], lx + 14 + i * 66, y + 9, 10); txt(c, RES_SHORT[RES[i]], lx + 26 + i * 66, y, 40, 18, { size: 10, weight: 800, color: RES_COL()[RES[i]] }); }
  // right column: sound + save data
  const rx = X + 400, rw = 346; y = Y + 56;
  txt(c, 'SOUND', rx, y, 200, 18, { size: 13, weight: 800, color: '#DED3BF' });
  const sl = [['master', 'Master'], ['music', 'Music'], ['sfx', 'Effects'], ['engine', 'Engine']];
  for (let i = 0; i < 4; i++) { y += 28; v = uiSlider(c, 'set.' + sl[i][0], sl[i][1], rx, y, rw, 26, S[sl[i][0]], 0, 1, { step: 0.05, labelW: 90 }); if (v != null && v !== S[sl[i][0]]) { S[sl[i][0]] = v; ch = true; audioVolumes(); } }
  y += 32; if (uiToggle(c, 'MUTE ALL  (M)', rx, y, rw, 28, S.mute)) { S.mute = !S.mute; ch = true; audioVolumes(); }
  y += 30; if (uiToggle(c, 'MUSIC', rx, y, rw, 28, S.musicOn)) { S.musicOn = !S.musicOn; ch = true; audioVolumes(); }
  y += 44; txt(c, 'SAVE DATA', rx, y, 200, 18, { size: 13, weight: 800, color: '#DED3BF' });
  y += 24;
  if (uiButton(c, 'EXPORT', rx, y, 108, 30, { size: 12 })) { const t = exportSave(); o.msg = settingsCopy(t) ? 'Save copied to the clipboard as text.' : 'Copy the text from the box that just opened.'; if (o.msg.indexOf('box') >= 0) { try { window.prompt('Copy your save text:', t); } catch (e) { o.msg = 'Clipboard blocked.'; } } o.confirm = 0; }
  if (uiButton(c, 'IMPORT', rx + 116, y, 108, 30, { size: 12 })) { let t = null; try { t = window.prompt('Paste save text (starts with EH1:):', ''); } catch (e) { t = null; } if (t) { const ok = importSave(t); o.msg = ok ? 'Save imported.' : 'That text is not a valid save.'; if (ok) { writeSave(); audioVolumes(); if (typeof hg !== 'undefined') hg.dirty = true; } } o.confirm = 0; }
  if (uiButton(c, o.confirm ? 'SURE? CLICK AGAIN' : 'RESET SAVE', rx + 232, y, 114, 30, { size: 11, fill: o.confirm ? '#D8402C' : '#7A3B22' })) {
    if (o.confirm) { resetSave(); writeSave(); o.confirm = 0; o.msg = 'Save reset. Settings were kept.'; if (typeof hg !== 'undefined') hg.dirty = true; } else { o.confirm = 1; o.msg = 'This erases all progress. Settings are kept.'; }
  }
  if (o.msg) txt(c, o.msg, rx, y + 36, rw, 30, { size: 11, weight: 700, color: COL.cyan, wrap: true, valign: 'top' });
  txt(c, 'Options save automatically.', X + 22, Y + H - 28, 400, 16, { size: 10, color: '#9A9186' });
  if (ch) o.dirty = true;
  if (o.dirty && !state.ui.drag) { writeSave(); o.dirty = false; }
}
// ---------------- Hall of Fame ----------------
function drawFame(c, o) {
  const s = state.save, X = 96, Y = 40, W = 768, H = 460, R = s.records;
  uiPanel(c, X, Y, W, H);
  txt(c, 'HALL OF FAME', X + 18, Y + 10, 400, 34, { size: 24, italic: true, weight: 900, color: COL.amber });
  if (uiButton(c, 'CLOSE  Esc', X + W - 118, Y + 12, 100, 28, { size: 12, fill: '#5E5852' })) { state.ui.overlay = null; return; }
  txt(c, 'TOP RUNS', X + 22, Y + 54, 200, 18, { size: 13, weight: 800, color: '#DED3BF' });
  const hd = ['#', 'DISTANCE', 'RIG', 'WRECKED', 'DATE'], cx = [X + 22, X + 52, X + 150, X + 262, X + 330], cw = [26, 90, 108, 60, 80];
  for (let i = 0; i < 5; i++) txt(c, hd[i], cx[i], Y + 76, cw[i], 14, { size: 9, weight: 800, color: '#9A9186', align: i === 1 || i === 3 ? 'right' : 'left' });
  for (let k = 0; k < 10; k++) {
    const y = Y + 94 + k * 30, q = R.runs[k];
    celBox(c, X + 18, y, 400, 26, 0, k % 2 ? '#3B302A' : '#332A26', { ink: 0 });
    txt(c, String(k + 1), cx[0], y, cw[0], 26, { size: 12, font: 'mono', weight: 800, color: k === 0 ? COL.amber : '#DED3BF' });
    if (!q) { txt(c, '—', cx[1], y, cw[1], 26, { size: 12, font: 'mono', align: 'right', color: '#5E5852' }); continue; }
    const dt = new Date(q.t), ds = isFinite(dt.getTime()) ? dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0') : '';
    txt(c, q.d.toLocaleString('en-US') + ' m', cx[1], y, cw[1], 26, { size: 13, font: 'mono', weight: 800, align: 'right', color: COL.white });
    txt(c, CHASSIS[q.ch] ? CHASSIS[q.ch].name : '?', cx[2], y, cw[2], 26, { size: 11, weight: 700, color: '#DED3BF' });
    txt(c, String(q.k | 0), cx[3], y, cw[3], 26, { size: 12, font: 'mono', align: 'right', color: '#DED3BF' });
    txt(c, ds, cx[4], y, cw[4], 26, { size: 10, font: 'mono', color: '#9A9186' });
  }
  const rx = X + 446, rows = [['Longest glide', Math.floor(R.glide) + ' m'], ['Best FLOW streak', '×' + (R.chain | 0)], ['Runs launched', String(s.runCount | 0)], ['Total distance', fmt(s.totals.dist) + ' m'], ['Machines wrecked', fmt(s.totals.kills)], ['Crude siphoned', fmt(s.totals.siphoned)], ['Meteor Slams', fmt(s.totals.slams)], ['Boss damage dealt', fmt(s.totals.bossDmg || 0)]];
  txt(c, 'RECORDS', rx, Y + 54, 200, 18, { size: 13, weight: 800, color: '#DED3BF' });
  for (let i = 0; i < rows.length; i++) { const y = Y + 78 + i * 22; txt(c, rows[i][0], rx, y, 170, 20, { size: 12, color: '#DED3BF' }); txt(c, rows[i][1], rx + 170, y, 130, 20, { size: 13, font: 'mono', weight: 800, align: 'right', color: COL.cyan }); }
  txt(c, 'ROADS BREACHED', rx, Y + 264, 200, 18, { size: 13, weight: 800, color: '#DED3BF' });
  for (let i = 0; i < BOSSES.length; i++) {
    const b = BOSSES[i], sv = s.boss[b.id], y = Y + 288 + i * 24, dead = sv && sv.dead, f = dead ? 0 : sv && sv.hp != null ? sv.hp / CFG.BOSS.hp[b.id] : 1;
    txt(c, (dead ? '✔ ' : '') + b.name, rx, y, 170, 20, { size: 11, weight: 800, color: dead ? COL.green : '#DED3BF' });
    c.fillStyle = COL.ink; c.fillRect(rx + 174, y + 6, 126, 9); c.fillStyle = dead ? '#3E4A2E' : COL.red; c.fillRect(rx + 175.5, y + 7.5, 123 * f, 6);
  }
  if (typeof drawFeats === 'function') drawFeats(c, rx, Y + 392, 300);
}
// ---------------- how-to-play card (shown before the first deploy, and from the title) ----------------
const HOW = [
  ['DRIVE', COL.amber, [['W', 'Throttle. A quick tap toggles cruise (C).'], ['S', 'Brake. In the air: dive, and slam what is under you.'], ['SPACE', 'Jump-jets. Hold in the air for thrust.'], ['A  D', 'Pitch in the air: A flares, D noses down.'], ['1 2 3', 'Fuel mix: Eco, Standard, Nitro.'], ['F', 'Steam Blowoff when the cord glows.']]],
  ['SURVIVE', COL.cyan, [['LAND', 'Touch down ALONG a downslope to keep your speed.'], ['CLICK', 'Harpoon a tanker or drone to siphon it.'], ['HOLD S', 'Stop at an outpost to refuel and repair.'], ['HEAT', 'Nitro runs hot. Overheat and the engine locks.'], ['BOSS', 'Each act ends at a machine that blocks the road. Its damage stays between runs.']]],
  ['BUILD', COL.green, [['CLICK', 'Pick a block, then click a socket.'], ['R', 'Rotate the block you hold.'], ['◀ ▲ ▶', 'Thrusters go rear, fins on top, plows in front.'], ['◆', 'The cockpit is a block too. Pick one in the CAB tab and set it in the bay.'], ['PAIR', 'Blocks side by side make synergies. Read the panel.'], ['SPEND', 'Upgrades, the Salvage Market and contracts make the next run go further.']]],
];
function openHow(next) { state.ui.overlay = { kind: 'how', next: next || null }; sfx('tick'); }
function drawHow(c, o) {
  const X = 60, Y = 46, W = 840, H = 448;
  uiPanel(c, X, Y, W, H);
  txt(c, 'HOW TO PLAY', X + 18, Y + 10, 400, 34, { size: 24, italic: true, weight: 900, color: COL.amber });
  txt(c, 'Go as far as you can. Bring back salvage. Build a better rig. Go further.', X + 250, Y + 16, 460, 22, { size: 12, weight: 700, color: '#DED3BF' });
  for (let k = 0; k < 3; k++) {
    const col = HOW[k], x = X + 18 + k * 272;
    celBox(c, x, Y + 56, 262, 324, 0, '#332A26', { hi: '#4A4440', shadow: '#14110F' });
    txt(c, col[0], x + 10, Y + 62, 240, 22, { size: 15, weight: 900, color: col[1] });
    for (let i = 0; i < col[2].length; i++) {
      const y = Y + 92 + i * (col[2].length > 5 ? 46 : 56), it = col[2][i];
      celBox(c, x + 10, y, 62, 22, 0, '#241D1A', { hi: '#5E5852', shadow: '#14110F' });
      txt(c, it[0], x + 12, y, 58, 22, { size: 11, font: 'mono', weight: 800, align: 'center', color: COL.white });
      txt(c, it[1], x + 80, y - 6, 174, col[2].length > 5 ? 40 : 50, { size: 11, color: '#DED3BF', wrap: true });
    }
  }
  const go = uiButton(c, o.next ? 'GOT IT  ·  SPACE' : 'CLOSE  ·  Esc', X + W / 2 - 110, Y + H - 52, 220, 38, { size: 15, fill: '#9C4E28' }) || (o.next && (hit('Space') || hit('Enter')));
  if (go) { const nx = o.next; state.ui.overlay = null; input.pressed = {}; if (!state.save.settings.seenHow) { state.save.settings.seenHow = true; writeSave(); } if (nx) nx(); }
}
function drawOverlayExtra(c, o, dt) { if (o.kind === 'settings') drawSettings(c, o, dt); else if (o.kind === 'fame') drawFame(c, o); else if (o.kind === 'how') drawHow(c, o); else if (typeof drawOverlayMore === 'function') drawOverlayMore(c, o, dt); }
function titleExtraButtons(c) {
  if (uiButton(c, 'HOW TO PLAY', 100, 356, 96, 34, { size: 11 })) openHow();
  if (uiButton(c, 'SETTINGS', 202, 356, 96, 34, { size: 11 })) openSettings();
  if (uiButton(c, 'HALL OF FAME', 304, 356, 96, 34, { size: 11 })) openFame();
}
