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
      if (r && vrand() < dt * 40) { const m = r.mech; if (lch.fired === 'sputter') fxSmoke(m.x - 2.2, m.y, 1, -3, 1, '#2B2530'); else fxFlame(m.x - 2.4, m.y - 0.2, -8, vr(-1, 1), lch.fired === 'perfect' ? 0.6 : 0.35, lch.fired === 'perfect' ? COL.red : COL.amber); }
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
    uiPanel(c, px, py, pw, ph, { fill: '#3B3348' });
    c.fillStyle = COL.amber; for (let i = 0; i < 29; i++) { if (i % 2) continue; c.fillRect(px + 4 + i * 20, py + 4, 20, 5); }
    const primed = lch.sw[0] && lch.sw[1] && lch.sw[2];
    // switches
    for (let i = 0; i < 3; i++) {
      const x = px + 22 + i * 74, y = py + 34, on = lch.sw[i];
      celBox(c, x, y, 58, 84, 6, '#2A2433', { shadowFrac: 0.15, hiFrac: 0.03 });
      celCircle(c, x + 29, y + 16, 7, on ? COL.green : '#5A2A2A');
      celBox(c, x + 21, y + 30, 16, 40, 5, '#1E1A24', { hiFrac: 0, shadowFrac: 0 });
      celBox(c, x + 17, y + (on ? 30 : 52), 24, 18, 5, on ? COL.amber : COL.steel);
      txt(c, LAUNCH_SW[i], x - 6, y + 86, 70, 30, { size: 10, align: 'center', weight: 800, color: on ? COL.white : '#B9AFC8', wrap: true });
      if (!lch.fired && !on && clicked(x, y, 58, 110)) { lch.sw[i] = true; sfx('sw', i); }
    }
    // manifold gauge
    const gx = px + 344, gy = py + 116, gr = 78;
    c.fillStyle = '#1E1A24'; c.beginPath(); c.arc(gx, gy, gr + 8, Math.PI, 0); c.lineTo(gx + gr + 8, gy + 14); c.lineTo(gx - gr - 8, gy + 14); c.closePath(); c.fill();
    c.fillStyle = '#F2E6CC'; c.beginPath(); c.arc(gx, gy, gr, Math.PI, 0); c.closePath(); c.fill();
    const b = launchBand(), sb = CFG.LAUNCH.stdBand;
    function arc(a0, a1, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.arc(gx, gy, gr - 12, Math.PI + clamp(a0, 0, 1) * Math.PI, Math.PI + clamp(a1, 0, 1) * Math.PI); c.stroke(); }
    arc(0, 1, '#C9552F', 14); arc(lch.sweet - b / 2 - sb / 2, lch.sweet + b / 2 + sb / 2, COL.amber, 14); arc(lch.sweet - b / 2, lch.sweet + b / 2, '#3FBF5A', 18);
    c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; c.moveTo(gx + Math.cos(a) * (gr - 2), gy + Math.sin(a) * (gr - 2)); c.lineTo(gx + Math.cos(a) * (gr - (i % 5 ? 8 : 14)), gy + Math.sin(a) * (gr - (i % 5 ? 8 : 14))); }
    c.stroke();
    const na = Math.PI + lch.needle * Math.PI;
    c.strokeStyle = COL.ink; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(na) * (gr - 16), gy + Math.sin(na) * (gr - 16)); c.stroke();
    c.strokeStyle = COL.red; c.lineWidth = 2.5; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(na) * (gr - 16), gy + Math.sin(na) * (gr - 16)); c.stroke();
    celCircle(c, gx, gy, 8, COL.steel);
    c.beginPath(); c.arc(gx, gy, gr, Math.PI, 0); c.closePath(); ink(c, 2);
    txt(c, 'MANIFOLD PSI', gx - 60, gy + 14, 120, 16, { size: 11, weight: 800, align: 'center', color: '#D9CFE6' });
    txt(c, 'PULL IN THE GREEN', gx - 80, py + 12, 160, 16, { size: 11, weight: 800, align: 'center', color: COL.green });
    // lever
    const lx = px + 478, ly = py + 26, lh = 104;
    celBox(c, lx + 22, ly, 20, lh + 22, 8, '#1E1A24', { hiFrac: 0, shadowFrac: 0 });
    const hy = ly + lch.pull * lh;
    celBox(c, lx + 27, ly + 4, 10, hy - ly + 8, 4, COL.steel);
    celBox(c, lx, hy, 64, 26, 9, primed ? '#D9432F' : '#6B5A70', { shadowFrac: 0.35 });
    txt(c, primed ? 'PULL' : 'LOCKED', lx + 4, hy, 56, 26, { size: 12, weight: 900, align: 'center' });
    txt(c, 'LAUNCH LEVER', lx - 14, py + ph - 24, 92, 16, { size: 10, weight: 800, align: 'center', color: '#D9CFE6' });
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
