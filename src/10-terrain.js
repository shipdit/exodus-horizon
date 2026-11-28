// 10-terrain: h(x) = sum A_i sin(2 pi x / L_i + ph_i) per biome, closed-form slope, 300 m biome crossfades,
// a launch deck + kicker ramp at the origin, and a gaps[] list where the ground lookup returns null.
const ACT_BOUNDS = [0, 2500, 5000, 7500, 10000];
// S skews the two big octaves into real dune shapes: long gentle windward climbs, steep lee faces to land on.
const BIOME_TERRAIN = [
  { A: [5.6, 1.8, 0.55, 0.1], L: [205, 71, 31, 12.7], S: [0.45, 0.4] },   // I   Sun-Scorched Dunes (max slope ~0.63 = 32 deg)
  { A: [3.4, 1.4, 0.4, 0.06], L: [260, 97, 41, 17], S: [0.3, 0.25] },     // II  Glass & Ash Flats (fast, low)
  { A: [6.4, 2.6, 0.9, 0.18], L: [230, 83, 37, 14], S: [0.45, 0.4] },     // III Salt Crust & Rift Canyons
  { A: [7.0, 2.8, 1.1, 0.24], L: [190, 67, 29, 11.5], S: [0.5, 0.4] },    // IV  Scrap-Storm Badlands
  { A: [7.2, 3.0, 1.0, 0.2], L: [210, 73, 33, 13], S: [0.5, 0.45] },      // V   The Endless Rift
];
const terrain = { seed: 0, ph: [], k: [], gaps: [], blend: 300, base: -2.2 };

function terrainInit(seed) {
  terrain.seed = seed >>> 0; terrain.ph = []; terrain.k = []; terrain.gaps = [];
  const r = mulberry32((seed >>> 0) * 2654435761 + 17);
  for (let b = 0; b < BIOME_TERRAIN.length; b++) {
    const ph = [], k = [];
    for (let i = 0; i < 4; i++) { ph.push(r() * TAU); k.push(TAU / BIOME_TERRAIN[b].L[i]); }
    terrain.ph.push(ph); terrain.k.push(k);
  }
  terrain.gaps = terrainGaps(seed);
}
function actAt(x) { return x < 2500 ? 0 : x < 5000 ? 1 : x < 7500 ? 2 : x < 10000 ? 3 : 4; }
function bH(b, x) {
  const T = BIOME_TERRAIN[b], A = T.A, S = T.S, k = terrain.k[b], p = terrain.ph[b];
  const t0 = k[0] * x + p[0], t1 = k[1] * x + p[1];
  return A[0] * Math.sin(t0 - S[0] * Math.sin(t0)) + A[1] * Math.sin(t1 - S[1] * Math.sin(t1)) + A[2] * Math.sin(k[2] * x + p[2]) + A[3] * Math.sin(k[3] * x + p[3]);
}
function bD(b, x) {
  const T = BIOME_TERRAIN[b], A = T.A, S = T.S, k = terrain.k[b], p = terrain.ph[b];
  const t0 = k[0] * x + p[0], t1 = k[1] * x + p[1];
  return A[0] * k[0] * Math.cos(t0 - S[0] * Math.sin(t0)) * (1 - S[0] * Math.cos(t0)) + A[1] * k[1] * Math.cos(t1 - S[1] * Math.sin(t1)) * (1 - S[1] * Math.cos(t1))
    + A[2] * k[2] * Math.cos(k[2] * x + p[2]) + A[3] * k[3] * Math.cos(k[3] * x + p[3]);
}
function bDD(b, x) {
  const T = BIOME_TERRAIN[b], A = T.A, S = T.S, k = terrain.k[b], p = terrain.ph[b];
  const t0 = k[0] * x + p[0], t1 = k[1] * x + p[1], u0 = t0 - S[0] * Math.sin(t0), u1 = t1 - S[1] * Math.sin(t1);
  const f0 = 1 - S[0] * Math.cos(t0), f1 = 1 - S[1] * Math.cos(t1);
  return A[0] * k[0] * k[0] * (-Math.sin(u0) * f0 * f0 + Math.cos(u0) * S[0] * Math.sin(t0)) + A[1] * k[1] * k[1] * (-Math.sin(u1) * f1 * f1 + Math.cos(u1) * S[1] * Math.sin(t1))
    - A[2] * k[2] * k[2] * Math.sin(k[2] * x + p[2]) - A[3] * k[3] * k[3] * Math.sin(k[3] * x + p[3]);
}

