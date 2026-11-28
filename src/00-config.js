// 00-config: every tunable number, grouped by system.
const BUILD = { version: '__VERSION__', commit: '__COMMIT__', built: '__BUILT__' };
const URLP = new URLSearchParams(location.search);
const DEV = URLP.get('dev') === '1';
const URL_SEED = URLP.has('seed') ? (parseInt(URLP.get('seed'), 10) || 0) : null;

const CFG = {
  W: 960, H: 540,            // logical canvas
  DT: 1 / 120,               // fixed sim step
  MAX_STEPS: 5,              // per frame, then drop backlog
  PPM: 24,                   // px per metre at zoom 1
  DPR_CAP: 2,
  SAVE_KEY: 'exodusHorizon.v1',
  SCHEMA: 1,

  POOL: { particles: 600, casings: 120, projectiles: 400 },

  PHYS: {
    g: 11,                   // m/s^2
    diveAccel: 21,           // extra downward accel while diving
    diveFwd: 2.5,            // slight forward pull in a dive
    rolling: 0.55,           // rolling resistance m/s^2
    dragGround: 0.0016,      // * v^2
    overDrag: 0.45,          // 1/s bleed of ground speed above the drivetrain's top speed
    dragAir: 0.0009,         // * v^2
    brake: 20,
    detachBias: 0.82,        // crest launch when v^2*k > g*cos * bias
    popTrim: 1.6,            // m/s of extra pop when trimmed back on a crest
    stickTrim: 1.5,          // detach threshold multiplier when trimmed forward
    jetFwd: 0.45, jetNorm: 0.15, jetUp: 0.5, // jump-jet impulse split: along the slope, along the normal, straight up
    leapMax: 0.8, leapBoost: 1.4,  // Strider Hydraulic Leap: seconds to full charge, extra impulse at full charge
    pitchRate: 2.6,          // rad/s air pitch
    pitchReturn: 2.2,        // weathervane toward velocity
    minAirLanding: 0.35,     // s of airtime before a landing is graded
    perfectDeg: 10, goodDeg: 20, okDeg: 35,
    perfectBoost: 1.08, perfectCap: 25,
    roughKeep: 0.6, roughBounce: 0.32, roughDmgBase: 12, roughDmgMul: 2,
    slamMinVy: 9,            // downward m/s for a dive impact to count as a Meteor Slam
    slamRadius: 6,
    stallSpeed: 0.5, stallTime: 2.5,
    noFuelDrag: 1.4,
    reverseMax: 4,
  },

  MIX: [ // burn at full throttle (units/s), heat per s, speed mult, torque mult, ram mult
    { name: 'ECO', burn: 0.6, heat: -6, speed: 0.8, torque: 0.9, ram: 1 },
    { name: 'STD', burn: 1.0, heat: 4, speed: 1.0, torque: 1.0, ram: 1 },
    { name: 'NITRO', burn: 1.8, heat: 18, speed: 1.45, torque: 1.45, ram: 1.45 },
  ],
  HEAT: { coast: -12, passive: -1.5, max: 100, lockout: 2.5, purgeTo: 45, klaxonAt: 90, glassFlats: 3 },
  CAP: { max: 100, regen: 8, jetCost: 20, thrustDrain: 30, perfect: 25 },
  CRUISE_TAP_MS: 180,

  // Base (pre-part, pre-upgrade) vehicle numbers. Chassis multiply these.
  BASE: {
    torque: 6.2,             // m/s^2 at standstill
    topSpeed: 8.0,          // m/s flat, Standard
    fuel: 30,                // + parts (starting kit: 2 Jerry Cans = 60 total)
    jetImpulse: 6.6,         // m/s
    thrust: 2.2,             // m/s^2 forward in air
    thrustLift: 7.5,         // m/s^2 up
    lift: 0.014,             // lift coefficient * v^2 * sin(2 aoa)
    driveHp: 100, coreHp: 120,
    launchSpeed: 12.5,
    wheelbase: 3.2, rideH: 1.05,
  },

  LAUNCH: {
    period: 1.2, band: 0.12, stdBand: 0.42, pullTime: 0.38, fullMax: 4, quickMax: 1.5,
    perfect: { speed: 1.35, cap: 2.0, overdrive: 5, telemetry: 15 },
    standard: { speed: 1.0, cap: 1.0 },
    sputter: { speed: 0.75, cap: 0.5 },
    deckLen: 26, rampLen: 16, rampH: 3.2,
  },

  BLOWOFF: { max: 100, perMeters: 10, minSpeed: 15, perHeat: 5, perPerfect: 10, thrust: 1.3, time: 3.5, vent: 45, radius: 9 },

  CAM: {
    lookAhead: 0.55, lookMax: 11, zoomSlow: 1.0, zoomFast: 0.62, speedForFast: 34,
    zoomMin: 0.4, altZoom: 0.016, followX: 6, followY: 4, zoomRate: 1.6,
    anchorX: 0.33, anchorY: 0.66,
  },

  JUICE: {
    shakeMaxPx: 16, shakeMaxRot: 3 * Math.PI / 180, traumaDecay: 1.5,
    hitstopWindow: 60, hitstopBudget: 22,
    slamStop: 5,             // 45 ms in ticks
    breachStop: 11,          // 90 ms
    breachSlow: 0.35, breachSlowTime: 0.35,
  },

  AUDIO: { maxVoices: 24, minRepeat: 0.03 },

  TELE: { perMeter: 0.02, perAirSec: 0.6, perfectBase: 5, chainStep: 0.25, chainCap: 3 },
};

