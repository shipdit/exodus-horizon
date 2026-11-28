// 22-chassis: six chassis. Each is a bare girder frame with its own grid shape, locomotion and handling;
// the parts bolted on are what give the rig its silhouette. Same physics solver, different parameters.
const CELL_M = 0.5; // metres per grid cell on the mech in the world
// map: '.' nothing, i interior bay, C Command Core, e exterior hardpoint, f front hardpoint (plows), r rear hardpoint (thrusters), t top hardpoint (fins).
// lvl: which Grid Expansion step (0 = from the start, 1-4) opens that cell. clear = hull ground clearance in metres.
const CHASSIS = {
  buggy: {
    name: 'Dune Buggy', sub: 'BIG WHEELS', unlock: 'Start', clear: 0.75,
    blurb: 'Long, low wedge on big wheels. Fastest on flats and downhill; launches off crests and keeps more speed on a PERFECT.',
    map: ['...tttttt...', '.riiiiiiie..', 'rriiCCiiiiff', '.riiiiiiiff.', '...eeeeee...'],
    lvl: ['...000044...', '.0000001230.', '000000012300', '.0000001200.', '...004400...'],
    mods: { topSpeed: 1.15, torque: 1.0, detach: 0.85, perfectBoost: 0.05 },
  },
  crawler: {
    name: 'Treaded Crawler', sub: 'TANK TRACKS', unlock: 'Reach 1,500 m', clear: 1.0,
    blurb: 'A fortress on tracks. Climbs anything, shrugs off mines, rams without Nitro, slams like a meteor. Slow, and it barely hops.',
    map: ['...tttt...', '..eiiiie..', 'rriiiiiiff', 'rriiCCiiff', 'rriiiiiiff'],
    lvl: ['...0440...', '..011220..', '0000000300', '0000000300', '0000000300'],
    mods: { topSpeed: 0.82, torque: 1.5, climb: 0.45, slamMul: 1.7, plowThrough: true, driveHp: 1.6, jet: 0.7, ram: 14, mineMul: 0.4 },
  },
  skiff: {
    name: 'Hover-Skiff', sub: 'HOVER PADS', unlock: 'Beat The Iron Bulwark', clear: 1.3,
    blurb: 'A lens that floats. Never touches mines, skims straight across chasms, almost no sand drag. Weak on climbs.',
    map: ['....ttttt....', '..eiiiiiiie..', 'rriiiCCiiiiff', '..eiiiiiiie..', '.....eee.....'],
    lvl: ['....03330....', '..000000120..', '0000000001300', '..000000120..', '.....444.....'],
    mods: { topSpeed: 1.08, torque: 0.8, sandFric: 0.2, lift: 1.5, hover: true, stepOver: true, level: 0.5 },
  },
  strider: {
    name: 'Strider', sub: 'LONG LEGS', unlock: 'Beat the Cinder Colossus', clear: 3.3,
    blurb: 'A pod on towering legs. Steps over mines and raiders, charges a Hydraulic Leap (hold SPACE), never lands ROUGH.',
    map: ['..ttt..', '.eiiie.', 'riiiiif', 'riCCiif', 'riiiiif', '.eiiie.', '..eee..'],
    lvl: ['..030..', '.01110.', '0000000', '0000000', '0000000', '.02220.', '..444..'],
    mods: { topSpeed: 0.94, torque: 1.15, climb: 0.2, leap: true, noLandPenalty: true, stepOver: true, level: 0.3 },
  },
  glider: {
    name: 'Aero-Frame', sub: 'GLIDER WING', unlock: 'Reach 4,000 m', clear: 0.7,
    blurb: 'A wing with an engine. Triple glide lift, rides thermals, a long row of fin mounts. Feeble on the ground.',
    map: ['ttttttttt...', 'rriiiiiiiie.', '.riiCCiiiiff', '...eeiiie...'],
    lvl: ['000003344...', '00000000120.', '.00000001200', '...0000010..'],
    mods: { topSpeed: 0.9, torque: 0.85, lift: 3.2, glideDrag: 0.6, thermal: 2.0, wing: true },
  },
  gyro: {
    name: 'Gyro-Lifter', sub: 'ROTOR', unlock: 'Beat the Rift Dreadnought', clear: 0.9,
    blurb: 'A pod and tail boom under a rotor. Hold SPACE to climb and hover on capacitor alone. Light frame, slow on the sand.',
    map: ['.....ttttt..', '....eiiiiie.', 'rrrriiCCiiif', '....eiiiiif.', '.....eeeee..'],
    lvl: ['.....00220..', '....0000010.', '440000000020', '....0000010.', '.....03330..'],
    mods: { topSpeed: 0.8, torque: 0.9, rotor: true, lift: 1.3, level: 0.6 },
  },
};
const CHASSIS_ORDER = ['buggy', 'crawler', 'skiff', 'strider', 'glider', 'gyro'];
const _layouts = {};
// Layout for a chassis at a Grid Expansion step: t[y][x] = cell type or null, locked[y][x] = exists but not opened yet.
function chassisLayout(ch, step) {
  const key = ch + step; if (_layouts[key]) return _layouts[key];
  const C = CHASSIS[ch], H = C.map.length, W = C.map[0].length, t = [], locked = []; let core = null, nInt = 0, nExt = 0, nLock = 0;
  for (let y = 0; y < H; y++) {
    const row = [], lk = [];
    for (let x = 0; x < W; x++) {
      const ch2 = C.map[y][x], lv = +C.lvl[y][x] || 0;
      if (ch2 === '.') { row.push(null); lk.push(false); continue; }
      if (lv > step) { row.push(null); lk.push(ch2 === 'C' ? 'i' : ch2); nLock++; continue; }
      row.push(ch2 === 'C' ? 'C' : ch2); lk.push(false);
      if (ch2 === 'C') { if (!core) core = [x, y]; } else if (ch2 === 'i') nInt++; else nExt++;
    }
    t.push(row); locked.push(lk);
  }
  return (_layouts[key] = { ch: ch, step: step, W: W, H: H, t: t, locked: locked, core: core, nInt: nInt, nExt: nExt, nLock: nLock });
}

