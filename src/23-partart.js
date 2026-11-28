// 23-partart: bespoke cel-shaded art for every part. PART_ART[id](c, s, P, t): canonical orientation,
// origin at the top-left of the part's bounding box, s = cell size in px, P = paint tokens, t = seconds (for idle motion).
// Fixed material colours carry the category identity; painted housings use P so paint schemes re-colour them.
const PA = {
  brass: '#D9A441', copper: '#C97A3F', rust: '#B0563A', iron: '#7D7488', dark: '#5C5470', pit: '#3A3444', gun: '#6E7C91',
  eng: '#C9552F', cool: '#6FC3E8', frost: '#C8F4FA', volt: '#F2D24B', green: '#7BE36B', rubber: '#E08A3A',
  mag: '#E0527A', plasma: '#FF4FA3', lens: '#F0503C', cable: '#B38AE8', nos: '#5FA8FF', hot: '#FF7A3B',
};
function paO(s) { return s < 20 ? 1.25 : 2; }                 // ink outline width
function paL(s) { return Math.max(1, s * 0.055); }             // inner detail line width
function paBox(c, x, y, w, h, r, fill, s, o) {
  o = o || {};
  celBox(c, x, y, w, h, r, fill, { ink: o.ink == null ? paO(s) : o.ink, shadowFrac: o.sf == null ? 0.34 : o.sf, hiFrac: o.hf == null ? 0.1 : o.hf, shadow: o.sh, hi: o.hi });
}
function paDot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.6, r), 0, TAU); c.fill(); }
function paLine(c, pts, col, lw, cap) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = cap || 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke();
}
// Pipe / thick stroke with an ink edge.
function paPipe(c, pts, col, w, s, cap) { paLine(c, pts, COL.ink, w + paO(s) * 2, cap || 'butt'); paLine(c, pts, col, w, cap || 'butt'); }
// Polygon surface: flat fill + hard shadow below shY + optional highlight rects + ink.
function paPoly(c, pts, fill, s, o) {
  o = o || {};
  c.save(); polyPath(c, pts); c.fillStyle = fill; c.fill(); c.clip();
  if (o.shY != null) { c.fillStyle = o.sh || shade(fill, -0.28); c.fillRect(-s, o.shY, s * 6, s * 6); }
  if (o.hi) { c.fillStyle = o.hiCol || shade(fill, 0.35); for (const r of o.hi) c.fillRect(r[0], r[1], r[2], r[3]); }
  c.restore();
  polyPath(c, pts); ink(c, o.ink == null ? paO(s) : o.ink);
}
function paEllipse(c, cx, cy, rx, ry, fill, s, o) {
  o = o || {};
  c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); c.clip();
  c.fillStyle = o.sh || shade(fill, -0.28); c.fillRect(cx - rx - 1, cy + ry * 0.3, rx * 2 + 2, ry);
  c.fillStyle = o.hi || shade(fill, 0.4); c.beginPath(); c.ellipse(cx - rx * 0.35, cy - ry * 0.5, rx * 0.3, Math.max(0.8, ry * 0.14), 0, 0, TAU); c.fill();
  c.restore();
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); ink(c, paO(s));
}
function paCirc(c, x, y, r, fill, s, k) { celCircle(c, x, y, r, fill, { ink: paO(s) * (k || 1) }); }
function paHex(c, x, y, r) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + TAU / 12; if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
function paSpokes(c, x, y, r, n, rot, col, lw) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'butt'; c.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i * Math.PI / n; c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); }
// Chamfered outlines for the L (cells 0,0 0,1 1,1) and T (0,0 1,0 2,0 1,1) shapes, 1 px inset.
function paLPts(s, k) { return [1 + k, 1, s - 1 - k, 1, s - 1, 1 + k, s - 1, s + 1, 2 * s - 1 - k, s + 1, 2 * s - 1, s + 1 + k, 2 * s - 1, 2 * s - 1 - k, 2 * s - 1 - k, 2 * s - 1, 1 + k, 2 * s - 1, 1, 2 * s - 1 - k, 1, 1 + k]; }
function paTPts(s, k) { return [1 + k, 1, 3 * s - 1 - k, 1, 3 * s - 1, 1 + k, 3 * s - 1, s - 1 - k, 3 * s - 1 - k, s - 1, 2 * s - 1, s - 1, 2 * s - 1, 2 * s - 1 - k, 2 * s - 1 - k, 2 * s - 1, s + 1 + k, 2 * s - 1, s + 1, 2 * s - 1 - k, s + 1, s - 1, 1 + k, s - 1, 1, s - 1 - k, 1, 1 + k]; }
// Thruster bell pointing LEFT, mouth at x0, throat at x1, centred on cy.
function paBell(c, x0, x1, cy, rMouth, rThroat, s, t, ph) {
  paPoly(c, [x1, cy - rThroat, x0, cy - rMouth, x0, cy + rMouth, x1, cy + rThroat], PA.gun, s, { shY: cy + rMouth * 0.25 });
  const f = 0.82 + 0.12 * Math.sin(t * 14 + (ph || 0)), d = (x1 - x0) * 0.3;
  c.fillStyle = PA.hot; polyPath(c, [x1 - d, cy - rThroat * 0.7, x0 + 1, cy - rMouth * 0.68 * f, x0 + 1, cy + rMouth * 0.68 * f, x1 - d, cy + rThroat * 0.7]); c.fill();
  c.fillStyle = '#FFE9A8'; polyPath(c, [x1 - d, cy - rThroat * 0.3, x0 + 1, cy - rMouth * 0.3 * f, x0 + 1, cy + rMouth * 0.3 * f, x1 - d, cy + rThroat * 0.3]); c.fill();
}
// Gun barrel pointing right from x0 to x1 with a dark muzzle.
function paBarrel(c, x0, x1, cy, th, s, col) {
  paBox(c, x0, cy - th / 2, x1 - x0, th, th * 0.25, col || COL.steelHi, s, { sf: 0.4, hf: 0.2, ink: paO(s) * 0.85 });
  const mw = Math.max(1.5, (x1 - x0) * 0.16); c.fillStyle = PA.pit; c.fillRect(x1 - mw - 0.5, cy - th / 2 + 0.5, mw, th - 1);
}

