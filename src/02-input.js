// 02-input: canvas scaling, keyboard, mouse, and the per-tick control frame (ctl).
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { scale: 1, dpr: 1, cssW: 960, cssH: 540 };

function resizeCanvas() {
  const iw = window.innerWidth || 960, ih = window.innerHeight || 540;
  const s = Math.min(iw / CFG.W, ih / CFG.H);
  view.scale = s; view.cssW = Math.floor(CFG.W * s); view.cssH = Math.floor(CFG.H * s);
  view.dpr = Math.min(window.devicePixelRatio || 1, CFG.DPR_CAP);
  canvas.style.width = view.cssW + 'px'; canvas.style.height = view.cssH + 'px';
  const bw = Math.round(view.cssW * view.dpr), bh = Math.round(view.cssH * view.dpr);
  if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
  view.px = bw / CFG.W; // backing px per logical px
}

const input = {
  keys: {}, pressed: {}, released: {},
  mouse: { x: 0, y: 0, down: false, pressed: false, released: false, used: false, rpressed: false, wheel: 0 },
  virt: null,          // test/policy override: {throttle,down,pitch,jet,mix,blowoff}
  cruise: false, wDownAt: 0,
  anyPressed: false, konami: 0, konamiDone: false, typed: [],
};
// Level-based control frame. The sim detects edges (jet tap, blowoff) itself.
const ctl = { throttle: false, down: false, pitch: 0, jet: false, mix: 1, blowoff: false };

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
const PREVENT = { Space: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, F1: 1, Tab: 1 };

function onKeyDown(e) {
  if (PREVENT[e.code]) e.preventDefault();
  if (e.repeat) return;
  audioInit();
  input.keys[e.code] = true; input.pressed[e.code] = true; input.anyPressed = true;
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.wDownAt = performance.now();
  if (e.code === KONAMI[input.konami]) { input.konami++; if (input.konami === KONAMI.length) { input.konami = 0; input.konamiDone = true; } }
  else input.konami = e.code === KONAMI[0] ? 1 : 0;
}
function onKeyUp(e) {
  input.keys[e.code] = false; input.released[e.code] = true;
  if ((e.code === 'KeyW' || e.code === 'ArrowUp') && performance.now() - input.wDownAt < CFG.CRUISE_TAP_MS && state.mode === 'run') {
    input.cruise = !input.cruise; sfx('tick');
  }
}
function mousePos(e) {
  const r = canvas.getBoundingClientRect();
  input.mouse.x = (e.clientX - r.left) / view.scale; input.mouse.y = (e.clientY - r.top) / view.scale;
}
function initInput() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', function () { input.keys = {}; input.mouse.down = false; });
  canvas.addEventListener('mousemove', mousePos);
  canvas.addEventListener('mousedown', function (e) { audioInit(); mousePos(e); if (e.button === 0) { input.mouse.down = true; input.mouse.pressed = true; input.anyPressed = true; } else if (e.button === 2) input.mouse.rpressed = true; e.preventDefault(); });
  canvas.addEventListener('wheel', function (e) { input.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  window.addEventListener('mouseup', function (e) { if (e.button === 0) { input.mouse.down = false; input.mouse.released = true; } });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
}
function key(c) { return !!input.keys[c]; }
function hit(c) { return !input.block && !!input.pressed[c]; }
function inputEndFrame() {
  input.pressed = {}; input.released = {}; input.anyPressed = false;
  input.mouse.pressed = false; input.mouse.released = false; input.mouse.used = false; input.mouse.rpressed = false; input.mouse.wheel = 0;
}
function inBox(x, y, w, h) { const m = input.mouse; return !input.block && m.x >= x && m.x < x + w && m.y >= y && m.y < y + h; }
// Click consumed once per frame so stacked widgets never double-fire.
function clicked(x, y, w, h) { const m = input.mouse; if (m.pressed && !m.used && inBox(x, y, w, h)) { m.used = true; return true; } return false; }

// Build the control frame from keys (or the virtual override) once per rendered frame.
function buildCtl() {
  const v = input.virt;
  if (v) {
    ctl.throttle = !!v.throttle; ctl.down = !!v.down; ctl.pitch = v.pitch || 0; ctl.jet = !!v.jet;
    if (v.mix != null) ctl.mix = v.mix; ctl.blowoff = !!v.blowoff;
    return;
  }
  if (hit('KeyC')) { input.cruise = !input.cruise; sfx('tick'); }
  const down = key('KeyS') || key('ArrowDown');
  if (down && input.cruise && state.run && state.run.mech.grounded) input.cruise = false;
  ctl.throttle = key('KeyW') || key('ArrowUp') || input.cruise;
  ctl.down = down;
  ctl.pitch = ((key('KeyD') || key('ArrowRight')) ? 1 : 0) - ((key('KeyA') || key('ArrowLeft')) ? 1 : 0);
  ctl.jet = key('Space');
  if (hit('Digit1')) ctl.mix = 0; if (hit('Digit2')) ctl.mix = 1; if (hit('Digit3')) ctl.mix = 2;
  if (hit('KeyQ')) ctl.mix = (ctl.mix + 2) % 3; if (hit('KeyE')) ctl.mix = (ctl.mix + 1) % 3;
  ctl.blowoff = key('KeyF') || !!input.pull; input.pull = false; // the overhead cord sets input.pull
}
function applyPolicyCtl(o) {
  ctl.throttle = !!o.throttle; ctl.down = !!o.down; ctl.pitch = o.pitch || 0; ctl.jet = !!o.jet;
  if (o.mix != null) ctl.mix = o.mix; ctl.blowoff = !!o.blowoff;
}