// Paint tokens. Index 0 is the default bare "Ironclad"; SUNSET '85 is the secret one.
const PAINTS = [
  { name: 'Ironclad', main: '#7A726A', hi: '#BDB3A4', sh: '#4A4440', accent: '#D9B24A', trim: '#BDB3A4', glow: '#39E6F0' },
  { name: 'Tidewater', main: '#3F8FA6', hi: '#7FD0DC', sh: '#2A5F78', accent: '#FFB13B', trim: '#E9EEF2', glow: '#39E6F0' },
  { name: 'Ember', main: '#9C4E28', hi: '#D08040', sh: '#8A3520', accent: '#FFD76A', trim: '#DED3BF', glow: '#39E6F0' },
  { name: 'Dune Ghost', main: '#D9C9A0', hi: '#FFF6E4', sh: '#A8946A', accent: '#9C4E28', trim: '#5E5852', glow: '#39E6F0' },
  { name: 'Night Shift', main: '#34426E', hi: '#6C7FC0', sh: '#222C4E', accent: '#B4F25A', trim: '#C9D8E4', glow: '#B4F25A' },
  { name: 'Canary', main: '#E9C12F', hi: '#FFF0A0', sh: '#B08A18', accent: '#14110F', trim: '#FFF6E4', glow: '#39E6F0' },
  { name: 'Verdigris', main: '#4FA07A', hi: '#9ADFB8', sh: '#2F6E54', accent: '#D98E57', trim: '#DED3BF', glow: '#FFB13B' },
  { name: 'Royal', main: '#7A52B8', hi: '#B79AE8', sh: '#4E3484', accent: '#FFD76A', trim: '#DED3BF', glow: '#FF4FA3' },
  { name: 'Arctic', main: '#DCE8F2', hi: '#FFFFFF', sh: '#9AB0C8', accent: '#3F8FA6', trim: '#4A4440', glow: '#39E6F0' },
  { name: 'Rustbelt', main: '#9A5A3A', hi: '#D98E57', sh: '#6A3A24', accent: '#39E6F0', trim: '#BDB3A4', glow: '#39E6F0' },
  { name: "SUNSET '85", main: '#FF4FA3', hi: '#FFC1E0', sh: '#8A3AA8', accent: '#39E6F0', trim: '#FFF6E4', glow: '#39E6F0', secret: true },
];
function curPaint() { return PAINTS[(state.save && state.save.paint) || 0] || PAINTS[0]; }

function drawWheel(c, x, y, rad, rot) {
  c.fillStyle = '#241D1A'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); ink(c, 2);
  c.strokeStyle = '#4A4440'; c.lineWidth = Math.max(1.5, rad * 0.18); c.setLineDash([rad * 0.3, rad * 0.26]); c.lineDashOffset = -rot * rad;
  c.beginPath(); c.arc(x, y, rad * 0.86, 0, TAU); c.stroke(); c.setLineDash([]);
  c.fillStyle = COL.steel; c.beginPath(); c.arc(x, y, rad * 0.52, 0, TAU); c.fill(); ink(c, 1.5);
  c.fillStyle = COL.steelSh; c.beginPath(); c.arc(x, y, rad * 0.52, 0.2, Math.PI - 0.2); c.fill();
  c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath();
  for (let i = 0; i < 3; i++) { const a = rot + i * TAU / 3; c.moveTo(x + Math.cos(a) * rad * 0.48, y + Math.sin(a) * rad * 0.48); c.lineTo(x - Math.cos(a) * rad * 0.48, y - Math.sin(a) * rad * 0.48); }
  c.stroke();
  c.fillStyle = curPaint().accent; c.beginPath(); c.arc(x, y, rad * 0.16, 0, TAU); c.fill(); ink(c, 1.2);
}
function tube(c, x0, y0, x1, y1, w, col) { // an ink-outlined strut
  c.lineCap = 'round'; c.strokeStyle = COL.ink; c.lineWidth = w + 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.strokeStyle = col || COL.steel; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
}

