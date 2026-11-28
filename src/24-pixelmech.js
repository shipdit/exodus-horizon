// 24-pixelmech: shared pixel-sprite helpers for parts and wheels (the rigs themselves live in 25-rigs.js).
const CS = 8; // art px of part artwork per grid cell (a block is 12 px: the part plus its cowl)
function drawPartPx(c, id, x, y, rot, k) { // x,y = top-left art px of the rotated artwork, k = integer scale
  const cv = partSpr(id), bw = partBox(id, 0), r = rot & 3, CS = partCS(id);
  c.save(); c.translate(x, y); c.scale(k || 1, k || 1);
  if (r === 1) { c.translate(bw[1] * CS, 0); c.rotate(Math.PI / 2); } else if (r === 2) { c.translate(bw[0] * CS, bw[1] * CS); c.rotate(Math.PI); } else if (r === 3) { c.translate(0, bw[0] * CS); c.rotate(-Math.PI / 2); }
  c.drawImage(cv, 0, 0); c.restore();
}
// Icon in a logical-px box (hangar list, market cards): the native sprite at the largest whole-number scale that fits.
function drawPartIcon(c, id, lx, ly, lsize) {
  const cv = partSpr(id), box = A(lsize), k = Math.max(1, Math.floor(box / Math.max(cv.width, cv.height)));
  art(c, function (cc) {
    if (cv.width > box || cv.height > box) { const w = Math.min(box, cv.width), h = Math.min(box, cv.height); cc.drawImage(cv, (cv.width - w) >> 1, (cv.height - h) >> 1, w, h, A(lx) + ((box - w) >> 1), A(ly) + ((box - h) >> 1), w, h); return; } // too long for the box (Dart Canopy): show its middle
    cc.drawImage(cv, A(lx) + ((box - cv.width * k) >> 1), A(ly) + ((box - cv.height * k) >> 1), cv.width * k, cv.height * k);
  });
}
function wheelSpr(r, f) {
  return spr('wheel|' + r + '|' + f, r * 2 + 1, r * 2 + 1, function (c) {
    pdisc(c, r, r, r, K.soot); pdisc(c, r, r, r - 1, K.dk); if (r > 5) pring(c, r, r, r - 2, K.i1, 1);
    const n = Math.max(6, Math.round(r * 1.2)); for (let i = 0; i < n; i++) { const a = (i + f / 8) * TAU / n; pd(c, Math.round(r + Math.cos(a) * (r - 1)), Math.round(r + Math.sin(a) * (r - 1)), K.i3); }
    const hr = Math.max(1, Math.round(r * 0.5)); pdisc(c, r, r, hr, K.soot); if (hr > 1) pdisc(c, r, r, hr - 1, K.i3);
    if (r > 4) for (let i = 0; i < 3; i++) { const a = f / 8 * (TAU / 3) + i * TAU / 3; pline(c, r, r, r + Math.cos(a) * (hr - 1), r + Math.sin(a) * (hr - 1), K.i5, 1); }
    pd(c, r, r, K.b3); if (r > 6) { pr(c, r - 1, r - 1, 2, 2, K.b3); pd(c, r - 1, r - 1, K.b4); }
  });
}
function wheelAt(c, x, y, r, rot) { const f = ((Math.floor(rot / (TAU / 3) * 8) % 8) + 8) % 8; c.drawImage(wheelSpr(r, f), Math.round(x) - r, Math.round(y) - r); }
function strut(c, x0, y0, x1, y1, th, col) { pline(c, x0, y0, x1, y1, K.soot, th + 2); pline(c, x0, y0, x1, y1, col || K.i3, th); }
function drawWheel(c, x, y, rad, rot) { c.fillStyle = K.dk; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } // legacy shim until the enemy sprites are rebuilt