// Art-direction palette tokens.
const COL = { // gritty steampunk tokens: soot, iron, rust, brass, dust
  ink: '#14110F',
  sand: '#C49B5C', sandHi: '#EBD39A', duneShadow: '#8A6A42', duneDeep: '#6B5236',
  sky0: '#F0B470', sky1: '#C06A5A', sky2: '#453352',
  cyan: '#39E6F0', amber: '#FFB13B', magenta: '#FF4FA3',
  white: '#FFF6E4', red: '#D8402C', green: '#B4C060',
  steel: '#7A726A', steelHi: '#BDB3A4', steelSh: '#4A4440',
  hull: '#2E5A56', hullHi: '#6FB0A0', hullSh: '#1F3B3A',
  rust: '#9C4E28', rustDk: '#5A2E1E', brass: '#D9B24A', brassDk: '#8F6E28',
  panel: '#2E2622', panelHi: '#5E5852', panelLine: '#4A4440',
};

const FONT_UI = '"Trebuchet MS","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif';
const FONT_MONO = 'ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono","DejaVu Sans Mono",monospace';

// ---- combat, enemies, world pacing (Phase 3+) ----
CFG.ENEMY = {
  raider: { name: 'Sand-Skiff Raider', hp: 18, r: 1.2, cost: 2, chase: 5, dmg: 8, scrap: 5 },
  tanker: { name: 'Tanker-Crawler', hp: 80, r: 2.1, cost: 3, speed: 4.5, crude: 18, scrap: 6 },
  drone: { name: 'Supply Drone', hp: 12, r: 0.9, cost: 2, scrap: 2, volt: 1, air: true },
  zeppelin: { name: 'Thermal Zeppelin', hp: 60, r: 2.7, cost: 4, scrap: 5, volt: 3, air: true },
  mine: { name: 'Proximity Mine', hp: 6, r: 0.55, cost: 1, dmg: 14, trigger: 1.7, scrap: 2 },
  mortar: { name: 'Trench Mortar', hp: 30, r: 1.1, cost: 3, dmg: 12, range: 36, cd: 3.4, tele: 0.75, flight: 1.1, aoe: 2.8, scrap: 7 },
  barricade: { name: 'Scrap Barricade', hp: 34, r: 1.2, cost: 1, dmg: 6, scrap: 5 },
  latcher: { name: 'Latcher Truck', hp: 34, r: 1.3, cost: 4, chase: 6, chew: 6, scrap: 7, volt: 1 },
  spire: { name: 'Storm Spire', hp: 90, r: 1.3, cost: 5, dmg: 16, cd: 5, tele: 0.9, band: 3.2, scrap: 6, volt: 2, slag: 1 },
};
CFG.SPAWN = { startX: 170, chunk: 100, budget: [3.2, 5, 6.5, 8, 9], growth: 0.12, actHp: [1, 1.6, 2.4, 3.4, 4.5], actDmg: [1, 1.4, 1.9, 2.5, 3.2], maxAlive: [12, 14, 16, 20, 20], ahead: 110 };
CFG.OUTPOST = { every: 700, width: 16, dockSpeed: 2, dockTime: 1.5, refuel: [8, 18, 22, 26, 30], fade: 0.72, crude: 4, preBoss: 150 }; // flat fuel units per act
CFG.SIPHON = { range: 16, rate: 6, fuelShare: 0.15, capPerSec: 14 };
CFG.PICKUP = { radius: 5, life: 16, max: 80, debris: 2, barrel: 3, voltFrom: 1500 };
CFG.COMBAT = { comboTime: 2.5, ramSelf: 0.3, contactR: 1.5, eliteHp: 1.8 };

CFG.COCKPIT = { lane: 0.5 };   // share of a direct hit that reaches the cockpit block
CFG.FEAT_TELE = 5;       // Telemetry paid for each feat
CFG.TANK_STACK = 0.78;   // each extra copy of the same tank holds 22% less than the one before (plumbing loss)
// ---- world hazards, bosses, Act V (Phase 5) ----
CFG.HAZ = {
  gapFrom: 5150, gapEvery: [260, 420], gapW: [9, 17], winchDrive: 0.2, winchSpeed: 0.6,
  thermalLift: 10, geyserLift: 24, geyserOn: 2.0, geyserOff: 2.6, geyserPop: 9,
  stormLen: 160, stormEvery: 520,
};
CFG.BOSS = {
  armor: 0.4, arena: 95, introDist: 105, introTime: 1.5, wallShove: 6,
  hp: { bulwark: 4400, colossus: 16000, dreadnought: 22000, citadel: 34000 },
  ramMult: 9, slamMult: 7, ventMult: 3, shieldPool: 2600, shieldRegenDelay: 7,
  cd: 2.6, shockDmg: 16, shockV: 17, shellDmg: 13, shellAoe: 2.2, chargeDmg: 24, chargeLen: 12, heatDmg: 14, heatAdd: 38, ventOpen: 4.5,
  pulseDmg: 10, scram: 3, plowHp: 0.18, cannonHp: 0.12, shotWeak: 1.3, shieldBlock: 0.75, strip: 1400, stripGlide: 0.3, exposed: 1.5, reward: { scrap: 260, volt: 5, slag: 8 },
};
CFG.ACT5 = { hp: 1.18, dmg: 1.10, density: 0.08, densityCap: 2, reward: 1.15, tierLen: 2500 };