// The bare frame: a lattice of girders, one box per cell. Origin = top-left of the layout, S = cell px.
function drawFrame(c, L, S, hangar) {
  const P = curPaint(), w1 = Math.max(2.5, S * 0.16), w2 = Math.max(1, S * 0.07);
  // painted spine along the Command Core row (the one solid member; carries the paint)
  const cy = L.core[1]; let x0 = 1e9, x1 = -1;
  for (let x = 0; x < L.W; x++) if (L.t[cy][x] || L.locked[cy][x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  rr(c, x0 * S + 1, (cy + 0.5) * S - S * 0.2, (x1 - x0 + 1) * S - 2, S * 0.4, S * 0.12); c.fillStyle = P.main; c.fill();
  c.fillStyle = P.sh; c.fillRect(x0 * S + 3, (cy + 0.5) * S + S * 0.04, (x1 - x0 + 1) * S - 6, S * 0.12);
  c.fillStyle = P.accent; c.fillRect(x0 * S + 3, (cy + 0.5) * S - S * 0.15, (x1 - x0 + 1) * S - 6, Math.max(1, S * 0.06));
  rr(c, x0 * S + 1, (cy + 0.5) * S - S * 0.2, (x1 - x0 + 1) * S - 2, S * 0.4, S * 0.12); ink(c, S < 20 ? 1.25 : 2);
  // every cell (bay or hardpoint) is a girder box: ink pass, then steel pass, so shared edges fuse into one lattice
  function has(x, y) { return y >= 0 && y < L.H && x >= 0 && x < L.W && (L.t[y][x] || L.locked[y][x]); }
  for (let pass = 0; pass < 2; pass++) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = pass ? '#5E5852' : COL.ink; c.lineWidth = pass ? w2 : w1;
    c.beginPath();
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
      if (!has(x, y)) continue;
      const px = x * S, py = y * S, k = L.t[y][x] || L.locked[y][x], lk = L.locked[y][x];
      c.rect(px + 0.5, py + 0.5, S - 1, S - 1);
      if (lk && (k === 'i' || k === 'C')) { c.moveTo(px + 2, py + 2); c.lineTo(px + S - 2, py + S - 2); c.moveTo(px + S - 2, py + 2); c.lineTo(px + 2, py + S - 2); } // unopened bay: cross-braced
      else if (k !== 'i' && k !== 'C') { c.moveTo(px + 2, py + S - 2); c.lineTo(px + S - 2, py + 2); } // hardpoint: one diagonal gusset
    }
    c.stroke();
  }
  // bay backing + hardpoint mounting plates
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    if (!has(x, y)) continue;
    const px = x * S, py = y * S, k = L.t[y][x] || L.locked[y][x], lk = L.locked[y][x];
    if (k === 'i' || k === 'C') { c.fillStyle = lk ? 'rgba(30,26,36,0.5)' : 'rgba(30,26,36,0.26)'; c.fillRect(px + w2, py + w2, S - w2 * 2, S - w2 * 2); }
    else { c.fillStyle = 'rgba(30,26,36,0.2)'; c.fillRect(px + w2, py + w2, S - w2 * 2, S - w2 * 2); c.fillStyle = lk ? COL.steelSh : (k === 'f' ? P.accent : k === 'r' ? '#FF7A3B' : k === 't' ? COL.steelHi : COL.steel); c.fillRect(px + S * 0.34, py + S * 0.34, S * 0.32, S * 0.32); c.strokeStyle = COL.ink; c.lineWidth = Math.max(1, S * 0.04); c.strokeRect(px + S * 0.34, py + S * 0.34, S * 0.32, S * 0.32); }
  }
  // heavy perimeter rail around the whole frame outline: one connected structure
  for (let pass = 0; pass < 2; pass++) {
    c.lineCap = 'square'; c.lineJoin = 'miter';
    c.strokeStyle = pass ? '#7A726A' : COL.ink; c.lineWidth = pass ? Math.max(1.5, S * 0.13) : Math.max(3.5, S * 0.26);
    c.beginPath();
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
      if (!has(x, y)) continue;
      const px = x * S, py = y * S;
      if (!has(x, y - 1)) { c.moveTo(px, py); c.lineTo(px + S, py); }
      if (!has(x, y + 1)) { c.moveTo(px, py + S); c.lineTo(px + S, py + S); }
      if (!has(x - 1, y)) { c.moveTo(px, py); c.lineTo(px, py + S); }
      if (!has(x + 1, y)) { c.moveTo(px + S, py); c.lineTo(px + S, py + S); }
    }
    c.stroke();
  }
  // rust on the girders and brass bolts at the rail joints
  const u = Math.max(1, S / 13);
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    if (!has(x, y)) continue;
    const px = x * S, py = y * S, h = hash2(x * 11 + 7, y * 5 + L.H);
    if (h < 0.45) { c.fillStyle = h < 0.2 ? COL.rust : COL.rustDk; c.fillRect(px + h * S, py - u, u * 3, u * 2); c.fillRect(px - u, py + h * S * 1.6, u * 2, u * 3); }
    if (!has(x - 1, y) || !has(x, y - 1) || !has(x - 1, y - 1)) { c.fillStyle = COL.ink; c.fillRect(px - u * 1.5, py - u * 1.5, u * 3, u * 3); c.fillStyle = COL.brass; c.fillRect(px - u * 0.75, py - u * 0.75, u * 1.5, u * 1.5); }
  }
}
// Frame contour lookups for mounting locomotion: y of the lowest / highest girder at a local x (origin = hull bottom centre, y up is negative).
function frameCol(L, S, xpx) {
  let col = clamp(Math.floor((xpx + L.W * S / 2) / S), 0, L.W - 1);
  for (let d = 0; d < L.W; d++) { for (const cx of [col + d, col - d]) { if (cx < 0 || cx >= L.W) continue; for (let y = 0; y < L.H; y++) if (L.t[y][cx] || L.locked[y][cx]) return cx; } }
  return col;
}
function frameBot(L, S, xpx) { const cx = frameCol(L, S, xpx); for (let y = L.H - 1; y >= 0; y--) if (L.t[y][cx] || L.locked[y][cx]) return -(L.H - 1 - y) * S; return 0; }
function frameTop(L, S, xpx) { const cx = frameCol(L, S, xpx); for (let y = 0; y < L.H; y++) if (L.t[y][cx] || L.locked[y][cx]) return -(L.H - y) * S; return -L.H * S; }

