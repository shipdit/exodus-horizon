// 64-launch: the tactile launch sequence. Three priming switches, a manifold needle, a heavy lever.
const LAUNCH_SW = ['FUEL PUMP', 'CAPACITOR CHARGE', 'IGNITION SAFETY'];
const lch = { sw: [false, false, false], pull: 0, t: 0, fired: null, firedT: 0, quick: false, primeQ: 0, drag: false, needle: 0, sweet: 0.66 };

function launchNeedle(t) { const u = (t / CFG.LAUNCH.period) % 1; return 1 - Math.abs(u * 2 - 1); }
function launchBand() { const st = state.run ? state.run.stats : null; return CFG.LAUNCH.band * (st ? st.bandMul : 1); }
function launchGrade(n) {
  const d = Math.abs(n - lch.sweet), b = launchBand();
  return d <= b / 2 ? 'perfect' : d <= b / 2 + CFG.LAUNCH.stdBand / 2 ? 'standard' : 'sputter';
}
function launchFire() {
  const q = launchGrade(lch.needle);
  lch.fired = q; lch.firedT = 0;
  sfx('clunk'); sfx('ignite', q === 'perfect' ? 2 : q === 'standard' ? 1 : 0);
  if (q === 'perfect') { addTrauma(0.3); flash(0.3, COL.amber); }
}
MODES.launch = {
  enter: function (prev, arg) {
    lch.sw = [false, false, false]; lch.pull = 0; lch.t = 0; lch.fired = null; lch.quick = false; lch.primeQ = 0; lch.drag = false;
    lch.opts = arg || {};
    newRun(Object.assign({ launch: 'standard' }, lch.opts));
    state.ui.hideHud = true;
  },
  exit: function () { state.ui.hideHud = false; },
  update: function (dt) {
    const r = state.run; lch.t += dt;
    juiceUpdate(dt); fxUpdate(dt); if (r) camUpdate(r, dt, 1);
    engineUpdate(0.12 + lch.pull * 0.3, lch.sw[2] ? 0.3 : 0, false, false, lch.sw[0]);
    if (hit('KeyH') || hit('Escape')) { if (MODES.hangar) setMode('hangar'); else setMode('title'); return; }
    if (lch.fired) {
      lch.firedT += dt;
      if (r && vrand() < dt * 40) { const m = r.mech; if (lch.fired === 'sputter') fxSmoke(m.x - 2.2, m.y, 1, -3, 1, '#241D1A'); else fxFlame(m.x - 2.4, m.y - 0.2, -8, vr(-1, 1), lch.fired === 'perfect' ? 0.6 : 0.35, lch.fired === 'perfect' ? COL.red : COL.amber); }
      if (lch.firedT > 0.42) setMode('run', Object.assign({}, lch.opts, { launch: lch.fired }));
      return;
    }
    lch.needle = launchNeedle(lch.t);
    const primed = lch.sw[0] && lch.sw[1] && lch.sw[2];
    if (hit('Space') && !primed) { lch.quick = true; lch.primeQ = 0.001; }
    if (lch.primeQ > 0) { // staggered quick-prime clicks
      lch.primeQ += dt;
      for (let i = 0; i < 3; i++) if (!lch.sw[i] && lch.primeQ > i * 0.07) { lch.sw[i] = true; sfx('sw', i); }
      if (lch.sw[0] && lch.sw[1] && lch.sw[2]) lch.primeQ = 0;
    }
    if (primed && (key('Space') || lch.drag)) {
      if (!lch.drag) lch.pull += dt / CFG.LAUNCH.pullTime;
      if (lch.pull >= 1) { lch.pull = 1; launchFire(); }
    } else if (!lch.drag) lch.pull = Math.max(0, lch.pull - dt * 4);
    if (lch.t > 30 && lch.t - dt <= 30) toast('Hold SPACE to launch', 4);
  },
  draw: function (c, dt) {
    const r = state.run;
    renderRun(c, r, 1);
    // panel
    const px = 190, py = 356, pw = 580, ph = 172;
    uiPanel(c, px, py, pw, ph, { fill: '#3B302A' });
    c.fillStyle = COL.amber; for (let i = 0; i < 29; i++) { if (i % 2) continue; c.fillRect(px + 4 + i * 20, py + 4, 20, 5); }
    const primed = lch.sw[0] && lch.sw[1] && lch.sw[2];
    // switches
    for (let i = 0; i < 3; i++) {
      const x = px + 22 + i * 74, y = py + 34, on = lch.sw[i];
      celBox(c, x, y, 58, 84, 6, '#2E2622', { shadowFrac: 0.15, hiFrac: 0.03 });
      celCircle(c, x + 29, y + 16, 7, on ? COL.green : '#5A2A2A');
      celBox(c, x + 21, y + 30, 16, 40, 5, '#14110F', { hiFrac: 0, shadowFrac: 0 });
      celBox(c, x + 17, y + (on ? 30 : 52), 24, 18, 5, on ? COL.amber : COL.steel);
      txt(c, LAUNCH_SW[i], x - 6, y + 86, 70, 30, { size: 10, align: 'center', weight: 800, color: on ? COL.white : '#9A9186', wrap: true });
      if (!lch.fired && !on && clicked(x, y, 58, 110)) { lch.sw[i] = true; sfx('sw', i); }
    }
    // manifold gauge: a pixel pressure bar. Red = sputter, amber = standard, green = PERFECT. The needle sweeps end to end.
    const gx = px + 256, gy = py + 62, gw = 200, gh = 30, bnd = launchBand(), sb = CFG.LAUNCH.stdBand;
    celBox(c, gx - 6, gy - 6, gw + 12, gh + 12, 0, '#14110F', { hiFrac: 0, shadowFrac: 0 });
    celBox(c, gx, gy, gw, gh, 0, '#9C4E28', { ink: 0 });
    const z0 = clamp(lch.sweet - bnd / 2 - sb / 2, 0, 1), z1 = clamp(lch.sweet + bnd / 2 + sb / 2, 0, 1), g0 = clamp(lch.sweet - bnd / 2, 0, 1), g1 = clamp(lch.sweet + bnd / 2, 0, 1);
    celBox(c, gx + gw * z0, gy, gw * (z1 - z0), gh, 0, '#D9B24A', { ink: 0 });
    celBox(c, gx + gw * g0, gy, gw * (g1 - g0), gh, 0, '#7BE36B', { ink: 0 });
    for (let i = 0; i <= 10; i++) celBox(c, gx + gw * i / 10 - 1.5, gy, 1.5, i % 5 ? 6 : 12, 0, '#14110F', { ink: 0 });
    const nx = gx + gw * lch.needle;
    celBox(c, nx - 4.5, gy - 9, 9, gh + 18, 0, '#14110F', { ink: 0 }); celBox(c, nx - 1.5, gy - 7.5, 3, gh + 15, 0, '#FFF6E4', { ink: 0 });
    txt(c, 'MANIFOLD PSI', gx, gy + gh + 12, gw, 16, { size: 11, weight: 800, align: 'center', color: '#DED3BF' });
    txt(c, 'PULL IN THE GREEN', gx, py + 22, gw, 16, { size: 11, weight: 800, align: 'center', color: COL.green });
    // lever
    const lx = px + 478, ly = py + 26, lh = 104;
    celBox(c, lx + 22, ly, 20, lh + 22, 8, '#14110F', { hiFrac: 0, shadowFrac: 0 });
    const hy = ly + lch.pull * lh;
    celBox(c, lx + 27, ly + 4, 10, hy - ly + 8, 4, COL.steel);
    celBox(c, lx, hy, 64, 26, 9, primed ? '#D9432F' : '#5E5852', { shadowFrac: 0.35 });
    txt(c, primed ? 'PULL' : 'LOCKED', lx + 4, hy, 56, 26, { size: 12, weight: 900, align: 'center' });
    txt(c, 'LAUNCH LEVER', lx - 14, py + ph - 24, 92, 16, { size: 10, weight: 800, align: 'center', color: '#DED3BF' });
    if (!lch.fired) {
      if (input.mouse.pressed && !input.mouse.used && inBox(lx - 6, hy - 6, 76, 38)) { input.mouse.used = true; if (primed) { lch.drag = true; lch.dragOff = input.mouse.y - hy; } else sfx('deny'); }
      if (lch.drag) {
        if (!input.mouse.down) lch.drag = false;
        else { lch.pull = clamp((input.mouse.y - lch.dragOff - ly) / lh, 0, 1); if (lch.pull >= 1) { lch.drag = false; launchFire(); } }
      }
    }
    // prompt
    const msg = lch.fired ? (lch.fired === 'perfect' ? 'PERFECT IGNITION!' : lch.fired === 'standard' ? 'IGNITION' : 'SPUTTER…')
      : primed ? 'HOLD SPACE (or drag the lever) — bottom out in the GREEN' : 'Flip the 3 switches, or press SPACE to quick-prime';
    txt(c, msg, 180, 316, 600, 30, { size: lch.fired ? 26 : 16, weight: 900, italic: !!lch.fired, align: 'center', color: lch.fired === 'perfect' ? COL.cyan : lch.fired === 'sputter' ? COL.red : COL.white, stroke: COL.ink, strokeW: 5 });
    txt(c, 'H  back', 16, 12, 120, 20, { size: 12, weight: 700, color: COL.white, stroke: COL.ink, strokeW: 3 });
  },
};
