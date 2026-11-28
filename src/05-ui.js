// 05-ui: immediate-mode widgets (panel, button, slider, toggle). All text goes through fitText.
const MODES = {};
function setMode(m, arg) {
  const prev = state.mode;
  if (MODES[prev] && MODES[prev].exit) MODES[prev].exit(m);
  state.mode = m; state.modeT = 0; state.prevMode = prev;
  if (MODES[m] && MODES[m].enter) MODES[m].enter(prev, arg);
}

function uiPanel(c, x, y, w, h, o) {
  o = o || {};
  celBox(c, x, y, w, h, o.r == null ? 8 : o.r, o.fill || COL.panel, { shadow: o.shadow || shade(o.fill || COL.panel, -0.3), hi: o.hi || COL.panelHi, hiFrac: o.hiFrac == null ? 0.02 : o.hiFrac, shadowFrac: o.shadowFrac == null ? 0.12 : o.shadowFrac });
}
// Returns true when clicked (or its hotkey was pressed).
function uiButton(c, label, x, y, w, h, o) {
  o = o || {};
  const dis = !!o.disabled, hov = !dis && inBox(x, y, w, h);
  const base = o.fill || COL.hull;
  const fill = dis ? '#4A4440' : hov ? shade(base, 0.18) : base;
  const press = hov && input.mouse.down ? 1 : 0;
  celBox(c, x, y + press, w, h, o.r == null ? 6 : o.r, fill, { shadowFrac: 0.3 });
  const pad = Math.min(6, w * 0.12);
  txt(c, label, x + pad, y + press, w - pad * 2, h, { size: o.size || 15, align: 'center', color: dis ? '#9A9186' : (o.color || COL.white), weight: 800, italic: o.italic });
  if (hov && !state.ui.hov) state.ui.hov = label;
  let go = false;
  if (!dis && clicked(x, y, w, h)) go = true;
  if (!dis && o.key && hit(o.key)) go = true;
  if (go) sfx(o.sfx || 'tick');
  else if (dis && clicked(x, y, w, h)) sfx('deny');
  return go;
}
function uiToggle(c, label, x, y, w, h, on, o) {
  const hov = inBox(x, y, w, h);
  txt(c, label, x, y, w - 56, h, { size: 14, color: hov ? COL.white : '#DED3BF' });
  const bx = x + w - 48, by = y + h / 2 - 10;
  celBox(c, bx, by, 44, 20, 10, on ? COL.cyan : '#4A4440', { shadowFrac: 0.3 });
  celCircle(c, bx + (on ? 33 : 11), by + 10, 7, COL.white);
  if (clicked(x, y, w, h)) { sfx('sw', on ? 0 : 1); return true; }
  return false;
}
// Returns the new value while dragging, else null.
function uiSlider(c, id, label, x, y, w, h, v, min, max, o) {
  o = o || {};
  const lw = o.labelW || 130, tx = x + lw, tw = w - lw - 52;
  txt(c, label, x, y, lw - 6, h, { size: 14, color: '#DED3BF' });
  celBox(c, tx, y + h / 2 - 4, tw, 8, 4, '#4A4440', { shadowFrac: 0.4, hiFrac: 0 });
  const f = clamp((v - min) / (max - min), 0, 1);
  celBox(c, tx, y + h / 2 - 4, Math.max(8, tw * f), 8, 4, o.col || COL.amber, { shadowFrac: 0.4 });
  celCircle(c, tx + tw * f, y + h / 2, 8, COL.white);
  txt(c, o.fmt ? o.fmt(v) : Math.round(v * 100) + '%', tx + tw + 8, y, 44, h, { size: 13, font: 'mono', align: 'right', color: COL.cyan });
  const ui = state.ui;
  let fresh = false;
  if (input.mouse.pressed && !input.mouse.used && inBox(tx - 10, y, tw + 20, h)) { ui.drag = id; input.mouse.used = true; fresh = true; }
  if (ui.drag === id) {
    if (!input.mouse.down) { ui.drag = null; if (!fresh) return null; } // a quick click still sets the value
    let nv = min + clamp((input.mouse.x - tx) / tw, 0, 1) * (max - min);
    if (o.step) nv = Math.round(nv / o.step) * o.step;
    return nv;
  }
  return null;
}
function drawToasts(c, dt) {
  let y = 74;
  for (let i = state.toasts.length - 1; i >= 0; i--) {
    const t = state.toasts[i]; t.t -= dt;
    if (t.t <= 0) { state.toasts.splice(i, 1); continue; }
  }
  for (const t of state.toasts) {
    const a = clamp(Math.min(t.t, t.t0 - t.t) * 4, 0, 1);
    c.globalAlpha = a; uiPanel(c, CFG.W / 2 - 190, y, 380, 28, { fill: '#2E2622' });
    txt(c, t.msg, CFG.W / 2 - 180, y, 360, 28, { size: 13, align: 'center', color: COL.amber });
    c.globalAlpha = 1; y += 34;
  }
}
function drawVersionStamp(c) {
  txt(c, 'v' + BUILD.version + ' · ' + BUILD.commit + ' · ' + BUILD.built, 8, CFG.H - 20, 300, 14, { size: 10, font: 'mono', color: 'rgba(255,246,228,0.6)', weight: 500 });
}
