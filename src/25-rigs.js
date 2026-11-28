// 25-rigs: the craft. Each rig is a hand-drawn pixel base hull (a recognisable machine) carrying block sockets that
// follow its shape. A placed block draws its own cowl (fairing) inside its 12 px square; neighbouring blocks merge cowls.
// Native scale: 1 block = 12 art px = 0.75 m (16 px per metre). Drawn x1 in a run, x2 in the hangar.
const BK = 12;
// Finish a flat-colour piece into pixel art: 1 px soot outline on the silhouette, a light top edge, a dark underside.
function pxFinish(cv) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, img = c.getImageData(0, 0, w, h), d = img.data, a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  const at = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && a[y * w + x]; };
  const edge = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!a[y * w + x]) { d[(y * w + x) * 4 + 3] = 0; continue; } d[(y * w + x) * 4 + 3] = 255; if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) edge[y * w + x] = 1; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = i * 4; if (!a[i]) continue;
    if (edge[i]) { d[k] = 20; d[k + 1] = 17; d[k + 2] = 15; continue; }
    if (y > 0 && edge[i - w] && !at(x, y - 2)) { d[k] = Math.min(255, d[k] + 46); d[k + 1] = Math.min(255, d[k + 1] + 44); d[k + 2] = Math.min(255, d[k + 2] + 36); }
    else if (y < h - 1 && edge[i + w] && !at(x, y + 2)) { d[k] = d[k] * 0.62; d[k + 1] = d[k + 1] * 0.6; d[k + 2] = d[k + 2] * 0.6; }
  }
  c.putImageData(img, 0, 0); return cv;
}
let _rigW = 0, _rigH = 0;
// One structural piece: flat shapes via fn, auto-finished, then detail via det; composited onto the rig canvas.
function rigPiece(c, fn, det) {
  const cv = makeCanvas(_rigW, _rigH), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; fn(x); pxFinish(cv); if (det) det(x); c.drawImage(cv, 0, 0);
}
// An empty socket: a bolted hatch panel in the hull colour, so the bare craft still reads as a finished machine.
// kind: i any block, r rear mount (thrusters), t top mount (fins/wings), f front mount (plows), b belly rack.
function pxSocket(c, x, y, kind, P) {
  pr(c, x, y, BK, BK, K.soot); pr(c, x + 1, y + 1, BK - 2, BK - 2, P.sh); pr(c, x + 2, y + BK - 2, BK - 3, 1, P.main); pr(c, x + BK - 2, y + 2, 1, BK - 3, P.main);
  pd(c, x + 2, y + 2, K.b1); pd(c, x + BK - 3, y + 2, K.b1); pd(c, x + 2, y + BK - 3, K.b1); pd(c, x + BK - 3, y + BK - 3, K.b1);
  const m = kind === 'r' ? K.r3 : kind === 't' ? K.bone : kind === 'f' ? K.b3 : kind === 'b' ? K.u4 : P.hi, cx = x + 5, cy = y + 5;
  if (kind === 'r') { pd(c, cx, cy, m); pd(c, cx + 1, cy - 1, m); pd(c, cx + 1, cy + 1, m); pd(c, cx + 2, cy - 2, m); pd(c, cx + 2, cy + 2, m); }
  else if (kind === 'f') { pd(c, cx + 2, cy, m); pd(c, cx + 1, cy - 1, m); pd(c, cx + 1, cy + 1, m); pd(c, cx, cy - 2, m); pd(c, cx, cy + 2, m); }
  else if (kind === 't') { pd(c, cx + 1, cy - 1, m); pd(c, cx, cy, m); pd(c, cx + 2, cy, m); pd(c, cx - 1, cy + 1, m); pd(c, cx + 3, cy + 1, m); }
  else if (kind === 'b') { pd(c, cx + 1, cy + 1, m); pd(c, cx, cy, m); pd(c, cx + 2, cy, m); pd(c, cx - 1, cy - 1, m); pd(c, cx + 3, cy - 1, m); }
  else { pr(c, cx, cy + 1, 3, 1, m); pr(c, cx + 1, cy, 1, 3, m); }
}
// A placed block's cowl: plating that rises round the part, entirely inside the square. nb = sides that touch another block.
function pxCowl(c, x, y, nb, P) {
  pr(c, x, y, BK, BK, P.main);
  if (!nb.u) { pr(c, x, y, BK, 1, K.soot); pr(c, x + 1, y + 1, BK - 2, 1, P.hi); } else pr(c, x + 1, y, BK - 2, 1, P.sh);
  if (!nb.d) { pr(c, x, y + BK - 1, BK, 1, K.soot); pr(c, x + 1, y + BK - 2, BK - 2, 1, P.sh); }
  if (!nb.l) { pr(c, x, y, 1, BK, K.soot); pr(c, x + 1, y + 1, 1, BK - 2, P.hi); } else pr(c, x, y + 1, 1, BK - 2, P.sh);
  if (!nb.r) { pr(c, x + BK - 1, y, 1, BK, K.soot); pr(c, x + BK - 2, y + 1, 1, BK - 2, P.sh); }
  if (!nb.u && !nb.l) { c.clearRect(x, y, 2, 1); c.clearRect(x, y + 1, 1, 1); pd(c, x + 2, y, K.soot); pd(c, x + 1, y + 1, K.soot); pd(c, x, y + 2, K.soot); }
  if (!nb.u && !nb.r) { c.clearRect(x + BK - 2, y, 2, 1); c.clearRect(x + BK - 1, y + 1, 1, 1); pd(c, x + BK - 3, y, K.soot); pd(c, x + BK - 2, y + 1, K.soot); pd(c, x + BK - 1, y + 2, K.soot); }
  if (!nb.d && !nb.l) { c.clearRect(x, y + BK - 1, 2, 1); c.clearRect(x, y + BK - 2, 1, 1); pd(c, x + 2, y + BK - 1, K.soot); pd(c, x + 1, y + BK - 2, K.soot); pd(c, x, y + BK - 3, K.soot); }
  if (!nb.d && !nb.r) { c.clearRect(x + BK - 2, y + BK - 1, 2, 1); c.clearRect(x + BK - 1, y + BK - 2, 1, 1); pd(c, x + BK - 3, y + BK - 1, K.soot); pd(c, x + BK - 2, y + BK - 2, K.soot); pd(c, x + BK - 1, y + BK - 3, K.soot); }
  if (hash2(x, y) < 0.5) { pd(c, x + 2 + ((x * 7) % 7), y + BK - 3, K.r2); pd(c, x + 2 + ((x * 7) % 7), y + BK - 2, K.r1); } // a rust weep
}
function slotRow(out, x0, y, gx0, gy, n, k, lv) { for (let i = 0; i < n; i++) out.push({ x: x0 + i * BK, y: y, gx: gx0 + i, gy: gy, k: typeof k === 'string' ? k : k[i], lv: lv == null ? 0 : (typeof lv === 'number' ? lv : lv[i]) }); }

