// 24-pixelmech: the rig as pixel art. Native scale is 8 art px per grid cell (1 m = 16 px). Everything here is drawn
// with the integer painter into small native canvases, then blitted with hard pixels (x1 in a run, x3 in the hangar).
const CS = 8; // art px per cell
function layHas(L, x, y) { return y >= 0 && y < L.H && x >= 0 && x < L.W && (L.t[y][x] || L.locked[y][x]); }
// Frame contour in px relative to the hull-bottom centre (y up is negative), for mounting locomotion.
function frameCol(L, xpx) {
  const col = clamp(Math.floor((xpx + L.W * CS / 2) / CS), 0, L.W - 1);
  for (let d = 0; d < L.W; d++) for (const cx of [col + d, col - d]) { if (cx < 0 || cx >= L.W) continue; for (let y = 0; y < L.H; y++) if (layHas(L, cx, y)) return cx; }
  return col;
}
function frameBot(L, xpx) { const cx = frameCol(L, xpx); for (let y = L.H - 1; y >= 0; y--) if (layHas(L, cx, y)) return -(L.H - 1 - y) * CS; return 0; }
function frameTop(L, xpx) { const cx = frameCol(L, xpx); for (let y = 0; y < L.H; y++) if (layHas(L, cx, y)) return -(L.H - y) * CS; return -L.H * CS; }

