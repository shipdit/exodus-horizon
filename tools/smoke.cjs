#!/usr/bin/env node
// EXODUS: HORIZON smoke test. Headless Chromium at deviceScaleFactor 1.
// Loads dist/index.html?dev=1&seed=7, fails on any console/page error, drives every gate so far,
// and writes qa/title.png, qa/hangar.png, qa/market.png, qa/run.png.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'dist', 'index.html') + '?dev=1&seed=7';
const QA = path.join(ROOT, 'qa');
const only = process.argv.slice(2).filter(a => !a.startsWith('-'));

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail == null ? '' : String(detail) });
  console.log((ok ? '  ok   ' : '  FAIL ') + name + (detail != null ? '  — ' + detail : ''));
}

const gates = [];
function gate(name, fn) { gates.push({ name, fn }); }
// logical (960x540) -> page coordinates for real mouse input
let _sc = null;
async function scale(page) { _sc = await page.evaluate(() => { const c = document.getElementById('game').getBoundingClientRect(); return { x: c.left, y: c.top, s: c.width / 960 }; }); }
function P(x, y) { return [_sc.x + x * _sc.s, _sc.y + y * _sc.s]; }

// ---------- Phase 0 ----------
gate('p0 boot', async (page) => {
  const mode = await page.evaluate(() => window.__EH.state.mode);
  check('boots to title', mode === 'title', mode);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(QA, 'title.png') });
  const stamp = await page.evaluate(() => window.__EH.build);
  check('build stamp present', stamp && stamp.version && stamp.commit && stamp.built, JSON.stringify(stamp));
});

// ---------- Phase 1: the toy ----------
gate('p1 scripted 60 s run', async (page) => {
  const r = await page.evaluate(() => { const r = window.__EH.sim.runHeadless('bot', 60, { launch: 'perfect' }); return { dist: r.dist, perfects: r.perfects, nan: r.nan, hs: r.hitstopMax, err: r.error }; });
  check('headless run has no error', !r.err, r.err);
  check('60 s run passes 300 m', r.dist > 300, Math.round(r.dist) + ' m');
  check('lands at least one PERFECT', r.perfects >= 1, r.perfects);
  check('no NaN in run', r.nan === 0, r.nan);
  check('hit-stop inside budget', r.hs <= 22, r.hs);
});
gate('p1 launch, perf, end states, restart', async (page) => {
  await page.evaluate(() => window.__EH.goto('launch'));
  await page.waitForTimeout(150);
  const t0 = Date.now();
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.__EH.state.mode === 'run', null, { timeout: 4000 }).catch(() => {});
  const dtMs = Date.now() - t0;
  await page.keyboard.up('Space');
  check('quick-primed launch reaches run in <= 1.5 s', (await page.evaluate(() => window.__EH.state.mode)) === 'run' && dtMs <= 1600, dtMs + ' ms');
  await page.evaluate(() => { window.__EH.auto('bot'); });
  await page.waitForTimeout(4000);
  const perf = await page.evaluate(() => ({ ms: window.__EH.state.debug.frameMsAvg, x: window.__EH.state.run.mech.x }));
  check('update+render averages under 6 ms', perf.ms < 6, perf.ms.toFixed(2) + ' ms');
  check('real-time run is moving', perf.x > 20, perf.x.toFixed(0) + ' m');
  await page.screenshot({ path: path.join(QA, 'run.png') });
  // WRECKED
  const wreck = await page.evaluate(() => { window.__EH.dev.wreck(); return window.__EH.state.run.over; });
  check('Command Core at 0 HP => WRECKED', wreck === 'WRECKED', wreck);
  await page.waitForFunction(() => window.__EH.state.mode === 'summary', null, { timeout: 4000 }).catch(() => {});
  check('WRECKED goes to the run summary', (await page.evaluate(() => window.__EH.state.mode)) === 'summary');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(QA, 'summary.png') });
  await page.keyboard.press('Space');   // first press skips the reward tally
  await page.waitForTimeout(120);
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  check('Space on summary relaunches', (await page.evaluate(() => window.__EH.state.mode)) === 'launch');
  // STALLED
  const stall = await page.evaluate(() => { const E = window.__EH; E.auto(null); E.launch('standard'); E.input({ throttle: false }); E.dev.setFuel(0); E.step(120 * 40); const o = E.state.run.over; E.input(null); return o; });
  check('fuel 0 + stopped => STALLED', stall === 'STALLED', stall);
  await page.evaluate(() => window.__EH.goto('title'));
});

