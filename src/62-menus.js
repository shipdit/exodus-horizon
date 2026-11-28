// 62-menus: title screen (more menus join in later phases).
function drawDuskSky(c, top, mid, bot) {
  const g = c.createLinearGradient(0, 0, 0, CFG.H);
  g.addColorStop(0, top || COL.sky2); g.addColorStop(0.55, mid || COL.sky1); g.addColorStop(1, bot || COL.sky0);
  c.fillStyle = g; c.fillRect(0, 0, CFG.W, CFG.H);
}
function drawStripedSun(c, x, y, r) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#FFE9A8'); g.addColorStop(1, COL.magenta);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = COL.sky1;
  for (let i = 0; i < 6; i++) { const yy = y + r * (0.12 + i * 0.155); c.fillRect(x - r, yy, r * 2, 2 + i * 1.6); }
  c.restore();
}
function titleDune(c, baseY, amp, wl, ph, fill, shadow) {
  c.beginPath(); c.moveTo(0, CFG.H);
  for (let x = 0; x <= CFG.W; x += 8) c.lineTo(x, baseY + Math.sin(x / wl + ph) * amp + Math.sin(x / (wl * 0.37) + ph * 2.3) * amp * 0.3);
  c.lineTo(CFG.W, CFG.H); c.closePath(); c.fillStyle = fill; c.fill();
  if (shadow) { c.save(); c.clip(); c.fillStyle = shadow; c.beginPath(); c.moveTo(0, CFG.H);
    for (let x = 0; x <= CFG.W; x += 8) c.lineTo(x, baseY + 16 + Math.sin(x / wl + ph + 0.5) * amp * 1.1 + Math.sin(x / (wl * 0.37) + ph * 2.3) * amp * 0.3);
    c.lineTo(CFG.W, CFG.H); c.fill(); c.restore(); }
}

MODES.title = {
  enter: function () { state.ui.titleT = 0; },
  update: function (dt) {
    if (state.ui.overlay) return;
    if (hit('Space') || hit('Enter')) { sfx('clunk'); titleStart(); }
  },
  draw: function (c) {
    const t = state.t;
    art(c, function (cc) { // the Act I backdrop, parked, with a strip of desert for the rig to stand on
      const B0 = bgEnsure(0), sc = Math.floor(t * 6);
      cc.drawImage(B0.sky, 0, 0);
      for (let i = 0; i < 3; i++) { const L = B0.layers[i], y = 236 + L.y + Math.round(L.h * 0.35); let off = -(Math.floor(sc * L.f * 20 + i * 130) % BG.TILE); for (let x = off; x < PIX.W; x += BG.TILE) cc.drawImage(L.cv, x, y - L.h); pr(cc, 0, y, PIX.W, PIX.H - y, L.base); }
      pr(cc, 0, 304, PIX.W, 56, K.s3); pr(cc, 0, 304, PIX.W, 1, K.soot); pr(cc, 0, 305, PIX.W, 2, K.s5); pr(cc, 0, 316, PIX.W, 22, K.s1); pchecker(cc, 0, 314, PIX.W, 2, K.s1); pr(cc, 0, 338, PIX.W, 22, K.s0); pchecker(cc, 0, 336, PIX.W, 2, K.s0);
      for (let i = 0; i < 60; i++) pr(cc, (Math.floor(hash2(i, 3) * 700) - sc * 3 % 700 + 1400) % 700 - 30, 307 + (i % 4) * 2, 2 + (i % 3), 1, K.s1);
    });
    if (typeof drawTitleMech === 'function') drawTitleMech(c, t);
    // logo
    const bob = state.save.settings.reduceMotion ? 0 : Math.sin(t * 1.4) * 2;
    txt(c, 'EXODUS:', 60, 66 + bob, 560, 110, { size: 104, italic: true, weight: 900, color: COL.white, stroke: COL.ink, strokeW: 10 });
    txt(c, 'HORIZON', 96, 158 + bob, 560, 84, { size: 80, italic: true, weight: 900, color: COL.cyan, stroke: COL.ink, strokeW: 10 });
    c.fillStyle = COL.amber; c.fillRect(100, 244 + bob, 380, 5); c.fillStyle = COL.ink; c.fillRect(100, 249 + bob, 380, 2);
    txt(c, 'A MECH-CRAWLER BURST-GLIDE ODYSSEY', 100, 256 + bob, 420, 20, { size: 14, weight: 800, color: COL.ink });
    if (!state.ui.overlay) {
      const blink = (Math.sin(t * 4) > -0.3) || state.save.settings.reduceMotion;
      if (uiButton(c, blink ? '▶  PRESS SPACE TO DEPLOY' : '▶', 100, 300, 300, 46, { size: 18, fill: '#9C4E28' })) titleStart();
      if (typeof titleExtraButtons === 'function') titleExtraButtons(c);
    }
    drawVersionStamp(c);
  },
};
function titleStart() {
  if (!state.save.settings.seenHow && !DEV && typeof openHow === 'function') { openHow(function () { setMode('hangar'); }); return; } // first deploy: show the card once
  if (MODES.hangar) setMode('hangar'); else if (MODES.launch) setMode('launch');
}

