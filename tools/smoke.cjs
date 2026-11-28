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
  const r = await page.evaluate(() => { const r = window.__EH.sim.runHeadless('bot', 60); return { dist: r.dist, perfects: r.perfects, nan: r.nan, hs: r.hitstopMax, err: r.error }; });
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
  const wreck = await page.evaluate(() => { window.__EH.dev.damage(99999); return window.__EH.state.run.over; });
  check('Command Core at 0 HP => WRECKED', wreck === 'WRECKED', wreck);
  await page.waitForFunction(() => window.__EH.state.mode === 'summary', null, { timeout: 4000 }).catch(() => {});
  check('WRECKED goes to the run summary', (await page.evaluate(() => window.__EH.state.mode)) === 'summary');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(QA, 'summary.png') });
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  check('Space on summary relaunches', (await page.evaluate(() => window.__EH.state.mode)) === 'launch');
  // STALLED
  const stall = await page.evaluate(() => { const E = window.__EH; E.auto(null); E.launch('standard'); E.input({ throttle: false }); E.dev.setFuel(0); E.step(120 * 40); const o = E.state.run.over; E.input(null); return o; });
  check('fuel 0 + stopped => STALLED', stall === 'STALLED', stall);
  await page.evaluate(() => window.__EH.goto('title'));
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
