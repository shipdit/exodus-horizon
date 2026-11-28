// 23-partart: hand-placed pixel sprites for every part, 8 art px per grid cell, canonical orientation.
// PART_PX[id](B, R, D, P): B = bevelled plate (x,y,w,h,base,hi,sh,opts), R = rect, D = single pixel, P = paint tokens.
// Mounts: the rig faces RIGHT. Thruster bells open LEFT, plow blades face RIGHT, fins sweep back to the LEFT.
const PART_PX = {
  core: function (B, R, D, P) { B(0, 0, 16, 8, P.main, P.hi, P.sh, { rivets: true }); R(3, 2, 10, 4, K.soot); R(4, 3, 8, 2, K.cy); D(5, 3, K.cyh); D(6, 3, K.cyh); D(11, 4, K.t2); R(1, 6, 14, 1, P.accent); },

  rust_engine: function (B, R, D) { B(0, 2, 16, 6, K.r2, K.r4, K.r0); for (const x of [2, 7, 12]) { R(x, 0, 3, 3, K.soot); R(x, 0, 3, 2, K.i5); D(x, 0, K.bone); } R(1, 5, 14, 1, K.r0); D(3, 4, K.b3); D(8, 4, K.b3); D(13, 4, K.b3); R(0, 6, 1, 1, K.i5); D(5, 6, K.r1); D(10, 3, K.r1); },
  twin_cam: function (B, R, D) { B(0, 0, 16, 16, K.i3, K.i5, K.i1, { rivets: true }); B(1, 2, 12, 5, K.r2, K.r4, K.r0); B(1, 9, 12, 5, K.r2, K.r4, K.r0); for (const x of [3, 6, 9]) { D(x, 4, K.b3); D(x, 11, K.b3); } R(13, 1, 2, 14, K.soot); D(13, 3, K.b3); D(13, 12, K.b3); D(14, 7, K.i4); D(14, 8, K.i4); },
  nitro_screamer: function (B, R, D) { B(0, 3, 24, 5, K.i3, K.i5, K.i1); for (const x of [2, 10, 18]) { R(x, 0, 4, 4, K.soot); R(x + 1, 0, 2, 3, K.u3); D(x + 1, 0, K.u4); D(x + 2, 3, K.b3); } R(1, 6, 22, 1, K.red); D(7, 4, K.b3); D(15, 4, K.b3); D(22, 4, K.i6); },
  turbine_howler: function (B, R, D) { B(0, 0, 8, 9, K.i3, K.i5, K.i1); R(2, 2, 4, 4, K.soot); R(3, 1, 2, 6, K.soot); R(1, 3, 6, 2, K.soot); D(3, 3, K.i5); D(4, 4, K.i5); D(4, 2, K.i5); D(3, 5, K.i5); D(2, 4, K.i5); D(5, 3, K.i5); D(3, 4, K.b3); B(0, 8, 16, 8, K.i4, K.i6, K.i2); R(6, 9, 1, 6, K.b2); R(11, 10, 4, 4, K.soot); R(12, 11, 2, 2, K.am); D(13, 11, K.b4); D(3, 12, K.r2); },
  isotope_heart: function (B, R, D) { B(0, 0, 16, 16, K.i2, K.i4, K.i0, { rivets: K.b3 }); R(4, 3, 8, 10, K.soot); R(3, 4, 10, 8, K.soot); R(5, 4, 6, 8, K.g1); R(4, 5, 8, 6, K.g1); R(6, 5, 4, 6, K.g3); R(5, 6, 6, 4, K.g3); R(7, 7, 2, 2, K.g4); D(7, 7, K.wh); R(1, 7, 2, 2, K.b2); R(13, 7, 2, 2, K.b2); },

  jerry_can: function (B, R, D) { B(1, 1, 6, 7, K.b2, K.b4, K.b0); R(2, 0, 3, 1, K.i5); D(6, 0, K.red); D(2, 3, K.b0); D(3, 4, K.b0); D(4, 5, K.b0); D(4, 3, K.b0); D(2, 5, K.b0); D(5, 6, K.r2); },
  drum_tank: function (B, R, D) { B(0, 1, 16, 7, K.b2, K.b4, K.b0); R(4, 2, 1, 5, K.b0); R(11, 2, 1, 5, K.b0); R(7, 0, 2, 2, K.i5); D(7, 0, K.bone); R(6, 4, 4, 1, K.soot); D(13, 5, K.r2); D(2, 6, K.r2); },
  saddle_tank: function (B, R, D) { B(0, 0, 8, 9, K.b2, K.b4, K.b0); B(0, 8, 16, 8, K.b2, K.b4, K.b0); R(1, 8, 6, 1, K.b2); R(3, 1, 1, 14, K.i2); R(11, 9, 1, 6, K.i2); D(5, 0, K.red); D(3, 4, K.b3); D(11, 12, K.b3); D(14, 13, K.r2); D(6, 6, K.r2); },
  armored_cell: function (B, R, D) { B(0, 0, 16, 16, K.i4, K.i6, K.i2, { rivets: true }); B(3, 3, 10, 10, K.b2, K.b4, K.b0); R(7, 1, 2, 14, K.i2); R(1, 7, 14, 2, K.i2); R(7, 7, 2, 2, K.b3); D(7, 7, K.b4); },
  bladder_tank: function (B, R, D) { B(0, 0, 24, 9, K.r3, K.r4, K.r1); B(8, 8, 8, 8, K.r3, K.r4, K.r1); R(9, 8, 6, 1, K.r3); R(3, 2, 4, 1, K.v6); R(14, 2, 5, 1, K.v6); R(7, 1, 1, 7, K.i2); R(16, 1, 1, 7, K.i2); R(11, 13, 2, 3, K.i5); D(11, 13, K.bone); D(20, 6, K.r1); },

  spark_coil: function (B, R, D) { B(1, 5, 6, 3, K.i3, K.i5, K.i1); R(3, 1, 2, 4, K.r4); R(2, 2, 4, 1, K.r2); R(2, 4, 4, 1, K.r2); D(4, 0, K.cyh); D(3, 0, K.cy); D(5, 1, K.cy); D(2, 0, K.cy); },
  volt_stack: function (B, R, D) { for (const x of [0, 5, 10]) { B(x, 1, x === 10 ? 6 : 6, 7, K.u2, K.u4, K.u1); D(x + 2, 0, K.b3); D(x + 3, 0, K.b3); D(x + 3, 3, K.cy); D(x + 2, 4, K.cy); D(x + 3, 5, K.cy); } },
  fusion_puck: function (B, R, D) { B(0, 0, 16, 16, K.i2, K.i4, K.i0, { rivets: true }); R(4, 2, 8, 12, K.u2); R(2, 4, 12, 8, K.u2); R(5, 4, 6, 8, K.soot); R(4, 5, 8, 6, K.soot); R(6, 5, 4, 6, K.cy); R(5, 6, 6, 4, K.cy); R(7, 7, 2, 2, K.wh); R(7, 0, 2, 2, K.i5); R(7, 14, 2, 2, K.i5); R(0, 7, 2, 2, K.i5); R(14, 7, 2, 2, K.i5); },

  radiator_fin: function (B, R, D) { B(0, 0, 8, 8, K.i2, K.i4, K.i0); for (const x of [2, 4, 6]) { R(x - 1, 1, 1, 6, K.u4); } R(1, 1, 6, 1, K.u3); D(6, 6, K.u2); },
  coolant_loop: function (B, R, D) { B(0, 1, 24, 6, K.i2, K.i3, K.i0); R(2, 2, 20, 1, K.t3); R(2, 5, 20, 1, K.t3); R(2, 2, 1, 4, K.t3); R(21, 2, 1, 4, K.t3); R(8, 2, 2, 1, K.b3); R(14, 5, 2, 1, K.b3); D(5, 2, K.cyh); D(18, 5, K.cyh); },
  cryo_core: function (B, R, D) { B(0, 0, 16, 16, K.u2, K.u4, K.u1, { rivets: K.cyh }); R(5, 4, 6, 8, K.u3); R(4, 5, 8, 6, K.u3); R(7, 3, 2, 10, K.cyh); R(3, 7, 10, 2, K.cyh); R(7, 7, 2, 2, K.wh); D(5, 5, K.wh); D(10, 5, K.wh); D(5, 10, K.wh); D(10, 10, K.wh); },

  cap_bank: function (B, R, D) { B(0, 1, 4, 7, K.t1, K.t3, K.t0); B(4, 1, 4, 7, K.t1, K.t3, K.t0); D(1, 0, K.b3); D(2, 0, K.b3); D(5, 0, K.b3); D(6, 0, K.b3); R(1, 4, 2, 1, K.cy); R(5, 4, 2, 1, K.cy); },
  supercap_rail: function (B, R, D) { B(0, 2, 24, 6, K.i2, K.i4, K.i0); for (let i = 0; i < 5; i++) { R(2 + i * 4, 1, 3, 6, K.soot); R(2 + i * 4, 1, 3, 5, K.t2); D(2 + i * 4, 1, K.t3); D(3 + i * 4, 3, K.cy); } D(0, 4, K.b3); D(23, 4, K.b3); },

  nanite_hive: function (B, R, D) { B(0, 0, 8, 8, K.g1, K.g3, K.g0); for (const q of [[2, 2], [5, 2], [3, 4], [6, 4], [2, 6], [5, 6]]) D(q[0], q[1], K.g4); D(4, 3, K.ok); },
  weld_bay: function (B, R, D) { B(0, 0, 16, 16, K.i3, K.i5, K.i1, { rivets: true }); R(2, 2, 12, 9, K.soot); R(6, 5, 4, 3, K.b3); R(6, 5, 4, 1, K.b4); D(7, 6, K.cy); D(5, 6, K.i5); D(10, 6, K.i5); D(4, 4, K.i5); D(11, 4, K.i5); D(8, 9, K.cyh); for (let i = 0; i < 6; i++) R(2 + i * 2, 12, 1, 2, i % 2 ? K.soot : K.am); },

  pea_shooter: function (B, R, D) { B(1, 3, 5, 5, K.i3, K.i5, K.i1); R(4, 4, 4, 1, K.i6); R(4, 5, 4, 1, K.i2); D(7, 4, K.soot); D(2, 5, K.b3); D(3, 2, K.i4); },
  twin_autocannon: function (B, R, D) { B(0, 2, 9, 6, K.i3, K.i5, K.i1); R(1, 0, 5, 3, K.soot); R(1, 0, 5, 2, K.b1); D(2, 0, K.b3); R(8, 2, 8, 1, K.i6); R(8, 3, 8, 1, K.i2); R(8, 5, 8, 1, K.i6); R(8, 6, 8, 1, K.i2); D(15, 2, K.soot); D(15, 5, K.soot); D(3, 5, K.b3); },
  flak_burster: function (B, R, D) { B(1, 8, 14, 8, K.i3, K.i5, K.i1, { rivets: true }); B(3, 3, 9, 7, K.g2, K.g3, K.g1); for (const q of [[9, 0], [12, 1], [6, 0]]) { R(q[0], q[1], 2, 4, K.soot); R(q[0], q[1] + 1, 2, 3, K.i6); } D(5, 6, K.b3); D(8, 12, K.am); D(4, 12, K.am); },
  railgun: function (B, R, D) { B(0, 1, 10, 7, K.u2, K.u4, K.u1); R(9, 2, 15, 1, K.i6); R(9, 6, 15, 1, K.i6); R(9, 3, 15, 3, K.soot); for (const x of [11, 15, 19]) { R(x, 3, 2, 3, K.cy); D(x, 3, K.cyh); } D(2, 3, K.b3); D(2, 5, K.b3); D(23, 4, K.cyh); },
  tesla_coil: function (B, R, D) { B(1, 5, 6, 3, K.i3, K.i5, K.i1); R(3, 2, 2, 3, K.r3); R(2, 3, 4, 1, K.r2); R(3, 0, 2, 2, K.cyh); D(2, 0, K.cy); D(5, 1, K.cy); D(1, 1, K.cy); D(6, 0, K.cy); },
  lance_laser: function (B, R, D) { B(0, 1, 12, 7, K.i2, K.i4, K.i0); R(11, 3, 13, 3, K.soot); R(11, 3, 13, 1, K.i5); R(11, 4, 13, 1, K.mg); D(23, 4, K.wh); R(2, 0, 1, 2, K.i5); R(5, 0, 1, 2, K.i5); R(8, 0, 1, 2, K.i5); D(3, 4, K.mg); D(15, 3, K.b3); D(19, 3, K.b3); },
  mortar_pod: function (B, R, D, P, c, ox, oy) { B(0, 9, 16, 7, K.i3, K.i5, K.i1, { rivets: true }); pline(c, ox + 5, oy + 10, ox + 11, oy + 2, K.soot, 5); pline(c, ox + 5, oy + 10, ox + 11, oy + 2, K.i4, 3); pline(c, ox + 4, oy + 9, ox + 10, oy + 1, K.i6, 1); R(10, 0, 3, 3, K.soot); D(8, 6, K.b2); D(7, 7, K.b2); },
  plasma_thrower: function (B, R, D) { B(0, 0, 8, 9, K.v2, K.v3, K.v1); R(2, 2, 4, 4, K.soot); R(3, 3, 2, 2, K.mg); D(3, 3, K.wh); B(0, 8, 12, 8, K.i3, K.i5, K.i1); R(11, 10, 5, 4, K.soot); R(11, 10, 5, 1, K.i5); R(11, 13, 5, 1, K.i2); D(15, 11, K.mg); D(15, 12, K.cy); D(4, 12, K.b3); },

  siphon_harpoon: function (B, R, D) { B(0, 4, 8, 4, K.i3, K.i5, K.i1); R(2, 1, 4, 4, K.soot); R(2, 1, 4, 3, K.v3); D(3, 2, K.v6); D(4, 3, K.b3); R(6, 4, 8, 1, K.i6); D(14, 3, K.i6); D(15, 4, K.bone); D(14, 5, K.i6); D(13, 3, K.i5); D(13, 5, K.i5); },
  ram_plow: function (B, R, D) { B(0, 0, 4, 16, K.i4, K.i6, K.i2); for (let i = 0; i < 7; i++) R(1, 1 + i * 2, 2, 1, i % 2 ? K.soot : K.am); R(4, 1, 2, 14, K.soot); R(4, 1, 1, 14, K.b2); for (const y of [1, 7, 13]) { R(5, y, 3, 2, K.soot); R(5, y, 2, 1, K.i6); } D(5, 4, K.r2); D(5, 10, K.r2); },
  booster_thruster: function (B, R, D) { B(3, 1, 5, 6, K.i3, K.i5, K.i1); R(4, 1, 1, 6, K.b3); R(0, 2, 3, 4, K.soot); R(1, 2, 2, 4, K.r2); R(0, 3, 1, 2, K.am); D(1, 3, K.b4); },
  afterburner_pod: function (B, R, D) { B(3, 0, 5, 16, K.i3, K.i5, K.i1, { rivets: true }); R(5, 2, 1, 12, K.b3); for (const y of [1, 10]) { R(0, y, 3, 5, K.soot); R(1, y, 2, 5, K.r2); R(0, y + 1, 1, 3, K.am); D(1, y + 2, K.b4); } },
  aero_fin: function (B, R, D, P) { for (let y = 1; y < 8; y++) { const x0 = Math.max(0, 1 + Math.floor((y - 1) * 0.5)), x1 = 6 + Math.floor((y - 1) * 1.5); R(x0 - 1 < 0 ? 0 : x0 - 1, y, x1 - x0 + 2, 1, K.soot); R(x0, y, x1 - x0, 1, y === 1 ? K.bone : K.i6); } R(1, 0, 6, 1, K.soot); R(3, 4, 6, 1, K.r2); R(3, 7, 12, 1, K.i2); D(5, 3, K.i4); },
  glider_wing: function (B, R, D, P) { for (let y = 1; y < 8; y++) { const x1 = Math.min(24, 9 + Math.floor((y - 1) * 2.6)), x0 = Math.floor((y - 1) * 0.4); R(x0, y, x1 - x0, 1, y === 1 ? K.bone : K.i6); D(x1 - 1, y, K.soot); } R(0, 0, 9, 1, K.soot); for (const x of [4, 9, 14, 19]) R(x, 3 + Math.floor(x / 6), 1, 5 - Math.floor(x / 6), K.i4); R(2, 5, 18, 1, K.r2); R(0, 7, 24, 1, K.i2); },
  armor_plate: function (B, R, D) { B(0, 0, 8, 8, K.i4, K.i6, K.i2, { rivets: true }); R(3, 3, 2, 2, K.i5); D(3, 3, K.bone); D(5, 5, K.r2); D(2, 5, K.r1); },
  shield_projector: function (B, R, D) { B(0, 9, 16, 7, K.i3, K.i5, K.i1, { rivets: true }); R(7, 4, 2, 6, K.u4); R(5, 8, 6, 2, K.u2); for (const q of [[2, 7], [3, 5], [4, 3], [6, 2], [9, 2], [11, 3], [12, 5], [13, 7]]) D(q[0], q[1], K.cy); D(7, 1, K.cyh); D(8, 1, K.cyh); D(7, 4, K.wh); D(4, 12, K.cy); D(11, 12, K.cy); },
  // ---- cockpits: drawn at the full 12 px block (they are their own plating), one distinct shape each ----
  cp_cab: function (B, R, D, P) { R(0, 1, 24, 11, K.soot); R(1, 2, 22, 9, P.main); R(1, 2, 22, 1, P.hi); R(8, 3, 15, 6, K.soot); R(9, 4, 13, 4, K.t2); R(10, 4, 11, 2, K.cy); D(11, 4, K.cyh); D(12, 4, K.cyh); D(13, 5, K.cyh); R(16, 4, 1, 4, K.soot); R(2, 4, 5, 6, P.sh); D(5, 7, K.b3); R(3, 0, 4, 2, K.soot); R(4, 0, 2, 1, K.am); R(1, 10, 22, 1, P.sh); R(9, 10, 12, 1, P.accent); },
  cp_bubble: function (B, R, D, P) { R(3, 0, 6, 1, K.soot); R(2, 1, 8, 1, K.soot); R(1, 2, 10, 7, K.soot); R(3, 1, 6, 1, K.cy); R(2, 2, 8, 6, K.cy); R(2, 7, 8, 1, K.t2); R(3, 3, 1, 3, K.cyh); D(4, 2, K.wh); D(5, 2, K.cyh); R(6, 5, 3, 3, K.t1); D(7, 5, K.b3); R(0, 9, 12, 3, K.soot); R(1, 10, 10, 1, P.main); D(2, 10, K.b2); D(9, 10, K.b2); },
  cp_bunker: function (B, R, D, P) { R(0, 0, 24, 24, K.soot); B(1, 1, 22, 22, K.i3, K.i5, K.i1, { rivets: true }); R(8, 2, 8, 3, K.i4); R(8, 5, 8, 1, K.soot); D(11, 3, K.b3); R(3, 9, 18, 5, K.soot); R(4, 10, 16, 3, K.t1); R(5, 11, 14, 1, K.cy); D(6, 11, K.cyh); D(7, 11, K.cyh); R(12, 9, 1, 5, K.soot); R(2, 16, 20, 1, K.i1); for (let i = 0; i < 6; i++) R(3 + i * 3, 19, 2, 2, K.b3); D(19, 6, K.r2); D(19, 7, K.r1); D(4, 17, K.r2); D(4, 18, K.r1); },
  cp_gunner: function (B, R, D, P) { R(1, 1, 9, 9, K.soot); R(2, 2, 7, 7, K.i4); R(2, 2, 7, 1, K.i6); R(8, 3, 4, 3, K.soot); R(8, 6, 4, 3, K.soot); R(8, 4, 4, 1, K.i6); R(8, 7, 4, 1, K.i6); R(3, 4, 3, 3, K.soot); D(4, 5, K.red); D(4, 4, K.rdh); R(4, 10, 4, 2, K.i2); R(0, 12, 12, 12, K.soot); R(1, 13, 10, 10, P.main); R(1, 13, 10, 1, P.hi); R(3, 15, 8, 5, K.soot); R(4, 16, 6, 3, K.t2); R(5, 16, 4, 1, K.cy); D(5, 16, K.cyh); for (let i = 0; i < 4; i++) R(2 + i * 2, 21, 1, 1, K.b3); },
  cp_bridge: function (B, R, D, P) { R(0, 0, 12, 24, K.soot); R(1, 1, 10, 22, P.main); R(1, 1, 10, 1, P.hi); R(2, 3, 9, 4, K.soot); R(3, 4, 7, 2, K.cy); D(4, 4, K.cyh); D(5, 4, K.cyh); R(2, 9, 9, 4, K.soot); R(3, 10, 7, 2, K.t2); R(4, 10, 4, 1, K.cy); R(5, 0, 2, 1, K.b3); R(12, 12, 12, 12, K.soot); R(11, 13, 12, 10, P.main); R(12, 13, 11, 1, P.hi); R(14, 15, 9, 4, K.soot); R(15, 16, 7, 2, K.cy); D(16, 16, K.cyh); R(1, 18, 22, 1, P.sh); D(3, 20, K.ok); D(5, 20, K.red); D(7, 20, K.am); R(14, 21, 7, 1, P.accent); },
  cp_dart: function (B, R, D, P) { R(0, 5, 36, 7, K.soot); R(1, 6, 34, 5, P.main); R(1, 6, 34, 1, P.hi); R(8, 0, 18, 1, K.soot); R(6, 1, 22, 5, K.soot); R(7, 2, 20, 4, K.t2); R(9, 1, 16, 1, K.cy); R(8, 2, 18, 2, K.cy); D(10, 2, K.cyh); D(11, 2, K.cyh); D(12, 2, K.wh); R(16, 1, 1, 5, K.soot); R(22, 1, 1, 5, K.soot); R(33, 7, 3, 2, K.i5); R(2, 9, 30, 1, P.accent); R(1, 10, 34, 1, P.sh); D(1, 8, K.am); },
  magnet_coil: function (B, R, D) { R(0, 0, 8, 8, K.soot); R(1, 1, 6, 2, K.red); R(1, 1, 2, 5, K.red); R(5, 1, 2, 5, K.red); R(3, 3, 2, 5, K.soot); R(1, 6, 2, 1, K.bone); R(5, 6, 2, 1, K.bone); D(1, 1, K.rdh); D(3, 1, K.b3); D(4, 2, K.b3); },
};
// Canonical sprite for a part (cached per paint): 8 px cells for blocks (they sit in a cowl), the full 12 px for cockpits.
function partCS(id) { return PARTS[id].cat === 'core' ? 12 : 8; }
function partPad(id) { return PARTS[id].cat === 'core' ? 0 : 2; } // inset of the artwork inside each 12 px block
function partSpr(id) {
  const d = PARTS[id], b = partBox(id, 0), P = curPaint();
  const cs = partCS(id);
  return spr('part|' + id + '|' + (state.save.paint | 0), b[0] * cs, b[1] * cs, function (c) {
    const fn = PART_PX[id];
    const Bx = function (x, y, w, h, base, hi, sh, o) { pbox(c, x, y, w, h, base, hi, sh, o); }, Rx = function (x, y, w, h, col) { pr(c, x, y, w, h, col); }, Dx = function (x, y, col) { pd(c, x, y, col); };
    if (fn) fn(Bx, Rx, Dx, P, c, 0, 0); else for (const k of SHAPES[d.shape]) pbox(c, k[0] * 8, k[1] * 8, 8, 8, CAT_COL[d.cat] || K.i4, K.bone, K.i1);
  });
}
