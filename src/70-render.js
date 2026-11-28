// 70-render: the run scene as native pixel art. Banded skies with hand-dither, three parallax layers of stepped
// silhouettes, a column-drawn terrain with strata and decals, the launch deck, and the compositing order.
function AXw(wx) { return Math.round(SX(wx) * PIX.s); }
function AYw(wy) { return Math.round(SY(wy) * PIX.s); }
function AZ() { return camZ() * PIX.s; } // art px per metre at the current zoom
const ACT_PAL = [ // every colour is a palette entry from K (06-pixel.js)
  { name: 'SUN-SCORCHED DUNES', sky: [K.v1, K.v2, K.v3, K.v4, K.v5, K.v6, K.v7], sun: K.v7, far: K.v3, farSh: K.v2, ruin: K.v2, ruinSh: K.v1, mid: K.s2, midSh: K.s1, sand: K.s3, hi: K.s5, sh: K.s1, deep: K.s0, dark: K.i1 },
  { name: 'GLASS & ASH FLATS', sky: [K.dk, K.i1, K.i2, K.i3, K.v3, K.v5, K.v6], sun: K.v6, far: K.i2, farSh: K.i1, ruin: K.i1, ruinSh: K.dk, mid: K.i4, midSh: K.i3, sand: K.i5, hi: K.bone, sh: K.i3, deep: K.i2, dark: K.dk },
  { name: 'SALT CRUST & RIFT CANYONS', sky: [K.u1, K.u2, K.u3, K.u4, K.i6, K.bone, K.wh], sun: K.wh, far: K.u3, farSh: K.u2, ruin: K.i3, ruinSh: K.i2, mid: K.i6, midSh: K.i5, sand: K.bone, hi: K.wh, sh: K.i5, deep: K.i4, dark: K.i2 },
  { name: 'SCRAP-STORM BADLANDS', sky: [K.soot, K.dk, K.r0, K.r1, K.r2, K.r3, K.r4], sun: K.v5, far: K.r0, farSh: K.i1, ruin: K.i1, ruinSh: K.dk, mid: K.r1, midSh: K.r0, sand: K.r3, hi: K.r4, sh: K.r1, deep: K.r0, dark: K.dk },
  { name: 'THE ENDLESS RIFT', sky: [K.soot, K.u0, K.v0, K.v0, K.v1, K.v2, K.v3], sun: K.v4, far: K.v0, farSh: K.dk, ruin: K.dk, ruinSh: K.soot, mid: K.v1, midSh: K.v0, sand: K.v2, hi: K.v3, sh: K.v1, deep: K.v0, dark: K.soot },
];
const BG = { acts: [], TILE: 800, HORIZON: 196 };
function bgEnsure(act) { if (!BG.acts[act]) BG.acts[act] = bakeAct(act); return BG.acts[act]; }
function bakeAct(act) {
  const p = ACT_PAL[act], R = mulberry32(1000 + act * 77), T = BG.TILE, out = { sky: null, layers: [] };
  // sky: flat bands with a 2 px checker between them, a banded sun, drifting soot plumes, slab clouds
  let cv = makeCanvas(PIX.W, PIX.H), c = cv.getContext('2d');
  const n = p.sky.length, bh = Math.ceil((BG.HORIZON + 40) / n);
  for (let b = 0; b < n; b++) pr(c, 0, b * bh, PIX.W, bh + 1, p.sky[b]);
  for (let b = 1; b < n; b++) pchecker(c, 0, b * bh - 1, PIX.W, 2, p.sky[b]);
  pr(c, 0, n * bh, PIX.W, PIX.H, p.sky[n - 1]);
  if (act === 4) for (let i = 0; i < 70; i++) pd(c, Math.floor(R() * PIX.W), Math.floor(R() * 150), R() < 0.3 ? K.wh : K.v3);
  const sx = 470, sy = act === 2 ? 70 : 140, sr = act === 2 ? 22 : 40;
  pdisc(c, sx, sy, sr + 2, p.sky[Math.max(0, n - 3)]); pdisc(c, sx, sy, sr, p.sun);
  for (let k = 0; k < 5; k++) pr(c, sx - sr, sy + Math.round(sr * (0.2 + k * 0.17)), sr * 2 + 1, 1 + (k >> 1), p.sky[n - 3]); // scan cuts across the low sun
  for (let i = 0; i < 3; i++) { let x = 40 + Math.floor(R() * 360), y = BG.HORIZON + 4, w = 2 + Math.floor(R() * 2); for (let k = 0; k < 9; k++) { pchecker(c, x, y - 12, w, 12, p.sky[0]); x += 3 + Math.floor(R() * 6); y -= 12; w += (k & 1); } }
  for (let i = 0; i < 5; i++) { const x = Math.floor(R() * PIX.W), y = 30 + Math.floor(R() * 90), w = 40 + Math.floor(R() * 70); pr(c, x, y, w, 3, p.sky[Math.min(n - 1, 5)]); pr(c, x + 8, y - 2, w - 22, 2, p.sky[Math.min(n - 1, 5)]); pr(c, x + 4, y + 3, w - 12, 1, p.sky[Math.min(n - 1, 4)]); }
  out.sky = cv;
  function strip(h) { const k = makeCanvas(T, h), x = k.getContext('2d'); x.imageSmoothingEnabled = false; return [k, x]; }
  function wrap(x, w, fn) { fn(x); if (x + w > T) fn(x - T); }
  // L0: far mesas (stepped blocks with a shadow side and strata lines)
  let H0 = 70; [cv, c] = strip(H0);
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(i * (T / 6) + R() * 50), w = 60 + Math.floor(R() * 90), h = 20 + Math.floor(R() * 40);
    wrap(x, w, function (X) {
      pr(c, X, H0 - Math.floor(h * 0.5), w, Math.floor(h * 0.5), p.far); pr(c, X + 6, H0 - Math.floor(h * 0.8), w - 14, Math.floor(h * 0.35), p.far); pr(c, X + 12, H0 - h, w - 30, Math.floor(h * 0.25), p.far);
      pr(c, X + Math.floor(w * 0.66), H0 - Math.floor(h * 0.5), Math.floor(w * 0.34), Math.floor(h * 0.5), p.farSh); pr(c, X + Math.floor(w * 0.62), H0 - h, Math.floor(w * 0.38) - 18, Math.floor(h * 0.5), p.farSh);
      for (let k = 1; k < 4; k++) pr(c, X + 4, H0 - Math.floor(h * k / 4), Math.floor(w * 0.5), 1, p.farSh);
    });
  }
  out.layers.push({ cv: cv, h: H0, f: 0.035, base: p.far, y: 0 });
  // L1: war ruins: broken pylons, a toppled giant's torso and arm, a gutted hull, hanging cables
  let H1 = 100; [cv, c] = strip(H1);
  for (let x = 0; x < T; x += 4) pr(c, x, H1 - 10 - Math.round(Math.sin(x / T * TAU * 2) * 4 + Math.sin(x / T * TAU * 5 + 1) * 2), 4, 16, p.ruin);
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(30 + i * (T / 7) + R() * 50), h = 26 + Math.floor(R() * 46), w = 5 + Math.floor(R() * 5);
    wrap(x, w + 12, function (X) { pr(c, X, H1 - 10 - h, w, h, p.ruin); pr(c, X + w - 2, H1 - 10 - h, 2, h, p.ruinSh); pr(c, X - 4, H1 - 10 - Math.floor(h * 0.62), w + 8, 2, p.ruinSh); pr(c, X - 2, H1 - 10 - h, w + 3, 2, p.ruin); if (i % 2) pr(c, X + w, H1 - 10 - h + 2, 6, 1, p.ruinSh); });
  }
  (function giant(X) { // half-buried torso, domed head with a dead visor
    pr(c, X, H1 - 44, 120, 34, p.ruin); pr(c, X + 10, H1 - 58, 96, 14, p.ruin); pr(c, X + 84, H1 - 44, 36, 34, p.ruinSh); pr(c, X + 70, H1 - 58, 36, 14, p.ruinSh);
    pdisc(c, X + 52, H1 - 58, 16, p.ruin); pr(c, X + 36, H1 - 58, 33, 18, p.ruin); pr(c, X + 42, H1 - 64, 22, 4, p.ruinSh); pr(c, X + 44, H1 - 63, 6, 2, K.t2);
    for (let k = 0; k < 4; k++) pr(c, X + 8 + k * 26, H1 - 40, 1, 28, p.ruinSh); pr(c, X + 6, H1 - 30, 108, 1, p.ruinSh);
  })(160);
  (function arm(X) { pr(c, X, H1 - 30, 90, 20, p.ruin); pr(c, X + 60, H1 - 30, 30, 20, p.ruinSh); pdisc(c, X + 30, H1 - 20, 7, p.ruinSh); for (let f = 0; f < 3; f++) pr(c, X + 90, H1 - 28 + f * 6, 16 - f * 3, 4, p.ruin); })(540);
  out.layers.push({ cv: cv, h: H1, f: 0.09, base: p.ruin, y: 8 });
  // L2: mid dunes, shadowed with a checker edge
  let H2 = 80; [cv, c] = strip(H2);
  for (let x = 0; x < T; x++) {
    const a = x / T * TAU, y1 = Math.round(40 - Math.sin(a * 3 + 0.5) * 14 - Math.sin(a * 7 + 1) * 5), y2 = Math.round(52 - Math.sin(a * 3 + 0.9) * 14 - Math.sin(a * 7 + 1.8) * 5);
    pr(c, x, y1, 1, H2 - y1, p.mid); pr(c, x, Math.max(y1 + 2, y2), 1, H2, p.midSh); if ((x + y2) & 1) pd(c, x, Math.max(y1 + 2, y2) - 1, p.midSh); pd(c, x, y1, p.farSh);
  }
  out.layers.push({ cv: cv, h: H2, f: 0.22, base: p.midSh, y: 40 });
  // L3: foreground rocks, dead scrub and scrap, drawn over everything at the bottom edge
  let H3 = 46; [cv, c] = strip(H3);
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(R() * T), w = 18 + Math.floor(R() * 40), h = 8 + Math.floor(R() * 20);
    wrap(x, w, function (X) {
      if (i % 3 === 0) { for (let b = 0; b < 7; b++) pline(c, X + b * 3, H3, X + b * 3 + (b - 3) * 2, H3 - h - Math.floor(R() * 8), p.dark, 1); }
      else { pr(c, X, H3 - Math.floor(h * 0.5), w, h, p.dark); pr(c, X + 4, H3 - Math.floor(h * 0.8), w - 10, h, p.dark); pr(c, X + 9, H3 - h, w - 22, h, p.dark); pr(c, X + 5, H3 - Math.floor(h * 0.8), w - 14, 1, K.soot); }
    });
  }
  out.layers.push({ cv: cv, h: H3, f: 1.5, base: null, y: 0 });
  return out;
}
function drawLayer(c, L, yBase, alpha) {
  const T = BG.TILE; let off = -(Math.floor(cam.x * AM * L.f) % T); if (off > 0) off -= T;
  if (alpha < 1) c.globalAlpha = alpha;
  for (let x = off; x < PIX.W; x += T) c.drawImage(L.cv, x, yBase - L.h);
  if (L.base) pr(c, 0, yBase, PIX.W, Math.max(0, PIX.H - yBase), L.base);
  if (alpha < 1) c.globalAlpha = 1;
}
const _ab = { a: 0, b: 0, t: 0 };
function actBlendAt(x) {
  let a = actAt(x), b = a, t = 0;
  for (let i = 1; i < ACT_BOUNDS.length; i++) { const d = x - ACT_BOUNDS[i]; if (d > -150 && d < 150) { a = i - 1; b = i; t = smooth((d + 150) / 300); break; } }
  _ab.a = a; _ab.b = b; _ab.t = t; return _ab;
}
const curPal = {};
function setCurPal(x) { // terrain colours switch at the midpoint of a crossfade with a checker band (no smooth blends in pixel art)
  const ab = actBlendAt(x), A0 = ACT_PAL[ab.t < 0.5 ? ab.a : ab.b]; for (const k in A0) curPal[k] = A0[k];
}
function drawBackdrop(c, low) {
  const ab = actBlendAt(cam.x), A0 = bgEnsure(ab.a); let B = null;
  art(c, function (cc) {
    cc.drawImage(A0.sky, 0, 0);
    if (ab.t > 0) { B = bgEnsure(ab.b); cc.globalAlpha = ab.t; cc.drawImage(B.sky, 0, 0); cc.globalAlpha = 1; }
    for (let i = 0; i < 3; i++) {
      if (low && i === 1) continue;
      const L = A0.layers[i], y = BG.HORIZON + L.y + clamp(Math.round(cam.y * AM * L.f * 0.6), -24, 300) + Math.round(L.h * 0.35);
      drawLayer(cc, L, y, 1); if (B) drawLayer(cc, B.layers[i], y, ab.t);
    }
  });
}
function drawForeground(c) { const A0 = bgEnsure(actBlendAt(cam.x).a); art(c, function (cc) { drawLayer(cc, A0.layers[3], PIX.H + 4, 1); }); }

