// 22-chassis: the four chassis (same solver, different parameters) and mech drawing.
const CELL_M = 0.6; // metres per grid cell on the mech in the world
const CHASSIS = {
  buggy: {
    name: 'Dune Buggy', sub: 'HALF-TRACK', cols: 7, rows: 3, maxCols: 10, maxRows: 4, unlock: 'Start',
    blurb: 'Fastest on flats and downhill. Launches off crests.',
    mods: { topSpeed: 1.12, torque: 1.0, detach: 0.9 },
  },
  crawler: {
    name: 'Treaded Crawler', sub: 'SIEGE TRACKS', cols: 6, rows: 3, maxCols: 9, maxRows: 4, unlock: 'Reach 1,500 m',
    blurb: 'Climbing torque. Plows barricades. Heavy slams.',
    mods: { topSpeed: 0.9, torque: 1.35, climb: 0.3, slamMul: 1.6, plowThrough: true, driveHp: 1.4 },
  },
  skiff: {
    name: 'Hover-Skiff', sub: 'AERO-FRAME', cols: 8, rows: 3, maxCols: 11, maxRows: 4, unlock: 'Beat The Iron Bulwark',
    blurb: 'Low sand friction. Long glides. Rides thermals.',
    mods: { topSpeed: 1.05, torque: 0.9, sandFric: 0.35, lift: 2.4, glideDrag: 0.7, thermal: 1.6 },
  },
  strider: {
    name: 'Multi-Legged Strider', sub: 'IK WALKER', cols: 4, rows: 5, maxCols: 6, maxRows: 7, unlock: 'Beat the Cinder Colossus',
    blurb: 'Ignores rock drag. Hydraulic Leap. No landing penalty.',
    mods: { topSpeed: 0.98, torque: 1.15, leap: true, noLandPenalty: true, rideH: 1.9 },
  },
};
const CHASSIS_ORDER = ['buggy', 'crawler', 'skiff', 'strider'];

// Paint tokens. 10 schemes arrive in Phase 7; index 0 is the default "Tidewater" teal.
const PAINTS = [
  { name: 'Tidewater', main: '#3F8FA6', hi: '#7FD0DC', sh: '#2A5F78', accent: '#FFB13B', trim: '#E9EEF2', glow: '#39E6F0' },
];
function curPaint() { return PAINTS[(state.save && state.save.paint) || 0] || PAINTS[0]; }

function drawWheel(c, x, y, rad, rot) {
  c.fillStyle = '#3A3444'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); ink(c, 2);
  c.strokeStyle = '#5A5266'; c.lineWidth = Math.max(1.5, rad * 0.18); c.setLineDash([rad * 0.3, rad * 0.26]); c.lineDashOffset = -rot * rad;
  c.beginPath(); c.arc(x, y, rad * 0.86, 0, TAU); c.stroke(); c.setLineDash([]);
  c.fillStyle = COL.steel; c.beginPath(); c.arc(x, y, rad * 0.52, 0, TAU); c.fill(); ink(c, 1.5);
  c.fillStyle = COL.steelSh; c.beginPath(); c.arc(x, y, rad * 0.52, 0.2, Math.PI - 0.2); c.fill();
  c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath();
  for (let i = 0; i < 3; i++) { const a = rot + i * TAU / 3; c.moveTo(x + Math.cos(a) * rad * 0.48, y + Math.sin(a) * rad * 0.48); c.lineTo(x - Math.cos(a) * rad * 0.48, y - Math.sin(a) * rad * 0.48); }
  c.stroke();
  c.fillStyle = curPaint().accent; c.beginPath(); c.arc(x, y, rad * 0.16, 0, TAU); c.fill(); ink(c, 1.2);
}