// The body skin: bricky plating that grows wherever a cell is filled. Each filled cell becomes a square plate that
// overlaps its neighbours; outermost hull parts add hard-edged pieces (slope-brick nose, stepped tail, cap slab, skid).
// Rows are shaded as stacked courses with running-bond seams, so a build reads as layered bricks, never as a blob.
const SKIN_FAIR = { engine: 1, tank: 1, reactor: 1, cooler: 1, cap: 1, repair: 1, armor: 1, shield: 1, core: 1 }; // what earns an end-piece when it is outermost
function skinPath(c, L, F, S, g) { // g = how far each plate overlaps past its cell
  c.beginPath();
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    const f = F[y][x]; if (!f) continue;
    const X = x * S, Y = y * S;
    c.rect(X - g, Y - g, S + g * 2, S + g * 2);
    if (!SKIN_FAIR[f]) continue;
    if (!(x + 1 < L.W && F[y][x + 1])) { c.moveTo(X + S, Y - g); c.lineTo(X + S + S * 0.2 + g, Y - g); c.lineTo(X + S + S * 0.62 + g, Y + S * 0.42); c.lineTo(X + S + S * 0.62 + g, Y + S * 0.8); c.lineTo(X + S + S * 0.3 + g, Y + S + g); c.lineTo(X + S, Y + S + g); c.closePath(); } // slope-brick nose
    if (!(x > 0 && F[y][x - 1])) c.rect(X - S * 0.28 - g, Y + S * 0.14, S * 0.3, S * 0.72);                 // stepped tail block
    if (!(y > 0 && F[y - 1][x])) c.rect(X - S * 0.1 - g, Y - S * 0.2 - g, S * 1.2 + g * 2, S * 0.22);      // overhanging cap slab
    if (!(y + 1 < L.H && F[y + 1][x])) c.rect(X + S * 0.12, Y + S + g - 1, S * 0.76, S * 0.16);             // skid plate
  }
}
function drawSkin(c, L, parts, S) {
  const P = curPaint(), F = [];
  for (let y = 0; y < L.H; y++) { const row = []; for (let x = 0; x < L.W; x++) row.push(null); F.push(row); }
  let any = false;
  for (const p of parts) { const cat = PARTS[p.id].cat; for (const k of partCells(p.id, p.rot)) { const x = p.x + k[0], y = p.y + k[1]; if (y >= 0 && y < L.H && x >= 0 && x < L.W) { F[y][x] = cat; any = true; } } }
  if (!any) return;
  const g = S * 0.1, ol = S < 20 ? 1.25 : 2;
  skinPath(c, L, F, S, g + ol); c.fillStyle = COL.ink; c.fill();
  skinPath(c, L, F, S, g); c.fillStyle = P.main; c.fill();
  c.save(); c.clip();
  const seam = Math.max(1, S * 0.045);
  for (let y = 0; y < L.H; y++) { // each row is one course of bricks: a hard shadow band, a highlight, a seam, offset joints
    let x0 = -1, x1 = -1; for (let x = 0; x < L.W; x++) if (F[y][x]) { if (x0 < 0) x0 = x; x1 = x; }
    if (x0 < 0) continue;
    const xa = (x0 - 1.5) * S, wa = (x1 - x0 + 4) * S, top = (y === 0 || !rowAny(F, y - 1));
    c.fillStyle = P.sh; c.fillRect(xa, y * S + S * 0.64, wa, S * 0.36 + (y + 1 < L.H && rowAny(F, y + 1) ? 0 : S * 0.3));
    c.fillStyle = P.hi; c.fillRect(xa, y * S - (top ? S * 0.4 : 0), wa, Math.max(1.5, S * 0.1) + (top ? S * 0.4 - S * 0.12 : 0));
    if (top) { c.fillStyle = P.main; c.fillRect(xa, y * S - S * 0.02, wa, S * 0.06); }
    c.fillStyle = COL.ink; c.globalAlpha = 0.55;
    c.fillRect(xa, y * S + S - seam / 2, wa, seam);                                              // course line
    for (let x = x0 - 1; x <= x1 + 2; x++) c.fillRect(x * S + (y % 2 ? S * 0.5 : 0) - seam / 2, y * S, seam, S);  // running-bond joints
    c.globalAlpha = 1;
  }
  c.fillStyle = P.accent; const cy = L.core[1]; c.fillRect(-S * 2, cy * S + S * 0.5 - S * 0.05, (L.W + 4) * S, Math.max(1.5, S * 0.1)); // stripe along the core row
  // scrapped-up and war-torn: every plate is riveted, rusted, patched or scored (seeded per cell so it is stable)
  const u = Math.max(1, S / 13);
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    if (!F[y][x]) continue;
    const X = x * S, Y = y * S, h1 = hash2(x * 7 + 3, y * 13 + L.W), h2 = hash2(x * 31 + 1, y * 17 + 5), h3 = hash2(x + 91, y * 5 + 2);
    if (h1 < 0.3) { // mismatched patch plate
      const col = h2 < 0.33 ? COL.rust : h2 < 0.66 ? '#5E6B3A' : COL.brassDk, pw = S * (0.45 + h3 * 0.3), ph = S * (0.35 + h2 * 0.3), px = X + S * 0.12 + h3 * S * 0.2, py = Y + S * 0.15 + h2 * S * 0.2;
      c.fillStyle = col; c.fillRect(px, py, pw, ph); c.fillStyle = shade(col, -0.35); c.fillRect(px, py + ph - u, pw, u);
      c.strokeStyle = COL.ink; c.lineWidth = Math.max(1, u * 0.7); c.strokeRect(px, py, pw, ph);
      c.fillStyle = COL.ink; c.fillRect(px + u, py + u, u, u); c.fillRect(px + pw - u * 2, py + u, u, u);
    }
    if (h2 < 0.55) { // rust blotch with a streak running down
      const bx = X + h3 * S * 0.6, by = Y + h1 * S * 0.4;
      c.fillStyle = COL.rust; c.fillRect(bx, by, u * 3, u * 2); c.fillRect(bx + u, by - u, u * 2, u);
      c.fillStyle = COL.rustDk; c.fillRect(bx + u, by + u * 2, u, S * (0.25 + h1 * 0.4)); c.fillRect(bx + u * 2, by + u, u, u);
    }
    if (h3 < 0.4) { c.fillStyle = 'rgba(20,17,15,0.45)'; c.fillRect(X + h1 * S * 0.5, Y + S * 0.2, S * 0.5, u * 0.8); c.fillStyle = P.hi; c.fillRect(X + h1 * S * 0.5, Y + S * 0.2 + u, S * 0.3, u * 0.6); } // scratch
    c.fillStyle = COL.ink; // rivets in the plate corners
    c.fillRect(X + u * 1.5, Y + u * 1.5, u, u); c.fillRect(X + S - u * 2.5, Y + u * 1.5, u, u); c.fillRect(X + u * 1.5, Y + S - u * 2.5, u, u); c.fillRect(X + S - u * 2.5, Y + S - u * 2.5, u, u);
    c.fillStyle = P.hi; c.fillRect(X + u * 1.5, Y + u * 0.8, u, u * 0.7); c.fillRect(X + S - u * 2.5, Y + u * 0.8, u, u * 0.7);
  }
  c.restore();
}
function rowAny(F, y) { for (let x = 0; x < F[y].length; x++) if (F[y][x]) return true; return false; }