// ---------- Phase 2: hangar and grid ----------
gate('p2 grid synergies', async (page) => {
  await page.evaluate(() => window.__EH.goto('hangar'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(QA, 'hangar.png') });
  const r = await page.evaluate(() => {
    const H = window.__EH.hangar, out = {};
    H.chassis('buggy'); H.clear();                  // Dune Buggy sockets: deck (1..5, 1..2), top ▲ (2..3, 0), rear ◀ (0, 1..2), front ▶ (9, 1..2)
    out.base = H.stats();
    out.p1 = H.place('rust_engine', 2, 1, 0);       // (2,1),(3,1)
    out.p2 = H.place('jerry_can', 2, 2, 0);         // touches the engine -> Nitro synergy
    out.p3 = H.place('spark_coil', 4, 1, 0);
    out.p4 = H.place('radiator_fin', 5, 1, 0);      // cooler next to a reactor -> +25% venting
    out.p5 = H.place('booster_thruster', 0, 1, 0);  // a rear mount
    out.p6 = H.place('cap_bank', 1, 1, 0);          // capacitor next to a thruster -> +20% thrust
    out.p7 = H.place('aero_fin', 2, 0, 0);          // top mounts
    out.p8 = H.place('ram_plow', 9, 1, 0);          // front mounts
    out.bad1 = H.place('ram_plow', 4, 2, 0);        // plows need a front mount
    out.bad2 = H.place('booster_thruster', 3, 2, 0);// thrusters need a rear mount
    out.bad3 = H.place('drum_tank', 2, 1, 0);       // overlap
    out.bad4 = H.place('aero_fin', 4, 2, 0);        // fins need a top mount
    out.bad5 = H.place('jerry_can', 0, 0, 0);       // no socket there
    out.cp1 = H.place('cp_bubble', 3, 1, 0);        // a cockpit only fits the cockpit bay
    out.cp2 = H.place('cp_bunker', 6, 1, 0);        // ... where it replaces the one fitted
    out.cpId = H.layout().parts[0].id; out.cp3 = H.place('cp_cab', 7, 1, 0);
    out.any = H.place('pea_shooter', 5, 2, 0);      // anything else goes in any socket
    out.st = H.stats();
    return out;
  });
  check('valid placements accepted', r.p1.ok && r.p2.ok && r.p3.ok && r.p4.ok && r.p5.ok && r.p6.ok && r.p7.ok && r.p8.ok && r.any.ok, JSON.stringify([r.p1, r.p2, r.p3, r.p4, r.p5, r.p6, r.p7, r.p8, r.any].filter(x => !x.ok)));
  check('plow off a front mount is rejected with a reason', !r.bad1.ok && /front/i.test(r.bad1.reason), r.bad1.reason);
  check('thruster off a rear mount is rejected', !r.bad2.ok && /rear/i.test(r.bad2.reason), r.bad2.reason);
  check('overlap is rejected', !r.bad3.ok && /overlap/i.test(r.bad3.reason), r.bad3.reason);
  check('fin off a top mount is rejected', !r.bad4.ok && /top/i.test(r.bad4.reason), r.bad4.reason);
  check('placing where there is no socket is rejected', !r.bad5.ok && /socket/i.test(r.bad5.reason), r.bad5.reason);
  check('a cockpit is rejected outside the bay and swaps inside it', !r.cp1.ok && /bay/i.test(r.cp1.reason) && r.cp2.ok && r.cpId === 'cp_bunker' && r.cp3.ok, JSON.stringify([r.cp1, r.cp2.ok, r.cpId, r.cp3.ok]));
  check('tank next to engine: +25% Nitro duration', Math.abs(r.st.nitroBurn - 0.8) < 1e-6, r.st.nitroBurn);
  check('cooler next to reactor: venting 1 + 0.15*1.25', Math.abs(r.st.vent - 1.1875) < 1e-6, r.st.vent);
  check('capacitor next to thruster: +20% thrust', Math.abs(r.st.thrust - 1.2) < 1e-6, r.st.thrust);
  check('fuel = 30 base + 15 can', Math.abs(r.st.fuel - 45) < 1e-6, r.st.fuel);
  check('capacitor = 100 + 25', Math.abs(r.st.cap - 125) < 1e-6, r.st.cap);
  check('power supply 20 + 20 W', r.st.supply === 40, r.st.supply + ' W, draw ' + r.st.draw);
  check('synergy lines listed', r.st.syn.length >= 3, r.st.syn.length);
});
gate('p2 parts are never hidden by locomotion', async (page) => {
  const o = await page.evaluate(() => window.__EH.dev.locoOverlap());
  for (const ch of Object.keys(o)) check(ch + ': no wheel/track/leg/rotor pixel inside any block socket', o[ch] === 0, o[ch] + ' px');
});
gate('p2 editor mouse + save round-trip', async (page) => {
  // pick the first inventory row with the real mouse and drop it on the grid
  const before = await page.evaluate(() => window.__EH.hangar.layout().parts.length);
  const sc = await page.evaluate(() => { const c = document.getElementById('game').getBoundingClientRect(); return { x: c.left, y: c.top, s: c.width / 960 }; });
  const P = (x, y) => [sc.x + x * sc.s, sc.y + y * sc.s];
  await page.mouse.click(...P(110, 108));
  await page.waitForTimeout(80);
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(60);
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(60);
  const tgt = await page.evaluate(() => { const E = window.__EH; return E.hangar._cellPx(3.5, 2); });
  await page.mouse.move(...P(tgt[0], tgt[1]));
  await page.waitForTimeout(80);
  await page.mouse.click(...P(tgt[0], tgt[1]));
  await page.waitForTimeout(120);
  const after = await page.evaluate(() => window.__EH.hangar.layout().parts.length);
  check('mouse pick + rotate + place adds a part', after === before + 1, before + ' -> ' + after);
  // restore the starting kit, then save, reload and compare
  const snap = await page.evaluate(() => { const E = window.__EH; E.state.save.grids = {}; E.hangar.grid(); E.state.save.settings.hudScale = 1.1; E.save.write(); return JSON.stringify(E.state.save); });
  await page.reload();
  await page.waitForFunction(() => window.__EH && window.__EH.state.mode === 'title');
  const snap2 = await page.evaluate(() => JSON.stringify(window.__EH.state.save));
  check('save -> reload -> compare is identical', snap === snap2, snap.length + ' vs ' + snap2.length + ' chars');
  await page.evaluate(() => { const E = window.__EH; E.state.save.settings.hudScale = 1; E.save.write(); });
});