// The bare frame: iron girders one cell square, cross-braced where a bay is still closed, a heavy riveted rail round the outline.
function pxFrame(c, L, ox, oy) {
  const P = curPaint();
  const cy = L.core[1]; let x0 = 99, x1 = -1; for (let x = 0; x < L.W; x++) if (layHas(L, x, cy)) { if (x < x0) x0 = x; x1 = x; }
  pr(c, ox + x0 * CS, oy + cy * CS + 3, (x1 - x0 + 1) * CS + 1, 3, K.soot); pr(c, ox + x0 * CS + 1, oy + cy * CS + 3, (x1 - x0 + 1) * CS - 1, 2, P.sh); pr(c, ox + x0 * CS + 1, oy + cy * CS + 3, (x1 - x0 + 1) * CS - 1, 1, P.main); // painted spine
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    if (!layHas(L, x, y)) continue;
    const X = ox + x * CS, Y = oy + y * CS, k = L.t[y][x] || L.locked[y][x], lk = L.locked[y][x];
    pr(c, X, Y, CS + 1, 1, K.i3); pr(c, X, Y + CS, CS + 1, 1, K.i2); pr(c, X, Y, 1, CS + 1, K.i3); pr(c, X + CS, Y, 1, CS + 1, K.i2);
    if (k === 'i' || k === 'C') { if (lk) for (let i = 1; i < CS; i++) { pd(c, X + i, Y + i, K.i2); pd(c, X + CS - i, Y + i, K.i1); } }
    else { // hardpoint: gusset + mounting plate, colour-keyed to what bolts on
      for (let i = 1; i < CS; i += 2) pd(c, X + i, Y + CS - i, K.i2);
      const col = lk ? K.i2 : k === 'f' ? K.b3 : k === 'r' ? K.r3 : k === 't' ? K.i6 : K.i4;
      pr(c, X + 3, Y + 3, 3, 3, K.soot); pr(c, X + 3, Y + 3, 2, 2, col);
    }
    if (hash2(x * 11 + 7, y * 5 + L.H) < 0.4) { pd(c, X + 2 + (x * 3) % 5, Y, K.r2); pd(c, X, Y + 2 + (y * 5) % 5, K.r1); }
  }
  // perimeter rail: soot shadow outside, bright iron inside, brass bolts on the corners
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    if (!layHas(L, x, y)) continue;
    const X = ox + x * CS, Y = oy + y * CS;
    if (!layHas(L, x, y - 1)) { pr(c, X - 1, Y - 1, CS + 3, 1, K.soot); pr(c, X, Y, CS + 1, 1, K.i5); }
    if (!layHas(L, x, y + 1)) { pr(c, X - 1, Y + CS + 1, CS + 3, 1, K.soot); pr(c, X, Y + CS, CS + 1, 1, K.i4); }
    if (!layHas(L, x - 1, y)) { pr(c, X - 1, Y - 1, 1, CS + 3, K.soot); pr(c, X, Y, 1, CS + 1, K.i5); }
    if (!layHas(L, x + 1, y)) { pr(c, X + CS + 1, Y - 1, 1, CS + 3, K.soot); pr(c, X + CS, Y, 1, CS + 1, K.i4); }
  }
  // the three mounting edges are colour-keyed on the rail itself: rear = rust (thrusters), front = brass (plows), top = bone (fins)
  for (let y = 0; y < L.H; y++) { pr(c, ox + 1, oy + y * CS + 3, 1, 3, K.r3); pr(c, ox + L.W * CS - 1, oy + y * CS + 3, 1, 3, K.b3); }
  for (let x = 0; x < L.W; x++) pr(c, ox + x * CS + 3, oy + 1, 3, 1, K.bone);
  for (let y = 0; y <= L.H; y++) for (let x = 0; x <= L.W; x++) {
    const n = (layHas(L, x, y) ? 1 : 0) + (layHas(L, x - 1, y) ? 1 : 0) + (layHas(L, x, y - 1) ? 1 : 0) + (layHas(L, x - 1, y - 1) ? 1 : 0);
    if (n === 1 || n === 3) pd(c, ox + x * CS, oy + y * CS, K.b3);
  }
}
// Fairing: purely inside each filled square. Where the filled shape has an outer corner, that square gets a
// chamfered (cut) corner; exposed edges get a light or shadow line. Nothing is ever drawn outside a cell.
function pxFair(c, L, parts, ox, oy) {
  const F = [];
  for (let y = 0; y < L.H; y++) { const row = []; for (let x = 0; x < L.W; x++) row.push(false); F.push(row); }
  for (const p of parts) for (const k of partCells(p.id, p.rot)) { const x = p.x + k[0], y = p.y + k[1]; if (y >= 0 && y < L.H && x >= 0 && x < L.W) F[y][x] = true; }
  const f = function (x, y) { return y >= 0 && y < L.H && x >= 0 && x < L.W && F[y][x]; };
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    if (!F[y][x]) continue; const X = ox + x * CS, Y = oy + y * CS, up = f(x, y - 1), dn = f(x, y + 1), lf = f(x - 1, y), rt = f(x + 1, y);
    if (!up) pr(c, X + 1, Y, CS - 2, 1, K.soot); if (!dn) pr(c, X + 1, Y + CS - 1, CS - 2, 1, K.soot);
    if (!lf) pr(c, X, Y + 1, 1, CS - 2, K.soot); if (!rt) pr(c, X + CS - 1, Y + 1, 1, CS - 2, K.soot);
    // cut the outer corners: clear 3 px and redraw the diagonal in soot
    if (!up && !rt) { c.clearRect(X + CS - 2, Y, 2, 1); c.clearRect(X + CS - 1, Y + 1, 1, 1); pd(c, X + CS - 3, Y, K.soot); pd(c, X + CS - 2, Y + 1, K.soot); pd(c, X + CS - 1, Y + 2, K.soot); }
    if (!up && !lf) { c.clearRect(X, Y, 2, 1); c.clearRect(X, Y + 1, 1, 1); pd(c, X + 2, Y, K.soot); pd(c, X + 1, Y + 1, K.soot); pd(c, X, Y + 2, K.soot); }
    if (!dn && !rt) { c.clearRect(X + CS - 2, Y + CS - 1, 2, 1); c.clearRect(X + CS - 1, Y + CS - 2, 1, 1); pd(c, X + CS - 3, Y + CS - 1, K.soot); pd(c, X + CS - 2, Y + CS - 2, K.soot); pd(c, X + CS - 1, Y + CS - 3, K.soot); }
    if (!dn && !lf) { c.clearRect(X, Y + CS - 1, 2, 1); c.clearRect(X, Y + CS - 2, 1, 1); pd(c, X + 2, Y + CS - 1, K.soot); pd(c, X + 1, Y + CS - 2, K.soot); pd(c, X, Y + CS - 3, K.soot); }
  }
}
function drawPartPx(c, id, x, y, rot, k) { // x,y = top-left art px of the rotated box, k = integer scale
  const cv = partSpr(id), bw = partBox(id, 0), r = rot & 3;
  c.save(); c.translate(x, y); c.scale(k || 1, k || 1);
  if (r === 1) { c.translate(bw[1] * CS, 0); c.rotate(Math.PI / 2); } else if (r === 2) { c.translate(bw[0] * CS, bw[1] * CS); c.rotate(Math.PI); } else if (r === 3) { c.translate(0, bw[0] * CS); c.rotate(-Math.PI / 2); }
  c.drawImage(cv, 0, 0); c.restore();
}
// Icon in a logical-px box (hangar list, market cards): the native sprite at the largest whole-number scale that fits.
function drawPartIcon(c, id, lx, ly, lsize) {
  const cv = partSpr(id), box = A(lsize), k = Math.max(1, Math.floor(box / Math.max(cv.width, cv.height)));
  art(c, function (cc) { cc.drawImage(cv, A(lx) + ((box - cv.width * k) >> 1), A(ly) + ((box - cv.height * k) >> 1), cv.width * k, cv.height * k); });
}
// Body sprite (frame + plating + parts) at native scale, with 3 cells of margin for end pieces.
const BODY_PAD = 3 * CS;
function bakeBody(st) {
  const G = gridGet(st.chassis), L = gridL(G), w = L.W * CS + BODY_PAD * 2, h = L.H * CS + BODY_PAD * 2;
  const cv = makeCanvas(w, h), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  pxFrame(c, L, BODY_PAD, BODY_PAD);
  for (const p of G.parts) drawPartPx(c, p.id, BODY_PAD + p.x * CS, BODY_PAD + p.y * CS, p.rot, 1);
  pxFair(c, L, G.parts, BODY_PAD, BODY_PAD);
  return { cv: cv, L: L, w: w, h: h };
}