// ---- locomotion. Origin = hull bottom centre; the ground is G px below; hw = hull half-width px; z = px per metre.
// Every mount reaches the real frame contour (frameBot/frameTop) so nothing hangs in the air. ----
function drawLocoBehind(c, ch, z, hw, hh, G, rot, t, air, L) {
  const P = curPaint(), S = CELL_M * z;
  if (ch === 'skiff') { // hover pads on pylons + lift cones
    const hov = motionOK() ? Math.sin(t * 7) * 0.05 * z : 0, py = 0.25 * z;
    for (let i = -1; i <= 1; i++) {
      const x = i * hw * 0.6, pw = hw * 0.3, fb = frameBot(L, S, x);
      c.fillStyle = rgba(P.glow, 0.35 + 0.15 * Math.sin(t * 20 + i)); polyPath(c, [x - pw * 0.7, py + 0.42 * z, x + pw * 0.7, py + 0.42 * z, x + pw * 1.25, G + hov, x - pw * 1.25, G + hov]); c.fill();
      tube(c, x - pw * 0.5, fb - S * 0.5, x - pw * 0.5, py, 0.14 * z, COL.steelSh); tube(c, x + pw * 0.5, fb - S * 0.5, x + pw * 0.5, py, 0.14 * z, COL.steelSh);
      tube(c, x - pw * 0.5, fb - S * 0.4, x + pw * 0.5, py, 0.07 * z, P.accent);
      celBox(c, x - pw, py, pw * 2, 0.42 * z, 0.06 * z, COL.steel, { ink: 2 });
      c.fillStyle = P.glow; c.fillRect(x - pw * 0.8, py + 0.33 * z, pw * 1.6, 0.06 * z);
    }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(0, G, hw * 0.95, 0.09 * z, 0, 0, TAU); c.fill();
  } else if (ch === 'glider') { // tricycle gear struts from the frame
    for (const x of [-hw * 0.5, hw * 0.45]) { const fb = frameBot(L, S, x); tube(c, x, fb - S * 0.5, x + 0.1 * z, G - 0.34 * z, 0.12 * z, COL.steel); tube(c, x + 0.5 * z, fb - S * 0.5, x + 0.1 * z, G - 0.34 * z, 0.08 * z, COL.steelSh); }
  } else if (ch === 'gyro') { // skids on four legs
    for (const x of [hw * 0.0, hw * 0.62]) { const fb = frameBot(L, S, x); tube(c, x, fb - S * 0.5, x - 0.15 * z, G - 0.12 * z, 0.11 * z); tube(c, x + S, fb - S * 0.5, x + 0.3 * z, G - 0.12 * z, 0.08 * z, COL.steelSh); }
    tube(c, -hw * 0.25, G - 0.1 * z, hw * 0.9, G - 0.1 * z, 0.14 * z, COL.steelSh);
    c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(hw * 0.9, G - 0.1 * z); c.quadraticCurveTo(hw * 1.02, G - 0.1 * z, hw * 1.04, G - 0.35 * z); c.stroke();
  }
}
function drawLocoFront(c, ch, z, hw, hh, G, rot, t, air, L) {
  const P = curPaint(), S = CELL_M * z;
  if (ch === 'buggy') { // BIG wheels on long-travel arms bolted to the frame rail
    const rr2 = 1.0 * z, rf = 0.86 * z, xr = -hw * 0.6, xf = hw * 0.62, yr = G - rr2, yf = G - rf;
    const br = frameBot(L, S, xr + rr2 * 0.9), bf = frameBot(L, S, xf - rf * 0.9);
    tube(c, xr + rr2 * 0.9, br - S * 0.5, xr, yr, 0.18 * z, COL.steelSh); tube(c, xf - rf * 0.9, bf - S * 0.5, xf, yf, 0.18 * z, COL.steelSh);
    tube(c, xr - rr2 * 0.25, frameBot(L, S, xr - rr2 * 0.25) - S * 0.5, xr, yr, 0.11 * z, P.accent); tube(c, xf + rf * 0.25, frameBot(L, S, xf + rf * 0.25) - S * 0.5, xf, yf, 0.11 * z, P.accent);
    drawWheel(c, xr, yr, rr2, rot); drawWheel(c, xf, yf, rf, rot * 1.16);
  } else if (ch === 'crawler') { // full-length tank track, carried on hangers from the bottom rail
    const th = 1.25 * z, x0 = -hw * 1.04, w = hw * 2.08, y0 = G - th;
    for (let i = 0; i < 4; i++) { const x = x0 + th * 0.8 + i * (w - th * 1.6) / 3; tube(c, x, -S * 0.4, x, y0 + th * 0.4, 0.14 * z, COL.steelSh); }
    c.beginPath(); c.moveTo(x0 + th * 0.5, y0); c.lineTo(x0 + w - th * 0.75, y0); c.lineTo(x0 + w, y0 + th * 0.45); c.lineTo(x0 + w - th * 0.5, y0 + th); c.lineTo(x0 + th * 0.5, y0 + th); c.arc(x0 + th * 0.5, y0 + th * 0.5, th * 0.5, Math.PI / 2, -Math.PI / 2); c.closePath();
    c.fillStyle = '#241D1A'; c.fill(); ink(c, 2.5);
    c.strokeStyle = '#7A726A'; c.lineWidth = Math.max(2, 0.13 * z); c.setLineDash([0.16 * z, 0.14 * z]); c.lineDashOffset = -rot * 0.5 * z; c.stroke(); c.setLineDash([]);
    drawWheel(c, x0 + th * 0.5, y0 + th * 0.5, th * 0.36, rot * 1.6); drawWheel(c, x0 + w - th * 0.5, y0 + th * 0.42, th * 0.3, rot * 1.9);
    for (let i = 0; i < 5; i++) drawWheel(c, x0 + th * 1.05 + i * (w - th * 2.1) / 4, y0 + th * 0.7, th * 0.24, rot * 2.4);
    celBox(c, x0 + th * 0.3, y0 - 0.12 * z, w - th * 0.9, 0.2 * z, 0.04 * z, P.main, { ink: 2 });
  } else if (ch === 'glider') {
    for (const x of [-hw * 0.5, hw * 0.45]) drawWheel(c, x + 0.1 * z, G - 0.34 * z, 0.34 * z, rot * 2);
  }
}
// Strider legs are drawn in the un-rotated frame so the feet plant on the real ground. hips/feet in px from the mech origin.
function drawStriderLegs(c, z, hw, G, rot, ang, t, air, far, footY, L) {
  const P = curPaint(), l1 = 1.95 * z, l2 = 2.05 * z, cs = Math.cos(-ang), sn = Math.sin(-ang), S = CELL_M * z;
  for (let i = 0; i < 2; i++) {
    const hx0 = (i ? 0.5 : -0.5) * hw, hy0 = frameBot(L, S, hx0) - S * 0.5; // hip is pinned into the lowest girder at that column
    const hipX = hx0 * cs - hy0 * sn, hipY = hx0 * sn + hy0 * cs;
    const ph = rot * 0.55 + i * Math.PI + (far ? Math.PI * 0.5 : 0);
    let fx = hx0 * 1.5 + Math.cos(ph) * 1.0 * z, fy = (footY ? footY(fx / z) * z : G) - Math.max(0, Math.sin(ph)) * 0.7 * z;
    if (air) { fx = hx0 * 0.9 - 0.5 * z; fy = G * 0.62 + Math.sin(t * 3 + i) * 0.1 * z; }
    // two-bone IK, knee bending backward
    let dx = fx - hipX, dy = fy - hipY, d = Math.hypot(dx, dy); const mx = l1 + l2 - 2; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; fx = hipX + dx; fy = hipY + dy; }
    const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const kx = hipX + Math.cos(a + k) * l1, ky = hipY + Math.sin(a + k) * l1;
    const col = far ? COL.steelSh : COL.steel, w = (far ? 0.26 : 0.34) * z;
    tube(c, hipX, hipY, kx, ky, w, col); tube(c, kx, ky, fx, fy - 0.12 * z, w * 0.8, col);
    tube(c, hipX + (kx - hipX) * 0.25, hipY + (ky - hipY) * 0.25 - 0.2 * z, kx - 0.1 * z, ky - 0.25 * z, w * 0.3, far ? '#8A6A2A' : P.accent); // hydraulic ram
    celCircle(c, kx, ky, w * 0.62, far ? P.sh : P.main, { ink: 2 }); celCircle(c, hipX, hipY, w * 0.8, far ? '#5E5852' : COL.steelHi, { ink: 2 });
    c.fillStyle = far ? '#241D1A' : '#241D1A'; polyPath(c, [fx - 0.55 * z, fy, fx - 0.3 * z, fy - 0.26 * z, fx + 0.4 * z, fy - 0.26 * z, fx + 0.7 * z, fy]); c.fill(); ink(c, 2);
  }
}
// Things that sit above the hull: glider wing on pylons, rotor mast and blades.
function drawLocoTop(c, ch, z, hw, hh, rot, t, spin, L) {
  const P = curPaint(), S = CELL_M * z;
  if (ch === 'glider') { // one long wing carried on pylons from the top rail, plus a tail fin rooted in the frame
    const y = -hh * 2 - 0.42 * z;
    for (const x of [-hw * 0.7, -hw * 0.15, hw * 0.35]) { const ft = frameTop(L, S, x); tube(c, x, ft + S * 0.4, x - 0.12 * z, y, 0.12 * z, COL.steelSh); tube(c, x + 0.5 * z, ft + S * 0.4, x - 0.12 * z, y, 0.07 * z, P.accent); }
    c.fillStyle = P.accent; polyPath(c, [-hw * 0.98, frameTop(L, S, -hw * 0.9) + S * 0.5, -hw * 1.26, y - 0.75 * z, -hw * 1.02, y - 0.75 * z, -hw * 0.7, frameTop(L, S, -hw * 0.8) + S * 0.5]); c.fill(); ink(c, 2);
    c.fillStyle = P.trim; polyPath(c, [-hw * 1.25, y - 0.5 * z, hw * 0.55, y - 0.08 * z, hw * 0.7, y + 0.14 * z, -hw * 1.05, y + 0.14 * z]); c.fill(); ink(c, 2);
    c.fillStyle = P.main; polyPath(c, [-hw * 1.25, y - 0.5 * z, hw * 0.55, y - 0.08 * z, hw * 0.5, y + 0.0 * z, -hw * 1.2, y - 0.36 * z]); c.fill(); ink(c, 1.5);
    c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 7; i++) { const u = i / 7, x = lerp(-hw * 1.1, hw * 0.45, u); c.moveTo(x, y - 0.42 * z * (1 - u) + 0.02 * z); c.lineTo(x + 0.08 * z, y + 0.12 * z); } c.stroke();
  } else if (ch === 'gyro') {
    const mx = hw * 0.36, ft = frameTop(L, S, mx), top = -hh * 2 - 0.8 * z, span = hw * 1.5;
    tube(c, mx - 0.35 * z, ft + S * 0.5, mx, top + 0.3 * z, 0.1 * z, COL.steelSh); tube(c, mx + 0.35 * z, ft + S * 0.5, mx, top + 0.3 * z, 0.1 * z, COL.steelSh);
    tube(c, mx, ft + S * 0.5, mx, top, 0.16 * z, COL.steel);
    const a = spin, sx = Math.cos(a) * span;
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.ellipse(mx, top, span, 0.16 * z, 0, 0, TAU); c.fill();
    c.strokeStyle = COL.ink; c.lineWidth = 0.16 * z + 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx - sx, top); c.lineTo(mx + sx, top); c.stroke();
    c.strokeStyle = P.trim; c.lineWidth = 0.16 * z; c.beginPath(); c.moveTo(mx - sx, top); c.lineTo(mx + sx, top); c.stroke();
    celCircle(c, mx, top, 0.16 * z, P.accent, { ink: 2 });
    const tx = -hw + S * 0.5, ty = -(L.H - L.core[1] - 0.5) * S; // tail rotor on the end cell of the boom
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(tx, ty - 0.55 * z, 0.55 * z, 0, TAU); c.fill();
    tube(c, tx, ty, tx, ty - 0.55 * z, 0.1 * z, COL.steelSh);
    tube(c, tx + Math.cos(a * 1.7) * 0.5 * z, ty - 0.55 * z + Math.sin(a * 1.7) * 0.5 * z, tx - Math.cos(a * 1.7) * 0.5 * z, ty - 0.55 * z - Math.sin(a * 1.7) * 0.5 * z, 0.09 * z, P.trim);
    celCircle(c, tx, ty - 0.55 * z, 0.1 * z, P.accent, { ink: 1.5 });
  }
}