// ---------- Phase 3: combat ----------
gate('p3 combat 90 s scripted run', async (page) => {
  const r = await page.evaluate(() => { const r = window.__EH.sim.runHeadless('bot', 90); const s = r.stat || {}; return { err: r.error, kills: s.kills, drained: s.tankersDrained, nan: r.nan, pool: window.__EH.state.debug.poolPeak, shots: s.shots, picks: s.pickups, dist: r.dist }; });
  check('combat run has no error', !r.err, r.err);
  check('kills at least 5 enemies', r.kills >= 5, r.kills);
  check('drains at least 1 tanker', r.drained >= 1, r.drained);
  check('turrets fired and loot was collected', r.shots > 0 && r.picks > 0, r.shots + ' shots, ' + r.picks + ' pickups');
  check('projectile pool cap respected', r.pool.projectiles <= 400, r.pool.projectiles);
  check('no NaN in combat run', r.nan === 0, r.nan);
  const d = await page.evaluate(() => {
    const E = window.__EH; E.launch('standard'); const r = E.state.run, o = r.outposts[0];
    // teleport next to the first outpost, damage a part, then brake to dock
    r.mech.x = o.x - 3; r.mech.gy = 0; r.mech.s = 3; r.mech.fuel = 5; E.dev.damage(20, 'front');
    E.input({ throttle: false, down: true }); E.step(120 * 4); E.input(null);
    const hurt = r.parts.some(p => p.hp < p.max);
    return { used: o.used, fuel: r.mech.fuel, max: r.stats.fuelMax, hurt: hurt };
  });
  check('outpost docking refuels and repairs', d.used && d.fuel > 10 && !d.hurt, JSON.stringify(d));
  const dm = await page.evaluate(() => {
    const E = window.__EH; E.launch('standard'); const r = E.state.run;
    // hammer the front: armour on the front mounts must soak hits before any block behind it in the same row
    let n = 0; const armor = r.parts.filter(p => p.cat === 'armor'), rows = {}; armor.forEach(p => p.cells.forEach(c => rows[c[1]] = 1));
    while (n < 40 && armor.every(p => p.hp > 0)) { E.dev.damage(4, 'front'); n++; }
    const behindSafe = r.parts.every(p => p.cat === 'armor' || p.cat === 'core' || !p.cells.some(c => rows[c[1]]) || p.hp === p.max), armorHurt = armor.some(p => p.hp < p.max);
    const sum = () => r.parts.reduce((a, p) => a + p.hp, 0) + r.mech.hpDrive; const hp0 = sum();
    E.input({ throttle: false }); E.step(120 * 3); E.input(null);
    return { behindSafe, armorHurt, hits: n, healed: sum() > hp0 + 3 };
  });
  check('front armour shields the blocks behind it', dm.behindSafe && dm.armorHurt, JSON.stringify(dm));
  check('nanites repair damaged parts', dm.healed, JSON.stringify(dm));
  await page.evaluate(() => window.__EH.goto('title'));
});

// ---------- Phase 4: progression ----------
gate('p4 economy, market, contracts, summary', async (page) => {
  const r = await page.evaluate(() => {
    const E = window.__EH, s = E.state.save, out = {};
    for (const k of ['scrap', 'crude', 'telemetry', 'volt', 'slag']) E.dev.grant(k, 1e6);
    const lines = E.ui.upgList(); out.lines = lines.length;
    out.spend = {}; for (const u of lines) for (const k in u.cost) out.spend[k] = true;
    E.hangar.chassis('buggy');
    const sp0 = E.hangar.stats().topSpeed, f0 = E.hangar.stats().fuel;
    out.buyEngine = E.ui.upg('engine'); out.buyTanks = E.ui.upg('tanks');
    out.sp = [sp0, E.hangar.stats().topSpeed]; out.fuel = [f0, E.hangar.stats().fuel];
    out.levels = [s.upgrades.engine, s.upgrades.tanks];
    for (let i = 0; i < 10; i++) E.ui.upg('grid');
    out.gridMax = s.upgrades.grid;
    E.goto('market');
    const m = E.ui.market(); out.slots = m.stock.length; const before = s.res.scrap + s.res.crude + s.res.telemetry + s.res.volt + s.res.slag;
    out.bought = E.ui.buy(0); out.sold = E.ui.market().stock[0].sold; out.spent = before - (s.res.scrap + s.res.crude + s.res.telemetry + s.res.volt + s.res.slag);
    out.contracts = E.ui.contracts().length;
    return out;
  });
  check('12 upgrade lines', r.lines === 12, r.lines);
  check('every resource has something to spend it on', ['scrap', 'crude', 'telemetry', 'volt', 'slag'].every(k => r.spend[k]), JSON.stringify(r.spend));
  check('Engine upgrade raises top speed', r.buyEngine && r.sp[1] > r.sp[0], r.sp.join(' -> '));
  check('Fuel Tanks upgrade raises capacity', r.buyTanks && r.fuel[1] > r.fuel[0], r.fuel.join(' -> '));
  check('upgrade lines cap at 10 levels', r.gridMax === 10, r.gridMax);
  check('market has 4+ stock slots', r.slots >= 4, r.slots);
  check('market purchase spends resources and marks SOLD', r.bought && r.sold && r.spent > 0, JSON.stringify([r.bought, r.sold, r.spent]));
  check('three active contracts', r.contracts === 3, r.contracts);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(QA, 'market.png') });
  await page.evaluate(() => { window.__EH.goto('hangar'); window.__EH.ui.open('upgrades'); });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(QA, 'upgrades.png') });
  await page.evaluate(() => { window.__EH.ui.open('contracts'); });
  await page.waitForTimeout(150);
  await page.evaluate(() => { window.__EH.ui.open(null); });
  // a real run to the summary: rewards must be credited and listed
  const s2 = await page.evaluate(() => {
    const E = window.__EH, s = E.state.save, before = s.res.telemetry;
    E.launch('perfect'); E.auto('bot'); E.step(120 * 40); E.auto(null); E.dev.wreck();
    return { rows: E.state.run.summary ? E.state.run.summary.rows.length : 0, gained: s.res.telemetry - before, runCount: s.runCount, con: E.state.run.summary ? E.state.run.summary.con.length : 0 };
  });
  check('run summary lists reward sources', s2.rows >= 2 && s2.con === 3, JSON.stringify(s2));
  check('rewards are credited to the save', s2.gained > 0, s2.gained);
  await page.waitForFunction(() => window.__EH.state.mode === 'summary', null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(2600);
  await page.screenshot({ path: path.join(QA, 'summary.png') });
  await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('title'); });
});
gate('p4 balance bot pacing (reads qa/balance.json from tools/balance.cjs)', async () => {
  const f = path.join(QA, 'balance.json');
  if (!fs.existsSync(f)) { check('qa/balance.json exists (run node tools/balance.cjs)', false); return; }
  const b = JSON.parse(fs.readFileSync(f, 'utf8'));
  check('bot first run is 350-650 m', b.first >= 350 && b.first <= 650, b.first + ' m');
  check('bot cannot reach the Act I boss on run 3', b.run3 < 2500, b.run3 + ' m');
  // The brief's Phase 4 gate. KNOWN FAILURE since the cockpit bay (a3707eb): the bot arrives on run 7. Not widened; see docs/AI_COLLABORATION.md MSG-002.
  check('bot reaches the Act I boss on run 8-15', b.reached['2500'] >= 8 && b.reached['2500'] <= 15, 'run ' + b.reached['2500']);
  check('bot breaches the Act I boss on run 8-12', b.breached && b.breached.bulwark >= 8 && b.breached.bulwark <= 12, 'run ' + (b.breached && b.breached.bulwark));
});

