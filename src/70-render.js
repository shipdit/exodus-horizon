// 70-render: baked sky + 4 parallax layers per act, terrain, launch deck, world, mech, fx, screen effects.
const ACT_PAL = [ // smog-choked, war-torn desert; every tone sits in the pixel palette
  { name: 'SUN-SCORCHED DUNES', sky: ['#453352', '#C06A5A', '#F0B470'], sun: '#F7D8A0', far: '#94566A', farSh: '#6B4560', ruin: '#6B4560', ruinSh: '#453352', mid: '#A8834E', midSh: '#8A6A42', sand: '#C49B5C', hi: '#EBD39A', sh: '#8A6A42', deep: '#6B5236', mark: '#6B5236' },
  { name: 'GLASS & ASH FLATS', sky: ['#241D1A', '#5E5852', '#DE8C5A'], sun: '#F0B470', far: '#4A4440', farSh: '#3B302A', ruin: '#3B302A', ruinSh: '#241D1A', mid: '#7A726A', midSh: '#5E5852', sand: '#9A9186', hi: '#DED3BF', sh: '#5E5852', deep: '#3B302A', mark: '#458079' },
  { name: 'SALT CRUST & RIFT CANYONS', sky: ['#3A5070', '#8FB0C8', '#DED3BF'], sun: '#FFF6E4', far: '#5A7A9C', farSh: '#3A5070', ruin: '#5E5852', ruinSh: '#4A4440', mid: '#BDB3A4', midSh: '#9A9186', sand: '#DED3BF', hi: '#FFF6E4', sh: '#9A9186', deep: '#7A726A', mark: '#7A726A' },
  { name: 'SCRAP-STORM BADLANDS', sky: ['#241D1A', '#7A3B22', '#D08040'], sun: '#DE8C5A', far: '#5A2E1E', farSh: '#3B302A', ruin: '#3B302A', ruinSh: '#241D1A', mid: '#7A3B22', midSh: '#5A2E1E', sand: '#B8652E', hi: '#D08040', sh: '#7A3B22', deep: '#5A2E1E', mark: '#3B302A' },
  { name: 'THE ENDLESS RIFT', sky: ['#14110F', '#2B2238', '#6B4560'], sun: '#C06A5A', far: '#2B2238', farSh: '#241D1A', ruin: '#241D1A', ruinSh: '#14110F', mid: '#453352', midSh: '#2B2238', sand: '#6B4560', hi: '#94566A', sh: '#453352', deep: '#2B2238', mark: '#241D1A' },
];
const BG = { scale: 0, acts: [], TILE: 1200, HORIZON: 300 };

