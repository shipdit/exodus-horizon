// 80-dev: debug overlay and the window.__EH test hooks.
function drawDebugOverlay(c) {
  const d = state.debug, r = state.run;
  const lines = [
    'mode ' + state.mode + '  seed ' + state.seed + '  frame ' + d.frameMsAvg.toFixed(2) + ' ms  p95 ' + d.p95.toFixed(1),
    'overflow ' + d.textOverflow + '  nan ' + d.nan + '  hitstopMax ' + d.hitstopWindowMax,
    'pool peak P' + d.poolPeak.particles + ' C' + d.poolPeak.casings + ' J' + d.poolPeak.projectiles,
  ];
  if (r && r.mech) { const m = r.mech; lines.push('x ' + m.x.toFixed(1) + ' y ' + m.y.toFixed(1) + ' v ' + Math.hypot(m.vx, m.vy).toFixed(1) + (m.grounded ? ' GND' : ' AIR') + ' fuel ' + m.fuel.toFixed(1) + ' heat ' + m.heat.toFixed(0)); }
  c.fillStyle = 'rgba(20,16,28,0.75)'; c.fillRect(4, 4, 420, 14 * lines.length + 8);
  for (let i = 0; i < lines.length; i++) txt(c, lines[i], 10, 8 + i * 14, 408, 14, { size: 11, font: 'mono', color: COL.green, weight: 500 });
}

const EH = {
  state: state,
  build: BUILD,
  cfg: CFG,
  step: function (n) { n = n || 1; if (typeof simTick !== 'function' || !state.run) return 0; let k = 0; for (let i = 0; i < n; i++) { if (state.mode !== 'run') break; simTick(); k++; } return k; },
  input: function (o) { input.virt = o ? Object.assign(input.virt || {}, o) : null; if (input.virt) buildCtl(); },
  seed: function (n) { state.seed = n >>> 0; },
  goto: function (m, arg) { setMode(m, arg); },
  dev: {},
  sim: {},
};
window.__EH = EH;