// ---------- Phase 5 ----------
gate('p5 every act runs 30 s', async (page) => {
  for (let n = 1; n <= 5; n++) {
    const d = await page.evaluate((n) => {
      const E = window.__EH; E.save.reset(); E.dev.maxAll(); E.econ.build(); E.dev.gotoAct(n); E.auto('bot'); E.step(120 * 30);
      const r = E.state.run, m = r.mech; return { x: Math.round(m.x), ok: isFinite(m.x) && isFinite(m.y) && isFinite(m.fuel), haz: r.haz.length, tier: r.tier, over: r.over };
    }, n);
    check('act ' + n + ' runs 30 s clean', d.ok, JSON.stringify(d));
    if (n === 3 || n === 5) { await page.waitForTimeout(200); await page.screenshot({ path: path.join(QA, 'act' + n + '.png') }); }
  }
});
gate('p5 chasm winch rescue', async (page) => {
  const d = await page.evaluate(() => {
    const E = window.__EH; E.dev.gotoAct(3); E.auto('idle'); E.step(30);
    const r = E.state.run, m = r.mech, hp0 = m.hpDrive, g = E.dev.gap(m.x);
    m.x = (g[0] + g[1]) / 2; m.y = E.dev.groundAt(g[0]) - 20; m.grounded = false; m.vx = 0; m.vy = -5; E.step(60);
    return { winches: r.stat.winches, back: m.x < g[0], drive: m.hpDrive < hp0, over: r.over };
  });
  check('falling into a chasm winches the rig back with Drive damage', d.winches === 1 && d.back && d.drive && !d.over, JSON.stringify(d));
});
gate('p5 bosses: maxed dev rig breaches each within 120 s', async (page) => {
  for (let i = 0; i < 4; i++) {
    const d = await page.evaluate((i) => {
      const E = window.__EH; E.save.reset(); E.dev.bossRig(); E.dev.toBoss(i); E.auto('bot');
      let t = 0, seen = null, out = 'TIMEOUT';
      while (t < 200) { E.step(120); t++; const b = E.dev.boss(), r = E.state.run; if (b && b.seen && seen == null) seen = t; if (b && b.id !== ['bulwark', 'colossus', 'dreadnought', 'citadel'][i]) { out = 'BREACHED'; break; } if (b && b.dead) { out = 'BREACHED'; break; } if (r.over) { out = r.over; break; } }
      return { out, fight: seen == null ? -1 : t - seen, intro: seen != null };
    }, i);
    check('boss ' + (i + 1) + ' breached within 120 s', d.out === 'BREACHED' && d.fight <= 120 && d.intro, JSON.stringify(d));
    if (i === 0) {
      await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.dev.bossRig(); E.dev.toBoss(0); E.auto('bot'); let n = 0; while (n < 60 && !(E.dev.boss() && E.dev.boss().seen)) { E.step(120); n++; } E.step(120 * 4); });
      await page.waitForTimeout(250); await page.screenshot({ path: path.join(QA, 'boss.png') });
    }
  }
});
gate('p5 boss damage persists, breach unlocks', async (page) => {
  const d = await page.evaluate(() => {
    const E = window.__EH; E.save.reset(); E.dev.bossRig(); E.dev.toBoss(0); E.auto('bot');
    let n = 0; while (n < 60 && !(E.dev.boss() && E.dev.boss().seen)) { E.step(120); n++; } E.step(120 * 3);
    const mid = E.dev.boss(); E.dev.wreck(); E.step(10);
    const saved = E.state.save.boss.bulwark; E.dev.toBossKeep(0); E.step(5);
    const again = E.dev.boss(); E.auto('bot'); let t = 0; while (t < 120 && !E.dev.boss().dead) { E.step(120); t++; }
    E.dev.wreck(); E.step(10); const s = E.state.save;
    return { mid: mid.hp, max: mid.max, saved: saved && saved.hp, again: again.hp, dead: s.boss.bulwark.dead, beacon: s.beacons.length, skiff: !!s.chassisUnlocked.skiff, rail: !!s.blueprints.railgun };
  });
  check('damage dealt is kept after the run ends', d.saved < d.max && d.saved > 0 && Math.abs(d.again - d.saved) <= 1, JSON.stringify(d));
  check('breach saves, unlocks a drop beacon, the Hover-Skiff and the Railgun', d.dead && d.beacon >= 2 && d.skiff && d.rail, JSON.stringify(d));
});

