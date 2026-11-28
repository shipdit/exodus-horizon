// 06-pixel: native pixel-art rendering. The game draws into a 640x360 buffer (1 art px = 1.5 logical px; integer
// upscales at 720p/1080p/1440p) and is blitted with hard pixels. There is no post-process: all art is authored
// on the pixel grid with the painter below (integer rects, Bresenham lines, scanline discs/polys). Text is queued
// and drawn crisp on top.
const PIX = { s: 2 / 3, W: 640, H: 360, cv: null, c: null, q: [] };
const AM = 16; // art px per metre at zoom 1 (= 24 logical px)
// The whole game's palette: soot, iron, rust, brass, dust, smog, verdigris, blue steel, and a few signal colours.
const K = {
  soot: '#14110F', dk: '#241D1A', i0: '#2E2622', i1: '#3B302A', i2: '#4A4440', i3: '#5E5852', i4: '#7A726A', i5: '#9A9186', i6: '#BDB3A4', bone: '#DED3BF',
  r0: '#5A2E1E', r1: '#7A3B22', r2: '#9C4E28', r3: '#B8652E', r4: '#D08040',
  b0: '#6E5320', b1: '#8F6E28', b2: '#B58D32', b3: '#D9B24A', b4: '#F0D878',
  s0: '#6B5236', s1: '#8A6A42', s2: '#A8834E', s3: '#C49B5C', s4: '#D9B878', s5: '#EBD39A',
  v0: '#2B2238', v1: '#453352', v2: '#6B4560', v3: '#94566A', v4: '#C06A5A', v5: '#DE8C5A', v6: '#F0B470', v7: '#F7D8A0',
  g0: '#2C3524', g1: '#3E4A2E', g2: '#5E6B3A', g3: '#869048', g4: '#B4C060',
  t0: '#1F3B3A', t1: '#2E5A56', t2: '#458079', t3: '#6FB0A0',
  u0: '#1E2838', u1: '#26344A', u2: '#3A5070', u3: '#5A7A9C', u4: '#8FB0C8',
  cy: '#39E6F0', cyh: '#9FF4F7', am: '#FFB13B', red: '#D8402C', rdh: '#F0503C', mg: '#FF4FA3', wh: '#FFF6E4', ok: '#7BE36B',
};
function pixInit() {
  PIX.cv = makeCanvas(PIX.W, PIX.H); PIX.c = PIX.cv.getContext('2d'); PIX.c.imageSmoothingEnabled = false;
}
function pixBegin() {
  const c = PIX.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, PIX.W, PIX.H); c.setTransform(PIX.s, 0, 0, PIX.s, 0, 0); c.imageSmoothingEnabled = false;
  PIX.q.length = 0;
}
// Blit the layer drawn so far with hard pixels, then draw its queued text crisp.
function pixFlush() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(PIX.cv, 0, 0, canvas.width, canvas.height);
  const k = view.px / PIX.s;
  for (let i = 0; i < PIX.q.length; i++) {
    const q = PIX.q[i], m = q.m;
    ctx.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
    ctx.font = q.font; ctx.textAlign = q.align; ctx.textBaseline = 'middle'; ctx.globalAlpha = q.alpha;
    let y = q.y;
    for (let j = 0; j < q.lines.length; j++) {
      if (q.stroke) { ctx.lineWidth = q.strokeW; ctx.strokeStyle = q.stroke; ctx.lineJoin = 'round'; ctx.strokeText(q.lines[j], q.x, y); }
      ctx.fillStyle = q.color; ctx.fillText(q.lines[j], q.x, y); y += q.lh;
    }
  }
  ctx.globalAlpha = 1; PIX.q.length = 0;
  const c = PIX.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, PIX.W, PIX.H); c.setTransform(PIX.s, 0, 0, PIX.s, 0, 0);
}
// Run fn with the buffer in art-pixel coordinates (identity transform). Everything drawn inside must be integer-aligned.
function art(c, fn) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; fn(c); c.restore(); }
function A(v) { return Math.round(v * PIX.s); } // logical -> art px