function drawMech(c, r, sx, sy, z) {
  const m = r.mech, st = r.stats, ch = st.chassis, cell = CELL_M * z, w = st.cols * cell, h = st.rows * cell, G = st.rideH * z;
  m.sus = damp(m.sus, 0, 9, 1 / 60);
  const sq = motionOK() ? m.sus : 0, air = !m.grounded, t = state.t, L = chassisLayout(ch, gridStep());
  if (ch === 'gyro') m.rotorA = (m.rotorA || 0) + (m.thrusting ? 0.9 : air ? 0.6 : 0.35);
  c.save(); c.translate(sx, sy);
  const footY = (ch === 'strider' && !air) ? function (dxm) { return (m.y - terrainH(m.x + dxm)); } : null;
  if (ch === 'strider') drawStriderLegs(c, z, w / 2, G, m.wheelRot, m.ang, t, air, true, footY, L);
  c.rotate(-m.ang);
  drawLocoBehind(c, ch, z, w / 2, h / 2, G, m.wheelRot, t, air, L);
  c.save();
  c.translate(0, sq * 0.1 * z); c.scale(1 + sq * 0.04, 1 - sq * 0.07);
  drawLocoTop(c, ch, z, w / 2, h / 2, m.wheelRot, t, m.rotorA || 0, L);
  c.translate(0, -h / 2);
  if (r.over === 'WRECKED') c.globalAlpha = 0.85;
  if (r.body) c.drawImage(r.body.cv, -r.body.w / 2 * z, -r.body.h / 2 * z, r.body.w * z, r.body.h * z);
  if (typeof drawMechLive === 'function') drawMechLive(c, r, z, cell, w, h);
  if (m.hurtT > 0) m.hurtT -= 1 / 60;
  c.restore(); c.globalAlpha = 1;
  drawLocoFront(c, ch, z, w / 2, h / 2, G, m.wheelRot, t, air, L);
  c.rotate(m.ang);
  if (ch === 'strider') drawStriderLegs(c, z, w / 2, G, m.wheelRot, m.ang, t, air, false, footY, L);
  c.restore();
}
// Static preview (hangar, title): frame + parts + locomotion at S px per cell, hull bottom centre at x,y.
function drawMechPreview(c, ch, x, y, S, body, t, clearScale, skipBody) {
  const L = chassisLayout(ch, gridStep()), z = S / CELL_M, w = L.W * S, h = L.H * S, G = CHASSIS[ch].clear * z * (clearScale || 1);
  c.save(); c.translate(x, y);
  if (ch === 'strider') drawStriderLegs(c, z, w / 2, G, t * 2, 0, t, false, true, null, L);
  drawLocoBehind(c, ch, z, w / 2, h / 2, G, t * 2, t, false, L);
  drawLocoTop(c, ch, z, w / 2, h / 2, t * 2, t, t * 9, L);
  if (body && !skipBody) c.drawImage(body.cv, -body.w / 2 * z, -h / 2 - body.h / 2 * z, body.w * z, body.h * z);
  const front = function () { c.save(); c.translate(x, y); drawLocoFront(c, ch, z, w / 2, h / 2, G, t * 2, t, false, L); if (ch === 'strider') drawStriderLegs(c, z, w / 2, G, t * 2, 0, t, false, false, null, L); c.restore(); };
  c.restore();
  if (skipBody) return front;
  front(); return null;
}
// Title-screen mech riding the front dune.
function drawTitleMech(c, t) {
  const ch = state.save.chassis, st = computeStats();
  if (!state.ui.titleBody || state.ui.titleBodyPx !== view.px) { state.ui.titleBody = bakeBody(st); state.ui.titleBodyPx = view.px; }
  const bob = state.save.settings.reduceMotion ? 0 : Math.sin(t * 9) * 1.2, S = ch === 'strider' ? 13 : 16;
  c.save(); c.translate(700, 452 + bob - CHASSIS[ch].clear * S / CELL_M); c.rotate(-0.1); drawMechPreview(c, ch, 0, 0, S, state.ui.titleBody, t, 1); c.restore();
}