// ---------- Phase 6 ----------
gate('p6 settings: every option toggles, persists across a reload and works', async (page) => {
  await scale(page);
  await page.evaluate(() => { const E = window.__EH; E.save.reset(); const S = E.state.save.settings; Object.assign(S, { hud: 'classic', hudScale: 1, shake: 1, reduceMotion: false, reduceFlashes: false, lowGfx: false, colorblind: 0, master: 0.7, music: 0.4, sfx: 0.8, engine: 0.6, mute: false, musicOn: true }); E.save.write(); E.goto('hangar'); E.ui.open('settings'); });
  await page.waitForTimeout(150);
  const click = async (x, y) => { await page.mouse.click(...P(x, y)); await page.waitForTimeout(60); };
  await click(118 + 108 + 2 * 78 + 30, 109);            // HUD preset: COCKPIT
  await click(248 + 158 * 0.2, 145);                    // HUD scale -> ~85%
  await click(248 + 158 * 0.9, 175);                    // shake -> ~135%
  await click(300, 210); await click(300, 240); await click(300, 270);   // reduce motion, reduce flashes, low gfx
  await click(118 + 86 + 40, 331);                      // palette: RED-GREEN
  await click(586 + 204 * 0.25, 137); await click(586 + 204 * 0.6, 165); await click(586 + 204 * 0.5, 193); await click(586 + 204 * 0.3, 221); // master, music, sfx, engine
  await click(700, 254); await click(700, 284);         // mute, music off
  await page.waitForTimeout(120);
  const want = (S) => S.hud === 'cockpit' && S.hudScale < 0.95 && S.shake > 1.2 && S.reduceMotion && S.reduceFlashes && S.lowGfx && S.colorblind === 1 && S.master < 0.4 && S.music > 0.5 && S.sfx < 0.6 && S.engine < 0.4 && S.mute && !S.musicOn;
  const a = await page.evaluate(() => window.__EH.state.save.settings);
  check('every option changed through the drawer', want(a), JSON.stringify(a));
  await page.reload(); await page.waitForFunction(() => window.__EH && window.__EH.state.mode !== 'boot');
  const b = await page.evaluate(() => window.__EH.state.save.settings);
  check('options persist across a reload', want(b), JSON.stringify(b));
  // they work: preset drawn, flashes capped, palette swapped, and nothing moves under REDUCE MOTION
  await page.evaluate(() => { const E = window.__EH; E.launch('standard'); E.auto('bot'); E.ui.motion(true); });
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(400); await page.evaluate(() => { const E = window.__EH, r = E.state.run; if (r && !r.over) { E.dev.damage(6, 'front'); r.mech.blow = 100; E.input({ mix: 2 }); } }); }
  const w = await page.evaluate(() => { const E = window.__EH; return { p: E.ui.probe(), m: E.ui.motion() }; });
  check('COCKPIT preset is the one drawn', w.p.hud === 'cockpit', w.p.hud);
  check('REDUCE FLASHES caps flashes at 35%', w.p.flash <= 0.351, w.p.flash);
  check('colourblind palette applies', w.p.scrapCol === '#DDDDDD', w.p.scrapCol);
  check('REDUCE MOTION: shake, jitter, zoom, squash and the cord all measure zero', w.m && w.m.shake === 0 && w.m.jitter === 0 && w.m.zoom === 0 && w.m.squash === 0 && w.m.cord === 0, JSON.stringify(w.m));
  await page.screenshot({ path: path.join(QA, 'cockpit.png') });
  // and with motion back on the same probe moves, so the zero above is not vacuous
  await page.evaluate(() => { const E = window.__EH, S = E.state.save.settings; S.reduceMotion = false; S.reduceFlashes = false; S.lowGfx = false; S.mute = false; S.hud = 'classic'; S.hudScale = 1; S.shake = 1; S.colorblind = 0; E.launch('standard'); E.auto('bot'); E.ui.motion(true); });
  for (let i = 0; i < 5; i++) { await page.waitForTimeout(400); await page.evaluate(() => { const E = window.__EH, r = E.state.run; if (r && !r.over) E.dev.damage(6, 'front'); }); }
  const m2 = await page.evaluate(() => window.__EH.ui.motion());
  check('with motion on, shake and the cord do move', m2 && m2.shake > 0 && m2.cord > 0, JSON.stringify(m2));
});
gate('p6 pull-cord fires Steam Blowoff, gauge tiers, Hall of Fame', async (page) => {
  await scale(page);
  await page.evaluate(() => { const E = window.__EH; E.state.save.settings.hud = 'classic'; E.input(null); E.launch('standard'); E.auto(null); E.step(240); E.state.run.mech.blow = 100; });
  await page.waitForTimeout(200);
  await page.mouse.move(...P(936, 64)); await page.mouse.down(); await page.mouse.move(...P(936, 82), { steps: 4 }); await page.mouse.move(...P(936, 104), { steps: 4 }); await page.waitForTimeout(120); await page.mouse.up(); await page.waitForTimeout(150);
  const d = await page.evaluate(() => { const r = window.__EH.state.run; return { blowT: r.mech.blowT, blow: r.mech.blow, n: r.stat.blowoffs }; });
  check('dragging the cord past its detent fires the blowoff', d.n === 1 && d.blowT > 0, JSON.stringify(d));
  const t = await page.evaluate(() => { const E = window.__EH, u = E.state.save.upgrades, out = []; E.ui.tier(null); for (const L of [0, 4, 8]) { u.rnd = L; out.push(E.ui.tier(null)); } u.rnd = 0; return out; });
  check('gauge tiers unlock at R&D 4 and 8', t.join() === '0,1,2', t.join());
  await page.evaluate(() => { const E = window.__EH; E.dev.wreck(); E.step(10); E.goto('hangar'); E.ui.open('fame'); });
  await page.waitForTimeout(200); await page.screenshot({ path: path.join(QA, 'fame.png') });
  const f = await page.evaluate(() => { const E = window.__EH; const o = E.state.ui.overlay; return { kind: o && o.kind, runs: E.state.save.records.runs.length }; });
  check('Hall of Fame opens and lists runs', f.kind === 'fame' && f.runs >= 1, JSON.stringify(f));
  await page.evaluate(() => { window.__EH.ui.open(null); });
});

