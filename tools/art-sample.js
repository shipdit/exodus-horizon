// ART SAMPLE (mockup, not wired into the game). Draws ONE 640x360 scene to show a proposed art direction:
//   1. one light, from the upper left, on everything;
//   2. every material is a 5-step ramp that shifts hue (cool shadows, warm lights);
//   3. one palette for rig, world and HUD;
//   4. all text is a bitmap pixel font drawn in the same buffer as the art.
// Run with: node tools/art-sample.cjs   ->   qa/art-sample.png (2x upscale, hard pixels)
/* eslint-disable */
function artSample() {
  const W = 640, H = 360, buf = new Uint8ClampedArray(W * H * 4);
  const rgb = function (h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const _c = {}; function C(h) { return _c[h] || (_c[h] = rgb(h)); }
  function P(x, y, h) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const c = C(h), i = (y * W + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; }
  function R(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x + i, y + j, col); }
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function dith(x, y, t) { return (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < t; }
  function hash(a, b) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  // ---------------- palette: one set of ramps, dark -> light, hue shifts cool -> warm ----------------
  const INK = '#0e0b14';
  const RAMP = {
    OL: ['#181c20', '#2a3528', '#44532c', '#6c7636', '#a6a458'],   // painted hull
    ST: ['#191a26', '#363a4a', '#5c6272', '#8f96a2', '#cfd3d6'],   // bare steel
    DK: ['#0e0c14', '#1b1922', '#2b2833', '#423e4c', '#5f5a68'],   // rubber, track, soot
    RU: ['#2a1218', '#5a221c', '#8e3c1e', '#bf6426', '#e89a44'],   // rust, hot metal
    BR: ['#3a2212', '#724a16', '#b07c20', '#e0b63c', '#fbe98a'],   // brass, fuel amber
    GL: ['#0c1c2e', '#14465a', '#2a8c98', '#62d4d4', '#d2fcf4'],   // glass, coolant, glow
    SA: ['#2e1c2c', '#5a3438', '#8c5a40', '#c08c52', '#f0cc84'],   // sand and dirt
  };
  const SKY = ['#15142c', '#231b42', '#3c2654', '#68345e', '#9c485a', '#cf6c4c', '#eda04e', '#f8d27a'];
  const HORIZON = 236;

  // ---------------- sky: banded dusk with short dithered joins ----------------
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = Math.min(0.999, y / HORIZON) * (SKY.length - 1), i = Math.floor(f), fr = Math.max(0, Math.min(1, (f - i - 0.3) / 0.4));
    P(x, y, dith(x, y, fr) ? SKY[Math.min(SKY.length - 1, i + 1)] : SKY[i]);
  }
  for (let i = 0; i < 46; i++) { const x = (hash(i, 1) * W) | 0, y = (hash(i, 2) * 74) | 0; P(x, y, hash(i, 3) < 0.25 ? '#b9a6d6' : '#6c5a90'); }
  // sun, upper left: this is the light for the whole picture
  const SX = 112, SY = 150;
  for (let y = -40; y <= 40; y++) for (let x = -40; x <= 40; x++) { const d = Math.hypot(x, y); if (d < 27) P(SX + x, SY + y, d < 23 ? '#fff4c2' : '#ffe08e'); else if (d < 31) P(SX + x, SY + y, '#f8c66c'); else if (d < 37 && ((y & 1) === 0)) P(SX + x, SY + y, '#eda04e'); }
  for (const q of [[-6, 96], [3, 70], [9, 44]]) R(SX - q[1] / 2, SY + 14 + q[0] + (q[0] > 0 ? 6 : 0), q[1], 1, SKY[5]); // thin haze bars across the lower disc
  // long cloud bars, lit from below
  const clouds = [[40, 58, 150], [250, 44, 210], [470, 70, 150], [330, 96, 120], [10, 104, 90], [520, 118, 110]];
  for (const c of clouds) for (let x = 0; x < c[2]; x++) { const t = x / c[2], hgt = Math.round(1 + 3 * Math.sin(Math.PI * t) + hash(x >> 3, c[1]) * 1.5); for (let j = 0; j < hgt; j++) P(c[0] + x, c[1] - j, j === 0 ? (c[1] > 90 ? '#f0a860' : '#c06a5a') : (c[1] > 90 ? '#8a4a5c' : '#4c2e54')); }

  // ---------------- background: silhouettes, quieter the farther away, rim-lit from the left ----------------
  function layer(maskFn, fill, rim, haze, base) {
    const m = new Uint8Array(W * H);
    maskFn(function (x, y) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) m[y * W + x] = 1; });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!m[y * W + x]) continue;
      const up = y > 0 && m[(y - 1) * W + x], lf = x > 0 && m[y * W + x - 1];
      let col = (!up || !lf) && rim ? rim : fill;
      if (haze && y > base - 9 && dith(x, y, (y - (base - 9)) / 14)) col = haze;
      P(x, y, col);
    }
  }
  function fillPoly(put, pts) { let y0 = 1e9, y1 = -1e9; for (let i = 1; i < pts.length; i += 2) { y0 = Math.min(y0, pts[i]); y1 = Math.max(y1, pts[i]); } for (let y = Math.floor(y0); y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i += 2) { const xa = pts[i], ya = pts[i + 1], xb = pts[(i + 2) % pts.length], yb = pts[(i + 3) % pts.length]; if ((ya <= y && yb > y) || (yb <= y && ya > y)) xs.push(xa + (y - ya) / (yb - ya) * (xb - xa)); } xs.sort(function (a, b) { return a - b; }); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) put(x, y); } }
  function fillRect(put, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j); }
  function lineM(put, x0, y0, x1, y1, th) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) put(x + a, y + b); } }
  // far mesas
  layer(function (put) { fillPoly(put, [0, 240, 0, 212, 40, 206, 70, 190, 150, 188, 176, 204, 240, 210, 300, 200, 330, 180, 420, 178, 440, 196, 520, 204, 580, 192, 640, 190, 640, 240]); }, '#b8705c', '#dc9462', null, 0);
  // middle distance: dead industry
  layer(function (put) {
    fillPoly(put, [0, 250, 0, 226, 60, 222, 140, 228, 230, 224, 330, 230, 430, 222, 540, 228, 640, 222, 640, 250]);          // far dune line
    lineM(put, 40, 228, 52, 150, 2); lineM(put, 70, 228, 56, 150, 2); for (let k = 0; k < 6; k++) { lineM(put, 42 + k * 2, 216 - k * 12, 68 - k * 2, 204 - k * 12, 1); lineM(put, 68 - k * 2, 216 - k * 12, 42 + k * 2, 204 - k * 12, 1); } fillRect(put, 44, 148, 22, 3); fillRect(put, 34, 160, 42, 2); // lattice pylon
    lineM(put, 76, 161, 128, 172, 1); lineM(put, 128, 172, 162, 160, 1);                                                    // sagging wire to the tower
    fillPoly(put, [150, 230, 150, 180, 158, 176, 158, 168, 172, 168, 172, 182, 186, 186, 186, 230]); fillRect(put, 162, 158, 3, 12); // broken tower
    fillRect(put, 330, 150, 7, 80); fillRect(put, 344, 166, 6, 64); fillRect(put, 326, 148, 15, 3);                           // stacks
    fillPoly(put, [404, 232, 404, 204, 430, 204, 436, 190, 470, 190, 474, 204, 560, 204, 572, 216, 572, 232]);                // derelict hauler body
    for (let k = 0; k < 6; k++) { const cx = 420 + k * 28; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 81) put(cx + x, 232 + y); }
    lineM(put, 470, 192, 596, 132, 4); lineM(put, 596, 134, 596, 176, 1); fillRect(put, 592, 176, 9, 6); lineM(put, 470, 192, 520, 196, 2); lineM(put, 520, 196, 548, 154, 2); // crane boom, cable, hook, stays
  }, '#4a2e48', '#a25e5c', '#7a4650', 240);

  // ---------------- ground: one dune, lit crest, strata, a few readable stones ----------------
  function gy(x) { const a = 270 + 7 * Math.sin((x + 40) / 86) + 3 * Math.sin(x / 31 + 1.3), t = x < 150 ? Math.max(0, (x - 90) / 60) : x > 400 ? Math.max(0, 1 - (x - 400) / 70) : 1, s = t * t * (3 - 2 * t); return Math.round(a + (270 - a) * s); }
  const S = RAMP.SA;
  function my(x) { return Math.round(252 + 5 * Math.sin((x + 200) / 70) + 3 * Math.sin(x / 23)); }
  for (let x = 0; x < W; x++) { const g = my(x), lit = my(x + 3) < my(x - 3); for (let y = g; y < 300; y++) { const d = y - g; P(x, y, d === 0 ? (lit ? S[4] : S[3]) : d < 3 ? (lit ? S[3] : S[2]) : dith(x, y, (d - 6) / 8) ? S[1] : S[2]); } } // middle dune, a step darker than the road
  for (let x = 0; x < W; x++) {
    const g = gy(x), lit = gy(x + 3) <= gy(x - 3); // rising toward the right = facing the sun
    for (let y = g; y < H; y++) {
      const d = y - g; let col;
      if (d === 0) col = lit ? '#fbe6a4' : S[4]; else if (d < 4) col = lit ? S[4] : S[3]; else if (d < 15) col = dith(x, y, (d - 9) / 6) ? S[2] : S[3];
      else if (d < 38) col = dith(x, y, (d - 28) / 10) ? S[1] : S[2]; else if (d < 62) col = dith(x, y, (d - 50) / 12) ? S[0] : S[1]; else col = S[0];
      P(x, y, col);
    }
  }
  for (let k = 0; k < 150; k++) { // wind ripples: short dashes that follow the surface, one shade down
    const x = (hash(k, 11) * W) | 0, d = 5 + ((hash(k, 12) * 46) | 0), len = 3 + ((hash(k, 13) * 6) | 0), col = d < 15 ? S[2] : d < 38 ? S[1] : S[0];
    for (let i = 0; i < len; i++) P(x + i, gy(x + i) + d, col);
  }
  function stone(x, w, h) { const g = gy(x) - h + 2; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = (j === 0 && (i === 0 || i === w - 1)); if (e) continue; P(x + i, g + j, j === 0 || i === 0 ? '#b7a3a0' : (j === h - 1 || i === w - 1) ? '#3a2c3c' : '#6e5c68'); } for (let i = 1; i < w + 3; i++) if (dith(x + i, g + h, 0.6)) P(x + i + 2, g + h, S[2]); }
  stone(58, 7, 4); stone(442, 11, 6); stone(457, 5, 3); stone(566, 7, 4); stone(22, 4, 3);
  (function scrap() { const g = gy(500); for (let y = -8; y <= 2; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y); if (d > 8.4 || d < 4.5) continue; P(500 + x, g + y, d > 7.2 ? INK : (x + y < -3 ? RAMP.ST[3] : x + y > 4 ? RAMP.ST[1] : RAMP.ST[2])); } for (let i = 0; i < 26; i++) { P(520 + i, g - 5 + (i >> 2), RAMP.RU[3]); P(520 + i, g - 4 + (i >> 2), RAMP.RU[2]); P(520 + i, g - 3 + (i >> 2), RAMP.RU[0]); } })();
  for (let x = 96; x < 196; x += 6) { R(x, 271, 3, 1, S[2]); R(x + 1, 272, 3, 1, S[3]); R(x + 2, 276, 3, 1, S[2]); } // tread marks behind the crawler
  function tuft(x) { const g = gy(x); for (const q of [[-2, 5], [0, 7], [2, 4], [4, 6]]) for (let j = 0; j < q[1]; j++) P(x + q[0] + (j > q[1] - 3 ? (q[0] < 1 ? -1 : 1) : 0), g - j, j > q[1] - 2 ? '#8c5a40' : '#4a2c34'); }
  tuft(96); tuft(424); tuft(512); tuft(608);

  // ---------------- the rig: drawn as material + light level, coloured from the ramps at the end ----------------
  const RW = 210, RH = 130, MX = 22, MY = 30, rm = new Uint8Array(RW * RH), rl = new Int8Array(RW * RH), MID = ['', 'OL', 'ST', 'DK', 'RU', 'BR', 'GL', 'SA'];
  const OL = 1, ST = 2, DK = 3, RU = 4, BR = 5, GL = 6, SA = 7;
  function s(x, y, m, l) { x = (x | 0) + MX; y = (y | 0) + MY; if (x < 0 || y < 0 || x >= RW || y >= RH) return; rm[y * RW + x] = m; rl[y * RW + x] = l < 0 ? 0 : l > 4 ? 4 : l; }
  function has(x, y) { x += MX; y += MY; return x >= 0 && y >= 0 && x < RW && y < RH && rm[y * RW + x] !== 0; }
  function lv(x, y, d) { x = (x | 0) + MX; y = (y | 0) + MY; if (x < 0 || y < 0 || x >= RW || y >= RH || !rm[y * RW + x]) return; const v = rl[y * RW + x] + d; rl[y * RW + x] = v < 0 ? 0 : v > 4 ? 4 : v; }
  function r(x, y, w, h, m, l) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s(x + i, y + j, m, l); }
  function sh(x, y, w, h, d) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) lv(x + i, y + j, d); }
  function ln(x0, y0, x1, y1, m, l) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0 || 1; for (let i = 0; i <= n; i++) s(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), m, l); }
  function polyL(pts, m, fn) { fillPoly(function (x, y) { const v = fn(x, y), b = Math.floor(v); s(x, y, m, b + (dith(x, y, (v - b - 0.25) / 0.5) ? 1 : 0)); }, pts); }
  // a raised plate: lit top and left edges, shaded bottom and right
  function plate(x, y, w, h, m, l) { r(x, y, w, h, m, l); r(x, y, w, 1, m, l + 1); r(x, y, 1, h, m, l + 1); r(x, y + h - 1, w, 1, m, l - 1); r(x + w - 1, y, 1, h, m, l - 1); s(x, y, m, l + 2); s(x + w - 1, y + h - 1, m, l - 2); }
  // a dished wheel: bright rim on the lit side, the dish shaded the other way, raised hub
  function wheel(cx, cy, rad, hub) {
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      const d = Math.hypot(x, y); if (d > rad + 0.3) continue;
      const a = (-x - y) / (d || 1) / 1.414; // +1 facing the light
      if (d > rad - 1.4) s(cx + x, cy + y, DK, a > 0.5 ? 3 : a > -0.2 ? 2 : 1);                 // tyre
      else if (d > rad - 2.6) s(cx + x, cy + y, ST, a > 0.45 ? 3 : a > -0.4 ? 2 : 1);           // rim
      else s(cx + x, cy + y, ST, a > 0.2 ? 0 : a < -0.5 ? 2 : 1);                              // dish: dark under the lit rim, a little bounce light low right
    }
    if (rad >= 8) for (let k = 0; k < 5; k++) { const an = k * 1.2566 + 0.4; s(Math.round(cx + Math.cos(an) * (rad - 4.6)), Math.round(cy + Math.sin(an) * (rad - 4.6)), ST, 3); }
    const hr = hub || 2; for (let y = -hr; y <= hr; y++) for (let x = -hr; x <= hr; x++) if (x * x + y * y <= hr * hr) s(cx + x, cy + y, ST, x + y < 0 ? 3 : 2);
    s(cx, cy, RU, 3); s(cx - 1, cy - 1, ST, 4);
  }

  // --- running gear ---
  for (let y = 57; y <= 84; y++) { const ins = y < 62 ? 62 - y : y > 79 ? y - 79 : 0; for (let x = 12 + ins; x <= 148 - ins; x++) { const edge = y < 60 || y > 81 || x < 15 + ins || x > 145 - ins; s(x, y, DK, edge ? 2 : 0); } }
  for (let x = 16; x < 146; x += 5) { r(x, 57, 2, 1, DK, 1); r(x + 2, 57, 3, 1, DK, 3); r(x, 60, 5, 1, DK, 1); }          // top run: lugs catching light, under-edge shadow
  for (let x = 17; x < 145; x += 5) { r(x, 84, 3, 1, DK, 0); r(x + 3, 84, 2, 1, DK, 2); r(x, 81, 5, 1, DK, 1); }          // bottom run on the ground
  for (let y = 62; y < 80; y += 4) { s(12, y, DK, 4); s(13, y + 1, DK, 3); s(148, y, DK, 0); s(147, y + 2, DK, 1); }      // end lugs: lit rear, dark front
  for (let i = 0; i < 5; i++) { const x = 43 + i * 19; ln(x, 66, x + 9, 73, ST, 1); ln(x + 18, 66, x + 10, 73, ST, 1); r(x + 7, 64, 5, 3, ST, 2); r(x + 7, 64, 5, 1, ST, 3); } // bogies
  for (const x of [52, 90, 128]) wheel(x, 63, 2, 1);
  wheel(25, 70, 10, 3); wheel(136, 69, 9, 3);
  for (let i = 0; i < 6; i++) wheel(44 + i * 15, 74, 6, 2);
  for (let k = 0; k < 8; k++) { const an = k * 0.785 + 0.2; s(Math.round(25 + Math.cos(an) * 11), Math.round(70 + Math.sin(an) * 11), ST, Math.cos(an) + Math.sin(an) < 0 ? 3 : 1); } // sprocket teeth

  // --- hull: one lit box. deck edge bright, side falling into shadow, glacis turned away from the light ---
  polyL([20, 30, 138, 30, 149, 44, 143, 57, 20, 57], OL, function (x, y) { const front = x - (131 + (y - 30) * 0.5); let v = 3.5 - (y - 30) * 0.085; if (front > 0) v -= 0.5 + front * 0.14; return v; });
  r(20, 30, 118, 1, OL, 4); r(20, 31, 118, 1, OL, 3); r(20, 30, 1, 27, OL, 3); r(20, 56, 123, 1, OL, 0);                // deck highlight, rear rim, underside
  ln(139, 31, 149, 44, OL, 3); ln(148, 46, 143, 56, OL, 0);                                                              // glacis ridge and chin
  // mudguard over the track, hazard-striped nose, and its shadow on the tread
  r(10, 54, 134, 1, OL, 4); r(10, 55, 136, 1, OL, 2); r(10, 56, 138, 1, OL, 0); s(9, 55, OL, 3);
  for (let k = 0; k < 4; k++) { r(132 + k * 4, 55, 2, 1, BR, 3); r(134 + k * 4, 55, 2, 1, DK, 1); }
  // --- casemate and cupola, each with its own lit top and shaded forward face ---
  polyL([46, 18, 124, 18, 131, 30, 46, 30], OL, function (x, y) { const front = x - (118 + (y - 18) * 0.55); return 3.4 - (y - 18) * 0.11 - (front > 0 ? 0.7 + front * 0.2 : 0); });
  r(46, 18, 78, 1, OL, 4); r(46, 19, 78, 1, OL, 3); r(46, 18, 1, 12, OL, 3); ln(125, 19, 131, 30, OL, 1);
  polyL([58, 6, 100, 6, 107, 18, 58, 18], OL, function (x, y) { const front = x - (94 + (y - 6) * 0.55); return 3.5 - (y - 6) * 0.12 - (front > 0 ? 0.8 + front * 0.2 : 0); });
  r(58, 6, 42, 1, OL, 4); r(58, 7, 42, 1, OL, 3); r(58, 6, 1, 12, OL, 3); ln(101, 7, 107, 18, OL, 1);
  r(47, 30, 84, 1, OL, 1); r(132, 31, 6, 1, OL, 3); r(59, 18, 48, 1, OL, 1); r(108, 19, 16, 1, OL, 3);                  // cast shadows where one mass sits on the next; lit ledges beside them

  // --- sockets: flush armour panels. a seam and a bevel, no symbols during a run ---
  const slots = [[62, 8], [74, 8], [86, 8], [50, 20], [62, 20], [74, 20], [86, 20], [98, 20], [110, 20], [38, 32], [50, 32], [62, 32], [74, 32], [86, 32], [98, 32], [110, 32], [122, 32], [26, 32], [38, 44], [50, 44], [62, 44], [74, 44], [86, 44], [98, 44], [110, 44], [122, 44], [26, 44]];
  for (const q of slots) { sh(q[0] + 11, q[1], 1, 12, -1); sh(q[0], q[1] + 11, 12, 1, -1); s(q[0] + 1, q[1] + 1, OL, 0); s(q[0] + 9, q[1] + 1, OL, 0); } // seam lines and two bolt holes per panel

  // --- mounted blocks. each is a small lit object that stands off the panel and drops a shadow down-right ---
  function drop(x, y, w, h) { sh(x + 2, y + h, w - 1, 1, -1); sh(x + w, y + 2, 1, h - 1, -1); }
  function armor(x, y) { plate(x + 1, y + 1, 10, 10, ST, 2); r(x + 2, y + 2, 8, 1, ST, 3); for (const b of [[3, 3], [8, 3], [3, 8], [8, 8]]) { s(x + b[0], y + b[1], ST, 4); s(x + b[0] + 1, y + b[1] + 1, ST, 0); } s(x + 5, y + 7, ST, 4); s(x + 6, y + 6, ST, 4); s(x + 7, y + 5, ST, 3); s(x + 2, y + 9, RU, 2); s(x + 3, y + 9, RU, 3); s(x + 2, y + 10, RU, 1); s(x + 9, y + 6, RU, 2); s(x + 9, y + 7, RU, 1); drop(x + 1, y + 1, 10, 10); }
  function jerry(x, y) { plate(x + 2, y + 2, 8, 9, BR, 2); r(x + 3, y + 3, 1, 7, BR, 3); for (let i = 0; i < 4; i++) { s(x + 4 + i, y + 4 + i, BR, 1); s(x + 7 - i, y + 4 + i, BR, 1); } r(x + 3, y, 3, 2, ST, 2); s(x + 3, y, ST, 4); r(x + 6, y + 1, 3, 1, DK, 2); r(x + 1, y + 8, 10, 1, DK, 1); s(x + 6, y + 8, ST, 4); drop(x + 2, y + 2, 8, 9); }
  function engine(x, y) { plate(x + 1, y + 6, 22, 5, ST, 1); for (const hx of [2, 9, 16]) { plate(x + hx, y + 1, 6, 6, ST, 2); r(x + hx + 1, y + 3, 4, 1, ST, 1); r(x + hx + 1, y + 5, 4, 1, ST, 1); s(x + hx + 2, y, BR, 4); s(x + hx + 3, y, BR, 2); } r(x + 1, y + 7, 21, 1, RU, 3); r(x + 1, y + 8, 21, 1, RU, 1); for (const hx of [4, 11, 18]) s(x + hx, y + 7, RU, 4); r(x + 19, y + 8, 4, 3, DK, 1); s(x + 20, y + 9, BR, 4); s(x + 21, y + 10, BR, 2); drop(x + 1, y + 1, 22, 10); }
  function coil(x, y) { plate(x + 2, y + 9, 8, 2, DK, 2); for (const cy of [3, 5, 7]) { r(x + 3, y + cy, 6, 1, BR, 3); s(x + 3, y + cy, BR, 4); s(x + 8, y + cy, BR, 1); r(x + 4, y + cy + 1, 4, 1, BR, 1); } r(x + 4, y + 2, 4, 1, ST, 3); s(x + 5, y + 1, GL, 4); s(x + 6, y + 1, GL, 4); s(x + 4, y + 1, GL, 2); s(x + 7, y + 1, GL, 2); s(x + 5, y, GL, 3); s(x + 6, y, GL, 2); drop(x + 2, y + 2, 8, 9); }
  function radiator(x, y) { plate(x + 1, y + 1, 10, 10, ST, 1); for (let i = 0; i < 4; i++) { r(x + 2 + i * 2, y + 2, 1, 7, ST, 3); r(x + 3 + i * 2, y + 2, 1, 7, DK, 0); s(x + 2 + i * 2, y + 2, ST, 4); } r(x + 2, y + 9, 8, 1, GL, 2); s(x + 3, y + 9, GL, 4); s(x + 7, y + 9, GL, 3); drop(x + 1, y + 1, 10, 10); }
  function turret(x, y) { plate(x + 2, y + 8, 8, 3, ST, 1); r(x + 4, y + 2, 4, 1, ST, 4); r(x + 3, y + 3, 6, 5, ST, 2); r(x + 3, y + 3, 6, 1, ST, 3); r(x + 3, y + 3, 1, 5, ST, 3); r(x + 8, y + 4, 1, 4, ST, 1); r(x + 3, y + 7, 6, 1, ST, 1); r(x + 8, y + 4, 6, 1, ST, 4); r(x + 8, y + 5, 6, 1, ST, 2); r(x + 8, y + 6, 6, 1, DK, 1); s(x + 13, y + 5, DK, 0); s(x + 5, y + 5, RU, 4); s(x + 6, y + 5, RU, 2); drop(x + 2, y + 3, 8, 8); }
  function harpoon(x, y) { wheel(x + 4, y + 7, 3, 1); plate(x + 5, y + 2, 6, 4, ST, 2); r(x + 6, y + 4, 4, 1, DK, 0); s(x + 11, y + 3, ST, 4); s(x + 12, y + 3, ST, 4); s(x + 11, y + 2, ST, 3); s(x + 11, y + 4, ST, 2); ln(x + 6, y + 6, x + 8, y + 9, DK, 1); r(x + 8, y + 9, 3, 2, BR, 2); s(x + 8, y + 9, BR, 4); drop(x + 5, y + 2, 6, 4); }
  function thruster(x, y) { plate(x + 6, y + 3, 5, 6, ST, 2); const rows = [[5, 3, 8], [4, 2, 9], [3, 2, 9], [2, 1, 10], [1, 1, 10]]; for (const q of rows) for (let yy = q[1]; yy <= q[2]; yy++) s(x + q[0], y + yy, ST, yy === q[1] ? 4 : yy < q[1] + 3 ? 3 : yy > q[2] - 2 ? 1 : 2); r(x, y + 1, 1, 10, DK, 1); r(x, y + 3, 1, 6, RU, 2); s(x, y + 5, RU, 4); s(x, y + 6, BR, 4); s(x + 1, y + 10, RU, 1); s(x + 2, y + 10, RU, 2); r(x + 7, y + 5, 3, 1, DK, 0); }
  function cab(x, y) { plate(x, y + 1, 24, 11, OL, 2); r(x + 1, y + 2, 22, 1, OL, 3); const ws = [[3, 18], [4, 19], [5, 20], [6, 21], [7, 21]]; for (const q of ws) for (let xx = 10; xx <= q[1]; xx++) s(x + xx, y + q[0], GL, 1); r(x + 9, y + 2, 14, 1, DK, 0); r(x + 9, y + 3, 1, 6, DK, 0); r(x + 9, y + 8, 14, 1, DK, 0); for (let i = 0; i < 4; i++) { s(x + 11 + i, y + 6 - i, GL, 3); s(x + 12 + i, y + 6 - i, GL, 2); s(x + 16 + i, y + 7 - i, GL, 2); } s(x + 12, y + 4, GL, 4); s(x + 13, y + 3, GL, 4); r(x + 10, y + 7, 12, 1, GL, 0); r(x + 15, y + 3, 1, 5, DK, 1); r(x + 2, y + 4, 1, 6, OL, 1); r(x + 7, y + 4, 1, 6, OL, 1); s(x + 5, y + 7, ST, 4); s(x + 5, y + 8, DK, 0); r(x + 2, y, 5, 1, DK, 1); s(x + 3, y, BR, 4); s(x + 4, y, BR, 3); r(x + 10, y + 10, 12, 1, BR, 2); drop(x, y + 1, 24, 11); }
  cab(98, 20); turret(74, 8); harpoon(50, 20); engine(50, 32); coil(74, 32); jerry(38, 44); jerry(50, 44); radiator(86, 44); thruster(26, 44); armor(122, 32); armor(122, 44);

  // --- the things that make it a machine: stacks, rails, lamp, antenna, stowage, weld and rivet lines ---
  function stack(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s(x + i, y + j, RU, (i === 0 ? 4 : i < w - 2 ? 3 : i === w - 2 ? 2 : 1) - (j < 3 ? 1 : 0)); r(x - 1, y, w + 2, 2, DK, 1); r(x - 1, y, w + 1, 1, DK, 3); r(x - 1, y + h - 3, w + 2, 1, BR, 2); s(x - 1, y + h - 3, BR, 4); r(x - 1, y + h - 1, w + 2, 1, DK, 1); }
  stack(28, 8, 5, 22); stack(36, 13, 4, 17);
  ln(48, 16, 56, 16, ST, 3); s(48, 17, ST, 1); s(56, 17, ST, 1); ln(110, 16, 122, 16, ST, 3); s(110, 17, ST, 1); s(122, 17, ST, 1);   // grab rails
  r(76, 4, 16, 2, OL, 3); r(76, 4, 16, 1, OL, 4); s(92, 5, OL, 1); r(82, 3, 4, 1, ST, 4);                                               // hatch lid and handle
  ln(62, 5, 58, -18, ST, 3); s(58, -19, ST, 4); r(59, -17, 6, 1, RU, 3); r(59, -16, 5, 1, RU, 2); r(59, -15, 3, 1, RU, 1);              // whip antenna and pennant
  r(140, 36, 4, 4, DK, 1); r(141, 37, 3, 2, BR, 4); s(141, 37, GL, 4); s(144, 38, BR, 3);                                                 // headlamp
  r(21, 34, 4, 9, DK, 1); r(21, 34, 4, 1, DK, 3); r(21, 37, 4, 1, DK, 0); r(21, 40, 4, 1, DK, 0); s(21, 35, DK, 3); s(21, 38, DK, 3); s(21, 41, DK, 3); // spare track links
  for (let x = 24; x < 138; x += 12) { s(x, 54, ST, 4); s(x + 1, 55, DK, 0); }                                                           // rivets along the sponson
  for (const q of [[44, 34, 5], [92, 46, 4], [113, 33, 3], [131, 46, 5], [68, 21, 3], [103, 9, 3]]) for (let j = 0; j < q[2]; j++) s(q[0], q[1] + j, RU, j === 0 ? 3 : j < q[2] - 1 ? 2 : 1); // rust weeps under fittings
  for (const q of [[20, 30], [45, 18], [57, 6], [137, 30], [123, 18]]) { s(q[0] + 1, q[1], ST, 4); s(q[0], q[1] + 1, ST, 3); }             // paint chipped off the lit corners
  // road dirt thrown up over the lower hull and gear: the ground's own colours
  for (let y = 76; y <= 84; y++) for (let x = 10; x <= 150; x++) if (has(x, y) && dith(x, y, (y - 75) / 9 * (0.55 + 0.45 * Math.sin(x / 7))) ) s(x, y, SA, y > 81 ? 1 : 2);
  for (const q of [[30, 52, 9], [61, 53, 6], [97, 52, 8], [126, 53, 5]]) for (let i = 0; i < q[2]; i++) { s(q[0] + i, q[1], SA, 2); if (i % 3 === 1) s(q[0] + i, q[1] + 1, SA, 1); } // dust settled on the sponson ledge

  // --- place the rig: contact shadow on the sand first, then outline, then the lit pixels ---
  const OX = 196, OY = 270 - 85;
  for (let x = OX + 6; x < OX + 190; x++) for (let d = 0; d < 5; d++) { const t = Math.min(1, (x - OX - 6) / 20, (OX + 190 - x) / 46); if (dith(x, 270 + d, t * (1 - d / 5.5))) P(x, 270 + d, d < 2 ? S[1] : S[2]); }
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
    if (rm[y * RW + x]) continue; let n = false;
    for (const q of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + q[0], yy = y + q[1]; if (xx >= 0 && yy >= 0 && xx < RW && yy < RH && rm[yy * RW + xx]) n = true; }
    if (n) P(OX + x - MX, OY + y - MY, INK);
  }
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { const m = rm[y * RW + x]; if (m) P(OX + x - MX, OY + y - MY, RAMP[MID[m]][rl[y * RW + x]]); }

  // --- smoke and dust: solid clusters in three steps, thinned by dither at the edges only ---
  function blob(cx, cy, rad, cols, fade, squash) {
    const hl = rad * 0.38;
    for (let y = -rad - 2; y <= rad + 2; y++) for (let x = -rad - 2; x <= rad + 2; x++) {
      const yy = y * (squash || 1), an = Math.atan2(yy, x), re = rad * (0.82 + 0.26 * hash(Math.round(an * 2.6) + 40, cx * 7 + cy)), d = Math.hypot(x, yy); if (d > re) continue;
      if (fade < 1 && !dith(cx + x, cy + y, fade)) continue;
      const dl = Math.hypot(x + hl, yy + hl) / rad; P(cx + x, cy + y, dl < 0.62 ? cols[2] : dl < 1.08 ? cols[1] : cols[0]);
    }
  }
  // exhaust: one continuous plume leaning back, dark and tight at the stacks, paler and wider as it thins
  const SM = [['#211a2a', '#3b3246', '#5e5368'], ['#3b3246', '#5e5368', '#84788c'], ['#5e4a5c', '#84667a', '#a88492']];
  for (let i = 30; i >= 0; i--) {
    const t = i / 30, px = OX + 31 - 118 * t + (hash(i, 71) - 0.5) * 5, py = OY - 4 - 54 * Math.pow(t, 0.72) + (hash(i, 72) - 0.5) * 4, rad = Math.round(2.5 + 7.5 * Math.sin(Math.min(1, t * 1.25) * 1.57) - (t > 0.8 ? (t - 0.8) * 26 : 0));
    if (rad < 2 || (t > 0.86 && i % 2)) continue;
    blob(Math.round(px), Math.round(py), rad, SM[t < 0.35 ? 0 : t < 0.7 ? 1 : 2], 1);
  }
  blob(OX + 38, OY + 1, 3, SM[0], 1);
  // dust rolling off the tracks, low and wide
  const DU = [S[2], S[3], S[4]];
  for (let i = 14; i >= 0; i--) { const t = i / 14, rad = Math.round(3 + 6 * Math.sin(Math.min(1, t * 1.6) * 1.57) - (t > 0.75 ? (t - 0.75) * 22 : 0)); if (rad < 2) continue; blob(Math.round(OX + 12 - 84 * t + (hash(i, 81) - 0.5) * 4), Math.round(267 - 5 * Math.sin(t * 3) + (hash(i, 82) - 0.5) * 2), rad, DU, 1, 1.5); }
  for (let k = 0; k < 7; k++) P(OX - 10 - k * 9 + ((hash(k, 5) * 5) | 0), 251 - ((hash(k, 6) * 8) | 0), k % 2 ? S[4] : S[3]);

  // foreground rocks in the corners: near-black, so the eye stays on the road
  function rock(pts) { const m = new Uint8Array(W * H); fillPoly(function (x, y) { if (x >= 0 && y >= 0 && x < W && y < H) m[y * W + x] = 1; }, pts); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) P(x, y, (!(y > 0 && m[(y - 1) * W + x]) || !(x > 0 && m[y * W + x - 1])) ? '#4a3348' : '#17111e'); }
  rock([0, 360, 0, 330, 20, 322, 44, 330, 70, 326, 96, 344, 120, 360]); rock([520, 360, 548, 342, 580, 346, 602, 332, 640, 326, 640, 360]);

  // ---------------- pixel font: 5x7, drawn in the buffer like everything else ----------------
  const F = { A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011101110001', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
    0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
    '.': '00000000000000000000000000110001100', ':': '00000011000110000000011000110000000', '/': '00001000010001000100010001000010000', '-': '00000000000000011111000000000000000', '+': '00000001000010011111001000010000000', '>': '01000001000001000001000100010001000', 'x': '00000000001000101010001000101010001', ' ': '00000000000000000000000000000000000' };
  function text(x, y, str, col, k, shadow) { k = k || 1; let cx = x; for (const ch of String(str)) { const g = F[ch] || F[' ']; for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j * 5 + i] === '1') { if (shadow !== false) R(cx + i * k + k, y + j * k + k, k, k, INK); } for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j * 5 + i] === '1') R(cx + i * k, y + j * k, k, k, col); cx += 6 * k; } return cx; }

  // ---------------- HUD: riveted steel from the same ramps, lit from the same side ----------------
  const HP = { base: '#231f2c', hi: '#585066', lo: '#0f0d16', inset: '#15121b', txt: '#f6ecd4', dim: '#9a8fa6' };
  function panel(x, y, w, h) { R(x - 1, y - 1, w + 2, h + 2, INK); R(x, y, w, h, HP.base); R(x, y, w, 1, HP.hi); R(x, y, 1, h, HP.hi); R(x, y + h - 1, w, 1, HP.lo); R(x + w - 1, y, 1, h, HP.lo); for (const q of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) { P(x + q[0], y + q[1], '#8f96a2'); P(x + q[0] + 1, y + q[1] + 1, HP.lo); } }
  function bar(x, y, n, f, ramp, mark) { R(x - 1, y - 1, n * 4 + 1, 9, HP.lo); R(x, y, n * 4 - 1, 7, HP.inset); const on = Math.round(n * f); for (let i = 0; i < n; i++) { const lit = i < on; R(x + i * 4, y, 3, 7, lit ? ramp[3] : '#262230'); if (lit) { R(x + i * 4, y, 3, 1, ramp[4]); R(x + i * 4, y + 6, 3, 1, ramp[2]); P(x + i * 4, y + 1, ramp[4]); } } if (mark != null) R(x + Math.round(n * mark) * 4 - 1, y - 1, 1, 9, HP.txt); R(x - 1, y + 8, n * 4 + 1, 1, HP.hi); }
  // distance, speed, hull state
  panel(8, 8, 132, 56);
  text(15, 14, '0842', HP.txt, 2); text(66, 21, 'M', HP.dim, 1);
  text(98, 14, '14', '#62d4d4', 2); text(123, 21, 'M/S', HP.dim, 1, false);
  text(15, 33, 'BEST 1210', '#e0b63c', 1);
  text(15, 45, 'CORE', HP.dim, 1); bar(42, 45, 7, 0.86, ['', '', '#536a30', '#839338', '#c2c460']);
  text(76, 45, 'DRIVE', HP.dim, 1); bar(109, 45, 7, 0.58, ['', '', '#b07c20', '#e0b63c', '#fbe98a']);
  // waypoint
  text(152, 14, '> OUTPOST 2', HP.txt, 1); text(152, 24, '356 M', '#e0b63c', 1);
  // haul
  let hx = 632;
  function chip(val, draw) { const w = 14 + String(val).length * 6 + 6; hx -= w; panel(hx, 8, w - 4, 15); draw(hx + 3, 11); text(hx + 14, 12, String(val), HP.txt, 1); hx -= 2; }
  chip(58, function (x, y) { R(x, y + 6, 2, 3, '#bf6426'); R(x + 3, y + 3, 2, 6, '#e89a44'); R(x + 6, y, 2, 9, '#fbe98a'); });
  chip(12, function (x, y) { R(x + 3, y, 2, 2, '#e0b63c'); R(x + 2, y + 2, 4, 2, '#e0b63c'); R(x + 1, y + 4, 6, 4, '#e0b63c'); R(x + 2, y + 8, 4, 1, '#b07c20'); P(x + 2, y + 4, '#fbe98a'); P(x + 2, y + 5, '#fbe98a'); R(x + 5, y + 5, 2, 3, '#b07c20'); });
  chip(37, function (x, y) { R(x, y + 2, 8, 6, '#5c6272'); R(x, y + 2, 8, 1, '#cfd3d6'); R(x, y + 2, 1, 6, '#8f96a2'); R(x, y + 7, 8, 1, '#363a4a'); P(x + 2, y + 4, '#191a26'); P(x + 5, y + 5, '#191a26'); });
  // tanks and gauges
  panel(8, 296, 200, 56);
  const rows = [['FUEL', 0.62, RAMP.BR, '61'], ['HEAT', 0.44, RAMP.RU, '44'], ['CAP', 0.9, RAMP.GL, '90'], ['STEAM', 0.3, RAMP.ST, '30']];
  for (let i = 0; i < 4; i++) { const y = 302 + i * 12; text(14, y, rows[i][0], HP.dim, 1, false); bar(48, y, 32, rows[i][1], rows[i][2], i === 1 ? 0.9 : null); text(182, y, rows[i][3], HP.txt, 1); }
  // fuel mix switches
  const mx = ['1 ECO', '2 STD', '3 NITRO']; let bx = 216;
  for (let i = 0; i < 3; i++) { const w = mx[i].length * 6 + 9, on = i === 1; R(bx - 1, 337, w + 2, 15, INK); R(bx, 338, w, 13, on ? '#e0b63c' : HP.base); R(bx, 338, w, 1, on ? '#fbe98a' : HP.hi); R(bx, 350, w, 1, on ? '#b07c20' : HP.lo); text(bx + 5, 341, mx[i], on ? INK : HP.dim, 1, false); bx += w + 4; }
  // part map: one cell per block, same greens and ambers as the bars
  panel(566, 314, 66, 38);
  const pm = ['...ttt....', '..iiicc...', 'riiiicccf.', 'riiiiiiif.'], lit = { '2,1': 1, '3,1': 1, '5,1': 2, '6,1': 2, '2,2': 1, '3,2': 1, '4,2': 1, '8,2': 3, '1,3': 1, '2,3': 1, '5,3': 1, '0,3': 1, '8,3': 1, '4,0': 1 };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { if (pm[j][i] === '.') continue; const v = lit[i + ',' + j], x = 571 + i * 6, y = 320 + j * 7; R(x, y, 5, 6, v === 1 ? '#839338' : v === 2 ? '#62d4d4' : v === 3 ? '#e0b63c' : '#2e2a38'); if (v) R(x, y, 5, 1, v === 1 ? '#c2c460' : v === 2 ? '#d2fcf4' : '#fbe98a'); }
  text(248, 4, 'MOCKUP - ART SAMPLE - NOT IN GAME', '#9a8fa6', 1);

  // ---------------- out: 2x, hard pixels ----------------
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.putImageData(new ImageData(buf, W, H), 0, 0);
  const up = document.createElement('canvas'); up.width = W * 2; up.height = H * 2; const u = up.getContext('2d'); u.imageSmoothingEnabled = false; u.drawImage(cv, 0, 0, W * 2, H * 2);
  const zm = document.createElement('canvas'); zm.width = 800; zm.height = 480; const z = zm.getContext('2d'); z.imageSmoothingEnabled = false; z.drawImage(cv, OX - 14, OY - 30, 200, 120, 0, 0, 800, 480);
  return { scene: up.toDataURL('image/png'), zoom: zm.toDataURL('image/png') };
}