function bakeBodyOf(G, noExt) { // hangar: body of a grid being edited (optionally without exterior parts, for the flourish)
  const L = gridL(G), w = L.W * CS + BODY_PAD * 2, h = L.H * CS + BODY_PAD * 2, cv = makeCanvas(w, h), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const parts = noExt ? G.parts.filter(function (p) { return PARTS[p.id].slot === 'int'; }) : G.parts;
  pxFrame(c, L, BODY_PAD, BODY_PAD);
  for (const p of parts) drawPartPx(c, p.id, BODY_PAD + p.x * CS, BODY_PAD + p.y * CS, p.rot, 1);
  pxFair(c, L, parts, BODY_PAD, BODY_PAD);
  return { cv: cv, L: L, w: w, h: h };
}
// ---- locomotion (native px; origin = hull-bottom centre at bx,by; ground is G px below) ----
function wheelSpr(r, f) {
  return spr('wheel|' + r + '|' + f, r * 2 + 1, r * 2 + 1, function (c) {
    pdisc(c, r, r, r, K.soot); pdisc(c, r, r, r - 1, K.dk); pring(c, r, r, r - 2, K.i1, 1);
    const n = Math.max(8, Math.round(r * 1.2)); for (let i = 0; i < n; i++) { const a = (i + f / 8) * TAU / n; pd(c, Math.round(r + Math.cos(a) * (r - 1)), Math.round(r + Math.sin(a) * (r - 1)), K.i3); }
    const hr = Math.max(2, Math.round(r * 0.5)); pdisc(c, r, r, hr, K.soot); pdisc(c, r, r, hr - 1, K.i3);
    for (let i = 0; i < 3; i++) { const a = f / 8 * (TAU / 3) + i * TAU / 3; pline(c, r, r, r + Math.cos(a) * (hr - 1), r + Math.sin(a) * (hr - 1), K.i5, 1); }
    pr(c, r - 1, r - 1, 2, 2, K.b3); pd(c, r - 1, r - 1, K.b4);
    pd(c, r - Math.round(r * 0.5), r - Math.round(r * 0.62), K.i2);
  });
}
function wheelAt(c, x, y, r, rot) { const f = ((Math.floor(rot / (TAU / 3) * 8) % 8) + 8) % 8; c.drawImage(wheelSpr(r, f), Math.round(x) - r, Math.round(y) - r); }
function strut(c, x0, y0, x1, y1, th, col) { pline(c, x0, y0, x1, y1, K.soot, th + 2); pline(c, x0, y0, x1, y1, col || K.i3, th); }
function pxLocoBehind(c, ch, L, bx, by, G, rot, t) {
  const P = curPaint(), hw = L.W * CS / 2;
  if (ch === 'skiff') { // hover pads on pylons, lift shown as a hand-dithered cyan column
    for (let i = -1; i <= 1; i++) {
      const x = bx + Math.round(i * hw * 0.6), fb = by + frameBot(L, i * hw * 0.6), py = by + 5;
      strut(c, x - 5, fb + 1, x - 5, py, 1, K.i3); strut(c, x + 5, fb + 1, x + 5, py, 1, K.i3); pline(c, x - 5, fb + 2, x + 5, py, K.b2, 1);
      const flick = (Math.floor(t * 12) + i) & 1; pchecker(c, x - 8 + flick, py + 6, 17, Math.max(0, G - 11), K.cy); pr(c, x - 4, py + 6, 9, Math.max(0, G - 12), K.t2); pchecker(c, x - 4 + flick, py + 6, 9, Math.max(0, G - 12), K.cyh);
      pbox(c, x - 10, py, 21, 6, K.i4, K.i6, K.i2); pr(c, x - 8, py + 4, 17, 1, K.cy);
    }
  } else if (ch === 'glider') {
    for (const dx of [-0.5, 0.45]) { const x = bx + Math.round(dx * hw), fb = by + frameBot(L, dx * hw); strut(c, x, fb + 1, x + 2, by + G - 5, 1, K.i4); strut(c, x + 8, fb + 1, x + 2, by + G - 5, 1, K.i2); }
  } else if (ch === 'gyro') {
    for (const dx of [0.0, 0.62]) { const x = bx + Math.round(dx * hw), fb = by + frameBot(L, dx * hw); strut(c, x, fb + 1, x - 2, by + G - 2, 1, K.i4); strut(c, x + 8, fb + 1, x + 5, by + G - 2, 1, K.i2); }
    pr(c, bx - Math.round(hw * 0.25) - 1, by + G - 3, Math.round(hw * 1.15) + 2, 4, K.soot); pr(c, bx - Math.round(hw * 0.25), by + G - 2, Math.round(hw * 1.15), 2, K.i4); pr(c, bx - Math.round(hw * 0.25), by + G - 2, Math.round(hw * 1.15), 1, K.i6);
    pr(c, bx + Math.round(hw * 0.9), by + G - 6, 2, 4, K.soot);
  }
}
function pxLocoFront(c, ch, L, bx, by, G, rot, t) {
  const P = curPaint(), hw = L.W * CS / 2;
  if (ch === 'buggy') { // BIG wheels at the corners, below the hull and clear of the belly mounts
    const rr = 14, rf = 13, xr = bx - hw + 8, xf = bx + hw - 8, yr = by + G - rr, yf = by + G - rf;
    strut(c, xr + 8, by + 4, xr, yr, 3, K.i2); strut(c, xf - 8, by + 4, xf, yf, 3, K.i2);
    strut(c, xr - 3, by + 2, xr, yr, 1, K.b2); strut(c, xf + 3, by + 2, xf, yf, 1, K.b2);
    wheelAt(c, xr, yr, rr, rot); wheelAt(c, xf, yf, rf, rot * 1.08);
  } else if (ch === 'crawler') { // full-length tank track on hangers
    const th = 20, x0 = bx - hw - 2, w = L.W * CS + 5, y0 = by + G - th;
    pr(c, x0 + 3, y0, w - 8, th, K.soot); pr(c, x0, y0 + 4, w, th - 8, K.soot); pr(c, x0 + 1, y0 + 2, w - 2, th - 4, K.soot);
    pr(c, x0 + 3, y0 + 1, w - 8, th - 2, K.dk); pr(c, x0 + 1, y0 + 4, w - 2, th - 8, K.dk);
    const off = Math.floor(rot * 6) % 4; for (let x = x0 + 4 + ((off + 4) % 4); x < x0 + w - 5; x += 4) { pr(c, x, y0, 2, 2, K.i3); pr(c, x, y0 + th - 2, 2, 2, K.i3); }
    pr(c, x0 + 4, y0 + 4, w - 8, th - 8, K.i0);
    wheelAt(c, x0 + 9, y0 + 10, 7, rot * 1.6); wheelAt(c, x0 + w - 9, y0 + 9, 6, rot * 1.9);
    for (let i = 0; i < 5; i++) wheelAt(c, x0 + 20 + Math.round(i * (w - 40) / 4), y0 + 13, 4, rot * 2.4);
  } else if (ch === 'glider') {
    for (const dx of [-0.5, 0.45]) wheelAt(c, bx + Math.round(dx * hw) + 2, by + G - 5, 5, rot * 2);
  }
}
function pxLocoTop(c, ch, L, bx, by, rot, t, spin) {
  const P = curPaint(), hw = L.W * CS / 2, top = by - L.H * CS;
  if (ch === 'glider') { // one long wing on pylons from the top rail, tail fin rooted in the frame
    const wy = top - 8;
    for (const dx of [-0.7, -0.15, 0.35]) { const x = bx + Math.round(dx * hw), ft = by + frameTop(L, dx * hw); strut(c, x, ft - 1, x - 2, wy + 2, 1, K.i3); pline(c, x + 8, ft - 1, x - 2, wy + 2, K.b2, 1); }
    ppoly(c, [bx - hw * 1.0, by + frameTop(L, -hw * 0.9) - 1, bx - hw * 1.28, wy - 13, bx - hw * 1.02, wy - 13, bx - hw * 0.68, by + frameTop(L, -hw * 0.8) - 1], K.soot);
    ppoly(c, [bx - hw * 0.98 + 1, by + frameTop(L, -hw * 0.9) - 2, bx - hw * 1.26 + 1, wy - 12, bx - hw * 1.04, wy - 12, bx - hw * 0.72, by + frameTop(L, -hw * 0.8) - 2], K.r2);
    const xa = bx - hw * 1.25, xb = bx + hw * 0.6;
    ppoly(c, [xa - 1, wy - 9, xb + 2, wy - 2, xb + 4, wy + 4, xa + 6, wy + 4], K.soot);
    ppoly(c, [xa, wy - 8, xb, wy - 1, xb + 2, wy + 3, xa + 7, wy + 3], K.i6);
    ppoly(c, [xa, wy - 8, xb, wy - 1, xb - 2, wy, xa + 1, wy - 6], K.bone);
    for (let i = 1; i < 8; i++) { const u = i / 8, x = Math.round(lerp(xa + 6, xb, u)); pr(c, x, Math.round(wy - 6 * (1 - u)), 1, Math.round(8 - 2 * u), K.i4); }
    pr(c, Math.round(xa + 8), wy + 1, Math.round((xb - xa) * 0.8), 1, K.r2);
  } else if (ch === 'gyro') { // rotor mast with braces, blades, tail rotor on the boom's end cell
    const mx = bx + Math.round(hw * 0.36), ft = by + frameTop(L, hw * 0.36), rt = top - 13, span = Math.round(hw * 1.5);
    strut(c, mx - 6, ft - 2, mx, rt + 5, 1, K.i2); strut(c, mx + 6, ft - 2, mx, rt + 5, 1, K.i2); strut(c, mx, ft - 4, mx, rt, 3, K.i4);
    const sx = Math.round(Math.cos(spin) * span); pchecker(c, mx - span, rt - 1, span * 2 + 1, 2, K.i5);
    pr(c, mx - Math.abs(sx) - 1, rt - 2, Math.abs(sx) * 2 + 3, 4, K.soot); pr(c, mx - Math.abs(sx), rt - 1, Math.abs(sx) * 2 + 1, 2, K.bone);
    pr(c, mx - 2, rt - 3, 5, 5, K.soot); pr(c, mx - 1, rt - 2, 3, 3, K.b3);
    const ty = by - Math.round(L.H * CS / 2), tx = bx - hw - 30, a = spin * 1.7;
    pr(c, tx - 1, ty - 3, 32, 6, K.soot); pr(c, tx, ty - 2, 30, 4, K.i3); pr(c, tx, ty - 2, 30, 1, K.i5); for (let i = 0; i < 4; i++) pd(c, tx + 4 + i * 7, ty, K.b3); // tail boom
    strut(c, tx, ty - 6, tx, ty - 13, 1, K.i3); pchecker(c, tx - 7, ty - 21, 15, 15, K.i5);
    pline(c, tx + Math.cos(a) * 6, ty - 14 + Math.sin(a) * 6, tx - Math.cos(a) * 6, ty - 14 - Math.sin(a) * 6, K.soot, 3); pline(c, tx + Math.cos(a) * 6, ty - 14 + Math.sin(a) * 6, tx - Math.cos(a) * 6, ty - 14 - Math.sin(a) * 6, K.bone, 1);
    pr(c, tx - 1, ty - 15, 3, 3, K.b3);
  }
}
// Strider: two-bone IK legs with hydraulic rams and big foot pads. Drawn unrotated so feet plant on the real ground.
function pxStriderLegs(c, L, bx, by, G, rot, ang, t, air, far, footY) {
  const P = curPaint(), hw = L.W * CS / 2, l1 = 31, l2 = 33, cs = Math.cos(-ang), sn = Math.sin(-ang);
  for (let i = 0; i < 2; i++) {
    const hx0 = (i ? 1 : -1) * Math.round(hw * 0.55), hy0 = 6, hipX = bx + hx0 * cs - hy0 * sn, hipY = by + hx0 * sn + hy0 * cs;
    const ph = rot * 0.55 + i * Math.PI + (far ? Math.PI * 0.5 : 0);
    let fx = bx + hx0 * 1.5 + Math.cos(ph) * 16, fy = by + (footY ? footY((hx0 * 1.5 + Math.cos(ph) * 16) / AM) * AM : G) - Math.max(0, Math.sin(ph)) * 11;
    if (air) { fx = bx + hx0 * 0.9 - 8; fy = by + G * 0.62 + Math.sin(t * 3 + i) * 2; }
    let dx = fx - hipX, dy = fy - hipY, d = Math.hypot(dx, dy); const mx = l1 + l2 - 2; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; fx = hipX + dx; fy = hipY + dy; }
    const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const up = Math.sin(a + k) >= Math.sin(a - k) ? 1 : -1; // take the IK solution whose knee hangs lower, so legs never rise into the hull
    const kx = hipX + Math.cos(a + k * up) * l1, ky = Math.max(hipY + 3, hipY + Math.sin(a + k * up) * l1);
    const c1 = far ? K.i2 : K.i4, c2 = far ? K.i1 : K.i3;
    strut(c, hipX, hipY, kx, ky, far ? 3 : 5, c1); strut(c, kx, ky, fx, fy - 3, far ? 3 : 4, c2);
    pline(c, hipX + (kx - hipX) * 0.25, hipY + (ky - hipY) * 0.25 - 4, kx - 2, ky - 4, far ? K.b0 : K.b3, 1);
    if (!far) { pline(c, hipX, hipY - 1, kx, ky - 1, K.i6, 1); }
    pdisc(c, kx, ky, far ? 3 : 4, K.soot); pdisc(c, kx, ky, far ? 2 : 3, far ? P.sh : P.main); pd(c, Math.round(kx) - 1, Math.round(ky) - 1, far ? P.main : P.hi);
    pdisc(c, hipX, hipY, far ? 3 : 4, K.soot); pdisc(c, hipX, hipY, far ? 2 : 3, far ? K.i2 : K.i5);
    const FX = Math.round(fx), FY = Math.round(fy);
    pr(c, FX - 9, FY - 4, 20, 5, K.soot); pr(c, FX - 5, FY - 6, 12, 3, K.soot); pr(c, FX - 8, FY - 3, 18, 3, far ? K.i1 : K.i3); pr(c, FX - 4, FY - 5, 10, 2, far ? K.i2 : K.i4); pr(c, FX - 8, FY - 1, 18, 1, K.dk);
  }
}