// ---------- Phase 7 ----------
gate('p7 parts and market: everything unlocks, fits, matters and can be bought', async (page) => {
  const d = await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('hangar'); const a = E.dev.partAudit(); const m = E.dev.marketAudit(); E.save.reset(); return { a, m, c: E.dev.content() }; });
  check('every part has an unlock path, can be placed and changes the rig', d.a.n >= 37 && d.a.bad.length === 0, d.a.n + ' parts; ' + d.a.bad.join(', '));
  check('every market item can be bought', d.m.n > 100 && d.m.bad.length === 0, d.m.n + ' items; ' + d.m.bad.slice(0, 8).join(', '));
  check('10 paints, 3 finishes, 24 contracts, 20 feats with unique names', d.c.paints >= 10 && d.c.finishes === 3 && d.c.contracts === 24 && d.c.feats === 20 && new Set(d.c.featNames).size === 20, JSON.stringify({ p: d.c.paints, f: d.c.finishes, c: d.c.contracts, n: d.c.feats }));
});
gate('p7 paint shop, finishes, feats', async (page) => {
  const h = await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('hangar'); const o = [E.dev.bodyHash(0, 0), E.dev.bodyHash(0, 1), E.dev.bodyHash(0, 2), E.dev.bodyHash(3, 0), E.dev.bodyHash(11, 0)]; E.dev.bodyHash(3, 1); E.ui.open('paint'); return o; });
  check('each finish and paint changes the baked rig', new Set(h).size === 5, h.join(' '));
  await page.waitForTimeout(250); await page.screenshot({ path: path.join(QA, 'paint.png') });
  const f = await page.evaluate(() => {
    const E = window.__EH; E.ui.open(null); E.save.reset(); E.launch('standard'); E.auto('idle'); E.step(60);
    const r = E.state.run; r.stat.kills = 12; r.stat.maxX = r.startX + 1200; r.stat.slams = 5; r.stat.bestChain = 10; E.dev.wreck(); E.step(10);
    const s = E.state.save; return { feats: Object.keys(s.feats).sort().join(','), dated: Object.values(s.feats).every(t => t > 1e12), tele: s.res.telemetry };
  });
  check('feats are granted with a date at the end of a run', f.feats === 'f01,f02,f06,f07,f12' && f.dated, JSON.stringify(f));
  await page.evaluate(() => { const E = window.__EH; E.goto('hangar'); E.ui.open('fame'); }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(QA, 'fame.png') });
  await page.evaluate(() => window.__EH.ui.open(null));
});
gate('p7 elites and easter eggs', async (page) => {
  const e = await page.evaluate(() => {
    const E = window.__EH; E.save.reset(); E.launch('standard', { startX: 1890 }); E.auto('bot');
    const types = ['raider', 'tanker', 'drone', 'zeppelin', 'mine', 'mortar', 'barricade', 'latcher', 'spire']; let n = 0;
    for (let i = 0; i < types.length; i++) { if (E.dev.elite(types[i], 16 + i * 9)) n++; }
    const mines0 = E.state.run.ents.filter(q => q.t === 'mine').length; E.step(120 * 8);
    const r = E.state.run; return { n, mines0, mines: r.ents.filter(q => q.t === 'mine').length + (r.stat.minesHit || 0), x: Math.round(r.mech.x), over: r.over };
  });
  check('every elite type spawns and runs 8 s', e.n === 9, JSON.stringify(e));
  await page.waitForTimeout(300);
  const b = await page.evaluate(() => { const E = window.__EH, r = E.state.run; r.stat.chain = 10; return E.dev.content().billboard; });
  check('the faded billboard stands at 1,985 m', b === true, b);
  await page.waitForTimeout(250);
  const c = await page.evaluate(() => window.__EH.dev.content().egg.cut);
  check('FLOW ×10 triggers the pilot cut-in', c > 0, c);
  await page.screenshot({ path: path.join(QA, 'cutin.png') });
  await page.evaluate(() => { const E = window.__EH; E.launch('standard', { startX: 400 }); E.auto(null); E.input({ throttle: false, down: true }); E.step(120 * 10); E.dev.egg('still', 9.9); });
  await page.waitForTimeout(700);
  const g = await page.evaluate(() => { const E = window.__EH; return { done: !!(E.state.save.eggs && E.state.save.eggs.giant), t: E.dev.content().egg.giant, s: Math.abs(E.state.run.mech.s) }; });
  check('standing still 10 s wakes the giant, once ever', g.done && g.t > 0, JSON.stringify(g));
  await page.screenshot({ path: path.join(QA, 'giant.png') }); await page.evaluate(() => window.__EH.input(null));
  await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('title'); });
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA']) await page.keyboard.press(k);
  await page.waitForTimeout(200);
  const k = await page.evaluate(() => { const s = window.__EH.state.save; return { own: !!s.paintsOwned[11], paint: s.paint, feat: !!s.feats.f20 }; });
  check("the Konami code unlocks SUNSET '85", k.own && k.paint === 11 && k.feat, JSON.stringify(k));
  await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('title'); });
});