// ---- the six rigs. w,h = canvas; ox,oy = pivot (hull-bottom centre); ground = y of the ground line.
// slots: {x,y (px), gx,gy (grid), k kind, lv Grid Expansion step that adds it}. base() is baked once; behind()/front() animate. ----
const RIGS = {
  buggy: {
    w: 170, h: 80, ox: 84, oy: 48, ground: 76,
    slots: (function () { const s = []; slotRow(s, 50, 6, 2, 0, 3, 't', [0, 0, 3]); slotRow(s, 38, 18, 1, 1, 5, 'i'); slotRow(s, 38, 30, 1, 2, 5, 'i'); slotRow(s, 26, 18, 0, 1, 1, 'r'); slotRow(s, 26, 30, 0, 2, 1, 'r'); slotRow(s, 110, 30, 7, 2, 2, 'i', [1, 2]); slotRow(s, 134, 18, 9, 1, 1, 'f'); slotRow(s, 134, 30, 9, 2, 1, 'f'); return s; })(),
    base: function (c, P) {
      rigPiece(c, function (x) { pline(x, 42, 44, 30, 58, K.i3, 3); pline(x, 22, 42, 30, 58, K.i2, 2); pline(x, 122, 44, 134, 58, K.i3, 3); pline(x, 146, 42, 134, 58, K.i2, 2); }, null);
      rigPiece(c, function (x) { ppoly(x, [14, 40, 22, 40, 26, 44, 150, 44, 154, 40, 160, 40, 160, 48, 14, 48], K.i3); ppoly(x, [98, 30, 134, 30, 134, 44, 98, 44], P.main); pr(x, 132, 16, 16, 28, K.i2); pr(x, 148, 14, 4, 34, K.i4); pr(x, 146, 22, 6, 3, K.i4); pr(x, 146, 36, 6, 3, K.i4); },
        function (x) { for (let i = 0; i < 10; i++) pd(x, 20 + i * 14, 46, K.b2); pr(x, 100, 41, 32, 1, P.sh); prust(x, 98, 31, 34, 12, 5, 0.03); pr(x, 157, 41, 2, 2, K.am); });
      rigPiece(c, function (x) { pline(x, 100, 42, 90, 5, K.i4, 3); pline(x, 90, 5, 46, 5, K.i4, 3); pline(x, 46, 5, 24, 42, K.i4, 3); }, function (x) { pd(x, 90, 4, K.b3); pd(x, 46, 4, K.b3); });
      rigPiece(c, function (x) { ppoly(x, [98, 30, 100, 16, 110, 18, 114, 30], K.i3); }, function (x) { ppoly(x, [101, 28, 102, 19, 108, 20, 111, 28], K.t2); ppoly(x, [102, 23, 103, 20, 107, 21, 108, 23], K.cy); pd(x, 104, 21, K.cyh); });
    },
    front: function (c, a) { wheelAt(c, 30, 60, 16, a.rot); wheelAt(c, 134, 60, 16, a.rot); },
  },
  crawler: {
    w: 168, h: 88, ox: 82, oy: 58, ground: 84,
    slots: (function () { const s = []; slotRow(s, 62, 8, 3, 0, 3, 't', [0, 0, 4]); slotRow(s, 50, 20, 2, 1, 5, 'i', [0, 0, 0, 1, 2]); slotRow(s, 38, 32, 1, 2, 6, 'i'); slotRow(s, 38, 44, 1, 3, 6, 'i'); slotRow(s, 26, 32, 0, 2, 1, 'r'); slotRow(s, 26, 44, 0, 3, 1, 'r'); slotRow(s, 110, 32, 7, 2, 1, 'f'); slotRow(s, 110, 44, 7, 3, 1, 'f'); return s; })(),
    base: function (c, P) {
      rigPiece(c, function (x) { pr(x, 28, 10, 5, 22, K.r1); pr(x, 36, 14, 4, 18, K.r1); }, function (x) { pr(x, 27, 9, 7, 2, K.soot); pr(x, 35, 13, 6, 2, K.soot); pd(x, 30, 16, K.r3); });              // exhaust stacks
      rigPiece(c, function (x) { ppoly(x, [20, 30, 124, 30, 142, 44, 138, 58, 20, 58], P.main); }, function (x) { pr(x, 22, 55, 114, 1, P.sh); for (let i = 0; i < 9; i++) pd(x, 24 + i * 13, 56, K.b2); pline(x, 124, 31, 140, 44, P.hi, 1); prust(x, 22, 32, 116, 24, 9, 0.02); pr(x, 132, 46, 3, 3, K.am); }); // hull + glacis
      rigPiece(c, function (x) { ppoly(x, [46, 18, 112, 18, 122, 30, 46, 30], P.sh); ppoly(x, [58, 6, 100, 6, 106, 18, 58, 18], P.main); }, function (x) { pr(x, 112, 22, 6, 3, K.soot); pr(x, 113, 23, 4, 1, K.cy); pd(x, 60, 8, K.b2); pd(x, 98, 8, K.b2); pr(x, 48, 27, 70, 1, K.soot); });   // casemate + cupola, vision slit
    },
    front: function (c, a) { // full-length track: sprockets, road wheels, moving treads, mud guard
      const x0 = 12, w = 136, y0 = 57, th = 27; // overlaps the hull floor by two rows: the track is bolted on, not hanging under it
      pr(c, x0 + 5, y0, w - 12, th, K.soot); pr(c, x0, y0 + 5, w, th - 10, K.soot); pr(c, x0 + 2, y0 + 2, w - 5, th - 4, K.soot);
      pr(c, x0 + 5, y0 + 1, w - 12, th - 2, K.dk); pr(c, x0 + 1, y0 + 5, w - 2, th - 10, K.dk);
      const off = ((Math.floor(a.rot * 6) % 4) + 4) % 4; for (let x = x0 + 5 + off; x < x0 + w - 7; x += 4) { pr(c, x, y0, 2, 2, K.i3); pr(c, x, y0 + th - 2, 2, 2, K.i3); }
      pr(c, x0 + 5, y0 + 4, w - 12, th - 8, K.i0);
      wheelAt(c, x0 + 10, y0 + 12, 8, a.rot * 1.6); wheelAt(c, x0 + w - 11, y0 + 11, 7, a.rot * 1.9);
      for (let i = 0; i < 6; i++) wheelAt(c, x0 + 24 + Math.round(i * (w - 50) / 5), y0 + 18, 5, a.rot * 2.4);
    },
  },
  skiff: {
    w: 190, h: 76, ox: 92, oy: 48, ground: 70,
    slots: (function () { const s = []; slotRow(s, 62, 18, 4, 0, 4, 't', [0, 0, 0, 3]); slotRow(s, 14, 33, 0, 1, 1, 'r'); slotRow(s, 26, 33, 1, 1, 9, 'i', [0, 0, 0, 0, 0, 0, 0, 1, 2]); slotRow(s, 74, 48, 5, 2, 2, 'b', [4, 4]); return s; })(),
    base: function (c, P) {
      rigPiece(c, function (x) { ppoly(x, [4, 34, 2, 14, 12, 14, 26, 32], P.sh); }, function (x) { pr(x, 5, 17, 7, 2, P.accent); });                                                        // tail fin
      rigPiece(c, function (x) { for (const px of [34, 88, 142]) { pr(x, px - 3, 48, 3, 8, K.i3); pr(x, px + 14, 48, 3, 8, K.i3); pr(x, px - 8, 54, 30, 6, K.i4); } }, function (x) { for (const px of [34, 88, 142]) pr(x, px - 6, 58, 26, 1, K.cy); }); // hover pods
      rigPiece(c, function (x) { ppoly(x, [8, 32, 150, 32, 172, 37, 186, 43, 172, 48, 10, 48], P.main); }, function (x) { pr(x, 12, 45, 160, 1, P.sh); for (let i = 0; i < 11; i++) pd(x, 16 + i * 15, 46, K.b2); prust(x, 138, 33, 34, 12, 2, 0.03); pr(x, 176, 42, 3, 2, K.am); });  // sled hull
      rigPiece(c, function (x) { ppoly(x, [56, 32, 60, 17, 112, 17, 118, 32], P.sh); }, null);                                                                                           // dorsal spine
      rigPiece(c, function (x) { ppoly(x, [138, 32, 144, 22, 160, 22, 172, 32], K.i3); }, function (x) { ppoly(x, [142, 31, 146, 24, 159, 24, 168, 31], K.t2); ppoly(x, [144, 29, 147, 25, 155, 25, 155, 27, 146, 29], K.cy); pr(x, 153, 24, 1, 8, K.soot); pd(x, 148, 26, K.cyh); }); // canopy
    },
    behind: function (c, a) { const R = RIGS.skiff, gh = R.ground - 60; for (let i = 0; i < 3; i++) { const px = [34, 88, 142][i], fl = (Math.floor(a.t * 12) + i) & 1; pr(c, px - 6, 60, 27, gh, K.t2); pchecker(c, px - 6 + fl, 60, 26, gh, K.cy); pchecker(c, px - 2 + (fl ^ 1), 60, 18, gh, K.cyh); } },
  },
  strider: {
    w: 156, h: 60, ox: 72, oy: 52, ground: 108,
    slots: (function () { const s = []; slotRow(s, 50, 6, 2, 0, 3, 't', [0, 0, 3]); slotRow(s, 38, 18, 1, 1, 6, 'i'); slotRow(s, 38, 30, 1, 2, 6, 'i'); slotRow(s, 26, 18, 0, 1, 1, 'r'); slotRow(s, 26, 30, 0, 2, 1, 'r'); slotRow(s, 110, 18, 7, 1, 1, 'f', [1]); slotRow(s, 110, 30, 7, 2, 1, 'f', [1]); return s; })(),
    base: function (c, P) {
      rigPiece(c, function (x) { ppoly(x, [20, 18, 124, 16, 124, 44, 108, 52, 36, 52, 20, 44], P.main); pr(x, 46, 4, 44, 14, P.sh); }, function (x) { pr(x, 22, 41, 100, 1, P.sh); for (let i = 0; i < 8; i++) pd(x, 26 + i * 13, 43, K.b2); prust(x, 22, 20, 100, 22, 4, 0.02); pr(x, 40, 48, 8, 4, K.i2); pr(x, 96, 48, 8, 4, K.i2); }); // gun deck + hip plates
      rigPiece(c, function (x) { ppoly(x, [122, 14, 138, 16, 150, 26, 152, 36, 146, 44, 122, 44], P.main); }, function (x) { ppoly(x, [128, 18, 137, 19, 146, 27, 148, 33, 128, 33], K.soot); ppoly(x, [129, 19, 137, 20, 145, 28, 146, 32, 129, 32], K.t2); ppoly(x, [130, 20, 136, 21, 140, 25, 130, 25], K.cy); pd(x, 132, 22, K.cyh); pr(x, 146, 38, 3, 3, K.am); pr(x, 126, 40, 18, 1, P.accent); }); // head / cockpit
    },
    legs: [44, 100], // hip x positions (px) on the hull bottom
  },
  glider: {
    w: 204, h: 80, ox: 100, oy: 48, ground: 76,
    slots: (function () { const s = []; slotRow(s, 56, 10, 2, 0, 5, 't', [0, 0, 0, 1, 2]); slotRow(s, 34, 34, 0, 1, 1, 'r'); slotRow(s, 46, 34, 1, 1, 7, 'i'); slotRow(s, 70, 46, 3, 2, 3, 'b', [3, 3, 4]); return s; })(),
    base: function (c, P) {
      rigPiece(c, function (x) { ppoly(x, [18, 36, 8, 6, 24, 6, 44, 32], P.sh); ppoly(x, [2, 32, 30, 30, 34, 36, 4, 37], K.i4); }, function (x) { pr(x, 12, 10, 10, 2, P.accent); pr(x, 14, 14, 9, 1, K.r2); });
      rigPiece(c, function (x) { pline(x, 74, 58, 70, 68, K.i3, 3); pline(x, 150, 45, 154, 68, K.i3, 3); pline(x, 28, 42, 24, 70, K.i3, 2); }, null);
      rigPiece(c, function (x) { pr(x, 58, 20, 10, 14, K.i3); pr(x, 106, 20, 10, 14, K.i3); pline(x, 68, 32, 106, 22, K.i2, 2); pline(x, 68, 22, 106, 32, K.i2, 2); }, function (x) { pd(x, 60, 24, K.b2); pd(x, 65, 29, K.b2); pd(x, 108, 24, K.b2); pd(x, 113, 29, K.b2); }); // wing pylons + cross brace
      rigPiece(c, function (x) { ppoly(x, [16, 38, 34, 32, 158, 32, 176, 35, 190, 41, 176, 47, 158, 48, 44, 48, 24, 44], P.main); pr(x, 68, 46, 40, 14, K.i2); }, function (x) { pr(x, 30, 45, 132, 1, P.sh); for (let i = 0; i < 9; i++) pd(x, 40 + i * 14, 33, K.b2); pr(x, 160, 34, 1, 13, P.sh); prust(x, 132, 33, 28, 14, 3, 0.03); });
      rigPiece(c, function (x) { ppoly(x, [132, 33, 140, 23, 158, 23, 170, 33], K.i3); }, function (x) { ppoly(x, [136, 32, 142, 25, 157, 25, 166, 32], K.t2); ppoly(x, [138, 30, 143, 26, 152, 26, 152, 28, 140, 30], K.cy); pr(x, 149, 25, 1, 8, K.soot); pd(x, 144, 27, K.cyh); });
      rigPiece(c, function (x) { ppoly(x, [40, 9, 122, 9, 140, 23, 50, 23], K.i6); }, function (x) { ppoly(x, [42, 10, 121, 10, 124, 12, 44, 12], K.bone); pr(x, 52, 22, 84, 1, K.r2); pr(x, 44, 14, 6, 6, P.accent); for (let i = 0; i < 2; i++) pline(x, 122 + i * 6, 12 + i * 4, 128 + i * 6, 21, K.i4, 1); });
    },
    front: function (c, a) {
      wheelAt(c, 70, 70, 6, a.rot * 2); wheelAt(c, 154, 70, 6, a.rot * 2); wheelAt(c, 24, 72, 3, a.rot * 3);
      const px = 191, py = 41, hh = Math.round(Math.abs(Math.sin(a.t * 18)) * 13) + 1; pr(c, px - 1, py - hh - 1, 4, hh * 2 + 3, K.soot); pr(c, px, py - hh, 2, hh * 2 + 1, K.bone); pr(c, px - 2, py - 2, 5, 5, K.soot); pr(c, px - 1, py - 1, 3, 3, K.b3);
    },
  },
  gyro: {
    w: 196, h: 92, ox: 98, oy: 58, ground: 88,
    slots: (function () { const s = []; slotRow(s, 80, 20, 5, 0, 3, 't'); slotRow(s, 74, 32, 4, 1, 4, 'i'); slotRow(s, 74, 44, 4, 2, 4, 'i'); slotRow(s, 26, 32, 0, 1, 3, ['r', 'i', 'i'], [0, 0, 1]); slotRow(s, 86, 56, 5, 3, 2, 'b', [2, 3]); return s; })(),
    base: function (c, P) {
      rigPiece(c, function (x) { ppoly(x, [4, 40, 10, 12, 20, 12, 30, 34, 30, 44], P.sh); ppoly(x, [22, 34, 76, 30, 76, 46, 22, 42], K.i3); }, function (x) { pr(x, 12, 16, 6, 2, P.accent); for (let i = 0; i < 5; i++) pd(x, 30 + i * 9, 37, K.b2); pline(x, 24, 40, 74, 44, K.i1, 1); });
      rigPiece(c, function (x) { pline(x, 82, 58, 76, 84, K.i3, 3); pline(x, 116, 58, 124, 84, K.i3, 3); pr(x, 64, 84, 78, 3, K.i4); ppoly(x, [142, 87, 148, 80, 150, 80, 150, 83, 146, 87], K.i4); }, null);
      rigPiece(c, function (x) { ppoly(x, [70, 32, 76, 28, 124, 28, 124, 58, 76, 58, 70, 52], P.main); ppoly(x, [74, 28, 80, 16, 118, 16, 122, 28], P.sh); pr(x, 84, 56, 28, 14, K.i2); pr(x, 64, 20, 14, 5, K.r2); },
        function (x) { pd(x, 72, 34, K.b2); pd(x, 72, 50, K.b2); pr(x, 64, 21, 3, 3, K.soot); });
      rigPiece(c, function (x) { ppoly(x, [122, 28, 138, 28, 152, 36, 158, 46, 154, 56, 122, 58], P.main); },
        function (x) { ppoly(x, [126, 31, 137, 31, 149, 38, 154, 46, 126, 46], K.soot); ppoly(x, [127, 32, 137, 32, 148, 39, 152, 45, 127, 45], K.t2); ppoly(x, [128, 33, 136, 33, 143, 37, 128, 37], K.cy); pr(x, 137, 32, 1, 14, K.soot); pd(x, 130, 34, K.cyh); pd(x, 131, 34, K.cyh); pr(x, 150, 50, 3, 3, K.am); pd(x, 150, 50, K.b4); pr(x, 126, 50, 20, 1, P.accent); });
      rigPiece(c, function (x) { pr(x, 96, 6, 4, 12, K.i4); pr(x, 92, 12, 12, 4, K.i3); pr(x, 94, 3, 8, 4, K.b2); pr(x, 14, 22, 3, 3, K.b3); }, null);
    },
    front: function (c, a) {
      const s2 = a.spin * 1.6, cx = 15, cy = 23; pring(c, cx, cy, 10, K.soot, 1); pring(c, cx, cy, 9, K.i5, 1); pline(c, cx + Math.cos(s2) * 9, cy + Math.sin(s2) * 9, cx - Math.cos(s2) * 9, cy - Math.sin(s2) * 9, K.soot, 3); pline(c, cx + Math.cos(s2) * 8, cy + Math.sin(s2) * 8, cx - Math.cos(s2) * 8, cy - Math.sin(s2) * 8, K.bone, 1); pr(c, cx - 1, cy - 1, 3, 3, K.b3);
      const mx = 98, my = 5, span = 86, sx = Math.round(Math.cos(a.spin) * span); pr(c, mx - span, my, span * 2 + 1, 1, K.i4); pr(c, mx - Math.abs(sx) - 1, my - 2, Math.abs(sx) * 2 + 3, 4, K.soot); pr(c, mx - Math.abs(sx), my - 1, Math.abs(sx) * 2 + 1, 1, K.bone); pr(c, mx - Math.abs(sx), my, Math.abs(sx) * 2 + 1, 1, K.i5);
    },
  },
};
function rigPaint() { return curPaint(); }
function rigSlots(ch, step) { return RIGS[ch].slots.filter(function (s) { return s.lv <= step; }); }
// Baked body: base hull + sockets + cowls + parts, at native scale. parts = [{id,x,y,rot}] in grid coords (the core has no cells).
function rigBake(ch, parts, step, skipKinds) {
  const R = RIGS[ch], P = rigPaint(), cv = makeCanvas(R.w, R.h), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  _rigW = R.w; _rigH = R.h;
  const bkey = 'rigbase|' + ch + '|' + (state.save.paint | 0);
  c.drawImage(spr(bkey, R.w, R.h, function (b) { R.base(b, P); }), 0, 0);
  const slots = rigSlots(ch, step), at = {}; for (let i = 0; i < slots.length; i++) at[slots[i].gx + ',' + slots[i].gy] = i;
  const fill = {};
  for (const p of parts) { if (p.id === 'core') continue; if (skipKinds && PARTS[p.id].slot !== 'int' && PARTS[p.id].slot !== 'ext') continue; for (const k of partCells(p.id, p.rot)) { const j = at[(p.x + k[0]) + ',' + (p.y + k[1])]; if (j != null) fill[j] = 1; } }
  for (let i = 0; i < slots.length; i++) { const s = slots[i]; if (!fill[i]) pxSocket(c, s.x, s.y, s.k, P); }
  const has = function (gx, gy) { const j = at[gx + ',' + gy]; return j != null && fill[j]; };
  for (let i = 0; i < slots.length; i++) { const s = slots[i]; if (fill[i]) pxCowl(c, s.x, s.y, { u: has(s.gx, s.gy - 1), d: has(s.gx, s.gy + 1), l: has(s.gx - 1, s.gy), r: has(s.gx + 1, s.gy) }, P); }
  for (const p of parts) { // the part sits inside its cowl: 8 px art centred in the 12 px block
    if (p.id === 'core') continue; if (skipKinds && PARTS[p.id].slot !== 'int' && PARTS[p.id].slot !== 'ext') continue;
    const s0 = slots[at[p.x + ',' + p.y]], bw = partBox(p.id, p.rot); if (!s0 && !rigPartPx(ch, step, p)) continue;
    const o = rigPartPx(ch, step, p); drawPartPx(c, p.id, o[0] + bw[0] * 2, o[1] + bw[1] * 2, p.rot, 1);
  }
  if (typeof finishPass === 'function') finishPass(cv, state.save.finish | 0, P);
  return { cv: cv, ch: ch, w: R.w, h: R.h };
}
// Top-left px of a part's bounding box on the rig canvas (from the socket under its minimum cell).
function rigPartPx(ch, step, p) {
  const slots = rigSlots(ch, step); let bx = 1e9, by = 1e9, found = false;
  for (const k of partCells(p.id, p.rot)) for (const s of slots) if (s.gx === p.x + k[0] && s.gy === p.y + k[1]) { found = true; const X = s.x - k[0] * BK, Y = s.y - k[1] * BK; if (X < bx) bx = X; if (Y < by) by = Y; }
  return found ? [bx, by] : null;
}
function bakeBody(st) { const G = gridGet(st.chassis); return rigBake(st.chassis, G.parts, gridStep()); }
function bakeBodyOf(G, noEdge) { return rigBake(G.ch, G.parts, gridStep(), noEdge); }