function bgScale() { return clamp(Math.round(view.px * 4) / 4, 1, 2); }
function bgEnsure(act) {
  const s = bgScale();
  if (BG.scale !== s) { BG.scale = s; BG.acts = []; }
  if (!BG.acts[act]) BG.acts[act] = bakeAct(act, s);
  return BG.acts[act];
}
function bakeAct(act, s) {
  const p = ACT_PAL[act], R = mulberry32(1000 + act * 77), T = BG.TILE;
  const out = { sky: null, layers: [] };
  // sky + sun
  let cv = makeCanvas(CFG.W * s, CFG.H * s), c = cv.getContext('2d'); c.scale(s, s);
  const g = c.createLinearGradient(0, 0, 0, CFG.H * 0.8); g.addColorStop(0, p.sky[0]); g.addColorStop(0.6, p.sky[1]); g.addColorStop(1, p.sky[2]);
  c.fillStyle = g; c.fillRect(0, 0, CFG.W, CFG.H);
  if (act === 4) { for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.6) + ')'; c.fillRect(R() * CFG.W, R() * 260, 1.5, 1.5); } }
  c.fillStyle = p.sun; c.beginPath(); c.arc(700, act === 2 ? 110 : 215, act === 2 ? 34 : 62, 0, TAU); c.fill();
  c.fillStyle = rgba(p.sun, 0.25); c.beginPath(); c.arc(700, act === 2 ? 110 : 215, act === 2 ? 50 : 84, 0, TAU); c.fill();
  // war smoke: thin soot plumes drifting off the horizon, stepped like pixel smoke, under a smog band
  for (let i = 0; i < 3; i++) {
    let x = 120 + R() * 720, y = 318, w = 5 + R() * 4;
    c.fillStyle = rgba('#241D1A', 0.3);
    for (let k = 0; k < 9; k++) { c.fillRect(x, y - 22, w, 24); x += 5 + R() * 9; y -= 22; w += 2 + R() * 3; }
  }
  c.fillStyle = rgba('#241D1A', 0.14); c.fillRect(0, 262, CFG.W, 30);
  // flat cel clouds
  c.fillStyle = rgba(p.sky[2], 0.5);
  for (let i = 0; i < 5; i++) { const x = R() * CFG.W, y = 60 + R() * 150, w = 90 + R() * 160; rr(c, x, y, w, 9, 4.5); c.fill(); rr(c, x + w * 0.2, y - 7, w * 0.5, 9, 4.5); c.fill(); }
  out.sky = cv;

  function strip(h) { const k = makeCanvas(T * s, h * s); const x = k.getContext('2d'); x.scale(s, s); return [k, x]; }
  function wrapDraw(x, w, fn) { fn(x); if (x + w > T) fn(x - T); if (x < 0) fn(x + T); }

  // L0: far mesas (band 110 px tall, base at its bottom)
  let H0 = 110; [cv, c] = strip(H0);
  for (let i = 0; i < 7; i++) {
    const x = i * (T / 7) + R() * 60, w = 90 + R() * 150, h = 30 + R() * 62;
    wrapDraw(x, w, function (X) {
      c.fillStyle = p.far; polyPath(c, [X, H0, X + 12, H0 - h * 0.55, X + 22, H0 - h * 0.6, X + 30, H0 - h, X + w - 26, H0 - h, X + w - 16, H0 - h * 0.5, X + w, H0]); c.fill();
      c.fillStyle = p.farSh; polyPath(c, [X + w * 0.62, H0 - h, X + w - 26, H0 - h, X + w - 16, H0 - h * 0.5, X + w, H0, X + w * 0.7, H0]); c.fill();
    });
  }
  out.layers.push({ cv: cv, h: H0, f: 0.035, base: p.far, y: -4 });

  // L1: ruins + fallen giant mechs (band 150)
  let H1 = 150; [cv, c] = strip(H1);
  c.lineJoin = 'round';
  c.fillStyle = p.ruin; c.beginPath(); c.moveTo(0, H1);
  for (let x = 0; x <= T; x += 20) c.lineTo(x, H1 - 16 - Math.sin(x / T * TAU * 2) * 7 - Math.sin(x / T * TAU * 5 + 1) * 4);
  c.lineTo(T, H1); c.closePath(); c.fill();
  for (let i = 0; i < 6; i++) { // broken pylons
    const x = 40 + i * (T / 6) + R() * 80, h = 40 + R() * 70, w = 10 + R() * 12, lean = (R() - 0.5) * 16;
    wrapDraw(x, w + 20, function (X) {
      c.fillStyle = p.ruin; polyPath(c, [X, H1 - 14, X + lean, H1 - 14 - h, X + lean + w * 0.5, H1 - 22 - h, X + lean + w, H1 - 10 - h, X + w, H1 - 14]); c.fill();
      c.fillStyle = p.ruinSh; polyPath(c, [X + w * 0.6, H1 - 14, X + lean + w * 0.6, H1 - 14 - h, X + lean + w, H1 - 10 - h, X + w, H1 - 14]); c.fill();
      c.fillStyle = p.ruinSh; c.fillRect(X + lean - 6, H1 - 14 - h * 0.6, w + 12, 4);
    });
  }
  // two fallen giants: a half-buried torso with a domed head, and a toppled arm
  (function giant(X) {
    c.fillStyle = p.ruin; c.beginPath(); c.moveTo(X, H1 - 12); c.lineTo(X + 20, H1 - 70); c.lineTo(X + 70, H1 - 92); c.lineTo(X + 150, H1 - 84); c.lineTo(X + 200, H1 - 50); c.lineTo(X + 220, H1 - 12); c.closePath(); c.fill();
    c.fillStyle = p.ruinSh; polyPath(c, [X + 120, H1 - 88, X + 150, H1 - 84, X + 200, H1 - 50, X + 220, H1 - 12, X + 150, H1 - 12]); c.fill();
    c.fillStyle = p.ruin; c.beginPath(); c.arc(X + 96, H1 - 96, 26, Math.PI, 0); c.fill();
    c.fillStyle = p.ruinSh; c.fillRect(X + 80, H1 - 104, 34, 6);
    c.fillStyle = rgba(COL.cyan, 0.5); c.fillRect(X + 84, H1 - 103, 10, 3);
    c.strokeStyle = p.ruinSh; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 40, H1 - 60); c.lineTo(X + 110, H1 - 66); c.moveTo(X + 60, H1 - 40); c.lineTo(X + 170, H1 - 44); c.stroke();
  })(250);
  (function arm(X) {
    c.fillStyle = p.ruin; polyPath(c, [X, H1 - 14, X + 14, H1 - 44, X + 120, H1 - 58, X + 150, H1 - 40, X + 150, H1 - 14]); c.fill();
    c.fillStyle = p.ruinSh; polyPath(c, [X + 96, H1 - 55, X + 120, H1 - 58, X + 150, H1 - 40, X + 150, H1 - 14, X + 110, H1 - 14]); c.fill();
    c.fillStyle = p.ruin; for (let f = 0; f < 3; f++) c.fillRect(X + 150 + f * 2, H1 - 46 + f * 10, 26 - f * 4, 7);
    c.fillStyle = p.ruinSh; c.beginPath(); c.arc(X + 60, H1 - 48, 10, 0, TAU); c.fill();
  })(820);
  out.layers.push({ cv: cv, h: H1, f: 0.09, base: p.ruin, y: 14 });

  // L2: mid dunes (band 120)
  let H2 = 120; [cv, c] = strip(H2);
  function dune(off, amp, col, k1, k2, ph) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H2);
    for (let x = 0; x <= T; x += 10) c.lineTo(x, off - Math.sin(x / T * TAU * k1 + ph) * amp - Math.sin(x / T * TAU * k2 + ph * 2) * amp * 0.4);
    c.lineTo(T, H2); c.closePath(); c.fill();
  }
  dune(60, 22, p.mid, 3, 7, 0.5); dune(74, 22, p.midSh, 3, 7, 0.9); dune(92, 14, p.mid, 4, 9, 2.2);
  out.layers.push({ cv: cv, h: H2, f: 0.22, base: p.mid, y: 58 });

  // L3: foreground rocks + grass (band 70, drawn over everything at the bottom)
  let H3 = 70; [cv, c] = strip(H3);
  const fgc = shade(p.deep, -0.45);
  for (let i = 0; i < 9; i++) {
    const x = R() * T, w = 30 + R() * 70, h = 14 + R() * 30;
    wrapDraw(x, w, function (X) {
      c.fillStyle = fgc;
      if (i % 3 === 0) { for (let b = 0; b < 6; b++) { c.beginPath(); c.moveTo(X + b * 5, H3); c.quadraticCurveTo(X + b * 5 + (b - 3) * 3, H3 - h * 0.9, X + b * 5 + (b - 3) * 6, H3 - h - R() * 10); c.lineTo(X + b * 5 + 4, H3); c.fill(); } }
      else { polyPath(c, [X, H3, X + w * 0.15, H3 - h * 0.7, X + w * 0.45, H3 - h, X + w * 0.8, H3 - h * 0.6, X + w, H3]); c.fill(); }
    });
  }
  out.layers.push({ cv: cv, h: H3, f: 1.5, base: null, y: 0 });
  return out;
}