const PART_ART = {
  // ---------------- core ----------------
  core: function (c, s, P, t) {
    const o = paO(s), W = 2 * s;
    paBox(c, 1, 1, W - 2, s - 2, s * 0.3, P.trim, s, { sf: 0.3 });
    rr(c, W * 0.14, s * 0.2, W * 0.72, s * 0.58, s * 0.24); c.fillStyle = P.glow; c.fill();
    c.save(); c.clip(); c.fillStyle = shade(P.glow, -0.22); c.fillRect(0, s * 0.58, W, s); c.restore();
    rr(c, W * 0.14, s * 0.2, W * 0.72, s * 0.58, s * 0.24); ink(c, o * 0.8);
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(W * 0.22, s * 0.29, W * 0.28, Math.max(1.5, s * 0.1));
    if (s >= 20) { paDot(c, W * 0.07, s * 0.5, s * 0.05, P.accent); paDot(c, W * 0.93, s * 0.5, s * 0.05, P.accent); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(W * 0.54, s * 0.29, W * 0.06, s * 0.1); }
  },

  // ---------------- engines ----------------
  rust_engine: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    for (let i = 0; i < 3; i++) { // piston heads bob above the block
      const ph = s * (0.22 + 0.05 * Math.sin(t * 9 + i * 2.1)), x = W * (0.1 + i * 0.22);
      paBox(c, x, s * 0.4 - ph, W * 0.15, ph + s * 0.08, s * 0.05, COL.steelHi, s, { ink: o * 0.85, sf: 0.3, hf: 0.2 });
    }
    paBox(c, W * 0.8, s * 0.1, W * 0.12, s * 0.4, s * 0.06, PA.dark, s, { ink: o * 0.85 }); // exhaust stack
    paBox(c, 1, s * 0.38, W - 2, s * 0.62 - 1, s * 0.12, PA.rust, s, { sf: 0.4 });
    c.fillStyle = shade(PA.rust, -0.22); c.fillRect(W * 0.1, s * 0.56, W * 0.14, s * 0.1); c.fillRect(W * 0.66, s * 0.68, W * 0.2, s * 0.09);
    c.fillStyle = COL.steel; c.fillRect(W * 0.36, s * 0.54, W * 0.2, s * 0.24);
    if (big) { c.lineWidth = l; c.strokeStyle = COL.ink; c.strokeRect(W * 0.36, s * 0.54, W * 0.2, s * 0.24); paDot(c, W * 0.39, s * 0.6, s * 0.03, COL.ink); paDot(c, W * 0.53, s * 0.72, s * 0.03, COL.ink); }
  },
  twin_cam: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, H = 2 * s, big = s >= 20;
    paBox(c, 1, 1, W - 2, H - 2, s * 0.16, PA.eng, s, { sf: 0.22, hf: 0.05 });
    paLine(c, [W * 0.84, H * 0.28, W * 0.84, H * 0.72], COL.ink, s * 0.36 + o * 2, 'butt'); paLine(c, [W * 0.84, H * 0.28, W * 0.84, H * 0.72], PA.pit, s * 0.36, 'butt'); // belt
    for (let i = 0; i < 2; i++) {
      const y = H * (0.13 + i * 0.42);
      paBox(c, W * 0.08, y, W * 0.58, H * 0.3, s * 0.16, COL.steelHi, s, { sf: 0.36, hf: 0.14 });
      c.fillStyle = COL.steelSh; c.fillRect(W * 0.16, y + H * 0.135, W * 0.42, Math.max(1, H * 0.03));
      if (big) for (let b = 0; b < 3; b++) paDot(c, W * (0.16 + b * 0.21), y + H * 0.07, s * 0.035, COL.ink);
      paCirc(c, W * 0.84, y + H * 0.15, s * 0.2, COL.steel, s, 0.85);
      paSpokes(c, W * 0.84, y + H * 0.15, s * 0.14, 2, t * 5 + i, COL.ink, l);
      paDot(c, W * 0.84, y + H * 0.15, s * 0.06, P.accent);
    }
  },
  nitro_screamer: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 3 * s, big = s >= 20;
    for (let i = 0; i < 4; i++) paBox(c, W * (0.05 + i * 0.1), s * 0.12, W * 0.06, s * 0.3, s * 0.05, COL.steelHi, s, { ink: o * 0.8, sf: 0.3, hf: 0.2 }); // header pipes
    for (let i = 0; i < 2; i++) { // injector bottles
      const x = W * (0.55 + i * 0.2);
      paBox(c, x, s * 0.06, W * 0.16, s * 0.4, s * 0.12, PA.nos, s, { sf: 0.3, hf: 0.16 });
      c.fillStyle = COL.white; c.fillRect(x + W * 0.1, s * 0.09, W * 0.025, s * 0.34);
    }
    paBox(c, 1, s * 0.36, W - 2, s * 0.64 - 1, s * 0.12, PA.eng, s, { sf: 0.36 });
    for (let i = 0; i < 3; i++) { const x = W * (0.2 + i * 0.22); paLine(c, [x, s * 0.52, x + W * 0.05, s * 0.67, x, s * 0.82], COL.amber, Math.max(1.2, s * 0.09), 'butt'); } // >>> chevrons
    if (big) { paDot(c, W * 0.06, s * 0.5, s * 0.04, COL.ink); paDot(c, W * 0.94, s * 0.5, s * 0.04, COL.ink); }
  },
  turbine_howler: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, k = s * 0.14;
    paPoly(c, paLPts(s, k), PA.eng, s, { shY: s * 1.68, hi: [[3, 3, s - 6, Math.max(1.5, s * 0.08)], [s, s + 3, s - 4, Math.max(1.5, s * 0.08)]] });
    // compressor casing along the foot with an amber outlet
    paBox(c, s * 0.2, s * 1.2, s * 1.62, s * 0.58, s * 0.2, COL.steelHi, s, { sf: 0.36, hf: 0.14 });
    for (let i = 0; i < 3; i++) { c.fillStyle = COL.steelSh; c.fillRect(s * (0.9 + i * 0.24), s * 1.24, Math.max(1, s * 0.07), s * 0.5); }
    paDot(c, s * 1.68, s * 1.49, s * 0.11, COL.amber); if (big) { c.beginPath(); c.arc(s * 1.68, s * 1.49, s * 0.11, 0, TAU); ink(c, l); }
    // intake fan
    paCirc(c, s * 0.5, s * 0.56, s * 0.38, COL.steel, s);
    paDot(c, s * 0.5, s * 0.56, s * 0.28, PA.pit);
    paSpokes(c, s * 0.5, s * 0.56, s * 0.27, 3, t * 7, COL.steelHi, Math.max(1.2, s * 0.09));
    paDot(c, s * 0.5, s * 0.56, s * 0.09, P.accent);
  },
  isotope_heart: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20, pul = 0.5 + 0.5 * Math.sin(t * 3);
    paBox(c, 1, 1, W - 2, W - 2, s * 0.18, PA.iron, s, { sf: 0.22, hf: 0.05 });
    c.fillStyle = COL.amber; // hazard corners
    polyPath(c, [s * 0.12, s * 0.12, s * 0.46, s * 0.12, s * 0.12, s * 0.46]); c.fill(); polyPath(c, [W - s * 0.12, W - s * 0.12, W - s * 0.46, W - s * 0.12, W - s * 0.12, W - s * 0.46]); c.fill();
    polyPath(c, [W - s * 0.12, s * 0.12, W - s * 0.46, s * 0.12, W - s * 0.12, s * 0.46]); c.fill(); polyPath(c, [s * 0.12, W - s * 0.12, s * 0.46, W - s * 0.12, s * 0.12, W - s * 0.46]); c.fill();
    paCirc(c, s, s, s * 0.68, COL.steel, s);
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4; paBox(c, s + Math.cos(a) * s * 0.6 - s * 0.11, s + Math.sin(a) * s * 0.6 - s * 0.11, s * 0.22, s * 0.22, s * 0.04, COL.steelHi, s, { ink: o * 0.8, hf: 0.2 }); }
    paDot(c, s, s, s * 0.46, COL.ink); paDot(c, s, s, s * 0.46 - o, '#9BF06A');
    paDot(c, s, s, s * (0.27 + 0.05 * pul), '#D8FFB0'); paDot(c, s, s, s * (0.12 + 0.03 * pul), '#FFFFFF');
  },

  // ---------------- fuel tanks ----------------
  jerry_can: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20;
    paBox(c, s * 0.18, s * 0.06, s * 0.34, s * 0.24, s * 0.06, COL.steel, s, { ink: o * 0.85 }); // handle
    paBox(c, s * 0.62, s * 0.1, s * 0.18, s * 0.2, s * 0.04, PA.eng, s, { ink: o * 0.85 });      // cap
    paPoly(c, [s * 0.12, s * 0.24, s * 0.62, s * 0.24, s * 0.88, s * 0.42, s * 0.88, s * 0.94, s * 0.12, s * 0.94], PA.brass, s, { shY: s * 0.72, hi: [[s * 0.18, s * 0.28, s * 0.4, Math.max(1.2, s * 0.07)]] });
    paLine(c, [s * 0.26, s * 0.44, s * 0.74, s * 0.84], shade(PA.brass, -0.34), l * 1.2, 'butt'); paLine(c, [s * 0.74, s * 0.44, s * 0.26, s * 0.84], shade(PA.brass, -0.34), l * 1.2, 'butt');
  },
  drum_tank: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    c.fillStyle = PA.pit; c.fillRect(W * 0.16, s * 0.84, W * 0.14, s * 0.12); c.fillRect(W * 0.7, s * 0.84, W * 0.14, s * 0.12); // feet
    paBox(c, W * 0.42, s * 0.04, W * 0.16, s * 0.2, s * 0.05, PA.eng, s, { ink: o * 0.85 });                                   // cap
    paBox(c, 1, s * 0.16, W - 2, s * 0.72, s * 0.34, PA.brass, s, { sf: 0.36, hf: 0.1 });
    c.fillStyle = shade(PA.brass, -0.34); c.fillRect(W * 0.3, s * 0.18, Math.max(1, s * 0.07), s * 0.68); c.fillRect(W * 0.62, s * 0.18, Math.max(1, s * 0.07), s * 0.68);
    rr(c, W * 0.72, s * 0.34, W * 0.13, s * 0.36, s * 0.05); c.fillStyle = PA.pit; c.fill();
    c.fillStyle = COL.amber; c.fillRect(W * 0.72 + 1, s * 0.5, W * 0.13 - 2, s * 0.2 - 1);
    if (big) { rr(c, W * 0.72, s * 0.34, W * 0.13, s * 0.36, s * 0.05); ink(c, l); }
  },
  saddle_tank: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, k = s * 0.26;
    paPoly(c, paLPts(s, k), PA.brass, s, { shY: s * 1.64, hi: [[s * 0.26, 3, s * 0.5, Math.max(1.5, s * 0.08)], [s, s + 3, s * 0.72, Math.max(1.5, s * 0.08)]] });
    // steel straps
    c.fillStyle = COL.steel; c.fillRect(2, s * 0.56, s - 4, s * 0.16); c.fillRect(s * 1.36, s + 2, s * 0.16, s - 4);
    c.fillStyle = COL.steelSh; c.fillRect(2, s * 0.67, s - 4, s * 0.05); c.fillRect(s * 1.36, s * 1.7, s * 0.16, s * 0.3 - 2);
    c.lineWidth = Math.max(1, o * 0.7); c.strokeStyle = COL.ink; c.beginPath();
    c.moveTo(1, s * 0.56); c.lineTo(s - 1, s * 0.56); c.moveTo(1, s * 0.72); c.lineTo(s - 1, s * 0.72);
    c.moveTo(s * 1.36, s + 1); c.lineTo(s * 1.36, 2 * s - 1); c.moveTo(s * 1.52, s + 1); c.lineTo(s * 1.52, 2 * s - 1); c.stroke();
    paCirc(c, s * 0.5, s * 0.3, s * 0.15, PA.eng, s, 0.85);                         // filler cap
    rr(c, s * 0.3, s * 1.3, s * 0.72, s * 0.3, s * 0.06); c.fillStyle = PA.pit; c.fill(); // gauge
    c.fillStyle = COL.amber; c.fillRect(s * 0.3 + 1, s * 1.3 + 1, s * 0.46, s * 0.3 - 2);
  },
  armored_cell: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    paBox(c, 1, 1, W - 2, W - 2, s * 0.14, PA.gun, s, { sf: 0.2, hf: 0.05 });
    paPoly(c, [s * 0.44, s * 0.24, W - s * 0.44, s * 0.24, W - s * 0.24, s * 0.44, W - s * 0.24, W - s * 0.44, W - s * 0.44, W - s * 0.24, s * 0.44, W - s * 0.24, s * 0.24, W - s * 0.44, s * 0.24, s * 0.44], COL.steelHi, s, { shY: s * 1.4, ink: o * 0.85, hi: [[s * 0.46, s * 0.28, s * 1.08, Math.max(1.2, s * 0.07)]] });
    rr(c, s * 0.5, s * 0.8, s, s * 0.4, s * 0.1); c.fillStyle = PA.pit; c.fill();
    c.fillStyle = COL.amber; c.fillRect(s * 0.5 + 1.5, s * 0.8 + 1.5, s * 0.74, s * 0.4 - 3);
    c.fillStyle = '#FFE9A8'; c.fillRect(s * 0.5 + 1.5, s * 0.8 + 1.5, s * 0.74, Math.max(1, s * 0.07));
    rr(c, s * 0.5, s * 0.8, s, s * 0.4, s * 0.1); ink(c, o * 0.8);
    for (let i = 0; i < 4; i++) paDot(c, i % 2 ? W - s * 0.2 : s * 0.2, i < 2 ? s * 0.2 : W - s * 0.2, s * 0.07, COL.ink); // rivets
    if (big) for (let i = 0; i < 4; i++) paDot(c, i % 2 ? W - s * 0.2 : s * 0.2, i < 2 ? s * 0.2 : W - s * 0.2, s * 0.035, COL.steelHi);
  },
  bladder_tank: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, br = 1 + 0.015 * Math.sin(t * 2);
    paEllipse(c, s * 1.5, s * 1.38, (s * 0.5 - 1.5) * br, s * 0.6 - 1.5, PA.rubber, s);
    paEllipse(c, s * 1.5, s * 0.5, s * 1.5 - 1.5, (s * 0.5 - 1.5) * br, PA.rubber, s);
    for (let i = 0; i < 2; i++) { // strap bands
      const x = s * (0.86 + i * 1.28);
      paLine(c, [x, s * 0.13, x, s * 0.87], COL.ink, s * 0.12 + o * 1.4, 'butt'); paLine(c, [x, s * 0.14, x, s * 0.86], COL.steelHi, s * 0.12, 'butt');
    }
    paBox(c, s * 1.38, s * 0.06, s * 0.24, s * 0.2, s * 0.05, COL.steel, s, { ink: o * 0.85 }); // valve
    paDot(c, s * 1.5, s * 1.62, s * 0.08, PA.eng);
  },

  // ---------------- reactors ----------------
  spark_coil: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, fl = Math.sin(t * 17) * 0.5 + 0.5;
    paBox(c, s * 0.06, s * 0.76, s * 0.88, s * 0.2, s * 0.06, PA.dark, s);
    c.fillStyle = COL.steel; c.fillRect(s * 0.44, s * 0.26, s * 0.12, s * 0.5);
    for (let i = 0; i < 3; i++) paBox(c, s * 0.14, s * (0.38 + i * 0.13), s * 0.72, s * 0.13, s * 0.06, PA.copper, s, { ink: o * 0.75, sf: 0.4, hf: 0.3 });
    // spark
    const r = s * (0.2 + 0.04 * fl);
    paSpokes(c, s * 0.5, s * 0.22, r, 2, 0, PA.volt, Math.max(1.3, s * 0.08));
    paSpokes(c, s * 0.5, s * 0.22, r * 0.7, 2, TAU / 8, PA.volt, Math.max(1, s * 0.06));
    paDot(c, s * 0.5, s * 0.22, s * 0.11, COL.ink); paDot(c, s * 0.5, s * 0.22, s * 0.11 - o * 0.6, '#FFFFFF');
  },
  volt_stack: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    paBox(c, 1, s * 0.12, W - 2, s * 0.84, s * 0.12, PA.dark, s, { sf: 0.2, hf: 0.06 });
    paLine(c, [W * 0.1, s * 0.2, W * 0.9, s * 0.2], PA.copper, Math.max(1.2, s * 0.08), 'butt'); // bus bar
    for (let i = 0; i < 4; i++) {
      const x = W * (0.07 + i * 0.22), on = Math.floor(t * 3) % 4 === i;
      paBox(c, x, s * 0.28, W * 0.18, s * 0.58, s * 0.06, PA.volt, s, { ink: o * 0.85, sf: 0.3, hf: 0.14 });
      c.fillStyle = PA.pit; c.fillRect(x + 1, s * 0.5, W * 0.18 - 2, s * 0.12);
      c.fillStyle = on ? '#FFFFFF' : COL.steelHi; c.fillRect(x + W * 0.06, s * 0.2, W * 0.06, s * 0.09);
    }
  },
  fusion_puck: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20, pul = 0.5 + 0.5 * Math.sin(t * 4);
    paBox(c, 1, 1, W - 2, W - 2, s * 0.2, PA.dark, s, { sf: 0.22, hf: 0.05 });
    paCirc(c, s, s, s * 0.8, COL.steelHi, s);
    for (let i = 0; i < 6; i++) { const a = t * 0.6 + i * TAU / 6; paDot(c, s + Math.cos(a) * s * 0.62, s + Math.sin(a) * s * 0.62, s * 0.1, COL.ink); paDot(c, s + Math.cos(a) * s * 0.62, s + Math.sin(a) * s * 0.62, s * 0.1 - o * 0.6, PA.copper); }
    paDot(c, s, s, s * 0.44, COL.ink); paDot(c, s, s, s * 0.44 - o, PA.volt);
    paDot(c, s, s, s * (0.25 + 0.05 * pul), '#FFF6C8'); paDot(c, s, s, s * 0.11, '#FFFFFF');
  },

  // ---------------- cooling ----------------
  radiator_fin: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20;
    paBox(c, 1, 1, s - 2, s - 2, s * 0.12, COL.steel, s, { sf: 0.2 });
    c.fillStyle = PA.pit; c.fillRect(s * 0.15, s * 0.18, s * 0.7, s * 0.66);
    for (let i = 0; i < 4; i++) {
      const x = s * (0.19 + i * 0.165);
      c.fillStyle = PA.cool; c.fillRect(x, s * 0.2, s * 0.11, s * 0.62);
      c.fillStyle = PA.frost; c.fillRect(x, s * 0.2, s * 0.11, s * 0.16);
    }
    if (big) { c.lineWidth = l; c.strokeStyle = COL.ink; c.strokeRect(s * 0.15, s * 0.18, s * 0.7, s * 0.66); }
  },
  coolant_loop: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 3 * s, big = s >= 20, pw = s * 0.17;
    paBox(c, 1, s * 0.08, W - 2, s * 0.84, s * 0.16, PA.dark, s, { sf: 0.2, hf: 0.06 });
    rr(c, W * 0.08, s * 0.26, W * 0.84, s * 0.48, s * 0.24); c.lineWidth = pw + o * 2; c.strokeStyle = COL.ink; c.stroke();
    rr(c, W * 0.08, s * 0.26, W * 0.84, s * 0.48, s * 0.24); c.lineWidth = pw; c.strokeStyle = PA.cool; c.stroke();
    c.setLineDash([s * 0.16, s * 0.34]); c.lineDashOffset = -t * s * 1.2; c.lineWidth = Math.max(1, pw * 0.4); c.strokeStyle = PA.frost; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    paBox(c, W * 0.42, s * 0.16, W * 0.16, s * 0.68, s * 0.1, COL.steelHi, s, { sf: 0.3, hf: 0.1 }); // pump
    paDot(c, W * 0.5, s * 0.5, s * 0.14, COL.ink); paDot(c, W * 0.5, s * 0.5, s * 0.14 - o * 0.7, COL.cyan);
  },
  cryo_core: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20, pul = 0.5 + 0.5 * Math.sin(t * 2.5);
    paBox(c, 1, 1, W - 2, W - 2, s * 0.2, PA.frost, s, { sh: PA.cool, hi: '#FFFFFF', sf: 0.26, hf: 0.06 });
    c.fillStyle = '#FFFFFF'; // frost spikes in the corners
    polyPath(c, [s * 0.14, s * 0.14, s * 0.5, s * 0.18, s * 0.18, s * 0.5]); c.fill(); polyPath(c, [W - s * 0.14, W - s * 0.14, W - s * 0.5, W - s * 0.18, W - s * 0.18, W - s * 0.5]); c.fill();
    paCirc(c, s, s, s * 0.62, PA.cool, s);
    paSpokes(c, s, s, s * 0.5, 3, TAU / 12, '#FFFFFF', Math.max(1.3, s * 0.09));
    if (big) for (let i = 0; i < 6; i++) { const a = TAU / 12 + i * TAU / 6, x = s + Math.cos(a) * s * 0.36, y = s + Math.sin(a) * s * 0.36; paLine(c, [x + Math.cos(a + 2.2) * s * 0.12, y + Math.sin(a + 2.2) * s * 0.12, x, y, x + Math.cos(a - 2.2) * s * 0.12, y + Math.sin(a - 2.2) * s * 0.12], '#FFFFFF', l, 'butt'); }
    paHex(c, s, s, s * (0.2 + 0.03 * pul)); c.fillStyle = '#FFFFFF'; c.fill(); ink(c, o * 0.7);
  },

  // ---------------- capacitors ----------------
  cap_bank: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20;
    paBox(c, s * 0.04, s * 0.78, s * 0.92, s * 0.18, s * 0.05, PA.dark, s);
    paLine(c, [s * 0.26, s * 0.1, s * 0.74, s * 0.1], PA.copper, Math.max(1.2, s * 0.08), 'butt');
    for (let i = 0; i < 2; i++) {
      const x = s * (0.08 + i * 0.46);
      paBox(c, x, s * 0.14, s * 0.38, s * 0.68, s * 0.1, COL.steelHi, s, { sf: 0.3, hf: 0.06 });
      c.fillStyle = COL.cyan; c.fillRect(x + 1, s * 0.18, s * 0.38 - 2, s * 0.24);
      c.fillStyle = PA.pit; c.fillRect(x + 1, s * 0.54, s * 0.38 - 2, Math.max(1, s * 0.07));
    }
  },
  supercap_rail: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 3 * s, big = s >= 20;
    paBox(c, 1, s * 0.62, W - 2, s * 0.32, s * 0.08, PA.dark, s, { sf: 0.3 });
    for (let i = 0; i < 5; i++) {
      const x = W * (0.045 + i * 0.187);
      paBox(c, x, s * 0.08, W * 0.135, s * 0.62, s * 0.1, COL.steelHi, s, { sf: 0.28, hf: 0.06 });
      c.fillStyle = COL.cyan; c.fillRect(x + 1, s * 0.12, W * 0.135 - 2, s * 0.18);
      c.fillStyle = PA.pit; c.fillRect(x + 1, s * 0.42, W * 0.135 - 2, Math.max(1, s * 0.07));
    }
    c.fillStyle = COL.cyan; c.fillRect(W * 0.05, s * 0.76, W * 0.9, Math.max(1.2, s * 0.08));
    const px = W * (0.06 + 0.86 * ((t * 0.7) % 1)); c.fillStyle = '#FFFFFF'; c.fillRect(px, s * 0.76, s * 0.2, Math.max(1.2, s * 0.08));
  },

  // ---------------- repair ----------------
  nanite_hive: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, hot = Math.floor(t * 2) % 3;
    paBox(c, 1, 1, s - 2, s - 2, s * 0.16, PA.dark, s, { sf: 0.22, hf: 0.06 });
    const hx = [[0.33, 0.36], [0.67, 0.36], [0.5, 0.66]];
    for (let i = 0; i < 3; i++) {
      paHex(c, s * hx[i][0], s * hx[i][1], s * 0.19); c.fillStyle = i === hot ? '#C8FFB8' : PA.green; c.fill(); ink(c, o * 0.75);
      if (big) paDot(c, s * hx[i][0], s * hx[i][1], s * 0.05, shade(PA.green, -0.4));
    }
  },
  weld_bay: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20, hov = Math.sin(t * 3) * s * 0.03, sp = 0.6 + 0.4 * Math.sin(t * 21);
    paBox(c, 1, 1, W - 2, W - 2, s * 0.16, P.main, s, { sh: P.sh, hi: P.hi, sf: 0.2, hf: 0.05 });
    c.fillStyle = PA.green; c.fillRect(s * 0.2, s * 0.24, s * 0.3, s * 0.1); c.fillRect(s * 0.3, s * 0.14, s * 0.1, s * 0.3); // repair cross
    c.fillStyle = P.accent; c.fillRect(s * 0.7, s * 0.22, s * 1.08, Math.max(1.5, s * 0.1));
    rr(c, s * 0.2, s * 0.56, s * 1.6, s * 1.22, s * 0.14); c.fillStyle = PA.pit; c.fill(); ink(c, o * 0.85); // hatch
    // the weld drone
    const dx = s * 0.78, dy = s * 1.12 + hov;
    paLine(c, [dx - s * 0.3, dy - s * 0.24, dx + s * 0.3, dy - s * 0.24], COL.steelHi, Math.max(1.2, s * 0.07), 'butt'); // rotor
    paLine(c, [dx, dy - s * 0.24, dx, dy - s * 0.1], COL.steelHi, l, 'butt');
    paLine(c, [dx + s * 0.2, dy + s * 0.1, s * 1.36, s * 1.5], COL.steelHi, Math.max(1.2, s * 0.07));                  // arm
    paBox(c, dx - s * 0.24, dy - s * 0.14, s * 0.48, s * 0.36, s * 0.08, COL.steelHi, s, { ink: o * 0.85, sf: 0.3, hf: 0.12 });
    paDot(c, dx - s * 0.08, dy + s * 0.03, s * 0.06, COL.cyan); paDot(c, dx + s * 0.1, dy + s * 0.03, s * 0.06, COL.cyan);
    paSpokes(c, s * 1.42, s * 1.56, s * 0.16 * sp, 2, t * 4, COL.amber, Math.max(1.2, s * 0.07));
    paDot(c, s * 1.42, s * 1.56, s * 0.07, '#FFFFFF');
  },

  // ---------------- turrets (barrels point right) ----------------
  pea_shooter: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20;
    paBox(c, s * 0.06, s * 0.72, s * 0.88, s * 0.24, s * 0.08, PA.gun, s);
    paBarrel(c, s * 0.5, s * 0.97, s * 0.4, s * 0.2, s);
    paCirc(c, s * 0.4, s * 0.46, s * 0.34, P.main, s);
    paDot(c, s * 0.36, s * 0.44, s * 0.1, P.accent);
  },
  twin_autocannon: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    paBox(c, s * 0.08, s * 0.72, s * 1.2, s * 0.22, s * 0.08, PA.gun, s);
    paBarrel(c, s * 0.9, s * 1.95, s * 0.3, s * 0.15, s); paBarrel(c, s * 0.9, s * 1.95, s * 0.56, s * 0.15, s);
    c.fillStyle = PA.gun; c.fillRect(s * 1.36, s * 0.2, s * 0.12, s * 0.46); if (big) { c.lineWidth = l; c.strokeStyle = COL.ink; c.strokeRect(s * 1.36, s * 0.2, s * 0.12, s * 0.46); } // barrel clamp
    paBox(c, s * 0.14, s * 0.12, s * 0.9, s * 0.64, s * 0.14, P.main, s, { sh: P.sh, hi: P.hi });
    paCirc(c, s * 0.46, s * 0.46, s * 0.2, PA.brass, s, 0.85); // ammo drum
    paDot(c, s * 0.46, s * 0.46, s * 0.06, COL.ink);
  },
  flak_burster: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    paBox(c, s * 0.14, s * 1.56, s * 1.72, s * 0.38, s * 0.1, PA.gun, s);
    paCirc(c, s * 0.82, s * 1.3, s * 0.42, PA.gun, s);
    c.save(); c.translate(s * 0.82, s * 1.22); c.rotate(-0.62);
    paBarrel(c, s * 0.2, s * 1.2, -s * 0.28, s * 0.18, s); paBarrel(c, s * 0.2, s * 1.2, s * 0.04, s * 0.18, s); paBarrel(c, s * 0.2, s * 1.12, s * 0.32, s * 0.16, s);
    paBox(c, -s * 0.42, -s * 0.46, s * 0.86, s * 0.96, s * 0.14, P.main, s, { sh: P.sh, hi: P.hi, sf: 0.3 });
    c.fillStyle = P.accent; c.fillRect(-s * 0.3, -s * 0.06, s * 0.6, Math.max(1.5, s * 0.1));
    c.restore();
    paDot(c, s * 0.36, s * 1.75, s * 0.08, COL.amber); paDot(c, s * 0.62, s * 1.75, s * 0.08, COL.amber);
  },
  railgun: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 3 * s, big = s >= 20, pul = 0.5 + 0.5 * Math.sin(t * 6);
    c.fillStyle = COL.cyan; c.fillRect(s * 0.9, s * 0.42, s * 1.96, s * 0.14);
    c.fillStyle = '#FFFFFF'; c.fillRect(s * (0.9 + 1.6 * ((t * 1.3) % 1)), s * 0.42, s * 0.3, s * 0.14);
    paBox(c, s * 0.8, s * 0.2, W - s * 0.8 - 1.5, s * 0.2, s * 0.05, COL.steelHi, s, { sf: 0.4, hf: 0.2, ink: o * 0.85 });
    paBox(c, s * 0.8, s * 0.58, W - s * 0.8 - 1.5, s * 0.2, s * 0.05, COL.steelHi, s, { sf: 0.4, hf: 0.2, ink: o * 0.85 });
    for (let i = 0; i < 2; i++) paBox(c, s * (1.5 + i * 0.72), s * 0.14, s * 0.16, s * 0.7, s * 0.04, PA.gun, s, { ink: o * 0.85 }); // brackets
    paBox(c, 1, s * 0.1, s * 0.96, s * 0.8, s * 0.14, P.main, s, { sh: P.sh, hi: P.hi });
    rr(c, s * 0.2, s * 0.32, s * 0.56, s * 0.3, s * 0.06); c.fillStyle = PA.pit; c.fill();
    c.fillStyle = COL.cyan; c.fillRect(s * 0.2 + 1, s * 0.32 + 1, (s * 0.56 - 2) * (0.5 + 0.5 * pul), s * 0.3 - 2);
  },
  tesla_coil: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, f = Math.floor(t * 12) % 3;
    paBox(c, s * 0.06, s * 0.76, s * 0.88, s * 0.2, s * 0.06, PA.gun, s);
    paPoly(c, [s * 0.22, s * 0.78, s * 0.78, s * 0.78, s * 0.6, s * 0.4, s * 0.4, s * 0.4], PA.copper, s, { ink: o * 0.85, shY: s * 0.64 });
    c.strokeStyle = COL.ink; c.lineWidth = Math.max(1, l * 0.9); c.beginPath(); for (let i = 0; i < 2; i++) { const y = s * (0.53 + i * 0.12), hw = s * (0.16 + i * 0.055); c.moveTo(s * 0.5 - hw, y); c.lineTo(s * 0.5 + hw, y); } c.stroke();
    // arcs (three alternating poses)
    const A = [[0.5, 0.26, 0.2, 0.16, 0.12, 0.3], [0.5, 0.26, 0.82, 0.12, 0.9, 0.3], [0.5, 0.26, 0.74, 0.3, 0.9, 0.16]][f];
    paLine(c, [s * A[0], s * A[1], s * A[2], s * A[3], s * A[4], s * A[5]], '#FFFFFF', Math.max(1, s * 0.05));
    paCirc(c, s * 0.5, s * 0.26, s * 0.22, COL.cyan, s);
  },
  lance_laser: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 3 * s, big = s >= 20, pul = 0.5 + 0.5 * Math.sin(t * 5);
    for (let i = 0; i < 5; i++) { c.fillStyle = PA.cool; c.fillRect(s * (1.06 + i * 0.26), s * 0.62, s * 0.12, s * 0.24); } // cooling fins
    paBox(c, s * 0.7, s * 0.3, W - s * 1.0, s * 0.36, s * 0.1, COL.steelHi, s, { sf: 0.36, hf: 0.14 });                   // tube
    for (let i = 0; i < 2; i++) paBox(c, s * (1.3 + i * 0.66), s * 0.22, s * 0.14, s * 0.52, s * 0.04, PA.gun, s, { ink: o * 0.85 }); // focus rings
    paBox(c, 1, s * 0.16, s * 0.84, s * 0.74, s * 0.14, P.main, s, { sh: P.sh, hi: P.hi });
    c.fillStyle = P.accent; c.fillRect(s * 0.16, s * 0.5, s * 0.52, Math.max(1.5, s * 0.1));
    paCirc(c, W - s * 0.24, s * 0.48, s * 0.2, PA.lens, s);
    paDot(c, W - s * 0.24, s * 0.48, s * (0.06 + 0.04 * pul), '#FFFFFF');
  },
  mortar_pod: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    paBox(c, s * 0.1, s * 1.5, s * 1.8, s * 0.44, s * 0.1, PA.gun, s);
    for (let i = 0; i < 3; i++) {
      const bx = s * (0.22 + i * 0.44);
      paPoly(c, [bx, s * 1.2, bx + s * 0.4, s * 1.2, bx + s * 0.66, s * 0.26, bx + s * 0.26, s * 0.26], COL.steelHi, s, { shY: s * 0.9 });
      c.beginPath(); c.ellipse(bx + s * 0.46, s * 0.27, s * 0.17, s * 0.08, 0, 0, TAU); c.fillStyle = PA.pit; c.fill(); ink(c, o * 0.7);
    }
    paBox(c, s * 0.14, s * 0.98, s * 1.6, s * 0.64, s * 0.14, P.main, s, { sh: P.sh, hi: P.hi });
    c.fillStyle = P.accent; c.fillRect(s * 0.28, s * 1.3, s * 1.3, Math.max(1.5, s * 0.1));
  },
  plasma_thrower: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, pul = 0.5 + 0.5 * Math.sin(t * 9);
    paPipe(c, [s * 0.5, s * 0.8, s * 0.5, s * 1.2], COL.steel, s * 0.14, s);                                 // feed hose
    paBox(c, s * 0.2, 1.5, s * 0.6, s * 0.86, s * 0.26, PA.plasma, s, { sf: 0.3, hf: 0.1 });                 // plasma canister
    c.fillStyle = '#FFFFFF'; c.fillRect(s * 0.22, s * 0.42, s * 0.56, Math.max(1.2, s * 0.09));
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(s * 0.3, s * 0.14, Math.max(1.2, s * 0.08), s * 0.22);
    paPoly(c, [s * 1.1, s * 1.34, s * 1.56, s * 1.3, s * 1.94, s * 1.1, s * 1.94, s * 1.9, s * 1.56, s * 1.7, s * 1.1, s * 1.66], COL.steelHi, s, { shY: s * 1.56 }); // flared nozzle
    paDot(c, s * 1.8, s * 1.5, s * (0.13 + 0.04 * pul), PA.plasma); paDot(c, s * 1.8, s * 1.5, s * 0.06, '#FFFFFF');
    paBox(c, 1, s * 1.1, s * 1.22, s * 0.86, s * 0.14, P.main, s, { sh: P.sh, hi: P.hi });
    c.fillStyle = P.accent; c.fillRect(s * 0.16, s * 1.5, s * 0.9, Math.max(1.5, s * 0.1));
  },

  // ---------------- utility exterior ----------------
  siphon_harpoon: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    paBox(c, 1, s * 0.74, W - 2, s * 0.22, s * 0.08, PA.gun, s);
    paBox(c, s * 0.7, s * 0.36, s * 0.86, s * 0.13, s * 0.03, COL.steelHi, s, { ink: o * 0.8, sf: 0.4, hf: 0.2 });                 // shaft
    paPoly(c, [s * 1.42, s * 0.14, s * 1.95, s * 0.42, s * 1.42, s * 0.7, s * 1.56, s * 0.42], COL.steelHi, s, { shY: s * 0.44 }); // barbed head
    paCirc(c, s * 0.46, s * 0.46, s * 0.36, PA.cable, s);                                                                         // winch reel
    paSpokes(c, s * 0.46, s * 0.46, s * 0.3, 3, t * 1.5, shade(PA.cable, -0.35), l);
    paCirc(c, s * 0.46, s * 0.46, s * 0.14, COL.steelHi, s, 0.8);
  },
  ram_plow: function (c, s, P, t) {
    const o = paO(s), l = paL(s), H = 2 * s, big = s >= 20;
    paBox(c, 1, H * 0.3, s * 0.42, H * 0.4, s * 0.08, PA.gun, s);                 // mount bracket
    const blade = [s * 0.26, 2, s * 0.6, 2, s - 1.5, H * 0.4, s - 1.5, H * 0.6, s * 0.6, H - 2, s * 0.26, H - 2];
    paPoly(c, blade, COL.steelHi, s, { shY: H * 0.62, hi: [[s * 0.3, 4, s * 0.26, Math.max(1.5, s * 0.08)]] });
    c.save(); polyPath(c, blade); c.clip();                                       // hazard stripes on the cutting edge
    c.beginPath(); c.rect(s * 0.62, 0, s, H); c.clip();
    c.strokeStyle = COL.amber; c.lineWidth = s * 0.17; c.lineCap = 'butt'; c.beginPath();
    for (let i = -1; i < 6; i++) { const y = i * s * 0.44; c.moveTo(s * 0.5, y + s * 0.5); c.lineTo(s * 1.1, y); }
    c.stroke(); c.restore();
    paLine(c, [s * 0.62, 3, s * 0.62, H - 3], COL.ink, Math.max(1, o * 0.7), 'butt');
    polyPath(c, blade); ink(c, o);
    if (big) { paDot(c, s * 0.42, H * 0.38, s * 0.05, COL.ink); paDot(c, s * 0.42, H * 0.62, s * 0.05, COL.ink); }
  },
  booster_thruster: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20;
    paBell(c, s * 0.05, s * 0.52, s * 0.5, s * 0.4, s * 0.2, s, t, 0);
    paBox(c, s * 0.46, s * 0.14, s * 0.5, s * 0.72, s * 0.12, P.main, s, { sh: P.sh, hi: P.hi });
    c.fillStyle = P.accent; c.fillRect(s * 0.56, s * 0.42, s * 0.3, Math.max(1.5, s * 0.14));
  },
  afterburner_pod: function (c, s, P, t) {
    const o = paO(s), l = paL(s), H = 2 * s, big = s >= 20;
    paBell(c, s * 0.04, s * 0.5, s * 0.52, s * 0.42, s * 0.22, s, t, 0);
    paBell(c, s * 0.04, s * 0.5, s * 1.48, s * 0.42, s * 0.22, s, t, 2);
    paBox(c, s * 0.42, 1, s * 0.54, H - 2, s * 0.14, P.main, s, { sh: P.sh, hi: P.hi, sf: 0.22, hf: 0.05 });
    for (let i = 0; i < 3; i++) { const y = H * (0.3 + i * 0.16); paLine(c, [s * 0.82, y, s * 0.6, y + s * 0.12, s * 0.82, y + s * 0.24], P.accent, Math.max(1.2, s * 0.08), 'butt'); } // <<< chevrons
    if (big) { paDot(c, s * 0.7, s * 0.2, s * 0.05, COL.ink); paDot(c, s * 0.7, H - s * 0.2, s * 0.05, COL.ink); }
  },
  aero_fin: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20;
    const fin = [s * 1.74, s * 0.8, s * 0.86, s * 0.8, s * 0.1, s * 0.08, s * 0.52, s * 0.08];
    paPoly(c, fin, P.trim, s, { shY: s * 0.56 });
    c.save(); polyPath(c, fin); c.clip(); c.fillStyle = P.accent; c.fillRect(0, s * 0.2, W, s * 0.13); c.restore();
    polyPath(c, fin); ink(c, o);
    paBox(c, s * 0.5, s * 0.76, s * 1.4, s * 0.2, s * 0.08, PA.gun, s);
  },
  glider_wing: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 3 * s, big = s >= 20;
    const wing = [s * 2.9, s * 0.82, s * 1.3, s * 0.82, s * 0.08, s * 0.1, s * 1.06, s * 0.1];
    paPoly(c, wing, P.trim, s, { shY: s * 0.6 });
    c.save(); polyPath(c, wing); c.clip();
    c.fillStyle = P.main; polyPath(c, [s * 0.08, s * 0.1, s * 1.06, s * 0.1, s * 1.38, s * 0.24, s * 0.32, s * 0.24]); c.fill();     // painted tip band
    c.strokeStyle = shade(P.trim, -0.34); c.lineWidth = Math.max(1, l); c.beginPath();
    for (let i = 1; i < 4; i++) { const x = s * (0.5 + i * 0.55); c.moveTo(x, s * 0.82); c.lineTo(x - s * 0.62, s * 0.28); }           // ribs
    c.stroke(); c.restore();
    polyPath(c, wing); ink(c, o);
    paDot(c, s * 0.3, s * 0.17, s * 0.07, COL.amber);
    paBox(c, s * 1.5, s * 0.78, s * 1.3, s * 0.18, s * 0.07, PA.gun, s);
  },
  armor_plate: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20;
    paBox(c, 1, 1, s - 2, s - 2, s * 0.1, PA.gun, s, { sf: 0.24, hf: 0.06 });
    paPoly(c, [s * 0.3, s * 0.16, s * 0.84, s * 0.16, s * 0.84, s * 0.7, s * 0.7, s * 0.84, s * 0.16, s * 0.84, s * 0.16, s * 0.3], COL.steelHi, s, { shY: s * 0.6, ink: o * 0.8 });
    paLine(c, [s * 0.3, s * 0.44, s * 0.5, s * 0.24], '#FFFFFF', Math.max(1, s * 0.06), 'butt');
    paDot(c, s * 0.72, s * 0.28, s * 0.055, COL.ink); paDot(c, s * 0.28, s * 0.72, s * 0.055, COL.ink);
  },
  shield_projector: function (c, s, P, t) {
    const o = paO(s), l = paL(s), W = 2 * s, big = s >= 20, pul = 0.5 + 0.5 * Math.sin(t * 3);
    const cx = s * 0.82, cy = s * 1.16;
    // cyan shield arcs, up and to the right
    c.lineCap = 'round'; c.strokeStyle = COL.cyan;
    c.globalAlpha = 0.55 + 0.45 * pul; c.lineWidth = Math.max(1.3, s * 0.1); c.beginPath(); c.arc(cx, cy, s * 1.02, -1.25, -0.12); c.stroke();
    c.globalAlpha = 1; c.lineWidth = Math.max(1.3, s * 0.1); c.beginPath(); c.arc(cx, cy, s * 0.72, -1.2, -0.16); c.stroke();
    paBox(c, s * 0.12, s * 1.36, s * 1.36, s * 0.58, s * 0.12, P.main, s, { sh: P.sh, hi: P.hi });
    c.fillStyle = P.accent; c.fillRect(s * 0.26, s * 1.6, s * 1.08, Math.max(1.5, s * 0.1));
    c.save(); c.translate(cx, cy); c.rotate(-0.68);
    paLine(c, [0, 0, s * 0.36, 0], COL.ink, Math.max(1.2, s * 0.07) + o * 1.4, 'butt'); paLine(c, [0, 0, s * 0.36, 0], COL.steelHi, Math.max(1.2, s * 0.07), 'butt');
    c.beginPath(); c.arc(s * 0.14, 0, s * 0.5, Math.PI * 0.5, Math.PI * 1.5); c.closePath(); c.fillStyle = COL.steelHi; c.fill();
    c.save(); c.clip(); c.fillStyle = COL.steelSh; c.fillRect(-s, s * 0.12, s * 2, s); c.restore();
    c.beginPath(); c.arc(s * 0.14, 0, s * 0.5, Math.PI * 0.5, Math.PI * 1.5); c.closePath(); ink(c, o);
    paDot(c, s * 0.4, 0, s * 0.1, COL.ink); paDot(c, s * 0.4, 0, s * 0.1 - o * 0.6, COL.cyan);
    c.restore();
  },
  magnet_coil: function (c, s, P, t) {
    const o = paO(s), l = paL(s), big = s >= 20, w = s * 0.26;
    function u() { c.beginPath(); c.moveTo(s * 0.88, s * 0.24); c.lineTo(s * 0.42, s * 0.24); c.arc(s * 0.42, s * 0.5, s * 0.26, -Math.PI / 2, Math.PI / 2, true); c.lineTo(s * 0.88, s * 0.76); }
    c.lineCap = 'butt'; c.lineJoin = 'round';
    u(); c.strokeStyle = COL.ink; c.lineWidth = w + o * 2; c.stroke();
    u(); c.strokeStyle = PA.mag; c.lineWidth = w; c.stroke();
    c.fillStyle = COL.white; c.fillRect(s * 0.7, s * 0.24 - w / 2, s * 0.18, w); c.fillRect(s * 0.7, s * 0.76 - w / 2, s * 0.18, w); // pole tips
    c.fillStyle = COL.ink; c.fillRect(s * 0.88, s * 0.24 - w / 2 - o, o, w + o * 2); c.fillRect(s * 0.88, s * 0.76 - w / 2 - o, o, w + o * 2);
    c.fillStyle = shade(PA.mag, 0.4); c.fillRect(s * 0.44, s * 0.24 - w / 2 + 0.5, s * 0.24, Math.max(1, w * 0.25));
    // copper coil wraps on the back of the U
    for (let i = -1; i <= 1; i++) { const a = Math.PI + i * 0.5, x0 = s * 0.44 + Math.cos(a) * s * 0.12, y0 = s * 0.5 + Math.sin(a) * s * 0.12, x1 = s * 0.44 + Math.cos(a) * s * 0.4, y1 = s * 0.5 + Math.sin(a) * s * 0.4; paLine(c, [x0, y0, x1, y1], PA.copper, Math.max(1.2, s * 0.08), 'butt'); }
    const sp = Math.floor(t * 6) % 2; paDot(c, s * 0.94, s * (sp ? 0.42 : 0.58), s * 0.04, COL.cyan);
  },
};
