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