// ---- compositing ----
const MECH = { body: null, bc: null, cv: null, c: null, W: 288, H: 256, OX: 144, OY: 168 };
function mechCanvases() {
  if (MECH.cv) return;
  MECH.body = makeCanvas(MECH.W, MECH.H); MECH.bc = MECH.body.getContext('2d'); MECH.bc.imageSmoothingEnabled = false;
  MECH.cv = makeCanvas(MECH.W, MECH.H); MECH.c = MECH.cv.getContext('2d'); MECH.c.imageSmoothingEnabled = false;
}
// Draws the whole rig (locomotion + body) around origin OX,OY into MECH.cv. ang = body tilt, G = clearance px.
function mechCompose(ch, L, body, G, rot, ang, t, air, spin, footY, live) {
  mechCanvases(); const bc = MECH.bc, mc = MECH.c, OX = MECH.OX, OY = MECH.OY;
  bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, MECH.W, MECH.H);
  // Locomotion is always drawn BEHIND the frame and parts: a wheel, rotor or leg never covers a part.
  pxLocoBehind(bc, ch, L, OX, OY, G, rot, t); pxLocoFront(bc, ch, L, OX, OY, G, rot, t); pxLocoTop(bc, ch, L, OX, OY, rot, t, spin);
  if (body) bc.drawImage(body.cv, OX - L.W * CS / 2 - BODY_PAD, OY - L.H * CS - BODY_PAD);
  if (live) live(bc, OX - L.W * CS / 2, OY - L.H * CS);
  mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, MECH.W, MECH.H); mc.imageSmoothingEnabled = false;
  if (ch === 'strider') { pxStriderLegs(mc, L, OX, OY, G, rot, ang, t, air, true, footY); pxStriderLegs(mc, L, OX, OY, G, rot, ang, t, air, false, footY); }
  if (ang) { mc.save(); mc.translate(OX, OY); mc.rotate(-ang); mc.drawImage(MECH.body, -OX, -OY); mc.restore(); } else mc.drawImage(MECH.body, 0, 0);
  return MECH.cv;
}
function drawMech(c, r, sx, sy, z) { // sx,sy = logical screen position of the hull-bottom centre; z = logical px per metre
  const m = r.mech, st = r.stats, ch = st.chassis, L = r.body ? r.body.L : chassisLayout(ch, gridStep());
  m.sus = damp(m.sus, 0, 9, 1 / 60);
  const sq = motionOK() ? Math.round(m.sus * 2) : 0, air = !m.grounded;
  if (ch === 'gyro') m.rotorA = (m.rotorA || 0) + (m.thrusting ? 0.9 : air ? 0.6 : 0.35);
  const footY = (ch === 'strider' && !air) ? function (dxm) { return m.y - terrainH(m.x + dxm); } : null;
  const cv = mechCompose(ch, L, r.body, Math.round(st.rideH * AM) - sq, m.wheelRot, Math.round(m.ang * 24) / 24, state.t, air, m.rotorA || 0, footY, function (bc, ox, oy) { mechLivePx(bc, r, ox, oy); });
  if (m.hurtT > 0) m.hurtT -= 1 / 60;
  const k = z / 24; // zoom
  art(c, function (cc) { cc.drawImage(cv, Math.round(A(sx) - MECH.OX * k), Math.round(A(sy) + sq - MECH.OY * k), Math.round(MECH.W * k), Math.round(MECH.H * k)); });
}
// Live pixels on the body: turret barrels, wrecked/damaged cells, hit flashes, shield arc. ox,oy = top-left of the grid.
function mechLivePx(c, r, ox, oy) {
  if (!r.parts) return;
  const m = r.mech, st = r.stats;
  if (st.weapons) for (const W of st.weapons) {
    const p = r.parts[W.pi]; if (p.hp <= 0) continue;
    const k = p.cells[0], cx = ox + k[0] * CS + 4, cy = oy + k[1] * CS + 4, a = -(p.aim || 0) + m.ang;
    if (p.kick > 0) p.kick -= 0.12;
    const len = (W.w.type === 'rail' || W.w.type === 'beam' ? 12 : 8) - (p.kick > 0 ? 2 : 0);
    pline(c, cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len, K.soot, 3); pline(c, cx, cy, cx + Math.cos(a) * (len - 1), cy + Math.sin(a) * (len - 1), W.w.kind === 'energy' ? K.cy : K.i6, 1);
    pr(c, cx - 2, cy - 2, 4, 4, K.soot); pr(c, cx - 1, cy - 1, 2, 2, K.b3);
  }
  for (const p of r.parts) {
    if (p.flash > 0) p.flash -= 1 / 60;
    if (p.hp >= p.max && p.flash <= 0) continue;
    for (const k of p.cells) {
      const x = ox + k[0] * CS, y = oy + k[1] * CS;
      if (p.hp <= 0) { pchecker(c, x, y, CS, CS, K.soot); pline(c, x + 1, y + 1, x + 6, y + 6, K.red, 1); pline(c, x + 6, y + 1, x + 1, y + 6, K.red, 1); }
      else if (p.hp < p.max * 0.5) { pchecker(c, x, y, CS, CS, K.dk); pd(c, x + 2, y + 3, K.am); }
      if (p.flash > 0.08) pr(c, x, y, CS, CS, K.wh);
    }
  }
  if (r.shield > 0) { // shield arc: a ring of cyan pixels in front of the hull
    const cx = ox + r.TW * CS / 2, cy = oy + r.TH * CS / 2, rx = r.TW * CS * 0.66, ry = r.TH * CS * 0.8, on = r.shieldFlash > 0; if (on) r.shieldFlash -= 1 / 60;
    for (let i = -9; i <= 9; i++) { const a = i * 0.16, x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry); pr(c, x, y, on ? 2 : 1, 2, (i + (state.frame >> 3)) & 1 ? K.cy : K.cyh); }
  }
}
// Static preview at an integer scale k (hangar x3, title x2): the same native sprites, just bigger pixels.
// x,y = art px of the hull-bottom centre. skipBody leaves the frame/parts to the caller (hangar editor).
function drawMechPreview(c, ch, x, y, k, body, t, clearScale) {
  const L = chassisLayout(ch, gridStep()), G = Math.round(CHASSIS[ch].clear * AM * (clearScale || 1));
  const cv = mechCompose(ch, L, body, G, t * 2, 0, t, false, t * 9, null, null);
  c.drawImage(cv, x - MECH.OX * k, y - MECH.OY * k, MECH.W * k, MECH.H * k);
}
function drawTitleMech(c, t) {
  const ch = state.save.chassis, st = computeStats(), key = ch + '|' + (state.save.paint | 0);
  if (!state.ui.titleBody || state.ui.titleKey !== key) { state.ui.titleBody = bakeBody(st); state.ui.titleKey = key; }
  const bob = motionOK() ? Math.round(Math.sin(t * 9)) : 0;
  art(c, function (cc) { drawMechPreview(cc, ch, 470, 300 + bob - Math.round(CHASSIS[ch].clear * AM * 2), 2, state.ui.titleBody, t, 1); });
}