// ---- run summary (Phase 1 basics; the reward breakdown joins in Phase 4) ----
function sumRow(c, y, label, val, col) {
  txt(c, label, 300, y, 200, 22, { size: 14, color: '#DED3BF' });
  txt(c, val, 500, y, 160, 22, { size: 15, font: 'mono', align: 'right', color: col || COL.white });
}
function summaryGo(kind) {
  const s = state.save;
  if (kind === 'relaunch') setMode('launch', { startX: 0 });
  else if (kind === 'restart') setMode('launch', { startX: s.dropPoint || 0 });
  else setMode(MODES.hangar ? 'hangar' : 'title');
}
MODES.summary = {
  enter: function () { state.ui.hideHud = true; state.ui.sumT = 0; if (typeof summaryEnter === 'function') summaryEnter(); },
  exit: function () { state.ui.hideHud = false; },
  update: function (dt) {
    state.ui.sumT += dt; juiceUpdate(dt); fxUpdate(dt);
    if (typeof summaryUpdate === 'function' && summaryUpdate(dt)) return;
    if (hit('Space')) summaryGo('relaunch'); else if (hit('KeyR')) summaryGo('restart'); else if (hit('KeyH')) summaryGo('hangar');
  },
  draw: function (c) {
    const r = state.run; if (!r) return;
    renderRun(c, r, 1);
    c.fillStyle = 'rgba(30,26,36,0.62)'; c.fillRect(0, 0, CFG.W, CFG.H);
    if (typeof summaryDraw === 'function') { summaryDraw(c, r); return; }
    uiPanel(c, 270, 60, 420, 400);
    txt(c, r.over || 'RUN OVER', 280, 70, 400, 44, { size: 34, italic: true, weight: 900, align: 'center', color: r.over === 'WRECKED' ? COL.red : COL.amber });
    txt(c, Math.floor(r.stat.dist) + ' m', 280, 112, 400, 50, { size: 44, font: 'mono', weight: 800, align: 'center' });
    // distance bar against the best-run ghost
    const best = Math.max(r.prevBest || 0, r.stat.maxX, 1), bx = 300, bw = 360, by = 170;
    celBox(c, bx, by, bw, 12, 6, '#14110F', { hiFrac: 0, shadowFrac: 0 });
    celBox(c, bx, by, Math.max(10, bw * clamp(r.stat.maxX / best, 0, 1) * clamp(state.ui.sumT * 1.5, 0, 1)), 12, 6, COL.cyan);
    if (r.prevBest > 0) { const gx = bx + bw * clamp(r.prevBest / best, 0, 1); c.fillStyle = COL.amber; c.fillRect(gx - 1.5, by - 5, 3, 22); txt(c, 'BEST', gx - 30, by + 16, 60, 14, { size: 10, align: 'center', color: COL.amber }); }
    if (r.newBest) txt(c, 'NEW BEST!', 280, 196, 400, 22, { size: 16, weight: 900, italic: true, align: 'center', color: COL.cyan });
    sumRow(c, 226, 'Airtime', r.stat.airtime.toFixed(1) + ' s');
    sumRow(c, 250, 'Smooth landings', r.stat.perfects + '  (best ×' + r.stat.bestChain + ')', COL.cyan);
    sumRow(c, 274, 'Longest glide', r.stat.bestGlide.toFixed(0) + ' m');
    sumRow(c, 298, 'Meteor Slams', String(r.stat.slams));
    sumRow(c, 322, 'Rough landings', String(r.stat.roughs), r.stat.roughs ? COL.red : COL.white);
    txt(c, summaryTip(r), 290, 350, 380, 38, { size: 12, align: 'center', color: COL.amber, wrap: true });
    if (uiButton(c, 'SPACE  RELAUNCH', 290, 400, 150, 40, { size: 14, fill: '#9C4E28' })) summaryGo('relaunch');
    if (uiButton(c, 'R  DROP POINT', 448, 400, 116, 40, { size: 13 })) summaryGo('restart');
    if (uiButton(c, 'H  HANGAR', 572, 400, 98, 40, { size: 13 })) summaryGo('hangar');
  },
};
function summaryTip(r) {
  const s = r.stat;
  if (s.perfects === 0) return 'TIP: hold S in the air to dive, and touch down along a downslope to keep your speed.';
  if (s.roughs > 2) return 'TIP: ROUGH landings come from hitting uphill faces. Dive early or jet over them.';
  if (s.overheats > 0) return 'TIP: coasting (release W) vents 12 heat per second. Eco mix cools too.';
  if (r.over === 'STALLED' && s.airtime < 6) return 'TIP: airtime burns no fuel. Jump-jets (SPACE) off a crest stretch every tank.';
  if (s.bestChain >= 3) return 'TIP: every smooth landing in a row builds FLOW: more Telemetry, and it charges Steam Blowoff.';
  return 'TIP: Nitro (3) on climbs, Eco (1) on descents. Tap W to toggle Auto-Cruise.';
}

// ---- pause overlay ----
function drawPause(c) {
  c.fillStyle = 'rgba(30,26,36,0.7)'; c.fillRect(0, 0, CFG.W, CFG.H);
  if (state.ui.overlay) return;
  uiPanel(c, 340, 130, 280, 280);
  txt(c, 'PAUSED', 350, 140, 260, 44, { size: 30, italic: true, weight: 900, align: 'center', color: COL.amber });
  if (uiButton(c, 'RESUME  (Esc)', 370, 196, 220, 38, { fill: '#9C4E28' })) setPaused(false);
  if (uiButton(c, 'SETTINGS', 370, 242, 220, 38, { disabled: typeof openSettings !== 'function' })) openSettings();
  if (uiButton(c, 'END RUN', 370, 288, 220, 38)) { state.paused = false; endRun(state.run, 'STALLED'); setMode('summary'); }
  if (uiButton(c, 'QUIT TO TITLE', 370, 334, 220, 38)) { state.paused = false; endRun(state.run, 'STALLED'); setMode('title'); }
}