// ---- the pixel painter (all coordinates are whole art pixels) ----
function pr(c, x, y, w, h, col) { if (w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); }
function pd(c, x, y, col) { c.fillStyle = col; c.fillRect(x | 0, y | 0, 1, 1); }
// Plate: 1 px soot outline with nicked corners, base fill, light on the top/left, shade on the bottom/right.
function pbox(c, x, y, w, h, base, hi, sh, o) {
  x |= 0; y |= 0; w |= 0; h |= 0; if (w < 3 || h < 3) { pr(c, x, y, w, h, base); return; }
  pr(c, x + 1, y, w - 2, h, K.soot); pr(c, x, y + 1, w, h - 2, K.soot);
  pr(c, x + 1, y + 1, w - 2, h - 2, base);
  if (hi) { pr(c, x + 1, y + 1, w - 2, 1, hi); pr(c, x + 1, y + 1, 1, h - 2, hi); }
  if (sh) { pr(c, x + 1, y + h - 2, w - 2, 1, sh); pr(c, x + w - 2, y + 1, 1, h - 2, sh); }
  if (o && o.rivets && w >= 7 && h >= 7) { const rc = o.rivets === true ? K.soot : o.rivets; pd(c, x + 2, y + 2, rc); pd(c, x + w - 3, y + 2, rc); pd(c, x + 2, y + h - 3, rc); pd(c, x + w - 3, y + h - 3, rc); }
}
function pline(c, x0, y0, x1, y1, col, th) { // Bresenham with a square brush
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); th = th || 1;
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, o = (th - 1) >> 1; let err = dx - dy, n = 0;
  c.fillStyle = col;
  while (n++ < 2000) { c.fillRect(x0 - o, y0 - o, th, th); if (x0 === x1 && y0 === y1) break; const e2 = err * 2; if (e2 > -dy) { err -= dy; x0 += sx; } if (e2 < dx) { err += dx; y0 += sy; } }
}
function pdisc(c, cx, cy, r, col) { // filled circle by scanline spans
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r); c.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35); c.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); }
}
function pring(c, cx, cy, r, col, th) { // circle outline, th px thick
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r); th = th || 1; c.fillStyle = col; const ri = r - th;
  for (let dy = -r; dy <= r; dy++) {
    const ho = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35), hi2 = Math.abs(dy) > ri ? -1 : Math.floor(Math.sqrt(ri * ri - dy * dy) + 0.35);
    if (hi2 < 0) c.fillRect(cx - ho, cy + dy, ho * 2 + 1, 1); else { c.fillRect(cx - ho, cy + dy, ho - hi2, 1); c.fillRect(cx + hi2 + 1, cy + dy, ho - hi2, 1); }
  }
}
function ppoly(c, pts, col) { // scanline polygon fill; pts = [x0,y0,x1,y1,...]
  let y0 = 1e9, y1 = -1e9; const n = pts.length >> 1;
  for (let i = 0; i < n; i++) { const y = pts[i * 2 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  y0 = Math.ceil(y0 - 0.5); y1 = Math.floor(y1 - 0.5); c.fillStyle = col; const xs = [];
  for (let y = y0; y <= y1; y++) {
    xs.length = 0; const sy = y + 0.5;
    for (let i = 0; i < n; i++) { const ax = pts[i * 2], ay = pts[i * 2 + 1], j = (i + 1) % n, bx = pts[j * 2], by = pts[j * 2 + 1]; if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + (sy - ay) / (by - ay) * (bx - ax)); }
    xs.sort(function (a, b) { return a - b; });
    for (let k = 0; k + 1 < xs.length; k += 2) { const xa = Math.round(xs[k]), xb = Math.round(xs[k + 1]); if (xb > xa) c.fillRect(xa, y, xb - xa, 1); }
  }
}
// Deterministic grime: rust specks and streaks inside a rect.
function prust(c, x, y, w, h, seed, amt) {
  const n = Math.max(1, Math.round(w * h * (amt || 0.03))), gco = c.globalCompositeOperation;
  c.globalCompositeOperation = 'source-atop'; // rust only lands on metal, never on the empty pixels beside a sloped edge
  for (let i = 0; i < n; i++) {
    const hx = hash2(seed + i * 7, 3), hy = hash2(seed + i * 13, 5), px = x + 1 + Math.floor(hx * (w - 2)), py = y + 1 + Math.floor(hy * (h - 2));
    pd(c, px, py, hy < 0.5 ? K.r2 : K.r1); if (hx < 0.4 && py + 2 < y + h) { pd(c, px, py + 1, K.r1); if (hx < 0.2 && py + 3 < y + h) pd(c, px, py + 2, K.r0); }
  }
  c.globalCompositeOperation = gco;
}
// Deliberate 2-colour checker transition (hand-dither) used for sky bands and strata edges.
function pchecker(c, x, y, w, h, col) { c.fillStyle = col; for (let j = 0; j < h; j++) for (let i = (j & 1); i < w; i += 2) c.fillRect(x + i, y + j, 1, 1); }
// Sprite cache: bake once at native resolution, draw with hard pixels.
const _spr = new Map();
function spr(key, w, h, fn) {
  let cv = _spr.get(key); if (cv) return cv;
  cv = makeCanvas(w, h); const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; fn(c, w, h);
  if (_spr.size > 600) _spr.clear();
  _spr.set(key, cv); return cv;
}
function sprClear() { _spr.clear(); }
// Draw a sprite centred at art px (x,y), optionally rotated/scaled/flipped, always with nearest sampling.
function drawSpr(c, cv, x, y, o) {
  o = o || {}; const sc = o.scale || 1;
  if (!o.rot && sc === 1 && !o.flip) { c.drawImage(cv, Math.round(x - (o.ax == null ? cv.width / 2 : o.ax)), Math.round(y - (o.ay == null ? cv.height / 2 : o.ay))); return; }
  c.save(); c.translate(Math.round(x), Math.round(y)); if (o.rot) c.rotate(o.rot); c.scale(o.flip ? -sc : sc, sc);
  c.drawImage(cv, -(o.ax == null ? cv.width / 2 : o.ax), -(o.ay == null ? cv.height / 2 : o.ay)); c.restore();
}

// ---- tiny hand-placed bitmaps (icons). rows: strings; pal maps a char to a colour; '.' is empty. ----
const _bmp = new Map();
function bmp(key, rows, pal) {
  let cv = _bmp.get(key); if (cv) return cv;
  cv = makeCanvas(rows[0].length, rows.length); const g = cv.getContext('2d');
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) { const col = pal[rows[y][x]]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } }
  _bmp.set(key, cv); return cv;
}
// Draw a bitmap centred on logical (cx, cy) at k art px per bitmap px, snapped to the art grid.
function drawBmp(c, cv, cx, cy, k) {
  k = Math.max(1, Math.round(k || 1)); const u = k / PIX.s, w = cv.width * u, h = cv.height * u, sm = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false; c.drawImage(cv, _snap(cx - w / 2), _snap(cy - h / 2), w, h); c.imageSmoothingEnabled = sm;
}
// Stepped half-disc hanging below y (awning scallops, bunting).
function pxScallop(c, cx, y, r, col) {
  const u = 1 / PIX.s, R = Math.round(r * PIX.s); c.fillStyle = col;
  for (let j = 0; j < R; j += 2) { const hw = Math.round(Math.sqrt(R * R - j * j) / 2) * 2; c.fillRect(_snap(cx) - hw * u, _snap(y) + j * u, hw * 2 * u, 2 * u); }
}

// Remove every pixel group that is not attached to the largest one. Nothing floats, wreckage included.
function pxDropLoose(cv) {
  const w = cv.width, h = cv.height, c = cv.getContext('2d'), img = c.getImageData(0, 0, w, h), d = img.data, lab = new Int32Array(w * h), size = [0], st = [];
  for (let i = 0; i < w * h; i++) {
    if (lab[i] || d[i * 4 + 3] < 40) continue;
    const id = size.length; size.push(0); lab[i] = id; st.push(i);
    while (st.length) { const k = st.pop(), x = k % w, y = (k / w) | 0; size[id]++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (!lab[j] && d[j * 4 + 3] >= 40) { lab[j] = id; st.push(j); } } }
  }
  let big = 1; for (let i = 2; i < size.length; i++) if (size[i] > size[big]) big = i;
  if (size.length <= 2) return;
  for (let i = 0; i < w * h; i++) if (lab[i] && lab[i] !== big) d[i * 4 + 3] = 0;
  c.putImageData(img, 0, 0);
}
