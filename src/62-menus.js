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
    drawDuskSky(c);
    drawStripedSun(c, 690, 250, 120);
    // distant mesas
    c.fillStyle = '#8A5A7A'; polyPath(c, [0, 330, 60, 300, 150, 300, 190, 322, 300, 322, 330, 286, 430, 286, 470, 326, 620, 326, 660, 304, 760, 304, 800, 330, 960, 318, 960, 400, 0, 400]); c.fill();
    titleDune(c, 362, 16, 130, 0.4 + t * 0.02, '#D98E57', '#B9683F');
    titleDune(c, 410, 22, 170, 2.1, COL.duneShadow, COL.duneDeep);
    titleDune(c, 462, 26, 210, 4.0, COL.sand, COL.duneShadow);
    if (typeof drawTitleMech === 'function') drawTitleMech(c, t);
    // logo
    const bob = state.save.settings.reduceMotion ? 0 : Math.sin(t * 1.4) * 2;
    txt(c, 'EXODUS:', 60, 66 + bob, 560, 110, { size: 104, italic: true, weight: 900, color: COL.white, stroke: COL.ink, strokeW: 10 });
    txt(c, 'HORIZON', 96, 158 + bob, 560, 84, { size: 80, italic: true, weight: 900, color: COL.cyan, stroke: COL.ink, strokeW: 10 });
    c.fillStyle = COL.amber; c.fillRect(100, 244 + bob, 380, 5); c.fillStyle = COL.ink; c.fillRect(100, 249 + bob, 380, 2);
    txt(c, 'A MECH-CRAWLER BURST-GLIDE ODYSSEY', 100, 256 + bob, 420, 20, { size: 14, weight: 800, color: COL.ink });
    if (!state.ui.overlay) {
      const blink = (Math.sin(t * 4) > -0.3) || state.save.settings.reduceMotion;
      if (uiButton(c, blink ? '▶  PRESS SPACE TO DEPLOY' : '▶', 100, 300, 300, 46, { size: 18, fill: '#C9552F' })) titleStart();
      if (typeof titleExtraButtons === 'function') titleExtraButtons(c);
    }
    drawVersionStamp(c);
  },
};
function titleStart() {
  if (MODES.hangar) setMode('hangar'); else if (MODES.launch) setMode('launch');
}
