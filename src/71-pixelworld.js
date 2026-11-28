// 71-pixelworld: pixel-art drawing for everything that lives on the road: particles, casings, projectiles, beams,
// pickups, outposts, the siphon cable and every machine. Sprites are baked at native scale and blitted with hard pixels.
function finSpr(key, w, h, fn, det) { // flat shapes -> auto outline/bevel -> detail
  return spr(key, w, h, function (c) { const cv = makeCanvas(w, h), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; fn(x); pxFinish(cv); if (det) det(x); c.drawImage(cv, 0, 0); });
}
// ---- particles: square pixels; they thin out with a checker instead of fading ----
function fxDraw(c) {
  const z = AZ(), fr = state.frame;
  art(c, function (cc) {
    for (let i = 0; i < FX.p.length; i++) {
      const p = FX.p[i]; if (!p.on) continue;
      const x = AXw(p.x), y = AYw(p.y); if (x < -20 || x > PIX.W + 20 || y < -20 || y > PIX.H + 20) continue;
      const f = p.life / p.max; let s = Math.max(1, Math.round(p.size * z));
      switch (p.kind) {
        case 0: if (f < 0.45) { if (s < 2) { if ((i + fr) & 1) break; pr(cc, x, y, 1, 1, p.col); } else pchecker(cc, x - (s >> 1) + ((i + (fr >> 1)) & 1), y - (s >> 1), s, s, p.col); } else pr(cc, x - (s >> 1), y - (s >> 1), s, s, p.col); break;
        case 1: pr(cc, x, y, 2, 1, f > 0.5 ? K.wh : p.col); pd(cc, x - Math.sign(p.vx || 1), y + (p.vy > 0 ? 1 : -1), p.col); break;
        case 2: { const rx = Math.round(p.size * z), ry = Math.max(1, Math.round(rx * 0.4)), n = 14; for (let k = 0; k < n; k++) { if (f < 0.4 && ((k + fr) & 1)) continue; const a = k * TAU / n; pr(cc, x + Math.round(Math.cos(a) * rx), y + Math.round(Math.sin(a) * ry), 2, 1, p.col); } break; }
        case 3: pr(cc, x - 1, y - 1, 3, 3, K.soot); pr(cc, x, y, 2 - ((i + (fr >> 2)) & 1), 2, p.col); break;
        case 4: s = Math.max(1, s); pr(cc, x - (s >> 1), y - (s >> 1), s, s, f > 0.5 ? K.b4 : p.col); if (s > 2 && f > 0.6) pr(cc, x - (s >> 2), y - (s >> 2), Math.max(1, s >> 1), Math.max(1, s >> 1), K.wh); break;
        case 5: pr(cc, x, y, 1, 2, p.col); break;
      }
    }
    for (let i = 0; i < FX.c.length; i++) { const k = FX.c[i]; if (!k.on) continue; const x = AXw(k.x), y = AYw(k.y); if (k.life < 0.4 && ((i + fr) & 1)) continue; pr(cc, x, y, 2, 1, K.b3); pd(cc, x + ((Math.floor(k.rot) & 1) ? 0 : 1), y - 1, K.b1); }
  });
}
// ---- projectiles, beams, arcs ----
function projDraw(c) {
  const lag = (1 - loop.alpha) * CFG.DT;
  art(c, function (cc) {
    for (let i = 0; i < PROJ.p.length; i++) {
      const p = PROJ.p[i]; if (!p.on) continue;
      const x = AXw(p.x - p.vx * lag), y = AYw(p.y - p.vy * lag); if (x < -30 || x > PIX.W + 30) continue;
      if (p.type === 3 || p.type === 4) { pr(cc, x - 2, y - 2, 5, 5, K.soot); pr(cc, x - 1, y - 1, 3, 3, p.en ? K.red : K.am); pd(cc, x - 1, y - 1, K.wh); }
      else if (p.type === 5) { pr(cc, x - 3, y - 3, 7, 7, K.soot); pr(cc, x - 2, y - 2, 5, 5, p.col); pd(cc, x - 1, y - 1, K.wh); }
      else { const v = Math.hypot(p.vx, p.vy) || 1, dx = p.vx / v, dy = -p.vy / v, len = p.type === 2 ? 10 : 4; pline(cc, x, y, x - dx * len, y - dy * len, p.type === 2 ? K.cy : (p.en ? K.red : K.b3), 1); pd(cc, x, y, p.type === 2 ? K.cyh : K.wh); }
    }
  });
}
function drawBeams(c, r) {
  const st = r.stats;
  art(c, function (cc) {
    if (st.weapons) for (const W of st.weapons) {
      const p = r.parts[W.pi]; if (!p.firing || p.beamX == null) continue;
      partWorld(r, p, _wp); const x0 = AXw(_wp.x), y0 = AYw(_wp.y);
      if (W.w.type === 'beam') { const x1 = AXw(p.beamX), y1 = AYw(p.beamY); pline(cc, x0, y0, x1, y1, K.mg, 3); pline(cc, x0, y0, x1, y1, K.wh, 1); pr(cc, x1 - 2, y1 - 2, 5, 5, K.wh); }
      else if (vrand() < 0.7) fxFlame(_wp.x + Math.cos(p.aim) * vr(1, W.w.range * 0.8), _wp.y + Math.sin(p.aim) * vr(1, W.w.range * 0.8), Math.cos(p.aim) * 8, Math.sin(p.aim) * 8, 0.5, vrand() < 0.5 ? K.mg : K.cy);
    }
    for (let i = r.arcs.length - 1; i >= 0; i--) { // jagged lightning, redrawn every frame
      const a = r.arcs[i]; a.t -= 1 / 60; if (a.t <= 0) { r.arcs.splice(i, 1); continue; }
      let px = AXw(a.x0), py = AYw(a.y0); const x1 = AXw(a.x1), y1 = AYw(a.y1);
      for (let k = 1; k <= 5; k++) { const u = k / 5, nx = k === 5 ? x1 : Math.round(lerp(AXw(a.x0), x1, u) + vr(-4, 4)), ny = k === 5 ? y1 : Math.round(lerp(AYw(a.y0), y1, u) + vr(-4, 4)); pline(cc, px, py, nx, ny, a.col || K.cy, 1); px = nx; py = ny; }
      pr(cc, x1 - 1, y1 - 1, 3, 3, K.wh);
    }
  });
}
// ---- pickups ----
function picksDraw(c, r) {
  art(c, function (cc) {
    for (const p of r.picks) {
      const x = AXw(p.x), y = AYw(p.y); if (x < -12 || x > PIX.W + 12) continue;
      if (p.still && !p.home) {
        if (p.kind === 'crude') { pbox(cc, x - 3, y - 8, 7, 10, K.b2, K.b4, K.b0); pr(cc, x - 2, y - 4, 5, 1, K.soot); pd(cc, x, y - 9, K.red); }
        else { pr(cc, x - 5, y - 1, 11, 3, K.soot); pr(cc, x - 3, y - 4, 7, 4, K.soot); pr(cc, x - 4, y, 9, 1, K.i3); pr(cc, x - 2, y - 3, 5, 3, K.i4); pd(cc, x - 1, y - 3, K.bone); pd(cc, x + 2, y - 1, K.r2); }
        continue;
      }
      const col = resColor(p.kind);
      if (p.kind === 'volt') { pr(cc, x - 2, y - 1, 5, 3, K.soot); pr(cc, x - 1, y - 2, 3, 5, K.soot); pr(cc, x - 1, y - 1, 3, 3, col); pd(cc, x, y, K.wh); }
      else { pr(cc, x - 2, y - 2, 5, 5, K.soot); pr(cc, x - 1, y - 1, 3, 3, col); pd(cc, x - 1, y - 1, K.wh); }
    }
  });
}
// ---- outposts ----
function outpostSpr(used) {
  return finSpr('outpost|' + used, 170, 124, function (x) {
    pr(x, 6, 14, 10, 110, K.i3); pr(x, 154, 14, 10, 110, K.i3); pr(x, 0, 4, 170, 14, used ? K.i2 : K.t1);
    pr(x, 24, 70, 30, 54, K.r2); pr(x, 156, 0, 3, 6, K.i4); pr(x, 14, 82, 12, 4, K.i4); pr(x, 36, 16, 4, 56, K.i4); // pump, antenna, fuel line to the post, feed pipe up to the gantry
  }, function (x) {
    for (let i = 0; i < 12; i++) if (i % 2) pr(x, 4 + i * 14, 15, 14, 2, K.am);
    for (let k = 0; k < 6; k++) { pd(x, 8, 24 + k * 18, K.b2); pd(x, 160, 24 + k * 18, K.b2); }
    pr(x, 28, 76, 22, 14, K.soot); pr(x, 30, 78, 18, 10, used ? K.r0 : K.ok); pr(x, 30, 96, 18, 2, K.r0); pline(x, 54, 100, 70, 116, K.soot, 3); pline(x, 54, 100, 70, 116, K.i5, 1);
    prust(x, 6, 20, 10, 100, 4, 0.04); prust(x, 154, 20, 10, 100, 8, 0.04);
  });
}
function outpostDraw(c, r) {
  const z = AZ(), k = z / AM;
  for (const o of r.outposts) {
    const sx = SX(o.x); if (sx < -260 || sx > CFG.W + 260) continue;
    const g = terrainH(o.x), x = AXw(o.x), y = AYw(g), cv = outpostSpr(o.used ? 1 : 0), W = Math.round(CFG.OUTPOST.width * z);
    art(c, function (cc) {
      cc.drawImage(cv, x - Math.round(85 * k), y - Math.round(124 * k), Math.round(170 * k), Math.round(124 * k));
      const fx = x + Math.round(72 * k), fy = y - Math.round(124 * k), wv = Math.round(Math.sin(state.t * 4) * 1); // flag
      pr(cc, fx, fy - 14, 13, 8, K.soot); pr(cc, fx + 1, fy - 13 + wv, 11, 6, o.used ? K.i4 : K.cy);
      for (let i = -W / 2; i < W / 2; i += 6) pr(cc, Math.round(x + i), y + 2, 3, 1, o.used ? K.i4 : K.am); // docking pad marks
      if (!o.used && r.dock.at === o && r.dock.t > 0) { const f = clamp(r.dock.t / CFG.OUTPOST.dockTime, 0, 1); pr(cc, x - 21, y - Math.round(140 * k) - 1, 42, 5, K.soot); pr(cc, x - 20, y - Math.round(140 * k), Math.round(40 * f), 3, K.ok); }
    });
    txt(c, 'OUTPOST ' + o.n, sx - 90, SY(g) - 181 * cam.zoom, 180, 14, { size: 10, align: 'center', weight: 900, color: COL.white, stroke: COL.ink, strokeW: 3 });
    if (!o.used && r.dock.at === o) txt(c, r.dock.t > 0 ? 'DOCKING…' : 'HOLD S TO STOP AND DOCK', sx - 140, SY(g) - 232 * cam.zoom, 280, 18, { size: 13, align: 'center', weight: 900, color: COL.green, stroke: COL.ink, strokeW: 4 });
  }
}
// ---- siphon cable ----
function siphonDraw(c, r) {
  const S = r.siph; if (!S || !S.tgt || !S.active) return;
  const e = S.tgt, x0 = AXw(S.org.x), y0 = AYw(S.org.y), x1 = AXw(e.x), y1 = AYw(e.y), mx = (x0 + x1) >> 1, my = ((y0 + y1) >> 1) + 10;
  art(c, function (cc) {
    pline(cc, x0, y0, mx, my, K.soot, 3); pline(cc, mx, my, x1, y1, K.soot, 3); pline(cc, x0, y0, mx, my, K.v3, 1); pline(cc, mx, my, x1, y1, K.v3, 1);
    for (let i = 0; i < 4; i++) { const u = 1 - ((state.t * 1.6 + i / 4) % 1), bx = u < 0.5 ? lerp(x0, mx, u * 2) : lerp(mx, x1, u * 2 - 1), by = u < 0.5 ? lerp(y0, my, u * 2) : lerp(my, y1, u * 2 - 1); pr(cc, Math.round(bx) - 1, Math.round(by) - 1, 3, 3, e.t === 'tanker' ? K.am : K.cy); }
    const rr2 = Math.round(e.r * AZ()) + 4, b = (state.frame >> 3) & 1; // lock brackets
    for (const q of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { pr(cc, x1 + q[0] * (rr2 + b) - (q[0] > 0 ? 3 : 0), y1 + q[1] * (rr2 + b), 4, 1, K.am); pr(cc, x1 + q[0] * (rr2 + b), y1 + q[1] * (rr2 + b) - (q[1] > 0 ? 3 : 0), 1, 4, K.am); }
  });
}

// ---- machines. Sprites face LEFT (toward the oncoming rig); raiders flip when they come up from behind. ----
const ENEMY_SPR = {
  raider: function (f, el) { return finSpr('e|raider|' + f + el, 46, 26, function (x) { ppoly(x, [4, 16, 8, 8, 26, 5, 40, 9, 44, 16, 42, 20, 4, 20], el ? K.b2 : K.r2); pr(x, 22, 2, 2, 5, K.i4); }, function (x) { pr(x, 7, 10, 5, 4, K.soot); pr(x, 8, 11, 3, 2, K.red); pd(x, 8, 11, K.wh); pr(x, 16, 9, 22, 1, K.r4); pr(x, 21, 1, 4, 2, K.am); pr(x, 12, 17, 26, 1, K.r0); x.drawImage(wheelSpr(5, f * 2), 7, 15); x.drawImage(wheelSpr(5, f * 2 + 1), 30, 15); }); },
  latcher: function (f, el) { return finSpr('e|latcher|' + f + el, 46, 28, function (x) { ppoly(x, [12, 8, 40, 6, 44, 12, 44, 22, 12, 22], el ? K.b2 : K.g2); pr(x, 2, 8 - f, 12, 3, K.i5); pr(x, 2, 17 + f, 12, 3, K.i5); }, function (x) { pr(x, 14, 11, 5, 4, K.soot); pr(x, 15, 12, 3, 2, K.red); pd(x, 15, 12, K.wh); pr(x, 2, 11 - f, 2, 2, K.bone); pr(x, 2, 16 + f, 2, 2, K.bone); pr(x, 24, 9, 16, 1, K.g3); x.drawImage(wheelSpr(5, f * 2), 14, 17); x.drawImage(wheelSpr(5, f * 2 + 1), 32, 17); }); },
  tanker: function (f, el) { return finSpr('e|tanker|' + f + el, 80, 38, function (x) { pr(x, 4, 12, 20, 18, el ? K.b1 : K.r1); ppoly(x, [24, 6, 72, 6, 78, 12, 78, 24, 72, 30, 24, 30], K.b2); pr(x, 2, 28, 76, 4, K.i3); }, function (x) { pr(x, 7, 15, 6, 5, K.soot); pr(x, 8, 16, 4, 3, K.red); pd(x, 8, 16, K.wh); for (const bx of [34, 50, 66]) pr(x, bx, 7, 1, 23, K.b0); pr(x, 28, 9, 42, 1, K.b4); for (let i = 0; i < 5; i++) pr(x, 26 + i * 10, 26, 5, 2, i % 2 ? K.soot : K.am); prust(x, 26, 8, 50, 20, 6, 0.02); x.drawImage(wheelSpr(5, f * 2), 6, 27); x.drawImage(wheelSpr(5, f * 2 + 1), 30, 27); x.drawImage(wheelSpr(5, f * 2), 48, 27); x.drawImage(wheelSpr(5, f * 2 + 1), 66, 27); }); },
  drone: function (f, el) { return finSpr('e|drone|' + f + el, 30, 24, function (x) { pr(x, 3, 5, 24, 2, K.i4); pr(x, 4, 2, 2, 4, K.i4); pr(x, 24, 2, 2, 4, K.i4); pr(x, 9, 6, 12, 9, el ? K.b2 : K.i4); pr(x, 11, 16, 8, 7, K.b1); pr(x, 13, 14, 1, 3, K.i3); pr(x, 17, 14, 1, 3, K.i3); }, function (x) { pr(x, 12, 9, 5, 4, K.soot); pr(x, 13, 10, 3, 2, K.cy); pd(x, 13, 10, K.wh); if (f) { pr(x, 0, 3, 9, 1, K.bone); pr(x, 21, 3, 9, 1, K.bone); } else { pr(x, 2, 3, 5, 1, K.i6); pr(x, 23, 3, 5, 1, K.i6); } pr(x, 12, 19, 6, 1, K.b3); }); },
  zeppelin: function (f, el) { return finSpr('e|zep|' + f + el, 100, 46, function (x) { for (let y = 0; y < 26; y++) { const u = (y - 12.5) / 13, hw = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 44); pr(x, 52 - hw, 4 + y, hw * 2, 1, K.bone); } ppoly(x, [92, 16, 100, 6, 100, 30], el ? K.b2 : K.r2); pr(x, 38, 31, 28, 10, K.i3); pr(x, 44, 28, 2, 4, K.i4); pr(x, 60, 28, 2, 4, K.i4); }, function (x) { for (let y = 15; y < 30; y++) { const u = (y - 12.5 - 4) / 13, hw = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 44) - 1; if (hw > 0) pr(x, 52 - hw, y, hw * 2, 1, K.i6); } for (const bx of [30, 50, 70]) pr(x, bx, 6, 2, 22, el ? K.b2 : K.r2); pr(x, 14, 9, 70, 1, K.wh); pr(x, 42, 34, 5, 4, K.soot); pr(x, 43, 35, 3, 2, K.am); pd(x, 43, 35, K.wh); pr(x, 64, 35, 3, 2, K.i5); pr(x, 66, f ? 33 : 34, 1, f ? 7 : 4, K.bone); }); },
  mine: function (f, el) { return finSpr('e|mine|' + f + el, 18, 12, function (x) { pr(x, 3, 6, 12, 6, K.i3); pr(x, 5, 4, 8, 2, K.i3); pr(x, 2, 3, 2, 4, K.i4); pr(x, 14, 3, 2, 4, K.i4); pr(x, 8, 1, 2, 3, K.i4); }, function (x) { pr(x, 4, 9, 10, 1, el ? K.b3 : K.i1); pr(x, 8, 0, 2, 2, f ? K.red : K.r0); if (f) pd(x, 8, 0, K.wh); }); },
  mortar: function (f, el) { return finSpr('e|mortar|' + f + el, 34, 26, function (x) { pline(x, 22, 18, 10, 4, K.i4, 6); pr(x, 2, 17, 10, 7, K.s2); pr(x, 12, 17, 10, 7, K.s2); pr(x, 22, 17, 10, 7, K.s2); pr(x, 7, 22, 10, 4, K.s1); pr(x, 17, 22, 10, 4, K.s1); }, function (x) { pline(x, 21, 16, 11, 5, el ? K.b3 : K.i6, 1); pr(x, 7, 1, 5, 5, K.soot); pr(x, 22, 12, 4, 3, K.soot); pr(x, 23, 13, 2, 1, K.red); pd(x, 5, 20, K.s0); pd(x, 15, 20, K.s0); pd(x, 25, 20, K.s0); }); },
  barricade: function (f, el) { return finSpr('e|barr|' + f + el, 36, 30, function (x) { pr(x, 3, 8, 30, 20, K.r1); pr(x, 0, 14, 36, 5, K.i3); pline(x, 8, 8, 5, 0, K.i4, 2); pline(x, 26, 8, 30, 1, K.i4, 2); pline(x, 4, 28, 0, 30, K.i3, 3); pline(x, 32, 28, 36, 30, K.i3, 3); }, function (x) { for (let i = 0; i < 6; i++) pr(x, 2 + i * 6, 15, 3, 3, i % 2 ? K.soot : K.am); pr(x, 6, 22, 10, 4, K.i2); pr(x, 20, 10, 9, 3, el ? K.b2 : K.i2); prust(x, 4, 9, 28, 18, 11, 0.05); pd(x, 7, 23, K.b2); pd(x, 14, 23, K.b2); }); },
  spire: function (f, el) { return finSpr('e|spire|' + f + el, 26, 80, function (x) { ppoly(x, [8, 80, 11, 14, 15, 14, 18, 80], K.i3); pr(x, 4, 72, 18, 8, K.i2); for (let i = 0; i < 4; i++) pr(x, 7 - (i >> 1), 24 + i * 12, 12 + (i >> 1) * 2, 3, K.b1); pr(x, 8, 2, 10, 10, f ? K.wh : (el ? K.b3 : K.cy)); pr(x, 10, 0, 6, 14, f ? K.wh : (el ? K.b3 : K.cy)); }, function (x) { pr(x, 11, 4, 2, 2, K.wh); for (let i = 0; i < 5; i++) pd(x, 13, 30 + i * 9, K.b3); prust(x, 6, 20, 14, 56, 5, 0.03); }); },
};
function entDraw(c, r, e) {
  const lag = (1 - loop.alpha) * CFG.DT, wx = e.x - (e.vx || 0) * lag;
  const sx = SX(wx); if (sx < -160 || sx > CFG.W + 160) return;
  const fn = ENEMY_SPR[e.t]; if (!fn) return;
  const t = state.t, k = AZ() / AM, gnd = !e.air && !e.latched;
  let f = (state.frame >> 3) & 1;
  if (e.t === 'mine') f = (e.st === 1 || Math.sin(t * 6 + e.seed * 9) > 0.3) ? 1 : 0; else if (e.t === 'spire') f = e.st === 1 ? ((state.frame >> 1) & 1) : 0; else if (e.t === 'mortar' || e.t === 'barricade') f = 0;
  const cv = fn(f, e.elite ? 1 : 0);
  let x = AXw(wx), y = gnd ? AYw(terrainH(e.x)) : AYw(e.y);
  if (e.hitT > 0 && motionOK()) { x += (state.frame & 1) ? 1 : -1; y += ((state.frame >> 1) & 1) ? 1 : -1; } // a struck machine shakes; it is never frozen
  const flip = (e.t === 'raider' || e.t === 'latcher') && e.x < r.mech.x - 1, rot = gnd && (e.t === 'raider' || e.t === 'tanker' || e.t === 'latcher') ? -Math.round(Math.atan(terrainSlope(e.x)) * 12) / 12 : 0;
  art(c, function (cc) {
    drawSpr(cc, cv, x, y, { scale: k, flip: flip, rot: rot, ay: gnd ? cv.height : cv.height / 2 });
    const top = y - Math.round((gnd ? cv.height : cv.height / 2) * k);
    if (e.t === 'tanker') { const fr = clamp(e.crude / CFG.ENEMY.tanker.crude, 0, 1), gw = Math.round(30 * k); pr(cc, x - gw / 2 - 1, top - 6, gw + 2, 4, K.soot); pr(cc, x - gw / 2, top - 5, Math.round(gw * fr), 2, K.am); }
    if (e.hp < e.max && e.t !== 'mine') { const w = Math.round(22 * k); pr(cc, x - w / 2 - 1, top - 11, w + 2, 4, K.soot); pr(cc, x - w / 2, top - 10, Math.round(w * clamp(e.hp / e.max, 0, 1)), 2, e.elite ? K.b3 : K.red); }
    if (e.elite) { pr(cc, x - 2, top - 16, 5, 3, K.soot); pr(cc, x - 1, top - 15, 3, 1, K.b4); }
    if (e.t === 'mortar' && (e.st === 1 || (e.st === 2 && e.shellT > 0))) { // telegraph: dotted arc + landing ellipse
      const tx = AXw(e.tx), ty = AYw(e.ty), on = (state.frame >> 2) & 1, apex = Math.min(y, ty) - Math.round(70 * k);
      for (let i = 0; i <= 16; i++) { if ((i + on) & 1) continue; const u = i / 16, a = 1 - u; pr(cc, Math.round(a * a * x + 2 * a * u * ((x + tx) / 2) + u * u * tx), Math.round(a * a * (top + 4) + 2 * a * u * apex + u * u * ty), 2, 2, K.red); }
      const rx = Math.round(CFG.ENEMY.mortar.aoe * AZ()); for (let i = 0; i < 16; i++) { if ((i + on) & 1) continue; const a = i * TAU / 16; pr(cc, tx + Math.round(Math.cos(a) * rx), ty + Math.round(Math.sin(a) * rx * 0.3), 2, 1, K.rdh); }
    }
    if (e.t === 'spire' && (e.st === 1 || e.zap > 0)) for (const bd of (e.elite ? [0, 1] : [e.band])) { // lightning band: dashed warning box, then a solid discharge (elites: both)
      const E = CFG.ENEMY.spire, g = terrainH(e.x), x0 = AXw(e.x - 30), x1 = AXw(e.x + 30), y0 = bd === 0 ? AYw(g + E.band) : AYw(g + 4 + E.band * 2), y1 = bd === 0 ? AYw(g - 0.3) : AYw(g + 4);
      if (e.zap > 0) { pr(cc, x0, y0, x1 - x0, y1 - y0, K.cy); pchecker(cc, x0, y0, x1 - x0, y1 - y0, K.wh); pr(cc, x0, (y0 + y1) >> 1, x1 - x0, 2, K.wh); }
      else { const on = (state.frame >> 2) & 1; for (let xx = x0 + on * 4; xx < x1; xx += 8) { pr(cc, xx, y0, 4, 1, K.red); pr(cc, xx, y1, 4, 1, K.red); } pchecker(cc, x0, y0 + 1, x1 - x0, y1 - y0 - 1, K.r1); }
    }
  });
}