function drawLayer(c, L, act, yBase, alpha) {
  const T = BG.TILE;
  let off = -((cam.x * CFG.PPM * L.f) % T); if (off > 0) off -= T;
  if (alpha < 1) c.globalAlpha = alpha;
  for (let x = off; x < CFG.W; x += T) c.drawImage(L.cv, x, yBase - L.h, T, L.h);
  if (L.base) { c.fillStyle = L.base; c.fillRect(0, yBase - 0.5, CFG.W, CFG.H - yBase + 1); }
  if (alpha < 1) c.globalAlpha = 1;
}
// Which act palette(s) to draw at camera x, and the blend toward the next.
const _ab = { a: 0, b: 0, t: 0 };
function actBlendAt(x) {
  let a = actAt(x), b = a, t = 0;
  for (let i = 1; i < ACT_BOUNDS.length; i++) { const d = x - ACT_BOUNDS[i]; if (d > -150 && d < 150) { a = i - 1; b = i; t = smooth((d + 150) / 300); break; } }
  _ab.a = a; _ab.b = b; _ab.t = t; return _ab;
}
const curPal = {};
function setCurPal(x) {
  const ab = actBlendAt(x), A = ACT_PAL[ab.a];
  if (ab.t <= 0) { for (const k in A) curPal[k] = A[k]; return; }
  const B = ACT_PAL[ab.b];
  curPal.sand = mixHex(A.sand, B.sand, ab.t); curPal.hi = mixHex(A.hi, B.hi, ab.t); curPal.sh = mixHex(A.sh, B.sh, ab.t); curPal.deep = mixHex(A.deep, B.deep, ab.t); curPal.mark = mixHex(A.mark, B.mark, ab.t);
}

