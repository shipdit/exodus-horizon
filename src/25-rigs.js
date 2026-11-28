// 25-rigs: PROTOTYPE of the rebuilt craft. Each rig is a hand-drawn pixel base hull (a recognisable machine) carrying
// block sockets that follow its shape. A placed block draws its own cowl (fairing) inside its 12 px square; neighbouring
// blocks merge cowls. Not wired into the game yet: rendered by EH.dev.rigSheet() for the owner to approve.
const BK = 12; // art px per block
// Finish a flat-colour piece into pixel art: 1 px soot outline on the silhouette, a light top edge, a dark bottom edge.
function pxFinish(cv) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, img = c.getImageData(0, 0, w, h), d = img.data, a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  const at = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && a[y * w + x]; };
  const edge = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!a[y * w + x]) { d[(y * w + x) * 4 + 3] = 0; continue; } d[(y * w + x) * 4 + 3] = 255; if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) edge[y * w + x] = 1; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = i * 4; if (!a[i]) continue;
    if (edge[i]) { d[k] = 20; d[k + 1] = 17; d[k + 2] = 15; continue; }
    if (y > 0 && edge[i - w] && !at(x, y - 2)) { d[k] = Math.min(255, d[k] + 46); d[k + 1] = Math.min(255, d[k + 1] + 44); d[k + 2] = Math.min(255, d[k + 2] + 36); }       // lit top edge
    else if (y < h - 1 && edge[i + w] && !at(x, y + 2)) { d[k] = d[k] * 0.62; d[k + 1] = d[k + 1] * 0.6; d[k + 2] = d[k + 2] * 0.6; }                                       // shaded underside
  }
  c.putImageData(img, 0, 0); return cv;
}
// Draw one structural piece: flat shapes via fn, then finished, then detail via det, composited at (0,0) of the rig canvas.
function rigPiece(c, w, h, fn, det) {
  const cv = makeCanvas(w, h), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; fn(x); pxFinish(cv); if (det) det(x); c.drawImage(cv, 0, 0);
}
// An empty block socket: a recessed bay with corner bolts. kind: i any, r rear (thrusters), t top (fins), f front (plows), b belly.
function pxSocket(c, x, y, kind) { // a bolted hatch panel in the hull colour: the bare craft still reads as a finished machine
  const P = RIG_PAINT;
  pr(c, x, y, BK, BK, K.g0); pr(c, x + 1, y + 1, BK - 2, BK - 2, P.sh); pr(c, x + 1, y + 1, BK - 2, 1, K.g0); pr(c, x + 1, y + 1, 1, BK - 2, K.g0);
  pr(c, x + 2, y + BK - 2, BK - 3, 1, P.main); pr(c, x + BK - 2, y + 2, 1, BK - 3, P.main);
  pd(c, x + 2, y + 2, K.b1); pd(c, x + BK - 3, y + 2, K.b1); pd(c, x + 2, y + BK - 3, K.b1); pd(c, x + BK - 3, y + BK - 3, K.b1);
  const m = kind === 'r' ? K.r3 : kind === 't' ? K.bone : kind === 'f' ? K.b3 : kind === 'b' ? K.u4 : K.g3, cx = x + 5, cy = y + 5;
  if (kind === 'r') { pd(c, cx, cy, m); pd(c, cx + 1, cy - 1, m); pd(c, cx + 1, cy + 1, m); pd(c, cx + 2, cy - 2, m); pd(c, cx + 2, cy + 2, m); }
  else if (kind === 'f') { pd(c, cx + 2, cy, m); pd(c, cx + 1, cy - 1, m); pd(c, cx + 1, cy + 1, m); pd(c, cx, cy - 2, m); pd(c, cx, cy + 2, m); }
  else if (kind === 't') { pd(c, cx + 1, cy - 1, m); pd(c, cx, cy, m); pd(c, cx + 2, cy, m); pd(c, cx - 1, cy + 1, m); pd(c, cx + 3, cy + 1, m); }
  else if (kind === 'b') { pd(c, cx + 1, cy + 1, m); pd(c, cx, cy, m); pd(c, cx + 2, cy, m); pd(c, cx - 1, cy - 1, m); pd(c, cx + 3, cy - 1, m); }
  else { pr(c, cx, cy + 1, 3, 1, m); pr(c, cx + 1, cy, 1, 3, m); }
}
// A placed block's cowl: plating that rises round the part, entirely inside the square. nb = which sides touch another block.
function pxCowl(c, x, y, nb, P) {
  pr(c, x, y, BK, BK, P.main);
  if (!nb.u) { pr(c, x, y, BK, 1, K.soot); pr(c, x + 1, y + 1, BK - 2, 1, P.hi); } else pr(c, x + 1, y, BK - 2, 1, P.sh);
  if (!nb.d) { pr(c, x, y + BK - 1, BK, 1, K.soot); pr(c, x + 1, y + BK - 2, BK - 2, 1, P.sh); }
  if (!nb.l) { pr(c, x, y, 1, BK, K.soot); pr(c, x + 1, y + 1, 1, BK - 2, P.hi); } else pr(c, x, y + 1, 1, BK - 2, P.sh);
  if (!nb.r) { pr(c, x + BK - 1, y, 1, BK, K.soot); pr(c, x + BK - 2, y + 1, 1, BK - 2, P.sh); }
  // outer corners are cut on a diagonal, still inside the square
  if (!nb.u && !nb.l) { c.clearRect(x, y, 2, 1); c.clearRect(x, y + 1, 1, 1); pd(c, x + 2, y, K.soot); pd(c, x + 1, y + 1, K.soot); pd(c, x, y + 2, K.soot); }
  if (!nb.u && !nb.r) { c.clearRect(x + BK - 2, y, 2, 1); c.clearRect(x + BK - 1, y + 1, 1, 1); pd(c, x + BK - 3, y, K.soot); pd(c, x + BK - 2, y + 1, K.soot); pd(c, x + BK - 1, y + 2, K.soot); }
  if (!nb.d && !nb.l) { c.clearRect(x, y + BK - 1, 2, 1); c.clearRect(x, y + BK - 2, 1, 1); pd(c, x + 2, y + BK - 1, K.soot); pd(c, x + 1, y + BK - 2, K.soot); pd(c, x, y + BK - 3, K.soot); }
  if (!nb.d && !nb.r) { c.clearRect(x + BK - 2, y + BK - 1, 2, 1); c.clearRect(x + BK - 1, y + BK - 2, 1, 1); pd(c, x + BK - 3, y + BK - 1, K.soot); pd(c, x + BK - 2, y + BK - 2, K.soot); pd(c, x + BK - 1, y + BK - 3, K.soot); }
  if (hash2(x, y) < 0.5) { pd(c, x + 2 + ((x * 7) % 7), y + BK - 3, K.r2); pd(c, x + 2 + ((x * 7) % 7), y + BK - 2, K.r1); } // a rust weep
}
const RIG_PAINT = { main: '#5E6B3A', hi: '#869048', sh: '#3E4A2E', accent: '#D9B24A', trim: '#BDB3A4', glow: '#39E6F0' }; // weathered olive drab