// Test hook: counts locomotion pixels that fall inside any grid cell of a chassis (must be 0: parts are never hidden).
function locoOverlap(ch) {
  const L = chassisLayout(ch, 4), G = Math.round(CHASSIS[ch].clear * AM); let bad = 0;
  for (let k = 0; k < 6; k++) {
    mechCompose(ch, L, null, G, k * 0.9, 0, k * 0.37, false, k * 1.1, null, null);
    const x0 = MECH.OX - L.W * CS / 2, y0 = MECH.OY - L.H * CS, d = MECH.c.getImageData(x0, y0, L.W * CS, L.H * CS).data;
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { if (!layHas(L, x, y)) continue; for (let j = 1; j < CS; j++) for (let i = 1; i < CS; i++) if (d[((y * CS + j) * L.W * CS + x * CS + i) * 4 + 3] > 0) bad++; }
  }
  return bad;
}
function drawWheel(c, x, y, rad, rot) { c.fillStyle = K.dk; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } // legacy shim until the enemy sprites are rebuilt
function locoOverlapCells(ch) { // debug: which cells have locomotion pixels in them
  const L = chassisLayout(ch, 4), G = Math.round(CHASSIS[ch].clear * AM), out = {};
  for (let k = 0; k < 6; k++) {
    mechCompose(ch, L, null, G, k * 0.9, 0, k * 0.37, false, k * 1.1, null, null);
    const x0 = MECH.OX - L.W * CS / 2, y0 = MECH.OY - L.H * CS, d = MECH.c.getImageData(x0, y0, L.W * CS, L.H * CS).data;
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { if (!layHas(L, x, y)) continue; let n = 0; for (let j = 1; j < CS; j++) for (let i = 1; i < CS; i++) if (d[((y * CS + j) * L.W * CS + x * CS + i) * 4 + 3] > 0) n++; if (n) out[x + ',' + y] = (out[x + ',' + y] || 0) + n; }
  }
  return out;
}