function drawBackdrop(c, low) {
  const ab = actBlendAt(cam.x), A = bgEnsure(ab.a);
  c.drawImage(A.sky, 0, 0, CFG.W, CFG.H);
  let B = null;
  if (ab.t > 0) { B = bgEnsure(ab.b); c.globalAlpha = ab.t; c.drawImage(B.sky, 0, 0, CFG.W, CFG.H); c.globalAlpha = 1; }
  for (let i = 0; i < 3; i++) {
    if (low && i === 1) continue;
    const L = A.layers[i];
    const y = BG.HORIZON + L.y + clamp(cam.y * CFG.PPM * L.f * 0.6, -40, 500) + L.h * 0.35;
    drawLayer(c, L, ab.a, y, 1);
    if (B) drawLayer(c, B.layers[i], ab.b, y, ab.t);
  }
}
function drawForeground(c) {
  const ab = actBlendAt(cam.x), A = bgEnsure(ab.a);
  drawLayer(c, A.layers[3], ab.a, CFG.H + 6, 1);
}

// ---- terrain ----
const _ty = new Float32Array(260);
function drawTerrain(c) {
  const z = camZ(), step = 6, n = Math.min(259, Math.ceil((CFG.W + 24) / step) + 1);
  const x0 = -12, ay = CFG.H * CFG.CAM.anchorY, ax = CFG.W * CFG.CAM.anchorX;
  for (let i = 0; i < n; i++) { const wx = cam.x + (x0 + i * step - ax) / z; const gy = groundY(wx); _ty[i] = gy == null ? NaN : ay - (gy - cam.y - cam.oy) * z; }
  function band(off, col) {
    c.fillStyle = col; let open = false;
    for (let i = 0; i < n; i++) {
      const y = _ty[i];
      if (y !== y) { if (open) { c.lineTo(x0 + (i - 1) * step, CFG.H + 4); c.closePath(); c.fill(); open = false; } continue; }
      if (!open) { c.beginPath(); c.moveTo(x0 + i * step, CFG.H + 4); open = true; }
      c.lineTo(x0 + i * step, y + off);
    }
    if (open) { c.lineTo(x0 + (n - 1) * step, CFG.H + 4); c.closePath(); c.fill(); }
  }
  band(0, curPal.sand); band(13 * cam.zoom + 5, curPal.sh); band(46 * cam.zoom + 14, curPal.deep);
  // sunlit highlight on rising faces + ink crest line
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = curPal.hi; c.lineWidth = 3; c.beginPath();
  for (let i = 1; i < n; i++) { const a = _ty[i - 1], b = _ty[i]; if (a === a && b === b && a - b > 0.6) { c.moveTo(x0 + (i - 1) * step, a + 4); c.lineTo(x0 + i * step, b + 4); } }
  c.stroke();
  c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); let pen = false;
  for (let i = 0; i < n; i++) { const y = _ty[i]; if (y !== y) { pen = false; continue; } if (!pen) { c.moveTo(x0 + i * step, y); pen = true; } else c.lineTo(x0 + i * step, y); }
  c.stroke();
  // surface marks for speed readability: dashes, pebbles, tufts (deterministic by world x)
  const wl = WX(-20), wr = WX(CFG.W + 20), sp = 2.4;
  for (let k = Math.floor(wl / sp); k <= wr / sp; k++) {
    const h = hash2(k, 77); if (h > 0.62) continue;
    const wx = k * sp + h * 1.6; if (wx < RAMP_END + 2) continue;
    const gy = groundY(wx); if (gy == null) continue;
    const sx = SX(wx), sy = SY(gy), h2 = hash2(k, 5);
    if (h < 0.42) { c.fillStyle = curPal.mark; c.fillRect(sx, sy + (5 + h2 * 9) * cam.zoom, (5 + h2 * 9) * cam.zoom, 2); }
    else if (h < 0.54) { c.fillStyle = curPal.deep; c.beginPath(); c.ellipse(sx, sy - 1, (2.5 + h2 * 3) * cam.zoom, (1.8 + h2 * 2) * cam.zoom, 0, 0, TAU); c.fill(); c.lineWidth = 1.5; c.strokeStyle = COL.ink; c.stroke(); }
    else { c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath(); for (let b = -1; b <= 1; b++) { c.moveTo(sx + b * 2, sy); c.lineTo(sx + b * 5 * cam.zoom, sy - (6 + h2 * 5) * cam.zoom); } c.stroke(); }
  }
}