// Biome crossfade: returns blend t toward the next biome (0..1) and writes indices into _tb.
const _tb = { a: 0, b: 0, t: 0, dt: 0 };
function terrainBlend(x) {
  const half = terrain.blend / 2;
  let a = actAt(x), b = a, t = 0, dt = 0;
  for (let i = 1; i < ACT_BOUNDS.length; i++) {
    const d = x - ACT_BOUNDS[i];
    if (d > -half && d < half) {
      a = i - 1; b = i; const u = (d + half) / terrain.blend;
      t = u * u * (3 - 2 * u); dt = 6 * u * (1 - u) / terrain.blend; break;
    }
  }
  _tb.a = a; _tb.b = b; _tb.t = t; _tb.dt = dt;
}
// Launch geometry: flat deck, quadratic kicker ramp, then open dunes fading in.
const DECK = CFG.LAUNCH.deckLen, RAMP_END = CFG.LAUNCH.deckLen + CFG.LAUNCH.rampLen;
function envAt(x) { return smooth((x - RAMP_END - 30) / 90); }
function envD(x) { const u = (x - RAMP_END - 30) / 90; return (u <= 0 || u >= 1) ? 0 : 6 * u * (1 - u) / 90; }
// Landing hill after the kicker: a long down-face so the launch arc can be landed clean, then a recovery to base level.
function hillAt(x) { const d = x - RAMP_END; return d < 33 ? 4.8 - 7.8 * smooth((d - 3) / 30) : -3 * (1 - smooth((d - 33) / 50)); }
function hillD(x) { const d = x - RAMP_END; let u; if (d < 33) { u = (d - 3) / 30; return (u <= 0 || u >= 1) ? 0 : -7.8 * 6 * u * (1 - u) / 30; } u = (d - 33) / 50; return (u <= 0 || u >= 1) ? 0 : 3 * 6 * u * (1 - u) / 50; }

// Boss arenas: the dunes flatten out for ~90 m either side of every act boundary.
function arenaF(x) { let f = 1; for (let i = 1; i < ACT_BOUNDS.length; i++) { const d = Math.abs(x - ACT_BOUNDS[i]); if (d < 110) f = Math.min(f, smooth((d - 20) / 90)); } return f; }
function arenaD(x) { for (let i = 1; i < ACT_BOUNDS.length; i++) { const dd = x - ACT_BOUNDS[i], d = Math.abs(dd); if (d < 110 && d > 20) { const u = (d - 20) / 90; return 6 * u * (1 - u) / 90 * (dd > 0 ? 1 : -1); } } return 0; }
// Chasms: Act III canyons and the Endless Rift. Deterministic from the seed; never near an outpost or a boss.
function terrainGaps(seed) {
  const r = mulberry32((seed >>> 0) * 7477 + 5), H = CFG.HAZ, out = [];
  let x = H.gapFrom;
  while (x < 60000) {
    const w = H.gapW[0] + r() * (H.gapW[1] - H.gapW[0]), act = actAt(x);
    let ok = act === 2 || act === 4;
    for (let b = 1; b < ACT_BOUNDS.length; b++) if (Math.abs(x - ACT_BOUNDS[b]) < 320 || Math.abs(x - (ACT_BOUNDS[b] - CFG.OUTPOST.preBoss)) < 80) ok = false;
    if (Math.abs((x % CFG.OUTPOST.every)) < 70 || Math.abs((x % CFG.OUTPOST.every) - CFG.OUTPOST.every) < 70) ok = false;
    if (ok) out.push([x, x + w]);
    x += H.gapEvery[0] + r() * (H.gapEvery[1] - H.gapEvery[0]);
  }
  return out;
}
function terrainH(x) { // ignores gaps
  if (x < DECK) return 0;
  if (x < RAMP_END) { const u = (x - DECK) / CFG.LAUNCH.rampLen; return CFG.LAUNCH.rampH * u * u; }
  terrainBlend(x);
  const h = _tb.t > 0 ? lerp(bH(_tb.a, x), bH(_tb.b, x), _tb.t) : bH(_tb.a, x);
  if (x > 2300) return terrain.base + h * arenaF(x);
  return terrain.base + envAt(x) * h + (x < RAMP_END + 84 ? hillAt(x) : 0);
}
function terrainSlope(x) {
  if (x < DECK) return 0;
  if (x < RAMP_END) { const u = (x - DECK) / CFG.LAUNCH.rampLen; return 2 * CFG.LAUNCH.rampH * u / CFG.LAUNCH.rampLen; }
  terrainBlend(x);
  const e = envAt(x), ed = envD(x);
  if (x < RAMP_END + 84) return ed * bH(_tb.a, x) + e * bD(_tb.a, x) + hillD(x);
  if (_tb.t > 0) {
    const ha = bH(_tb.a, x), hb = bH(_tb.b, x), af = arenaF(x);
    return (lerp(bD(_tb.a, x), bD(_tb.b, x), _tb.t) + _tb.dt * (hb - ha)) * af + lerp(ha, hb, _tb.t) * arenaD(x);
  }
  if (x > 2300) return bD(_tb.a, x) * arenaF(x) + bH(_tb.a, x) * arenaD(x);
  return ed * bH(_tb.a, x) + e * bD(_tb.a, x);
}
function terrainCurv(x) { // signed curvature; negative on crests
  if (x < DECK) return 0;
  if (x < RAMP_END) return 2 * CFG.LAUNCH.rampH / (CFG.LAUNCH.rampLen * CFG.LAUNCH.rampLen);
  terrainBlend(x);
  const dd = envAt(x) * arenaF(x) * (_tb.t > 0 ? lerp(bDD(_tb.a, x), bDD(_tb.b, x), _tb.t) : bDD(_tb.a, x));
  const d = terrainSlope(x);
  return dd / Math.pow(1 + d * d, 1.5);
}
function gapAt(x) { if (x < CFG.HAZ.gapFrom) return null; const g = terrain.gaps; for (let i = 0; i < g.length; i++) { if (g[i][0] > x) return null; if (x < g[i][1]) return g[i]; } return null; }
function groundY(x) { return (terrain.gaps.length && gapAt(x)) ? null : terrainH(x); }