// Live overlays on the mech body: turret barrels, damage scorch, hit flashes, shield arc. Origin = hull centre.
function drawMechLive(c, r, z, cell, w, h) {
  if (!r.parts) return;
  if (typeof drawTurretsLive === 'function') drawTurretsLive(c, r, z, cell, w, h);
  const x0 = -w / 2, y0 = -h / 2;
  for (const p of r.parts) {
    if (p.flash > 0) p.flash -= 1 / 60;
    if (p.hp >= p.max && p.flash <= 0) continue;
    const f = p.hp / p.max;
    for (const k of p.cells) {
      const x = x0 + k[0] * cell, y = y0 + k[1] * cell;
      if (p.hp <= 0) { c.fillStyle = 'rgba(30,26,36,0.72)'; c.fillRect(x + 1, y + 1, cell - 2, cell - 2); c.strokeStyle = COL.red; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 3, y + 3); c.lineTo(x + cell - 3, y + cell - 3); c.moveTo(x + cell - 3, y + 3); c.lineTo(x + 3, y + cell - 3); c.stroke(); }
      else if (f < 0.5) { c.fillStyle = 'rgba(30,26,36,0.4)'; c.fillRect(x + 1, y + 1, cell - 2, cell - 2); }
      if (p.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, p.flash * 4) + ')'; c.fillRect(x, y, cell, cell); }
    }
  }
  if (r.shield > 0) {
    const a = 0.25 + 0.5 * (r.shield / Math.max(60, r.stats.shieldMax)) + (r.shieldFlash > 0 ? 0.3 : 0); if (r.shieldFlash > 0) r.shieldFlash -= 1 / 60;
    c.strokeStyle = rgba(COL.cyan, Math.min(1, a)); c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, w * 0.62, h * 0.72, 0, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
  }
}