// Launch deck: hangar mouth, steel deck plate, kicker ramp with hazard stripes.
function drawLaunchDeck(c) {
  if (WX(-20) > RAMP_END + 4) return;
  const z = camZ(), L = CFG.LAUNCH;
  const xL = SX(-60), xD = SX(DECK), xR = SX(RAMP_END), y0 = SY(0), yTop = SY(L.rampH), yBot = SY(terrain.base - 6);
  // ramp body (wedge) + cliff face
  c.fillStyle = COL.steelSh; c.beginPath(); c.moveTo(xD, y0);
  for (let i = 0; i <= 10; i++) { const u = i / 10; c.lineTo(lerp(xD, xR, u), SY(L.rampH * u * u)); }
  c.lineTo(xR, yBot); c.lineTo(xD, yBot); c.closePath(); c.fill(); ink(c, 2);
  c.fillStyle = '#4A5568'; c.fillRect(xR - 10 * cam.zoom, yTop, 10 * cam.zoom, yBot - yTop);
  // girders
  c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath();
  for (let i = 1; i < 5; i++) { const u = i / 5, gx = lerp(xD, xR, u); c.moveTo(gx, SY(L.rampH * u * u)); c.lineTo(gx, yBot); }
  c.stroke();
  // deck slab
  c.fillStyle = '#4A4440'; c.fillRect(xL, y0, xD - xL, yBot - y0);
  c.fillStyle = COL.steel; c.fillRect(xL, y0, xD - xL, 9 * cam.zoom);
  c.fillStyle = COL.steelHi; c.fillRect(xL, y0, xD - xL, 2.5 * cam.zoom);
  // hazard stripes along the ramp surface
  c.lineWidth = 6 * cam.zoom;
  for (let i = 0; i < 16; i++) { const u0 = i / 16, u1 = (i + 1) / 16; c.strokeStyle = i % 2 ? COL.ink : COL.amber; c.beginPath(); c.moveTo(lerp(xD, xR, u0), SY(L.rampH * u0 * u0) + 3 * cam.zoom); c.lineTo(lerp(xD, xR, u1), SY(L.rampH * u1 * u1) + 3 * cam.zoom); c.stroke(); }
  c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(xL, y0); c.lineTo(xD, y0);
  for (let i = 0; i <= 10; i++) { const u = i / 10; c.lineTo(lerp(xD, xR, u), SY(L.rampH * u * u)); }
  c.lineTo(xR, yBot); c.stroke();
  // hangar mouth behind the start
  const hx = SX(-14), hw = 15 * z, hh = 8.5 * z;
  celBox(c, hx - hw * 0.2, y0 - hh, hw * 1.2, hh, 4, '#5E5852', { shadowFrac: 0.2, hiFrac: 0.03 });
  c.fillStyle = COL.ink; c.fillRect(hx + hw * 0.1, y0 - hh * 0.72, hw * 0.8, hh * 0.72);
  c.fillStyle = COL.amber; for (let i = 0; i < 6; i++) c.fillRect(hx + hw * 0.1 + i * hw * 0.8 / 6, y0 - hh * 0.72 - 5 * cam.zoom, hw * 0.8 / 12, 5 * cam.zoom);
  txt(c, 'BAY 85', hx - hw * 0.1, y0 - hh + 4 * cam.zoom, hw, 16 * cam.zoom, { size: Math.max(9, Math.round(13 * cam.zoom)), align: 'center', color: COL.sandHi, weight: 900 });
}

