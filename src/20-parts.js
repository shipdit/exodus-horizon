// 20-parts: the parts catalog (37 parts + the fixed Command Core). Numbers are starting points; the balance bot tunes them.
// Grid coords: x 0 = rear ... right = front, y 0 = top. Shapes are canonical cell lists; R rotates (x,y)->(-y,x) then normalises.
const SHAPES = {
  '1x1': [[0, 0]],
  '1x2': [[0, 0], [1, 0]],
  'v2': [[0, 0], [0, 1]],
  '1x3': [[0, 0], [1, 0], [2, 0]],
  '2x2': [[0, 0], [1, 0], [0, 1], [1, 1]],
  'L': [[0, 0], [0, 1], [1, 1]],
  'T': [[0, 0], [1, 0], [2, 0], [1, 1]],
};
// slot: int | ext | front | rear | top.   w = watts drawn (negative = supplied).
// unlock: start | market | market2 | market3 | volt (market, priced in Volt Cores) | m1500.. (distance milestone) | boss1..3
const PARTS = {
  core: { name: 'Command Core', cat: 'core', slot: 'int', shape: '1x2', hp: 120, fixed: true, w: 0, unlock: 'start', desc: 'The pilot. If it reaches 0 HP the run is WRECKED.' },

  rust_engine: { name: 'Rust-Bucket Engine', cat: 'engine', slot: 'int', shape: '1x2', hp: 45, w: 0, unlock: 'start', desc: 'Baseline torque and speed.', fx: { tq: 1.0, sp: 1.0 } },
  twin_cam: { name: 'Twin-Cam Hauler', cat: 'engine', slot: 'int', shape: '2x2', hp: 70, w: 0, unlock: 'market', desc: '+35% torque, −10% top speed.', fx: { tq: 1.35, sp: 0.9 } },
  nitro_screamer: { name: 'Nitro Screamer', cat: 'engine', slot: 'int', shape: '1x3', hp: 55, w: 0, unlock: 'market', desc: '+40% Nitro power, more heat.', fx: { tq: 1.05, sp: 1.05, nitro: 0.4, nheat: 0.25 } },
  turbine_howler: { name: 'Turbine Howler', cat: 'engine', slot: 'int', shape: 'L', hp: 60, w: 0, unlock: 'm3000', desc: '+25% top speed, +20% heat.', fx: { tq: 1.0, sp: 1.25, heat: 0.2 } },
  isotope_heart: { name: 'Isotope Heart', cat: 'engine', slot: 'int', shape: '2x2', hp: 80, w: 0, unlock: 'boss3', desc: '+60% power. Needs 2 adjacent coolers.', fx: { tq: 1.6, sp: 1.3, needCool: 2 } },

  jerry_can: { name: 'Jerry Can', cat: 'tank', slot: 'int', shape: '1x1', hp: 25, w: 0, unlock: 'start', desc: '+15 fuel.', fx: { fuel: 15 } },
  drum_tank: { name: 'Drum Tank', cat: 'tank', slot: 'int', shape: '1x2', hp: 40, w: 0, unlock: 'market', desc: '+35 fuel.', fx: { fuel: 35 } },
  saddle_tank: { name: 'Saddle Tank', cat: 'tank', slot: 'int', shape: 'L', hp: 50, w: 0, unlock: 'market', desc: '+55 fuel.', fx: { fuel: 55 } },
  armored_cell: { name: 'Armored Cell', cat: 'tank', slot: 'int', shape: '2x2', hp: 110, w: 0, unlock: 'market2', desc: '+60 fuel. Never ruptures.', fx: { fuel: 60, noRupture: true } },
  bladder_tank: { name: 'Bladder Tank', cat: 'tank', slot: 'int', shape: 'T', hp: 45, w: 0, unlock: 'market3', desc: '+90 fuel. Ruptures at 25% HP.', fx: { fuel: 90, ruptureAt: 0.25 } },

  spark_coil: { name: 'Spark Coil', cat: 'reactor', slot: 'int', shape: '1x1', hp: 25, w: -20, unlock: 'start', desc: '+20 W reactor power.', fx: {} },
  volt_stack: { name: 'Volt Stack', cat: 'reactor', slot: 'int', shape: '1x2', hp: 40, w: -50, unlock: 'volt', desc: '+50 W reactor power.', fx: {} },
  fusion_puck: { name: 'Fusion Puck', cat: 'reactor', slot: 'int', shape: '2x2', hp: 70, w: -120, unlock: 'market3', desc: '+120 W reactor power, more heat.', fx: { heatAmb: 1.5 } },

  radiator_fin: { name: 'Radiator Fin', cat: 'cooler', slot: 'int', shape: '1x1', hp: 25, w: 0, unlock: 'start', desc: '+15% venting.', fx: { vent: 0.15 } },
  coolant_loop: { name: 'Coolant Loop', cat: 'cooler', slot: 'int', shape: '1x3', hp: 40, w: 0, unlock: 'market', desc: '+35% venting. Synergy with every part it touches.', fx: { vent: 0.35, loop: true } },
  cryo_core: { name: 'Cryo Core', cat: 'cooler', slot: 'int', shape: '2x2', hp: 60, w: 10, unlock: 'boss2', desc: '+70% venting, half the heat from Nitro.', fx: { vent: 0.7, nitroHeat: 0.5 } },

  cap_bank: { name: 'Cap Bank', cat: 'cap', slot: 'int', shape: '1x1', hp: 25, w: 0, unlock: 'market', desc: '+25 capacitor.', fx: { cap: 25 } },
  supercap_rail: { name: 'Supercap Rail', cat: 'cap', slot: 'int', shape: '1x3', hp: 45, w: 0, unlock: 'market2', desc: '+60 capacitor, +50% regeneration.', fx: { cap: 60, regen: 0.5 } },

  nanite_hive: { name: 'Nanite Hive', cat: 'repair', slot: 'int', shape: '1x1', hp: 30, w: 5, unlock: 'm2500', desc: '+100% repair rate.', fx: { repair: 1.0 } },
  weld_bay: { name: 'Weld Drone Bay', cat: 'repair', slot: 'int', shape: '2x2', hp: 60, w: 15, unlock: 'market3', desc: 'A drone repairs the most damaged part first.', fx: { weld: 3 } },

  pea_shooter: { name: 'Pea Shooter', cat: 'turret', slot: 'ext', shape: '1x1', hp: 30, w: 8, unlock: 'start', desc: 'Light autocannon.', wpn: { kind: 'kinetic', type: 'bullet', dmg: 5, rate: 3.2, range: 26, speed: 46 } },
  twin_autocannon: { name: 'Twin Autocannon', cat: 'turret', slot: 'ext', shape: '1x2', hp: 45, w: 14, unlock: 'market', desc: 'Double fire rate.', wpn: { kind: 'kinetic', type: 'bullet', dmg: 5, rate: 6.4, range: 28, speed: 50 } },
  flak_burster: { name: 'Flak Burster', cat: 'turret', slot: 'ext', shape: '2x2', hp: 70, w: 18, unlock: 'market', desc: 'Anti-air bursts.', wpn: { kind: 'kinetic', type: 'flak', dmg: 14, rate: 1.1, range: 38, speed: 40, aoe: 4, air: true } },
  railgun: { name: 'Railgun', cat: 'turret', slot: 'ext', shape: '1x3', hp: 60, w: 30, unlock: 'boss1', desc: 'Slow piercing shot.', wpn: { kind: 'kinetic', type: 'rail', dmg: 60, rate: 0.45, range: 55, speed: 140, pierce: 4 } },
  tesla_coil: { name: 'Tesla Coil', cat: 'turret', slot: 'ext', shape: '1x1', hp: 30, w: 22, unlock: 'volt', desc: 'Chains to 3 targets.', wpn: { kind: 'energy', type: 'tesla', dmg: 9, rate: 1.6, range: 18, chain: 3 } },
  lance_laser: { name: 'Lance Laser', cat: 'turret', slot: 'ext', shape: '1x3', hp: 55, w: 36, unlock: 'market2', desc: 'Continuous beam. Builds heat.', wpn: { kind: 'energy', type: 'beam', dmg: 26, rate: 0, range: 34, heat: 5 } },
  mortar_pod: { name: 'Mortar Pod', cat: 'turret', slot: 'ext', shape: '2x2', hp: 70, w: 16, unlock: 'market2', desc: 'Arcing shells over ridges.', wpn: { kind: 'kinetic', type: 'mortar', dmg: 34, rate: 0.6, range: 46, speed: 24, aoe: 5, ground: true } },
  plasma_thrower: { name: 'Plasma Thrower', cat: 'turret', slot: 'ext', shape: 'L', hp: 55, w: 30, unlock: 'market3', desc: 'Short cone. Melts latchers.', wpn: { kind: 'energy', type: 'plasma', dmg: 42, rate: 0, range: 11, cone: 0.5, heat: 3 } },

  siphon_harpoon: { name: 'Siphon Harpoon', cat: 'siphon', slot: 'ext', shape: '1x2', hp: 40, w: 6, unlock: 'start', desc: 'Drains tankers and drones. Click a target to lock.', fx: { siphon: 1 } },
  ram_plow: { name: 'Ram Plow', cat: 'plow', slot: 'front', shape: 'v2', hp: 110, w: 0, unlock: 'market', desc: 'Ram damage, fewer bounces.', fx: { ram: 30, bounce: 0.5 } },
  booster_thruster: { name: 'Booster Thruster', cat: 'thruster', slot: 'rear', shape: '1x1', hp: 30, w: 6, unlock: 'start', desc: 'Air thrust.', fx: { thrust: 1.0 } },
  afterburner_pod: { name: 'Afterburner Pod', cat: 'thruster', slot: 'rear', shape: 'v2', hp: 45, w: 12, unlock: 'market', desc: 'Strong thrust, capacitor-hungry.', fx: { thrust: 2.4, drain: 0.5 } },
  aero_fin: { name: 'Aero-Fin', cat: 'fin', slot: 'top', shape: '1x2', hp: 30, w: 0, unlock: 'market', desc: 'More glide lift.', fx: { lift: 0.8 } },
  glider_wing: { name: 'Glider Wing', cat: 'fin', slot: 'top', shape: '1x3', hp: 40, w: 0, unlock: 'm2000', desc: 'Much more glide, −5% ground speed.', fx: { lift: 2.0, gnd: -0.05 } },
  armor_plate: { name: 'Armor Plate', cat: 'armor', slot: 'ext', shape: '1x1', hp: 40, w: 0, unlock: 'start', desc: '+40 HP, shields its neighbours.', fx: { guard: 0.3 } },
  shield_projector: { name: 'Shield Projector', cat: 'shield', slot: 'ext', shape: '2x2', hp: 60, w: 30, unlock: 'market2', desc: 'Regenerating shield arc that absorbs hits first.', fx: { shield: 60, shieldRegen: 6 } },
  magnet_coil: { name: 'Magnet Coil', cat: 'magnet', slot: 'ext', shape: '1x1', hp: 25, w: 5, unlock: 'market', desc: '+100% pickup radius.', fx: { magnet: 1.0 } },
};
const PART_IDS = Object.keys(PARTS).filter(function (k) { return k !== 'core'; });
const START_KIT = ['rust_engine', 'jerry_can', 'jerry_can', 'spark_coil', 'radiator_fin', 'pea_shooter', 'siphon_harpoon', 'booster_thruster', 'armor_plate', 'armor_plate'];
const CAT_COL = { core: '#E9EEF2', engine: '#C9552F', tank: '#D9A441', reactor: '#F2D24B', cooler: '#6FC3E8', cap: '#39E6F0', repair: '#7BE36B', turret: '#8FA3B8', siphon: '#B38AE8', plow: '#7A8698', thruster: '#FF7A3B', fin: '#E9EEF2', armor: '#6E7C91', shield: '#5FA8FF', magnet: '#E0527A' };
const CAT_NAME = { core: 'CORE', engine: 'ENGINE', tank: 'FUEL', reactor: 'REACTOR', cooler: 'COOLING', cap: 'CAPACITOR', repair: 'REPAIR', turret: 'TURRET', siphon: 'SIPHON', plow: 'PLOW', thruster: 'THRUSTER', fin: 'AERO', armor: 'ARMOR', shield: 'SHIELD', magnet: 'UTILITY' };
const SLOT_NAME = { int: 'Interior', ext: 'Exterior', front: 'Front column', rear: 'Rear column', top: 'Top row' };