// ---- base hulls. Each returns { w, h, ground (y of the ground line), slots:[{x,y,gx,gy,k}], draw(c, t) } in native art px. ----
const RIG_PROTO = {
  gyro: {
    name: 'GYRO-LIFTER', w: 196, h: 92, ground: 88,
    slots: (function () { const s = []; for (let i = 0; i < 3; i++) s.push({ x: 80 + i * BK, y: 20, gx: 4 + i, gy: 0, k: 't' }); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) s.push({ x: 74 + i * BK, y: 32 + j * BK, gx: 4 + i, gy: 1 + j, k: 'i' }); for (let i = 0; i < 3; i++) s.push({ x: 26 + i * BK, y: 32, gx: i, gy: 1, k: i === 0 ? 'r' : 'i' }); for (let i = 0; i < 2; i++) s.push({ x: 86 + i * BK, y: 56, gx: 5 + i, gy: 3, k: 'b' }); return s; })(),
    draw: function (c, t) {
      const P = RIG_PAINT, spin = t * 14;
      // tail fin + boom
      rigPiece(c, 196, 92, function (x) { ppoly(x, [4, 40, 10, 12, 20, 12, 30, 34, 30, 44], P.sh); ppoly(x, [22, 34, 76, 30, 76, 46, 22, 42], K.i3); }, function (x) { pr(x, 12, 16, 6, 2, P.accent); for (let i = 0; i < 5; i++) pd(x, 30 + i * 9, 37, K.b2); pline(x, 24, 40, 74, 44, K.i1, 1); });
      // tail rotor
      rigPiece(c, 196, 92, function (x) { pr(x, 14, 22, 3, 3, K.b3); }, null);
      { const a = spin * 1.6, cx = 15, cy = 23; pchecker(c, cx - 9, cy - 9, 19, 19, K.i5); pline(c, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, cx - Math.cos(a) * 9, cy - Math.sin(a) * 9, K.soot, 3); pline(c, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, cx - Math.cos(a) * 8, cy - Math.sin(a) * 8, K.bone, 1); pr(c, cx - 1, cy - 1, 3, 3, K.b3); }
      // skids
      rigPiece(c, 196, 92, function (x) { pline(x, 82, 58, 76, 84, K.i3, 3); pline(x, 116, 58, 124, 84, K.i3, 3); pr(x, 64, 84, 78, 3, K.i4); ppoly(x, [142, 87, 148, 80, 150, 80, 150, 83, 146, 87], K.i4); }, null);
      // cabin + engine cowl + belly rack frame
      rigPiece(c, 196, 92, function (x) { ppoly(x, [70, 32, 76, 28, 124, 28, 124, 58, 76, 58, 70, 52], P.main); ppoly(x, [74, 28, 80, 16, 118, 16, 122, 28], P.sh); pr(x, 84, 56, 28, 14, K.i2); pr(x, 64, 20, 14, 5, K.r2); },
        function (x) { pr(x, 72, 44, 52, 1, P.sh); pd(x, 72, 34, K.b2); pd(x, 72, 50, K.b2); pr(x, 64, 21, 3, 3, K.soot); prust(x, 70, 30, 54, 28, 7, 0.02); });
      // cockpit bubble
      rigPiece(c, 196, 92, function (x) { ppoly(x, [122, 28, 138, 28, 152, 36, 158, 46, 154, 56, 122, 58], P.main); },
        function (x) { ppoly(x, [126, 31, 137, 31, 149, 38, 154, 46, 126, 46], K.soot); ppoly(x, [127, 32, 137, 32, 148, 39, 152, 45, 127, 45], K.t2); ppoly(x, [128, 33, 136, 33, 143, 37, 128, 37], K.cy); pr(x, 137, 32, 1, 14, K.soot); pd(x, 130, 34, K.cyh); pd(x, 131, 34, K.cyh); pr(x, 150, 50, 3, 3, K.am); pd(x, 150, 50, K.b4); pr(x, 126, 50, 20, 1, P.accent); });
      // rotor mast + blades (foreshortened as they turn, with a faint disc)
      rigPiece(c, 196, 92, function (x) { pr(x, 96, 6, 4, 12, K.i4); pr(x, 92, 12, 12, 4, K.i3); pr(x, 94, 3, 8, 4, K.b2); }, null);
      { const mx = 98, my = 5, span = 86, sx = Math.round(Math.cos(spin) * span); pchecker(c, mx - span, my, span * 2 + 1, 1, K.i5); pr(c, mx - Math.abs(sx) - 1, my - 2, Math.abs(sx) * 2 + 3, 4, K.soot); pr(c, mx - Math.abs(sx), my - 1, Math.abs(sx) * 2 + 1, 1, K.bone); pr(c, mx - Math.abs(sx), my, Math.abs(sx) * 2 + 1, 1, K.i5); }
    },
  },
  glider: {
    name: 'AERO-FRAME', w: 204, h: 80, ground: 76,
    slots: (function () { const s = []; for (let i = 0; i < 5; i++) s.push({ x: 56 + i * BK, y: 10, gx: 2 + i, gy: 0, k: 't' }); for (let i = 0; i < 8; i++) s.push({ x: 34 + i * BK, y: 34, gx: i, gy: 1, k: i === 0 ? 'r' : 'i' }); for (let i = 0; i < 3; i++) s.push({ x: 70 + i * BK, y: 46, gx: 3 + i, gy: 2, k: 'b' }); return s; })(),
    draw: function (c, t) {
      const P = RIG_PAINT;
      // tail fin + stabiliser
      rigPiece(c, 204, 80, function (x) { ppoly(x, [18, 36, 8, 6, 24, 6, 44, 32], P.sh); ppoly(x, [2, 32, 30, 30, 34, 36, 4, 37], K.i4); }, function (x) { pr(x, 12, 10, 10, 2, P.accent); pr(x, 14, 14, 9, 1, K.r2); });
      // landing gear
      rigPiece(c, 204, 80, function (x) { pline(x, 74, 58, 70, 68, K.i3, 3); pline(x, 150, 50, 154, 68, K.i3, 3); pline(x, 28, 44, 24, 70, K.i3, 2); }, null);
      c.drawImage(wheelSpr(6, 0), 64, 64); c.drawImage(wheelSpr(6, 2), 148, 64); c.drawImage(wheelSpr(3, 0), 21, 69);
      // fuselage with nose cone, and the belly rack
      rigPiece(c, 204, 80, function (x) { ppoly(x, [16, 38, 34, 32, 158, 32, 176, 35, 190, 41, 176, 47, 158, 48, 44, 48, 24, 44], P.main); pr(x, 68, 46, 40, 14, K.i2); }, function (x) { pr(x, 30, 45, 132, 1, P.sh); for (let i = 0; i < 9; i++) pd(x, 40 + i * 14, 33, K.b2); pr(x, 160, 34, 1, 13, P.sh); prust(x, 30, 33, 130, 14, 3, 0.02); });
      // canopy
      rigPiece(c, 204, 80, function (x) { ppoly(x, [132, 33, 140, 23, 158, 23, 170, 33], K.i3); }, function (x) { ppoly(x, [136, 32, 142, 25, 157, 25, 166, 32], K.t2); ppoly(x, [138, 30, 143, 26, 152, 26, 152, 28, 140, 30], K.cy); pr(x, 149, 25, 1, 8, K.soot); pd(x, 144, 27, K.cyh); });
      // wing: a long slab over the fuselage, swept leading edge, ribs
      rigPiece(c, 204, 80, function (x) { ppoly(x, [40, 9, 122, 9, 140, 23, 50, 23], K.i6); }, function (x) { ppoly(x, [42, 10, 121, 10, 124, 12, 44, 12], K.bone); for (let i = 0; i < 7; i++) pline(x, 50 + i * 12, 12, 56 + i * 12, 22, K.i4, 1); pr(x, 52, 21, 84, 1, K.r2); pr(x, 44, 14, 6, 6, P.accent); });
      // nose propeller
      { const a = t * 18, px = 191, py = 41, hh = Math.round(Math.abs(Math.sin(a)) * 13) + 1; pr(c, px - 1, py - hh - 1, 4, hh * 2 + 3, K.soot); pr(c, px, py - hh, 2, hh * 2 + 1, K.bone); pr(c, px - 2, py - 2, 5, 5, K.soot); pr(c, px - 1, py - 1, 3, 3, K.b3); }
    },
  },
  buggy: {
    name: 'DUNE BUGGY', w: 170, h: 80, ground: 76,
    slots: (function () { const s = []; for (let i = 0; i < 3; i++) s.push({ x: 50 + i * BK, y: 6, gx: 2 + i, gy: 0, k: 't' }); for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) s.push({ x: 38 + i * BK, y: 18 + j * BK, gx: 1 + i, gy: 1 + j, k: 'i' }); for (let j = 0; j < 2; j++) s.push({ x: 26, y: 18 + j * BK, gx: 0, gy: 1 + j, k: 'r' }); for (let i = 0; i < 2; i++) s.push({ x: 114 + i * BK, y: 30, gx: 7 + i, gy: 2, k: i === 1 ? 'f' : 'i' }); return s; })(),
    draw: function (c, t) {
      const P = RIG_PAINT;
      // suspension arms
      rigPiece(c, 170, 80, function (x) { pline(x, 42, 44, 30, 58, K.i3, 3); pline(x, 22, 42, 30, 58, K.i2, 2); pline(x, 122, 44, 134, 58, K.i3, 3); pline(x, 142, 42, 134, 58, K.i2, 2); }, null);
      // chassis rails, hood, bull bar
      rigPiece(c, 170, 80, function (x) { ppoly(x, [14, 40, 22, 40, 26, 44, 144, 44, 150, 40, 156, 40, 156, 48, 14, 48], K.i3); ppoly(x, [98, 30, 140, 30, 150, 40, 150, 44, 98, 44], P.main); pr(x, 154, 26, 4, 22, K.i4); pr(x, 148, 30, 8, 3, K.i4); },
        function (x) { for (let i = 0; i < 10; i++) pd(x, 20 + i * 14, 46, K.b2); pr(x, 100, 41, 46, 1, P.sh); pr(x, 144, 36, 3, 3, K.am); pd(x, 144, 36, K.b4); prust(x, 98, 31, 44, 12, 5, 0.03); });
      // roll cage tubes around the block deck
      rigPiece(c, 170, 80, function (x) { pline(x, 100, 42, 90, 5, K.i4, 3); pline(x, 90, 5, 46, 5, K.i4, 3); pline(x, 46, 5, 24, 42, K.i4, 3); pline(x, 60, 5, 60, 16, K.i3, 2); }, function (x) { pd(x, 90, 4, K.b3); pd(x, 46, 4, K.b3); });
      // driver's screen and seat pod
      rigPiece(c, 170, 80, function (x) { ppoly(x, [98, 30, 100, 16, 110, 18, 114, 30], K.i3); }, function (x) { ppoly(x, [101, 28, 102, 19, 108, 20, 111, 28], K.t2); ppoly(x, [102, 23, 103, 20, 107, 21, 108, 23], K.cy); pd(x, 104, 21, K.cyh); });
      const rot = t * 5; wheelAt(c, 30, 60, 16, rot); wheelAt(c, 134, 60, 16, rot);
    },
  },
};
// Draw a rig with a given build ({slotIndex: partId} with multi-cell parts anchored at their first slot) at native scale.
function rigDraw(c, id, build, t) {
  const R = RIG_PROTO[id], P = RIG_PAINT; R.draw(c, t);
  const at = {}; for (let i = 0; i < R.slots.length; i++) at[R.slots[i].gx + ',' + R.slots[i].gy] = i;
  const fill = {}; // slot index -> part instance id
  let n = 0;
  for (const b of (build || [])) { const s0 = R.slots[at[b.gx + ',' + b.gy]]; if (!s0) continue; n++; for (const k of partCells(b.id, b.rot || 0)) { const j = at[(b.gx + k[0]) + ',' + (b.gy + k[1])]; if (j != null) fill[j] = n; } b._s = s0; b._n = n; }
  for (let i = 0; i < R.slots.length; i++) { const s = R.slots[i]; if (!fill[i]) pxSocket(c, s.x, s.y, s.k); }
  const has = function (gx, gy) { const j = at[gx + ',' + gy]; return j != null && fill[j]; };
  for (let i = 0; i < R.slots.length; i++) { const s = R.slots[i]; if (fill[i]) pxCowl(c, s.x, s.y, { u: has(s.gx, s.gy - 1), d: has(s.gx, s.gy + 1), l: has(s.gx - 1, s.gy), r: has(s.gx + 1, s.gy) }, P); }
  for (const b of (build || [])) { // the part itself sits inside its cowl (8 px art centred in the 12 px block)
    if (!b._s) continue; const bw = partBox(b.id, b.rot || 0), sp = partSpr(b.id);
    const X = b._s.x + Math.round((bw[0] * BK - bw[0] * 8) / 2), Y = b._s.y + Math.round((bw[1] * BK - bw[1] * 8) / 2);
    drawPartPx(c, b.id, X, Y, b.rot || 0, 1);
  }
}
// Owner sample sheet: each prototype rig bare and built, on a strip of pixel desert, at x3.
function rigSheet() {
  const Kx = 3, W = 1290, H = 990, cv = makeCanvas(W, H), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const sm = makeCanvas(W / Kx, H / Kx), s = sm.getContext('2d'); s.imageSmoothingEnabled = false;
  const bands = [K.v1, K.v2, K.v3, K.v4, K.v5, K.v6, K.v7, K.v7];
  const builds = {
    gyro: [{ id: 'pea_shooter', gx: 6, gy: 0 }, { id: 'aero_fin', gx: 4, gy: 0 }, { id: 'rust_engine', gx: 4, gy: 1 }, { id: 'jerry_can', gx: 6, gy: 1 }, { id: 'spark_coil', gx: 7, gy: 1 }, { id: 'drum_tank', gx: 4, gy: 2 }, { id: 'radiator_fin', gx: 6, gy: 2 }, { id: 'cap_bank', gx: 7, gy: 2 }, { id: 'booster_thruster', gx: 0, gy: 1 }, { id: 'armor_plate', gx: 1, gy: 1 }, { id: 'jerry_can', gx: 5, gy: 3 }, { id: 'siphon_harpoon', gx: 5, gy: 3, skip: 1 }],
    glider: [{ id: 'glider_wing', gx: 2, gy: 0 }, { id: 'pea_shooter', gx: 6, gy: 0 }, { id: 'booster_thruster', gx: 0, gy: 1 }, { id: 'rust_engine', gx: 1, gy: 1 }, { id: 'drum_tank', gx: 3, gy: 1 }, { id: 'spark_coil', gx: 5, gy: 1 }, { id: 'radiator_fin', gx: 6, gy: 1 }, { id: 'armor_plate', gx: 7, gy: 1 }, { id: 'jerry_can', gx: 3, gy: 2 }, { id: 'tesla_coil', gx: 5, gy: 2 }],
    buggy: [{ id: 'twin_autocannon', gx: 2, gy: 0 }, { id: 'afterburner_pod', gx: 0, gy: 1 }, { id: 'twin_cam', gx: 1, gy: 1 }, { id: 'jerry_can', gx: 3, gy: 1 }, { id: 'spark_coil', gx: 4, gy: 1 }, { id: 'radiator_fin', gx: 5, gy: 1 }, { id: 'drum_tank', gx: 3, gy: 2 }, { id: 'cap_bank', gx: 5, gy: 2 }, { id: 'armor_plate', gx: 7, gy: 2 }, { id: 'armor_plate', gx: 8, gy: 2 }],
  };
  let row = 0;
  for (const id of ['gyro', 'glider', 'buggy']) {
    const R = RIG_PROTO[id], y0 = row * 110;
    for (let b = 0; b < bands.length; b++) pr(s, 0, y0 + b * 13, W / Kx, 13, bands[b]);
    for (let b = 1; b < bands.length; b++) pchecker(s, 0, y0 + b * 13 - 1, W / Kx, 2, bands[b]);
    pr(s, 0, y0 + 96, W / Kx, 14, K.s3); pr(s, 0, y0 + 96, W / Kx, 1, K.soot); pr(s, 0, y0 + 97, W / Kx, 2, K.s5); pr(s, 0, y0 + 104, W / Kx, 6, K.s1); pchecker(s, 0, y0 + 102, W / Kx, 2, K.s1);
    for (let i = 0; i < 40; i++) pr(s, Math.floor(hash2(i, row) * (W / Kx)), y0 + 100 + (i % 3), 2, 1, K.s0);
    for (let col = 0; col < 2; col++) {
      const tmp = makeCanvas(R.w, R.h), tc = tmp.getContext('2d'); tc.imageSmoothingEnabled = false;
      rigDraw(tc, id, col ? builds[id].filter(function (q) { return !q.skip; }) : [], 0.21 + col * 0.13);
      s.drawImage(tmp, 8 + col * 215, y0 + 96 - R.ground);
    }
    row++;
  }
  c.drawImage(sm, 0, 0, W, H);
  return cv.toDataURL('image/png');
}