function drawSpeedLines(c) {
  const a = juice.speedLines; if (a <= 0.02 || !motionOK()) return;
  c.strokeStyle = 'rgba(255,255,255,' + (0.5 * a) + ')'; c.lineWidth = 2; c.beginPath();
  const t = state.t * 900;
  for (let i = 0; i < 14; i++) { const y = hash2(i, 3) * CFG.H, x = CFG.W - ((t * (0.6 + hash2(i, 9)) + hash2(i, 4) * 1400) % (CFG.W + 300)); c.moveTo(x, y); c.lineTo(x + 60 + 120 * a, y); }
  c.stroke();
}

function renderRun(c, r, alpha) {
  if (!r) return;
  const low = state.save.settings.lowGfx;
  setCurPal(cam.x);
  c.save();
  const sh = cam.shake;
  if (sh.x || sh.y || sh.rot) { c.translate(CFG.W / 2 + sh.x, CFG.H / 2 + sh.y); c.rotate(sh.rot); c.translate(-CFG.W / 2, -CFG.H / 2); }
  drawBackdrop(c, low);
  if (typeof worldDrawBack === 'function') worldDrawBack(c, r);
  drawTerrain(c);
  drawLaunchDeck(c);
  if (typeof worldDraw === 'function') worldDraw(c, r);
  drawMech(c, r, SX(cam.mx), SY(cam.my), camZ());
  fxDraw(c, SX, SY, camZ());
  if (typeof worldDrawFront === 'function') worldDrawFront(c, r);
  if (!low) drawForeground(c);
  drawSpeedLines(c);
  c.restore();
  drawScreenFx(c);
  if (c === PIX.c) pixFlush(); // the world is its own pixel layer; HUD goes on top
  drawStamps(c, SX, SY);
  if (typeof drawHud === 'function') drawHud(c, r);
}