// ---- terrain: one column per art pixel, run-length merged; strata with checker edges; world-anchored decals ----
const _ty = new Int16Array(660);
function drawTerrain(c) {
  const z = AZ(), ax = PIX.W * CFG.CAM.anchorX, n = PIX.W, P = curPal, camPx = Math.round(cam.x * z);
  art(c, function (cc) {
    for (let i = 0; i < n; i++) { const g = groundY(cam.x + (i - ax) / z); _ty[i] = g == null ? 9999 : AYw(g); }
    let i = 0;
    while (i < n) {
      const y = _ty[i]; let j = i + 1; while (j < n && _ty[j] === y) j++;
      if (y < 9000) { const w = j - i; pr(cc, i, y, w, 1, K.soot); pr(cc, i, y + 1, w, 2, P.hi); pr(cc, i, y + 3, w, 9, P.sand); pr(cc, i, y + 12, w, 22, P.sh); pr(cc, i, y + 34, w, Math.max(0, PIX.H - y - 34), P.deep); }
      i = j;
    }
    for (let x = 0; x < n; x++) { const y = _ty[x]; if (y > 9000) continue; const q = (x + camPx) & 1; pd(cc, x, y + 10 + q, P.sh); pd(cc, x, y + 32 + q, P.deep); if (((x + camPx) % 7) === 0) pd(cc, x, y + 20 + (((x + camPx) >> 3) % 9), P.deep); }
    // decals pinned to the world: pebbles, dead scrub, scrap bits, bones
    const wl = cam.x - ax / z - 2, wr = cam.x + (n - ax) / z + 2, sp = 1.7;
    for (let k = Math.floor(wl / sp); k <= wr / sp; k++) {
      const h = hash2(k, 77); if (h > 0.6) continue; const wx = k * sp + h * 1.2; if (wx < RAMP_END + 2) continue;
      const x = AXw(wx); if (x < 1 || x >= n - 3) continue; const y = _ty[x]; if (y > 9000) continue; const h2 = hash2(k, 5);
      if (h < 0.3) { pr(cc, x, y + 4 + Math.floor(h2 * 5), 2 + Math.floor(h2 * 3), 1, P.sh); }
      else if (h < 0.42) { pr(cc, x, y - 1, 3, 2, P.deep); pd(cc, x + 1, y - 2, P.deep); pr(cc, x, y - 1, 2, 1, P.sh); }
      else if (h < 0.5) { pline(cc, x, y, x - 2, y - 4 - Math.floor(h2 * 3), P.dark, 1); pline(cc, x + 1, y, x + 1, y - 5, P.dark, 1); pline(cc, x + 2, y, x + 4, y - 3, P.dark, 1); }
      else if (h < 0.55) { pr(cc, x, y - 2, 4, 2, K.i3); pd(cc, x, y - 2, K.r2); pd(cc, x + 3, y - 3, K.i4); }
      else { pr(cc, x, y - 1, 4, 1, K.bone); pd(cc, x, y - 2, K.bone); pd(cc, x + 3, y - 2, K.bone); }
    }
  });
}
// Launch deck: steel plate over the start, hazard-striped kicker ramp, and the hangar mouth behind.
function hangarSpr() {
  return spr('hangarMouth', 150, 110, function (c) {
    pbox(c, 0, 0, 150, 110, K.i2, K.i4, K.i0); pr(c, 6, 6, 138, 8, K.i1); for (let i = 0; i < 9; i++) if (i % 2) pr(c, 8 + i * 15, 8, 15, 4, K.am);
    pr(c, 24, 26, 102, 84, K.soot); pr(c, 26, 28, 98, 82, K.dk); for (let i = 0; i < 8; i++) pr(c, 26, 30 + i * 10, 98, 1, K.i0);
    for (let k = 0; k < 6; k++) { pd(c, 4, 20 + k * 16, K.b2); pd(c, 145, 20 + k * 16, K.b2); }
    prust(c, 2, 16, 20, 90, 3, 0.03); prust(c, 128, 16, 20, 90, 9, 0.03);
    pr(c, 46, 14, 58, 10, K.soot); pr(c, 47, 15, 56, 8, K.r1);
  });
}
function drawLaunchDeck(c) {
  if (WX(-20) > RAMP_END + 4) return;
  const z = AZ(), n = PIX.W, ax = PIX.W * CFG.CAM.anchorX, camPx = Math.round(cam.x * z);
  art(c, function (cc) {
    const hs = hangarSpr(), k = z / AM; cc.drawImage(hs, AXw(-22), AYw(0) - Math.round(110 * k), Math.round(150 * k), Math.round(110 * k));
    for (let x = 0; x < n; x++) {
      const wx = cam.x + (x - ax) / z; if (wx >= RAMP_END) break;
      const y = AYw(terrainH(wx)), ramp = wx > DECK, q = Math.floor((x + camPx) / 4) & 1;
      pr(cc, x, y, 1, PIX.H - y, K.i2); pr(cc, x, y, 1, 1, K.soot); pr(cc, x, y + 1, 1, 2, ramp ? (q ? K.am : K.soot) : K.i5); pr(cc, x, y + 3, 1, 4, K.i3);
      if (((x + camPx) % 12) === 0) { pr(cc, x, y + 7, 1, PIX.H, K.i1); pd(cc, x + 1, y + 10, K.b2); }
      if (((x + camPx) % 5) === 0) pd(cc, x, y + 5, K.i4);
    }
    const xe = AXw(RAMP_END), ye = AYw(CFG.LAUNCH.rampH); if (xe > 0 && xe < n) { pr(cc, xe - 2, ye, 3, PIX.H, K.soot); pr(cc, xe - 3, ye, 1, PIX.H, K.i4); }
  });
  const hx = SX(-22) + 69 * camZ() / 24 * 1.5, hy = SY(0) - 94 * camZ() / 24 * 1.5;
  txt(c, 'BAY 85', hx, hy, 84 * cam.zoom, 12 * cam.zoom, { size: Math.max(9, Math.round(10 * cam.zoom)), align: 'center', color: COL.sandHi, weight: 900 });
}
function drawSpeedLines(c) {
  const a = juice.speedLines; if (a <= 0.02 || !motionOK()) return;
  art(c, function (cc) { const t = Math.floor(state.t * 600); for (let i = 0; i < 12; i++) { if (hash2(i, 1) > a + 0.2) continue; const y = Math.floor(hash2(i, 3) * PIX.H * 0.7), x = PIX.W - ((t * (1 + Math.floor(hash2(i, 9) * 2)) + Math.floor(hash2(i, 4) * 900)) % (PIX.W + 200)); pr(cc, x, y, 30 + Math.floor(60 * a), 1, K.wh); } });
}
function renderRun(c, r, alpha) {
  if (!r) return;
  const low = state.save.settings.lowGfx;
  setCurPal(cam.x);
  c.save();
  const sh = cam.shake; // shake in whole art pixels, no rotation of the pixel grid
  if (sh.x || sh.y) c.translate(Math.round(sh.x * PIX.s) / PIX.s, Math.round(sh.y * PIX.s) / PIX.s);
  drawBackdrop(c, low);
  if (typeof worldDrawBack === 'function') worldDrawBack(c, r);
  drawTerrain(c);
  drawLaunchDeck(c);
  if (typeof worldDraw === 'function') worldDraw(c, r);
  drawMech(c, r, SX(cam.mx), SY(cam.my), camZ());
  fxDraw(c);
  if (typeof worldDrawFront === 'function') worldDrawFront(c, r);
  if (!low) drawForeground(c);
  drawSpeedLines(c);
  c.restore();
  drawScreenFx(c);
  if (c === PIX.c) pixFlush(); // the world is its own pixel layer; HUD goes on top
  drawStamps(c, SX, SY);
  if (typeof drawHud === 'function') drawHud(c, r);
}