function partCells(id, rot) { // rotated + normalised cell list
  const base = SHAPES[PARTS[id].shape]; let out = [];
  for (const c of base) { let x = c[0], y = c[1]; for (let i = 0; i < (rot & 3); i++) { const t = x; x = -y; y = t; } out.push([x, y]); }
  let mx = 1e9, my = 1e9; for (const c of out) { if (c[0] < mx) mx = c[0]; if (c[1] < my) my = c[1]; }
  for (const c of out) { c[0] -= mx; c[1] -= my; }
  return out;
}
function partBox(id, rot) { let w = 0, h = 0; for (const c of partCells(id, rot)) { if (c[0] + 1 > w) w = c[0] + 1; if (c[1] + 1 > h) h = c[1] + 1; } return [w, h]; }
function partMk(id) { return (state.save.blueprints[id] | 0) || 1; }
function mkMul(mk) { return 1 + 0.2 * ((mk || 1) - 1); }
function partOwned(id) { return DEV || id === 'core' || !!state.save.blueprints[id] || (state.save.stock[id] | 0) > 0; }
// A blueprint means unlimited copies (the grid is the only limit); starting-kit parts without one are limited to their stock.
function partLimit(id) { return (DEV || state.save.blueprints[id]) ? 999 : (state.save.stock[id] | 0); }
function partPlaced(G, id) { let n = 0; for (const p of G.parts) if (p.id === id) n++; return n; }