// Undercarriage in mech-local px (x forward, y down). hw/hh = hull half-size, ride = px from hull centre to ground.
function drawUndercarriage(c, ch, z, hw, hh, ride, rot, sus, t) {
  const P = curPaint();
  if (ch === 'buggy') {
    const rr2 = 0.66 * z, rf = 0.56 * z, yb = ride, xr = -hw * 0.72, xf = hw * 0.78;
    c.strokeStyle = COL.ink; c.lineWidth = 5; c.beginPath(); c.moveTo(xr, yb - rr2 - sus); c.lineTo(xr + rr2 * 0.9, hh * 0.6); c.moveTo(xf, yb - rf - sus); c.lineTo(xf - rf * 1.1, hh * 0.6); c.stroke();
    c.strokeStyle = COL.steel; c.lineWidth = 2.5; c.beginPath(); c.moveTo(xr, yb - rr2 - sus); c.lineTo(xr + rr2 * 0.9, hh * 0.6); c.moveTo(xf, yb - rf - sus); c.lineTo(xf - rf * 1.1, hh * 0.6); c.stroke();
    // half-track bogie behind the rear wheel
    drawWheel(c, xr + rr2 * 1.5, yb - rr2 * 0.55 - sus, rr2 * 0.55, rot * 1.2);
    drawWheel(c, xr, yb - rr2 - sus, rr2, rot);
    drawWheel(c, xf, yb - rf - sus, rf, rot * 1.18);
  } else if (ch === 'crawler') {
    const th = 0.9 * z, y0 = ride - th - sus, x0 = -hw * 1.02, w = hw * 2.04;
    rr(c, x0, y0, w, th, th / 2); c.fillStyle = '#3A3444'; c.fill(); ink(c, 2);
    c.strokeStyle = '#5A5266'; c.lineWidth = 3; c.setLineDash([5, 5]); c.lineDashOffset = -rot * 10; rr(c, x0 + 3, y0 + 3, w - 6, th - 6, th / 2 - 3); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 4; i++) drawWheel(c, x0 + th / 2 + i * (w - th) / 3, y0 + th / 2, th * 0.3, rot * 2);
  } else if (ch === 'skiff') {
    const y0 = hh * 0.9, hov = ride - 0.25 * z + Math.sin(t * 6) * 1.5 - sus;
    for (let i = -1; i <= 1; i += 2) {
      const x = i * hw * 0.62;
      celBox(c, x - hw * 0.26, y0, hw * 0.52, (hov - y0) * 0.6, 4, COL.steel);
      c.fillStyle = rgba(P.glow, 0.55); polyPath(c, [x - hw * 0.2, y0 + (hov - y0) * 0.6, x + hw * 0.2, y0 + (hov - y0) * 0.6, x + hw * 0.3, hov, x - hw * 0.3, hov]); c.fill();
    }
  } else { // strider: four IK legs (visual only)
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1, ph = rot * 0.9 + i * Math.PI / 2 + (i % 2) * Math.PI;
      const hipX = side * hw * 0.7, hipY = hh * 0.7;
      const footX = hipX + side * hw * 0.5 + Math.cos(ph) * 0.45 * z, footY = ride - Math.max(0, Math.sin(ph)) * 0.35 * z - sus * 0.3;
      const kx = (hipX + footX) / 2 + side * 0.5 * z, ky = (hipY + footY) / 2 - 0.55 * z;
      c.strokeStyle = COL.ink; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); c.moveTo(hipX, hipY); c.lineTo(kx, ky); c.lineTo(footX, footY); c.stroke();
      c.strokeStyle = i % 2 ? COL.steelSh : COL.steel; c.lineWidth = 3.5; c.beginPath(); c.moveTo(hipX, hipY); c.lineTo(kx, ky); c.lineTo(footX, footY); c.stroke();
      celCircle(c, kx, ky, 3.5, P.accent, { ink: 1.5 });
      c.fillStyle = COL.ink; c.fillRect(footX - 5, footY - 3, 10, 3);
    }
  }
}

// Hull plate behind the grid, in local px centred on the grid. w/h = grid size in px.
function drawHullPlate(c, ch, w, h, cell) {
  const P = curPaint(), x = -w / 2, y = -h / 2, n = cell * 0.9;
  c.lineJoin = 'round';
  // silhouette with a chassis-specific nose and tail
  c.beginPath();
  if (ch === 'skiff') { c.moveTo(x - n * 0.9, y + h * 0.5); c.lineTo(x + n * 0.3, y - 2); c.lineTo(x + w - n * 0.2, y - 2); c.lineTo(x + w + n * 1.6, y + h * 0.62); c.lineTo(x + w - n * 0.4, y + h + 2); c.lineTo(x + n * 0.2, y + h + 2); }
  else if (ch === 'crawler') { c.moveTo(x - 3, y + h * 0.2); c.lineTo(x + n * 0.5, y - 3); c.lineTo(x + w - n * 0.3, y - 3); c.lineTo(x + w + n * 0.7, y + h * 0.45); c.lineTo(x + w + n * 0.7, y + h + 3); c.lineTo(x - 3, y + h + 3); }
  else if (ch === 'strider') { c.moveTo(x - 3, y + n * 0.6); c.lineTo(x + n * 0.5, y - 3); c.lineTo(x + w - n * 0.5, y - 3); c.lineTo(x + w + n * 0.5, y + h * 0.3); c.lineTo(x + w + n * 0.5, y + h * 0.7); c.lineTo(x + w - n * 0.4, y + h + 3); c.lineTo(x + n * 0.4, y + h + 3); c.lineTo(x - 3, y + h - n * 0.5); }
  else { c.moveTo(x - 3, y + h * 0.3); c.lineTo(x + n * 0.6, y - 3); c.lineTo(x + w - n * 0.6, y - 3); c.lineTo(x + w + n * 1.1, y + h * 0.5); c.lineTo(x + w + n * 0.9, y + h + 3); c.lineTo(x + n * 0.2, y + h + 3); c.lineTo(x - 3, y + h * 0.8); }
  c.closePath();
  c.fillStyle = P.main; c.fill();
  c.save(); c.clip();
  c.fillStyle = P.sh; c.fillRect(x - n * 2, y + h * 0.66, w + n * 5, h);
  c.fillStyle = P.hi; c.fillRect(x - n * 2, y - 3, w + n * 5, Math.max(2, h * 0.09));
  c.fillStyle = P.accent; c.fillRect(x - n * 2, y + h * 0.56, w + n * 5, Math.max(2, h * 0.07));
  c.restore();
  ink(c, 2);
}
// Command Core canopy: 2x1 cells, cyan visor glass.
function drawCanopy(c, x, y, w, h) {
  const P = curPaint();
  celBox(c, x + 1, y + 1, w - 2, h - 2, h * 0.3, P.trim, { shadowFrac: 0.3 });
  rr(c, x + w * 0.14, y + h * 0.2, w * 0.72, h * 0.6, h * 0.25); c.fillStyle = P.glow; c.fill(); ink(c, 1.5);
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x + w * 0.22, y + h * 0.28, w * 0.3, Math.max(1.5, h * 0.12));
}

