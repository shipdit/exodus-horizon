// 22-chassis: six chassis. Each is a bare girder frame with its own grid shape, locomotion and handling;
// the parts bolted on are what give the rig its silhouette. Same physics solver, different parameters.
const CELL_M = 0.75; // metres per block on the rig in the world (12 art px at 16 px per metre)
// Six craft. The hull art and its block sockets live in 25-rigs.js (RIGS); this is the handling and unlock data.
const CHASSIS = {
  buggy: { name: 'Dune Buggy', sub: 'BIG WHEELS', unlock: 'Start',
    blurb: 'Roll cage on big wheels. Fastest on flats and downhill; launches off crests.',
    mods: { topSpeed: 1.15, torque: 1.0, detach: 0.85, perfectBoost: 0.05 } },
  crawler: { name: 'Treaded Crawler', sub: 'TANK TRACKS', unlock: 'Reach 1,500 m',
    blurb: 'An armoured hull on tracks. Climbs anything, shrugs off mines, rams without Nitro. Slow, barely hops.',
    mods: { topSpeed: 0.82, torque: 1.5, climb: 0.45, slamMul: 1.7, plowThrough: true, driveHp: 1.6, jet: 0.7, ram: 14, mineMul: 0.4 } },
  skiff: { name: 'Hover-Skiff', sub: 'HOVER PADS', unlock: 'Beat The Iron Bulwark',
    blurb: 'A long sled that floats. Never touches mines, skims across chasms, almost no sand drag. Weak on climbs.',
    mods: { topSpeed: 1.08, torque: 0.8, sandFric: 0.2, lift: 1.5, hover: true, stepOver: true, level: 0.5 } },
  strider: { name: 'Strider', sub: 'LONG LEGS', unlock: 'Beat the Cinder Colossus',
    blurb: 'A gun deck on towering legs. Steps over mines and raiders, charges a leap (hold SPACE).',
    mods: { topSpeed: 0.94, torque: 1.15, climb: 0.2, leap: true, noLandPenalty: true, stepOver: true, level: 0.3 } },
  glider: { name: 'Aero-Frame', sub: 'WINGED', unlock: 'Reach 4,000 m',
    blurb: 'A prop plane with a long wing of top mounts. Triple glide lift, rides thermals. Feeble on the ground.',
    mods: { topSpeed: 0.9, torque: 0.85, lift: 3.2, glideDrag: 0.6, thermal: 2.0, wing: true } },
  gyro: { name: 'Gyro-Lifter', sub: 'ROTOR', unlock: 'Beat the Rift Dreadnought',
    blurb: 'A helicopter. Hold SPACE to climb and hover on capacitor alone. Light airframe, slow on the sand.',
    mods: { topSpeed: 0.8, torque: 0.9, rotor: true, lift: 1.3, level: 0.6 } },
};
const CHASSIS_ORDER = ['buggy', 'crawler', 'skiff', 'strider', 'glider', 'gyro'];
const _layouts = {};
// Socket layout at a Grid Expansion step: t[y][x] = socket kind (i any, r rear, t top, f front, b belly) or null.
function chassisLayout(ch, step) {
  const key = ch + step; if (_layouts[key]) return _layouts[key];
  const slots = rigSlots(ch, step); let W = 0, H = 0, sx = 0, sy = 0;
  for (const q of slots) { if (q.gx + 1 > W) W = q.gx + 1; if (q.gy + 1 > H) H = q.gy + 1; sx += q.gx; sy += q.gy; }
  const t = [], locked = [];
  for (let y = 0; y < H; y++) { const row = [], lk = []; for (let x = 0; x < W; x++) { row.push(null); lk.push(false); } t.push(row); locked.push(lk); }
  for (const q of slots) t[q.gy][q.gx] = q.k;
  let bx = 0, by = 0, bn = 0; for (const q of slots) if (q.k === 'c') { bx += q.gx; by += q.gy; bn++; } // blocks gather round the cockpit bay
  return (_layouts[key] = { ch: ch, step: step, W: W, H: H, t: t, locked: locked, slots: slots, core: bn ? [Math.round(bx / bn), Math.round(by / bn)] : [Math.round(sx / slots.length), Math.round(sy / slots.length)], nInt: slots.length, nExt: 0, nLock: RIGS[ch].slots.length - slots.length });
}

// Paint tokens. Index 0 is the default weathered "Olive Drab"; SUNSET '85 is the secret one.
const PAINTS = [
  { name: 'Olive Drab', main: '#5E6B3A', hi: '#869048', sh: '#3E4A2E', accent: '#D9B24A', trim: '#BDB3A4', glow: '#39E6F0' },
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