// ---------- Phase 8 ----------
gate('p8 how-to-play card, title buttons, performance', async (page) => {
  await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('title'); E.ui.open('how'); });
  await page.waitForTimeout(250); await page.screenshot({ path: path.join(QA, 'howto.png') });
  const a = await page.evaluate(() => window.__EH.state.ui.overlay && window.__EH.state.ui.overlay.kind);
  await page.keyboard.press('Escape'); await page.waitForTimeout(120);
  const b = await page.evaluate(() => window.__EH.state.ui.overlay);
  check('the how-to-play card opens and closes', a === 'how' && !b, a + ' / ' + JSON.stringify(b));
  await page.evaluate(() => { const E = window.__EH; E.dev.bossRig(); E.dev.toBoss(3); E.auto('bot'); E.step(120 * 8); });
  await page.waitForTimeout(3200);
  const d = await page.evaluate(() => { const d = window.__EH.state.debug; return { avg: d.frameMsAvg, hint: !!window.__EH.state.ui.lowGfxHint }; });
  check('heaviest scene (Citadel fight) averages under 6 ms per frame', d.avg < 6, d.avg.toFixed(2) + ' ms');
  await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('title'); });
});

// ---------- nothing floats ----------
gate('p8 nothing floats: every rig, pose, loadout and sprite is one connected piece', async (page) => {
  const d = await page.evaluate(() => {
    const E = window.__EH, bad = []; let n = 0;
    for (const ch of ['buggy', 'crawler', 'skiff', 'strider', 'glider', 'gyro']) for (const ld of ['bare', 'kit', 'full']) {
      E.save.reset(); if (ld === 'full') E.dev.maxAll(); E.hangar.chassis(ch); if (ld === 'bare') E.hangar.clear(); else if (ld === 'full') E.econ.build();
      for (const fin of (ld === 'kit' ? [0, 1, 2] : [0])) {
        E.state.save.finish = fin; const poses = [];
        for (let k = 0; k < 6; k++) poses.push({ t: k * 0.37, rot: k * 0.9, spin: k * 1.1 });
        for (const ang of [0.2, 0.45, -0.2, -0.45]) { poses.push({ t: 0.3, rot: 1, spin: 2, ang }); poses.push({ t: 0.8, rot: 2.3, spin: 4, ang, air: true }); }
        for (const slope of [0.35, -0.35, 0.6, -0.6]) poses.push({ t: 0.5, rot: 1.7, slope, ang: Math.atan(slope) });
        poses.push({ t: 1.1, rot: 0.2, air: true });
        for (const sus of [3, 2, -3]) { poses.push({ t: 0.6, rot: 1.3, sus }); poses.push({ t: 0.9, rot: 2.1, sus, ang: 0.3 }); } // sprung rigs: settled on the springs, and wheels drooped
        for (const po of poses) { E.dev.pose(ch, po); n++; const s = E.dev.floatScan(false); if (s.loose.length) { bad.push(ch + '/' + ld + '/finish' + fin + ' ' + JSON.stringify(po) + ' ' + JSON.stringify(s.loose[0])); break; } }
      }
    }
    E.save.reset(); const sp = E.dev.floatSprites(); E.goto('title');
    return { n, bad, sprites: sp.n, spBad: sp.bad };
  });
  check('all six rigs stay in one piece in every pose, loadout and finish', d.n > 300 && d.bad.length === 0, d.n + ' poses; ' + d.bad.slice(0, 4).join(' | '));
  check('every boss (all states, wrecks included), machine and prop sprite is one piece', d.sprites > 80 && d.spBad.length === 0, d.sprites + ' sprites; ' + d.spBad.slice(0, 4).join(' | '));
});