function mechDims(st) {
  const ch = CHASSIS[st.chassis] || CHASSIS.buggy;
  return { cols: st.cols || ch.cols, rows: st.rows || ch.rows };
}
function drawMech(c, r, sx, sy, z) {
  const m = r.mech, st = r.stats, d = mechDims(st), cell = CELL_M * z;
  const w = d.cols * cell, h = d.rows * cell;
  m.sus = damp(m.sus, 0, 9, 1 / 60);
  const sq = motionOK() ? m.sus : 0;
  c.save(); c.translate(sx, sy); c.rotate(-m.ang);
  const ride = st.rideH * z, lift = (h / 2 - ride * 0.42); // hull bottom sits 0.58 ride above the ground
  const ch = st.chassis, behind = ch === 'skiff' || ch === 'strider', susPx = sq * 0.12 * z;
  if (behind) drawUndercarriage(c, ch, z, w / 2, ride * 0.42, ride, m.wheelRot, susPx, state.t);
  c.save();
  c.translate(0, -lift + sq * 0.1 * z); c.scale(1 + sq * 0.05, 1 - sq * 0.09);
  if (r.over === 'WRECKED') c.globalAlpha = 0.85;
  if (r.body) c.drawImage(r.body.cv, -r.body.w / 2 * z, -r.body.h / 2 * z, r.body.w * z, r.body.h * z);
  else { drawHullPlate(c, ch, w, h, cell); drawCanopy(c, -cell, -cell / 2, cell * 2, cell); }
  if (typeof drawMechLive === 'function') drawMechLive(c, r, z, cell, w, h);
  if (m.hurtT > 0) { m.hurtT -= 1 / 60; c.globalAlpha = 0.5; c.fillStyle = COL.white; c.fillRect(-w / 2, -h / 2, w, h); c.globalAlpha = 1; }
  c.restore();
  if (!behind) drawUndercarriage(c, ch, z, w / 2, ride * 0.42, ride, m.wheelRot, susPx, state.t);
  c.restore(); c.globalAlpha = 1;
}
// Title-screen silhouette mech riding the front dune.
function drawTitleMech(c, t) {
  const st = computeStats(), z = 26;
  if (!state.ui.titleBody || state.ui.titleBodyPx !== view.px) { state.ui.titleBody = bakeBody(st); state.ui.titleBodyPx = view.px; }
  const fake = { mech: { ang: 0.16, wheelRot: t * 6, sus: 0, hurtT: 0 }, stats: st, over: null, body: state.ui.titleBody || null };
  const bob = state.save.settings.reduceMotion ? 0 : Math.sin(t * 9) * 1.2;
  drawMech(c, fake, 690, 415 + bob, z);
}

// Live overlays on the mech body: damage scorch, hit flashes, shield arc. (Turret barrels are added by 31-weapons.)
function drawMechLive(c, r, z, cell, w, h) {
  if (!r.parts) return;
  if (typeof drawTurretsLive === 'function') drawTurretsLive(c, r, z, cell, w, h);
  const x0 = -w / 2, y0 = -h / 2;
  for (const p of r.parts) {
    if (p.flash > 0) p.flash -= 1 / 60;
    if (p.hp >= p.max && p.flash <= 0) continue;
    const f = p.hp / p.max;
    for (const k of p.cells) {
      const x = x0 + k[0] * cell, y = y0 + k[1] * cell;
      if (p.hp <= 0) { c.fillStyle = 'rgba(30,26,36,0.72)'; c.fillRect(x + 1, y + 1, cell - 2, cell - 2); c.strokeStyle = COL.red; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 3, y + 3); c.lineTo(x + cell - 3, y + cell - 3); c.moveTo(x + cell - 3, y + 3); c.lineTo(x + 3, y + cell - 3); c.stroke(); }
      else if (f < 0.5) { c.fillStyle = 'rgba(30,26,36,0.4)'; c.fillRect(x + 1, y + 1, cell - 2, cell - 2); }
      if (p.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, p.flash * 4) + ')'; c.fillRect(x, y, cell, cell); }
    }
  }
  if (r.stats.shieldMax > 0 && r.shield > 0) {
    const a = 0.25 + 0.5 * (r.shield / r.stats.shieldMax) + (r.shieldFlash > 0 ? 0.3 : 0); if (r.shieldFlash > 0) r.shieldFlash -= 1 / 60;
    c.strokeStyle = rgba(COL.cyan, Math.min(1, a)); c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, w * 0.68, h * 0.78, 0, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
  }
}
