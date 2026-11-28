// 99-main: boot, fixed-step accumulator loop, pause, global keys.
const loop = { last: 0, acc: 0, alpha: 1, timeScale: 1, samples: new Float32Array(300), si: 0, slowT: 0 };

function setPaused(p) {
  if (p === state.paused) return;
  if (p && state.mode !== 'run') return;
  state.paused = p; state.ui.pauseT = 0;
  if (p) sfx('tick');
}

function frame(now) {
  window.requestAnimationFrame(frame);
  let dt = (now - loop.last) / 1000; loop.last = now;
  if (!(dt > 0)) dt = 1 / 60; if (dt > 0.25) dt = 0.25;
  const t0 = performance.now();
  state.t += dt; state.frame++; state.modeT = (state.modeT || 0) + dt;
  state.ui.hov = null;

  // global keys
  if (hit('KeyM')) { state.save.settings.mute = !state.save.settings.mute; audioVolumes(); writeSave(); toast(state.save.settings.mute ? 'MUTED' : 'SOUND ON', 1.2); }
  if (hit('F1')) state.debug.overlay = !state.debug.overlay;
  if ((hit('Escape') || hit('KeyP')) && state.mode === 'run' && !state.ui.overlay) setPaused(!state.paused);

  const mode = MODES[state.mode];
  const modal = !!state.ui.overlay; input.block = modal; // a modal overlay swallows input meant for the screen under it
  loop.frameDt = dt;
  if (state.mode === 'run' && !state.paused) {
    buildCtl();
    loop.acc += dt * loop.timeScale;
    let n = 0;
    while (loop.acc >= CFG.DT && n < CFG.MAX_STEPS && state.mode === 'run') { simTick(); loop.acc -= CFG.DT; n++; }
    if (loop.acc >= CFG.DT) loop.acc = 0; // drop the backlog
    loop.alpha = loop.acc / CFG.DT;
  }
  if (mode && mode.update && !(state.mode === 'run' && state.paused)) mode.update(dt);

  // Everything is drawn into the low-res pixel buffer; each pixFlush() blits a layer and its crisp text.
  const pc = PIX.c; pixBegin();
  const m2 = MODES[state.mode];
  if (m2 && m2.draw) m2.draw(pc, dt);
  if (typeof contentFrame === 'function') contentFrame(pc, dt);
  if (state.paused && typeof drawPause === 'function') { pixFlush(); drawPause(pc, dt); }
  input.block = false;
  if (modal && state.ui.overlay && typeof drawOverlay === 'function') { pixFlush(); drawOverlay(pc, dt); }
  drawToasts(pc, dt);
  if (state.debug.overlay) drawDebugOverlay(pc);
  pixFlush();
  inputEndFrame();

  // perf accounting (update + render)
  const ms = performance.now() - t0, d = state.debug;
  d.frameMs = ms; d.frames++;
  d.frameMsAvg = d.frames < 30 ? ms : d.frameMsAvg * 0.98 + ms * 0.02;
  loop.samples[loop.si++ % 300] = dt * 1000;
  if (state.frame % 60 === 0) perfCheck();
}
function perfCheck() {
  const n = Math.min(state.debug.frames, 300); if (n < 120) return;
  const a = Array.prototype.slice.call(loop.samples, 0, n).sort(function (x, y) { return x - y; });
  state.debug.p95 = a[Math.floor(n * 0.95)];
  if (state.debug.p95 > 20 && state.mode === 'run') {
    loop.slowT += 1;
    if (loop.slowT >= 5 && !state.save.settings.lowGfx && !state.ui.lowGfxHint) { state.ui.lowGfxHint = true; toast('Running slow? Try LOW GFX in Settings (Esc).', 6); }
  } else loop.slowT = 0;
}

function boot() {
  loadSave();
  initInput();
  pixInit();
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true); });
  window.addEventListener('error', function () { state.debug.errors++; });
  if (typeof devInit === 'function') devInit();
  setMode('title');
  loop.last = performance.now();
  window.requestAnimationFrame(frame);
}
boot();