// ---- part art ----
// PART_ART[id](c, s, P, t) draws the part in canonical orientation, origin at the top-left of its bounding box, cell size s px.
// A generic fallback keeps every part visible even without bespoke art.
function drawPartFallback(c, id, s, P) {
  const d = PARTS[id], col = CAT_COL[d.cat] || COL.steel;
  for (const k of SHAPES[d.shape]) celBox(c, k[0] * s + 1, k[1] * s + 1, s - 2, s - 2, Math.max(2, s * 0.14), col, { ink: s < 20 ? 1.5 : 2 });
  const b = SHAPES[d.shape][0];
  c.fillStyle = COL.ink; c.beginPath(); c.arc(b[0] * s + s / 2, b[1] * s + s / 2, s * 0.14, 0, TAU); c.fill();
}
// Draw a part with rotation into the cell rect whose top-left (after rotation) is at x,y.
function drawPart(c, id, x, y, s, rot, t) {
  const P = curPaint(), bw = partBox(id, 0), r = rot & 3;
  c.save(); c.translate(x, y);
  if (r === 1) { c.translate(bw[1] * s, 0); c.rotate(Math.PI / 2); }
  else if (r === 2) { c.translate(bw[0] * s, bw[1] * s); c.rotate(Math.PI); }
  else if (r === 3) { c.translate(0, bw[0] * s); c.rotate(-Math.PI / 2); }
  const art = (typeof PART_ART !== 'undefined') && PART_ART[id];
  if (drawPart.over) { const k = drawPart.over, bx = bw[0] * s / 2, by = bw[1] * s / 2; c.translate(bx, by); c.scale(k, k); c.translate(-bx, -by); } // bricky: parts overlap their neighbours a little
  if (art) art(c, s, P, t || 0); else drawPartFallback(c, id, s, P);
  c.restore();
}
// Cached icon for lists/cards (canonical orientation, fitted into size px).
const _partIcons = new Map();
function partIcon(id, size) {
  const key = id + '|' + size + '|' + (state.save.paint | 0) + '|' + view.px;
  let cv = _partIcons.get(key); if (cv) return cv;
  const b = partBox(id, 0), s = Math.floor(size / Math.max(b[0], b[1]));
  cv = makeCanvas(size * view.px, size * view.px); const x = cv.getContext('2d'); x.scale(view.px, view.px);
  drawPart(x, id, (size - b[0] * s) / 2, (size - b[1] * s) / 2, s, 0, 0);
  if (_partIcons.size > 400) _partIcons.clear();
  _partIcons.set(key, cv); return cv;
}