// ---- compositing: [behind] + baked body + live pixels + [front], rotated as one image; walker legs stay unrotated. ----
const MECH = { body: null, bc: null, cv: null, c: null, W: 340, H: 280, OX: 170, OY: 160 };
function mechCanvases() {
  if (MECH.cv) return;
  MECH.body = makeCanvas(MECH.W, MECH.H); MECH.bc = MECH.body.getContext('2d'); MECH.bc.imageSmoothingEnabled = false;
  MECH.cv = makeCanvas(MECH.W, MECH.H); MECH.c = MECH.cv.getContext('2d'); MECH.c.imageSmoothingEnabled = false;
}
// Walker legs: two-bone IK with hydraulic rams and big foot pads, hung from the hip plates under the deck.
function pxWalkerLegs(c, R, X0, Y0, G, a, far) {
  const P = rigPaint(), l1 = 31, l2 = 33, cs = Math.cos(-a.ang), sn = Math.sin(-a.ang);
  for (let i = 0; i < 2; i++) {
    const hx0 = R.legs[i] - R.ox + (far ? 6 : 0), hy0 = 3, hipX = X0 + hx0 * cs - hy0 * sn, hipY = Y0 + hx0 * sn + hy0 * cs;
    const ph = a.rot * 0.55 + i * Math.PI + (far ? Math.PI * 0.5 : 0), reach = hx0 * 1.25 + Math.cos(ph) * 15;
    let fx = X0 + reach, fy = Y0 + (a.footY ? a.footY(reach / AM) * AM : G) - Math.max(0, Math.sin(ph)) * 11;
    if (a.air) { fx = X0 + hx0 * 0.9 - 8; fy = Y0 + G * 0.62 + Math.sin(a.t * 3 + i) * 2; }
    let dx = fx - hipX, dy = fy - hipY, d = Math.hypot(dx, dy); const mx = l1 + l2 - 2; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; fx = hipX + dx; fy = hipY + dy; }
    const an = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), up = Math.cos(an + k) <= Math.cos(an - k) ? 1 : -1; // knee bends to the rear
    const kx = hipX + Math.cos(an + k * up) * l1, ky = Math.max(hipY + 4, hipY + Math.sin(an + k * up) * l1);
    const c1 = far ? K.i2 : K.i4, c2 = far ? K.i1 : K.i3;
    strut(c, hipX, hipY, kx, ky, far ? 4 : 6, c1); strut(c, kx, ky, fx, fy - 3, far ? 3 : 5, c2);
    pline(c, hipX + (kx - hipX) * 0.3 + 3, hipY + (ky - hipY) * 0.3, kx + 3, ky - 5, far ? K.b0 : K.b3, 1);
    if (!far) pline(c, hipX - 1, hipY, kx - 1, ky, K.i6, 1);
    pdisc(c, kx, ky, far ? 4 : 5, K.soot); pdisc(c, kx, ky, far ? 3 : 4, far ? P.sh : P.main); pd(c, Math.round(kx) - 1, Math.round(ky) - 2, far ? P.main : P.hi);
    pdisc(c, hipX, hipY, far ? 4 : 5, K.soot); pdisc(c, hipX, hipY, far ? 3 : 4, far ? K.i2 : K.i5);
    const FX = Math.round(fx), FY = Math.round(fy);
    pr(c, FX - 10, FY - 4, 22, 5, K.soot); pr(c, FX - 6, FY - 7, 13, 4, K.soot); pr(c, FX - 9, FY - 3, 20, 3, far ? K.i1 : K.i3); pr(c, FX - 5, FY - 6, 11, 3, far ? K.i2 : K.i4); pr(c, FX - 9, FY - 1, 20, 1, K.dk);
  }
}
// a = { t, rot (wheel/leg phase), spin (rotor), ang (tilt), air, footY(dxMetres) }. Returns MECH.cv with the pivot at OX,OY.
function mechCompose(ch, body, a, live) {
  mechCanvases(); const R = RIGS[ch], bc = MECH.bc, mc = MECH.c, OX = MECH.OX, OY = MECH.OY, X0 = OX - R.ox, Y0 = OY - R.oy;
  bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, MECH.W, MECH.H); bc.translate(X0, Y0);
  if (R.behind) R.behind(bc, a);
  if (body) bc.drawImage(body.cv, 0, 0);
  if (live) live(bc);
  if (R.front) R.front(bc, a);
  bc.setTransform(1, 0, 0, 1, 0, 0);
  mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, MECH.W, MECH.H); mc.imageSmoothingEnabled = false;
  const G = R.ground - R.oy;
  if (R.legs) { pxWalkerLegs(mc, R, OX, OY, G, a, true); pxWalkerLegs(mc, R, OX, OY, G, a, false); }
  if (a.ang) { mc.save(); mc.translate(OX, OY); mc.rotate(-a.ang); mc.drawImage(MECH.body, -OX, -OY); mc.restore(); } else mc.drawImage(MECH.body, 0, 0);
  return MECH.cv;
}
const _ma = { t: 0, rot: 0, spin: 0, ang: 0, air: false, footY: null };
function drawMech(c, r, sx, sy, z) { // sx,sy = logical screen position of the pivot (hull-bottom centre); z = logical px per metre
  const m = r.mech, st = r.stats, ch = st.chassis;
  m.sus = damp(m.sus, 0, 9, 1 / 60);
  const sq = motionOK() ? Math.round(m.sus * 2) : 0, air = !m.grounded; state.debug.sq = sq;
  m.rotorA = (m.rotorA || 0) + (ch === 'gyro' ? (m.thrusting ? 0.9 : air ? 0.6 : 0.35) : 0);
  _ma.t = state.t; _ma.rot = m.wheelRot; _ma.spin = m.rotorA; _ma.ang = Math.round(m.ang * 24) / 24; _ma.air = air;
  _ma.footY = (RIGS[ch].legs && !air) ? function (dxm) { return m.y - terrainH(m.x + dxm); } : null;
  const cv = mechCompose(ch, r.body, _ma, function (bc) { mechLivePx(bc, r); });
  if (m.hurtT > 0) m.hurtT -= 1 / 60;
  const k = z / 24;
  art(c, function (cc) { cc.drawImage(cv, Math.round(A(sx) - MECH.OX * k), Math.round(A(sy) + sq - MECH.OY * k), Math.round(MECH.W * k), Math.round(MECH.H * k)); });
}
// Live pixels on the body (rig canvas coords): turret barrels, wrecked/damaged blocks, hit flashes, shield arc.
function mechLivePx(c, r) {
  if (!r.parts) return;
  const m = r.mech, st = r.stats, R = RIGS[st.chassis];
  if (st.weapons) for (const W of st.weapons) {
    const p = r.parts[W.pi]; if (p.hp <= 0 || !p.px) continue;
    const cx = p.px[0] + 6, cy = p.px[1] + 6, a = -(p.aim || 0) + m.ang;
    if (p.kick > 0) p.kick -= 0.12;
    const len = (W.w.type === 'rail' || W.w.type === 'beam' ? 13 : 9) - (p.kick > 0 ? 2 : 0);
    pline(c, cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len, K.soot, 3); pline(c, cx, cy, cx + Math.cos(a) * (len - 1), cy + Math.sin(a) * (len - 1), W.w.kind === 'energy' ? K.cy : K.i6, 1);
    pr(c, cx - 2, cy - 2, 4, 4, K.soot); pr(c, cx - 1, cy - 1, 2, 2, K.b3);
  }
  for (const p of r.parts) {
    if (p.flash > 0) p.flash -= 1 / 60;
    if (!p.px || (p.hp >= p.max && p.flash <= 0)) continue;
    for (const q of p.pxs) {
      if (p.hp <= 0) { pchecker(c, q[0] + 1, q[1] + 1, BK - 2, BK - 2, K.soot); pline(c, q[0] + 2, q[1] + 2, q[0] + 9, q[1] + 9, K.red, 1); pline(c, q[0] + 9, q[1] + 2, q[0] + 2, q[1] + 9, K.red, 1); }
      else if (p.hp < p.max * 0.5) { pchecker(c, q[0] + 1, q[1] + 1, BK - 2, BK - 2, K.dk); pd(c, q[0] + 4, q[1] + 5, K.am); }
      if (p.flash > 0.08) pr(c, q[0], q[1], BK, BK, K.wh);
    }
  }
  if (r.shield > 0) { const cx = R.ox + 10, cy = R.oy - 20, on = r.shieldFlash > 0; if (on) r.shieldFlash -= 1 / 60; for (let i = -9; i <= 9; i++) { const a = i * 0.16; pr(c, Math.round(cx + Math.cos(a) * R.w * 0.5), Math.round(cy + Math.sin(a) * 40), on ? 2 : 1, 2, (i + (state.frame >> 3)) & 1 ? K.cy : K.cyh); } }
}
// Static preview at an integer scale k. x,y = art px of the pivot (hull-bottom centre).
function drawMechPreview(c, ch, x, y, k, body, t) {
  _ma.t = t; _ma.rot = t * 2; _ma.spin = t * 9; _ma.ang = 0; _ma.air = false; _ma.footY = null;
  const cv = mechCompose(ch, body, _ma, null);
  c.drawImage(cv, x - MECH.OX * k, y - MECH.OY * k, MECH.W * k, MECH.H * k);
}
function drawTitleMech(c, t) {
  const ch = state.save.chassis, st = computeStats(), key = ch + '|' + (state.save.paint | 0) + '|' + (state.save.finish | 0) + '|' + JSON.stringify(gridGet(ch).parts).length;
  if (!state.ui.titleBody || state.ui.titleKey !== key) { state.ui.titleBody = bakeBody(st); state.ui.titleKey = key; }
  const R = RIGS[ch], bob = motionOK() ? Math.round(Math.sin(t * 9)) : 0;
  art(c, function (cc) { drawMechPreview(cc, ch, 468, 304 + bob - (R.ground - R.oy) * 2, 2, state.ui.titleBody, t); });
}
// Test hook: animated-locomotion pixels that land inside any socket of a rig (must be 0: parts are never hidden).
function locoOverlap(ch) {
  const R = RIGS[ch]; let bad = 0;
  for (let k = 0; k < 6; k++) {
    _ma.t = k * 0.37; _ma.rot = k * 0.9; _ma.spin = k * 1.1; _ma.ang = 0; _ma.air = false; _ma.footY = null;
    mechCompose(ch, null, _ma, null);
    const d = MECH.c.getImageData(MECH.OX - R.ox, MECH.OY - R.oy, R.w, R.h).data;
    for (const s of R.slots) for (let j = 1; j < BK - 1; j++) for (let i = 1; i < BK - 1; i++) if (d[((s.y + j) * R.w + s.x + i) * 4 + 3] > 0) bad++;
  }
  return bad;
}
// QA sheet: every rig bare and with its current build, on a strip of pixel desert, at x3.
function rigSheet() {
  const Kx = 3, W = 1380, H = 330 * 6, cv = makeCanvas(W, H), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const sm = makeCanvas(W / Kx, H / Kx), s = sm.getContext('2d'); s.imageSmoothingEnabled = false;
  const bands = [K.v1, K.v2, K.v3, K.v4, K.v5, K.v6, K.v7, K.v7]; let row = 0; const save = state.save.chassis;
  for (const id of CHASSIS_ORDER) {
    const R = RIGS[id], y0 = row * 110, gy = y0 + 100;
    for (let b = 0; b < bands.length; b++) pr(s, 0, y0 + b * 13, W / Kx, 13, bands[b]);
    pr(s, 0, gy, W / Kx, 10, K.s3); pr(s, 0, gy, W / Kx, 1, K.soot); pr(s, 0, gy + 1, W / Kx, 2, K.s5); pr(s, 0, gy + 6, W / Kx, 4, K.s1);
    for (let col = 0; col < 2; col++) {
      state.save.chassis = id; const G = gridGet(id), body = rigBake(id, col ? G.parts : [], 4);
      _ma.t = 0.21 + col * 0.13; _ma.rot = 0.4 + col; _ma.spin = 0.3 + col * 0.4; _ma.ang = 0; _ma.air = false; _ma.footY = null;
      const m = mechCompose(id, body, _ma, null);
      s.drawImage(m, 115 + col * 230 - MECH.OX, gy - (R.ground - R.oy) - MECH.OY);
    }
    row++;
  }
  state.save.chassis = save; c.drawImage(sm, 0, 0, W, H);
  return cv.toDataURL('image/png');
}