// ---------- cockpits ----------
gate('cockpits: a bay on every rig, six cockpits with different shapes and jobs', async (page) => {
  await scale(page);
  const d = await page.evaluate(() => {
    const E = window.__EH, S = E.dev.cockpits(), out = { ids: S.ids, shapes: S.shapes, cells: S.cells, fits: 0, bays: [], sig: {}, bad: [] };
    for (const ch of ['buggy', 'crawler', 'skiff', 'strider', 'glider', 'gyro']) {
      E.save.reset(); E.hangar.chassis(ch); const L = E.hangar.slots().filter(q => q.k === 'c'); out.bays.push(L.length);
      for (const id of S.ids) { E.hangar.clear(); if (E.hangar.auto(id) && E.hangar.layout().parts[0].id === id && E.hangar.layout().parts.length === 1) out.fits++; else out.bad.push(ch + ':' + id); if (ch === 'buggy') { const st = E.state.save && E.dev.statsRaw(); out.sig[id] = st; } }
    }
    // an old save (cockpit was not a block) keeps its blocks and gains the default cab
    E.save.reset(); E.hangar.chassis('buggy'); const G = E.hangar.grid(), kept = G.parts.slice(1).map(p => ({ id: p.id, x: p.x, y: p.y, rot: p.rot }));
    E.state.save.grids.buggy = { v: 4, ch: 'buggy', parts: [{ id: 'core', x: -9, y: -9, rot: 0 }].concat(kept) };
    const M = E.hangar.grid(); out.mig = { v: M.v, cp: M.parts[0].id, n: M.parts.length, was: kept.length + 1 };
    // the Gunner's Nest shoots; the Scout Bubble pays extra Telemetry
    E.hangar.clear(); E.hangar.auto('cp_gunner'); E.hangar.auto('rust_engine'); E.hangar.auto('jerry_can'); E.hangar.auto('jerry_can'); E.launch('standard'); E.auto('bot'); E.step(120 * 40); out.shots = E.state.run.stat.shots; out.wpn = E.state.run.stats.weapons.length;
    E.goto('hangar'); E.hangar.clear(); E.hangar.auto('rust_engine'); E.hangar.auto('jerry_can'); E.hangar.auto('cp_bubble');
    return out;
  });
  check('six cockpits, every one a different shape', d.ids.length === 6 && new Set(d.shapes).size === 6, d.shapes.join(' '));
  check('every rig has a 6-socket cockpit bay and every cockpit fits it', d.bays.every(n => n === 6) && d.fits === 36, d.bays.join(',') + ' fits ' + d.fits + ' ' + d.bad.join(' '));
  const sigs = Object.values(d.sig).map(x => JSON.stringify(x));
  check('every cockpit changes the rig differently', new Set(sigs).size === 6, sigs.join(' | ').slice(0, 300));
  check('an older save keeps its blocks and gains a cockpit', d.mig.v === 5 && d.mig.cp === 'cp_cab' && d.mig.n === d.mig.was, JSON.stringify(d.mig));
  check("the Gunner's Nest is a working gun", d.wpn === 1 && d.shots > 0, d.wpn + ' weapon, ' + d.shots + ' shots');
  // swap with the real mouse: CAB tab, pick the first cockpit in the list, click a bay socket
  await page.waitForTimeout(150);
  await page.mouse.click(...P(165, 68)); await page.waitForTimeout(100);
  const first = await page.evaluate(() => window.__EH.hangar.layout().parts[0].id);
  await page.mouse.click(...P(100, 108)); await page.waitForTimeout(100);
  const bay = await page.evaluate(() => { const E = window.__EH, q = E.hangar.slots().filter(s => s.k === 'c')[0]; return E.hangar._cellPx(q.gx, q.gy); });
  await page.mouse.move(...P(bay[0], bay[1])); await page.waitForTimeout(80); await page.mouse.click(...P(bay[0], bay[1])); await page.waitForTimeout(150);
  const after = await page.evaluate(() => { const L = window.__EH.hangar.layout(); return { id: L.parts[0].id, n: L.parts.length }; });
  check('picking a cockpit in the CAB tab and clicking the bay swaps it', first === 'cp_bubble' && after.id === 'cp_cab' && after.n === 3, first + ' -> ' + JSON.stringify(after));
  await page.screenshot({ path: path.join(QA, 'cockpits.png') });
  await page.evaluate(() => { const E = window.__EH; E.save.reset(); E.goto('title'); });
});

// GATES-INSERT (later phases append above the final checks)

// ---------- always last ----------
gate('final invariants', async (page) => {
  const d = await page.evaluate(() => { const d = window.__EH.state.debug; return { o: d.textOverflow, log: d.overflowLog, nan: d.nan, hs: d.hitstopWindowMax, pool: d.poolPeak, err: d.errors }; });
  check('text overflow == 0', d.o === 0, d.o + ' ' + JSON.stringify(d.log));
  check('no NaN', d.nan === 0, d.nan);
  check('hit-stop budget (<=22 of 60)', d.hs <= 22, d.hs);
  check('pool caps respected', d.pool.particles <= 600 && d.pool.casings <= 120 && d.pool.projectiles <= 400, JSON.stringify(d.pool));
});

(async () => {
  if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) { console.error('dist/index.html missing: run python3 tools/build.py'); process.exit(2); }
  fs.mkdirSync(QA, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + (e && e.stack || e)));
  await page.goto(URL);
  await page.waitForFunction(() => window.__EH && window.__EH.state.mode !== 'boot', null, { timeout: 10000 }).catch(() => {});
  for (const g of gates) {
    if (only.length && !only.some(o => g.name.includes(o)) && g.name !== 'final invariants') continue;
    console.log('[' + g.name + ']');
    try { await g.fn(page); } catch (e) { check(g.name + ' threw', false, e && e.stack || e); }
  }
  check('zero console/page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log('\n' + (failed.length ? 'SMOKE FAILED: ' + failed.length + ' of ' + results.length : 'SMOKE PASSED: ' + results.length + ' checks'));
  process.exit(failed.length ? 1 : 0);
})();
