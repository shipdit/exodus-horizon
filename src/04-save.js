// 04-save: localStorage persistence with schema migrations. Every access is try/catch wrapped.
function defaultSave() {
  return {
    schemaVersion: CFG.SCHEMA,
    settings: {
      master: 0.7, sfx: 0.8, music: 0.4, engine: 0.6, musicOn: true, mute: false,
      hud: 'classic', hudScale: 1, shake: 1,
      reduceMotion: false, reduceFlashes: false, colorblind: 0, lowGfx: false,
      seenHow: false, regulator: false,
    },
    res: { scrap: 0, crude: 0, telemetry: 0, volt: 0, slag: 0 },
    seen: { scrap: true, crude: true, telemetry: true, volt: false, slag: false },
    upgrades: {},
    chassis: 'buggy', chassisUnlocked: { buggy: true },
    grids: {},
    blueprints: {},
    stock: { rust_engine: 1, jerry_can: 2, spark_coil: 1, radiator_fin: 1, pea_shooter: 1, siphon_harpoon: 1, booster_thruster: 1, armor_plate: 2 }, // starting kit: fixed copies until the blueprint is bought
    paint: 0, finish: 0, paintsOwned: { 0: true }, finishesOwned: { 0: true },
    boss: {},
    beacons: [0], dropPoint: 0,
    records: { best: 0, runs: [], glide: 0, chain: 0 },
    contracts: { active: [], done: {}, cursor: 0 },
    feats: {}, milestones: {}, eggs: {},
    market: { stock: [], lock: -1, rerolls: 0, forRun: -1 },
    boosts: {},
    runCount: 0,
    totals: { dist: 0, kills: 0, perfects: 0, siphoned: 0, slams: 0, airtime: 0, bossDmg: 0 },
    eggs: {},
  };
}
const MIGRATIONS = {
  // n: function(save) { ...mutate to n+1... }
};
function mergeDefaults(obj, def) {
  for (const k in def) {
    const dv = def[k];
    if (obj[k] === undefined || obj[k] === null) obj[k] = dv;
    else if (dv && typeof dv === 'object' && !Array.isArray(dv) && typeof obj[k] === 'object' && !Array.isArray(obj[k])) mergeDefaults(obj[k], dv);
  }
  return obj;
}
function migrateSave(s) {
  if (!s || typeof s !== 'object') return defaultSave();
  let v = s.schemaVersion | 0;
  while (v < CFG.SCHEMA && MIGRATIONS[v]) { MIGRATIONS[v](s); v++; }
  s.schemaVersion = CFG.SCHEMA;
  return mergeDefaults(s, defaultSave());
}
let storageOk = true;
function loadSave() {
  let s = null;
  try { const raw = window.localStorage.getItem(CFG.SAVE_KEY); if (raw) s = JSON.parse(raw); }
  catch (e) { storageOk = false; s = null; }
  state.save = migrateSave(s);
  return state.save;
}
function writeSave() {
  if (state.headless) return;
  try { window.localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(state.save)); storageOk = true; }
  catch (e) { storageOk = false; }
}
function resetSave() {
  const keep = state.save ? state.save.settings : null;
  state.save = defaultSave();
  if (keep) state.save.settings = keep;
  writeSave();
}
function exportSave() {
  try { return 'EH1:' + btoa(unescape(encodeURIComponent(JSON.stringify(state.save)))); } catch (e) { return ''; }
}
function importSave(text) {
  try {
    text = String(text).trim(); if (text.indexOf('EH1:') !== 0) return false;
    const s = JSON.parse(decodeURIComponent(escape(atob(text.slice(4)))));
    if (!s || typeof s !== 'object' || !s.res) return false;
    state.save = migrateSave(s); writeSave(); return true;
  } catch (e) { return false; }
}
