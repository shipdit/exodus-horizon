// 63-hangar: the hangar scene and the grid editor (drag, rotate with R, red invalid cells, live stats).
const hg = { held: null, tab: 0, scroll: 0, dirty: true, st: null, an: null, sparks: [], hoverPart: -1, hoverInv: null, msg: '', msgT: 0, bg: null, bgPx: 0, tHold: 0, flourish: 0, pressCell: null, pressT: 0 };
const HG = { gx: 196, gy: 52, gw: 568, gh: 364 };

function hgGrid() { return gridGet(state.save.chassis); }
function hgRefresh() { hg.st = computeStats(); hg.an = hg.st.an; hg.dirty = false; state.ui.titleBody = null; }
// The rig is shown at x2 (a block = 24 art px = 36 logical px), centred over the lift pad.
function hgCell(G) { return 36; }
function hgOrigin(G) { const R = RIGS[G.ch]; return [Math.round((480 - R.w * 1.5) / 3) * 3, Math.round((396 - R.ground * 3) / 3) * 3]; } // logical top-left of the rig canvas
function hgSlotAt(G, lx, ly, slack) { // socket under a logical point (or the nearest within slack px)
  const o = hgOrigin(G), L = gridL(G); let best = null, bd = slack || 0.01;
  for (const q of L.slots) { const x = o[0] + q.x * 3, y = o[1] + q.y * 3; if (lx >= x && lx < x + 36 && ly >= y && ly < y + 36) return q; const d = Math.hypot(lx - x - 18, ly - y - 18) - 18; if (slack && d < bd) { bd = d; best = q; } }
  return best;
}
function hgSpark(x, y, n) { for (let i = 0; i < n; i++) hg.sparks.push({ x: x, y: y, vx: vr(-120, 120), vy: vr(-180, -20), t: vr(0.25, 0.6), c: vrand() < 0.5 ? COL.amber : COL.white }); if (hg.sparks.length > 120) hg.sparks.splice(0, hg.sparks.length - 120); }
function hgInvList() {
  const out = [], cps = [];
  for (const id of PART_IDS) { if (!partOwned(id)) continue; if (PARTS[id].cat === 'core') { if (hg.tab === 0 || hg.tab === 3) cps.push(id); continue; } const sl = PARTS[id].slot; if (hg.tab === 1 && sl !== 'int' && sl !== 'ext') continue; if (hg.tab === 2 && (sl === 'int' || sl === 'ext' || sl === 'cockpit')) continue; if (hg.tab === 3) continue; out.push(id); }
  return out.concat(cps); // cockpits list after the blocks
}

// Original pilot: helmet with a cyan visor, goggles pushed up, scarf.
function drawPilot(c, x, y, s, t) {
  const P = curPaint(), bob = motionOK() ? Math.sin(t * 2) * s * 0.012 : 0;
  c.save(); c.translate(x, y + bob);
  // scarf tail
  c.fillStyle = COL.magenta; c.beginPath(); c.moveTo(-s * 0.18, s * 0.26); c.quadraticCurveTo(-s * 0.5, s * 0.2 + (motionOK() ? Math.sin(t * 3) * s * 0.04 : 0), -s * 0.62, s * 0.36); c.lineTo(-s * 0.5, s * 0.46); c.quadraticCurveTo(-s * 0.36, s * 0.34, -s * 0.12, s * 0.4); c.closePath(); c.fill(); ink(c, 2);
  // shoulders
  celBox(c, -s * 0.36, s * 0.3, s * 0.72, s * 0.3, s * 0.1, '#5A6478', { shadowFrac: 0.4 });
  // scarf wrap
  celBox(c, -s * 0.24, s * 0.2, s * 0.48, s * 0.16, s * 0.07, COL.magenta, { shadowFrac: 0.4 });
  // face
  c.fillStyle = '#E9B48A'; rr(c, -s * 0.2, -s * 0.12, s * 0.4, s * 0.36, s * 0.12); c.fill(); ink(c, 2);
  c.fillStyle = '#C98E66'; c.fillRect(-s * 0.18, s * 0.12, s * 0.36, s * 0.07);
  c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(0, s * 0.1, s * 0.07, 0.2, Math.PI - 0.2); c.stroke();
  // helmet
  c.fillStyle = P.main; c.beginPath(); c.arc(0, -s * 0.1, s * 0.3, Math.PI, 0); c.lineTo(s * 0.3, s * 0.04); c.lineTo(s * 0.2, s * 0.04); c.lineTo(s * 0.2, -s * 0.06); c.lineTo(-s * 0.2, -s * 0.06); c.lineTo(-s * 0.2, s * 0.04); c.lineTo(-s * 0.3, s * 0.04); c.closePath(); c.fill(); ink(c, 2);
  c.fillStyle = P.hi; c.beginPath(); c.arc(-s * 0.08, -s * 0.2, s * 0.1, Math.PI * 1.1, Math.PI * 1.7); c.lineTo(-s * 0.08, -s * 0.2); c.fill();
  c.fillStyle = P.accent; c.fillRect(-s * 0.03, -s * 0.4, s * 0.06, s * 0.16);
  // cyan visor
  rr(c, -s * 0.2, -s * 0.07, s * 0.4, s * 0.13, s * 0.05); c.fillStyle = COL.cyan; c.fill(); ink(c, 2);
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(-s * 0.15, -s * 0.05, s * 0.14, s * 0.03);
  // goggles pushed up
  for (let i = -1; i <= 1; i += 2) celCircle(c, i * s * 0.11, -s * 0.24, s * 0.075, COL.amber, { ink: 1.5 });
  c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-s * 0.03, -s * 0.24); c.lineTo(s * 0.03, -s * 0.24); c.stroke();
  c.restore();
}
// Boxy crew bot: face plate, two eyes.
function drawCrewBot(c, x, y, s, t, k) {
  const bob = motionOK() ? Math.sin(t * 2.2 + k) * 2 : 0, blink = ((t * 0.7 + k) % 3) < 0.12;
  celBox(c, x - s * 0.34, y - s * 0.5 + bob, s * 0.68, s * 0.56, 4, k % 2 ? '#C9A24B' : '#7FA8B8');
  celBox(c, x - s * 0.26, y - s * 0.42 + bob, s * 0.52, s * 0.26, 3, '#14110F', { hiFrac: 0, shadowFrac: 0, ink: 1.5 });
  c.fillStyle = COL.cyan; if (blink) { c.fillRect(x - s * 0.17, y - s * 0.3 + bob, s * 0.12, 2); c.fillRect(x + s * 0.05, y - s * 0.3 + bob, s * 0.12, 2); }
  else { c.beginPath(); c.arc(x - s * 0.11, y - s * 0.29 + bob, s * 0.055, 0, TAU); c.arc(x + s * 0.11, y - s * 0.29 + bob, s * 0.055, 0, TAU); c.fill(); }
  c.strokeStyle = COL.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x - s * 0.2, y + s * 0.06 + bob); c.lineTo(x - s * 0.2, y + s * 0.26); c.moveTo(x + s * 0.2, y + s * 0.06 + bob); c.lineTo(x + s * 0.2, y + s * 0.26); c.stroke();
  c.fillStyle = COL.ink; c.fillRect(x - s * 0.3, y + s * 0.24, s * 0.2, 4); c.fillRect(x + s * 0.1, y + s * 0.24, s * 0.2, 4);
  c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - s * 0.5 + bob); c.lineTo(x, y - s * 0.66 + bob); c.stroke(); celCircle(c, x, y - s * 0.68 + bob, 3, COL.amber, { ink: 1.2 });
}
function hgBakeBg() {
  const s = Math.min(2, view.px), cv = makeCanvas(CFG.W * s, CFG.H * s), c = cv.getContext('2d'); c.scale(s, s);
  c.fillStyle = '#2E2622'; c.fillRect(0, 0, CFG.W, CFG.H);
  // back wall panels + girders
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#3B302A' : '#342B26'; c.fillRect(i * 80, 0, 80, 430); }
  c.fillStyle = '#241D1A'; for (let i = 0; i <= 12; i++) c.fillRect(i * 80 - 4, 0, 8, 430);
  c.fillStyle = '#4A4440'; c.fillRect(0, 44, CFG.W, 10); c.fillStyle = '#241D1A'; c.fillRect(0, 54, CFG.W, 3);
  // bay door to the dunes
  const g = c.createLinearGradient(0, 70, 0, 400); g.addColorStop(0, COL.sky2); g.addColorStop(0.6, COL.sky1); g.addColorStop(1, COL.sky0);
  rr(c, 300, 74, 350, 330, 10); c.fillStyle = g; c.fill();
  c.save(); rr(c, 300, 74, 350, 330, 10); c.clip();
  c.fillStyle = '#FFE9A8'; c.beginPath(); c.arc(540, 250, 46, 0, TAU); c.fill();
  c.fillStyle = COL.duneShadow; c.beginPath(); c.moveTo(300, 404); for (let x = 300; x <= 650; x += 10) c.lineTo(x, 340 + Math.sin(x / 60) * 14); c.lineTo(650, 404); c.fill();
  c.fillStyle = COL.sand; c.beginPath(); c.moveTo(300, 404); for (let x = 300; x <= 650; x += 10) c.lineTo(x, 368 + Math.sin(x / 85 + 2) * 12); c.lineTo(650, 404); c.fill();
  c.restore(); rr(c, 300, 74, 350, 330, 10); ink(c, 3);
  c.fillStyle = COL.amber; for (let i = 0; i < 18; i++) if (i % 2) c.fillRect(300 + i * 19.4, 64, 19.4, 8);
  // floor
  c.fillStyle = '#5E5852'; c.fillRect(0, 404, CFG.W, 136); c.fillStyle = '#7A726A'; c.fillRect(0, 404, CFG.W, 6); c.fillStyle = '#4A4440'; c.fillRect(0, 470, CFG.W, 70);
  c.strokeStyle = '#4A4440'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 14; i++) { c.moveTo(i * 80 - 60, 404); c.lineTo(i * 80 - 140, 540); } c.stroke();
  // hydraulic lift pad
  celBox(c, 250, 392, 450, 20, 5, '#7A726A', { shadowFrac: 0.4 });
  c.fillStyle = COL.amber; for (let i = 0; i < 22; i++) if (i % 2) c.fillRect(254 + i * 20.2, 404, 20.2, 5);
  for (let i = 0; i < 2; i++) { const x = 300 + i * 330; celBox(c, x, 410, 22, 34, 3, '#9A9186'); celBox(c, x - 8, 438, 38, 12, 3, '#5E5852'); }
  // tool racks
  for (let i = 0; i < 2; i++) { const x = i ? 660 : 236; celBox(c, x, 130, 54, 120, 4, '#4A4440', { shadowFrac: 0.2 }); c.fillStyle = COL.steel; for (let k = 0; k < 4; k++) c.fillRect(x + 8, 144 + k * 26, 38, 6); }
  return cv;
}

MODES.hangar = {
  enter: function () { hg.held = null; hg.dirty = true; hg.scroll = 0; hg.msg = ''; state.run = null; engineUpdate(0, 0, false, false, false); if (typeof marketOnHangar === 'function') marketOnHangar(); },
  exit: function () { hgDropHeld(true); hgRefresh(); writeSave(); },
  update: function (dt) {
    if (hg.dirty) hgRefresh();
    for (let i = hg.sparks.length - 1; i >= 0; i--) { const p = hg.sparks[i]; p.t -= dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t <= 0) hg.sparks.splice(i, 1); }
    if (hg.msgT > 0) hg.msgT -= dt;
    if (state.ui.overlay) return;
    if (hit('KeyR') && hg.held && PARTS[hg.held.id].cat !== 'core') { hg.held.rot = (hg.held.rot + 1) & 3; sfx('tick'); }
    if ((input.mouse.rpressed || hit('Delete') || hit('Backspace') || hit('KeyX')) && hg.held) { hg.held = null; sfx('tick'); }
    if (hit('Escape')) { if (hg.held) hgDropHeld(true); else setMode('title'); return; }
    if (hit('Space') && !hg.held) { hangarLaunch(); return; }
    // hold T for the transformation flourish
    if (key('KeyT')) { hg.tHold += dt; if (hg.tHold >= 3 && hg.flourish <= 0) { hg.flourish = 2.4; hg.tHold = 0; if (typeof onFlourish === 'function') onFlourish(); sfx('hiss'); sfx('clunk'); } } else hg.tHold = 0;
    if (hg.flourish > 0) { const was = hg.flourish; hg.flourish -= dt; if (was > 1.2 && hg.flourish <= 1.2) { sfx('hiss'); sfx('clunk'); } }
    const lst = hgInvList(), maxScroll = Math.max(0, lst.length - 7);
    if (inBox(10, 52, 216, 424) && input.mouse.wheel) hg.scroll = clamp(hg.scroll + input.mouse.wheel, 0, maxScroll);
    hg.scroll = clamp(hg.scroll, 0, maxScroll);
  },
  draw: function (c, dt) {
    if (hg.dirty || !hg.st) hgRefresh();
    if (!hg.bg || hg.bgPx !== view.px) { hg.bg = hgBakeBg(); hg.bgPx = view.px; }
    c.drawImage(hg.bg, 0, 0, CFG.W, CFG.H);
    const t = state.t;
    drawCrewBot(c, 262, 380, 44, t, 0); drawCrewBot(c, 690, 380, 40, t, 1);
    drawHangarGrid(c, t);
    for (const p of hg.sparks) { c.globalAlpha = clamp(p.t * 4, 0, 1); c.fillStyle = p.c; c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); } c.globalAlpha = 1;
    drawHangarInventory(c);
    drawHangarStats(c, t);
    drawHangarBars(c);
    drawVersionStamp(c);
  },
};
function hangarLaunch() {
  if (hg.held) return;
  writeSave(); sfx('clunk');
  setMode('launch', { startX: state.save.dropPoint || 0 });
}
function hgDropHeld(restore) {
  const h = hg.held; if (!h) return;
  if (restore && h.from) { const G = hgGrid(); if (gridCheck(G, h.id, h.from.x, h.from.y, h.from.rot).ok) G.parts.push({ id: h.id, x: h.from.x, y: h.from.y, rot: h.from.rot }); }
  hg.held = null; hg.dirty = true;
}

function drawHangarGrid(c, t) {
  const G = hgGrid(), L = gridL(G), R = RIGS[G.ch], o = hgOrigin(G), ox = o[0], oy = o[1], ch = G.ch, AX = A(ox), AY = A(oy), m = input.mouse, B2 = BK * 2;
  const fl = hg.flourish > 0 && motionOK() ? Math.sin(Math.PI * (1 - hg.flourish / 2.4)) : 0;
  const key = JSON.stringify(G.parts) + '|' + gridStep() + '|' + (state.save.paint | 0) + '|' + (fl > 0 ? 'f' : '');
  if (hg.bodyKey !== key) { hg.bodyKey = key; hg.body = bakeBodyOf(G, fl > 0); }
  const occ = hg.an.occ; hg.hoverPart = -1;
  const over = !state.ui.overlay ? hgSlotAt(G, m.x, m.y) : null;
  if (over && !hg.held && occ[over.gy][over.gx] >= 0) hg.hoverPart = occ[over.gy][over.gx];
  // where the held block would land: the socket under its first cell
  let heldChk = null, hx = 0, hy = 0, near = false; const hb = hg.held ? partBox(hg.held.id, hg.held.rot) : null;
  if (hg.held && !state.ui.overlay) {
    const c0 = partCells(hg.held.id, hg.held.rot)[0]; // the block is held by its centre; find the socket under its first cell
    const q = hgSlotAt(G, m.x + (c0[0] - (hb[0] - 1) / 2) * 36, m.y + (c0[1] - (hb[1] - 1) / 2) * 36, 22);
    if (q) { near = true; hx = q.gx - c0[0]; hy = q.gy - c0[1]; heldChk = gridCheck(G, hg.held.id, hx, hy, hg.held.rot, PARTS[hg.held.id].cat === 'core' ? 0 : undefined); }
  }
  const hs = hg.held ? PARTS[hg.held.id].slot : null;
  art(c, function (cc) {
    drawMechPreview(cc, ch, AX + R.ox * 2, AY + R.oy * 2, 2, hg.body, t * 0.5);
    if (fl > 0) for (const p of G.parts) { // transformation flourish: mount-fitted parts fold outward and back
      if (partInHull(p.id)) continue; const px = rigPartPx(ch, gridStep(), p); if (!px) continue;
      const bw = partBox(p.id, p.rot), dx = px[0] + bw[0] * 6 - R.ox, dy = px[1] + bw[1] * 6 - (R.oy - 20), d = Math.hypot(dx, dy) || 1;
      drawPartPx(cc, p.id, AX + (px[0] + bw[0] * partPad(p.id) + Math.round(dx / d * fl * 8)) * 2, AY + (px[1] + bw[1] * partPad(p.id) + Math.round(dy / d * fl * 8)) * 2, p.rot, 2);
    }
    if (hs) { cc.globalAlpha = 0.4; for (const q of L.slots) { if (occ[q.gy][q.gx] >= 0) continue; const ok = hs === 'front' ? q.k === 'f' : hs === 'rear' ? q.k === 'r' : hs === 'top' ? q.k === 't' : true; if (ok) pr(cc, AX + q.x * 2 + 2, AY + q.y * 2 + 2, B2 - 4, B2 - 4, K.cy); } cc.globalAlpha = 1; }
    if (hg.hoverPart > 0) { const p = G.parts[hg.hoverPart]; for (const k of partCells(p.id, p.rot)) for (const q of L.slots) if (q.gx === p.x + k[0] && q.gy === p.y + k[1]) { const X = AX + q.x * 2, Y = AY + q.y * 2; pr(cc, X, Y, B2, 1, K.wh); pr(cc, X, Y + B2 - 1, B2, 1, K.wh); pr(cc, X, Y, 1, B2, K.wh); pr(cc, X + B2 - 1, Y, 1, B2, K.wh); } }
    if (hg.held) {
      if (near) {
        cc.globalAlpha = 0.5; for (const k of heldChk.cells) for (const q of L.slots) if (q.gx === k[0] && q.gy === k[1]) pr(cc, AX + q.x * 2 + 1, AY + q.y * 2 + 1, B2 - 2, B2 - 2, (k[2] || !heldChk.ok) ? K.red : K.ok);
        cc.globalAlpha = 0.95; const c0 = partCells(hg.held.id, hg.held.rot)[0]; let q0 = null; for (const q of L.slots) if (q.gx === hx + c0[0] && q.gy === hy + c0[1]) q0 = q;
        if (q0) drawPartPx(cc, hg.held.id, AX + (q0.x - c0[0] * BK + hb[0] * partPad(hg.held.id)) * 2, AY + (q0.y - c0[1] * BK + hb[1] * partPad(hg.held.id)) * 2, hg.held.rot, 2); cc.globalAlpha = 1;
      } else { cc.globalAlpha = 0.95; drawPartPx(cc, hg.held.id, Math.round(A(m.x) - hb[0] * partCS(hg.held.id)), Math.round(A(m.y) - hb[1] * partCS(hg.held.id)), hg.held.rot, 2); cc.globalAlpha = 1; }
    }
  });
  // placing / picking
  if (hg.held) {
    if (near) {
      if (!heldChk.ok) { hg.msg = heldChk.reason; hg.msgT = 0.2; }
      const wantPlace = (m.pressed && !m.used) || (m.released && hg.pressCell && (hg.pressCell[0] !== hx || hg.pressCell[1] !== hy) && state.t - hg.pressT > 0.18);
      if (wantPlace) {
        m.used = true;
        if (heldChk.ok) { if (PARTS[hg.held.id].cat === 'core') { const ck = cockpitSet(G, hg.held.id, hx, hy); if (ck.stowed) { hg.msg = 'Stowed ' + ck.stowed + ' block' + (ck.stowed > 1 ? 's' : '') + ' to make room for the cockpit.'; hg.msgT = 2.5; } } else G.parts.push({ id: hg.held.id, x: hx, y: hy, rot: hg.held.rot }); hg.held = null; hg.dirty = true; sfx('place'); sfx('weld'); hgSpark(m.x, m.y, 16); }
        else sfx('deny');
      }
    } else if (m.pressed && !m.used && inBox(HG.gx, HG.gy, HG.gw, HG.gh)) { m.used = true; hg.held = null; sfx('tick'); }
    if (m.released) hg.pressCell = null;
  } else if (over && m.pressed && !m.used && hg.hoverPart === 0) {
    m.used = true; hg.held = { id: G.parts[0].id, rot: 0, from: null }; hg.pressCell = [over.gx, over.gy]; hg.pressT = state.t; sfx('tick');
    hg.msg = 'Move it inside the ◆ bay, or pick another cockpit from the CAB tab. A rig always keeps one.'; hg.msgT = 2.2;
  } else if (over && m.pressed && !m.used && hg.hoverPart > 0) {
    m.used = true; const p = gridRemove(G, hg.hoverPart);
    hg.held = { id: p.id, rot: p.rot, from: { x: p.x, y: p.y, rot: p.rot } }; hg.dirty = true; hg.hoverPart = -1;
    hg.pressCell = [p.x, p.y]; hg.pressT = state.t; sfx('tick');
  }
  // info line: invalid reason, hovered part, or the default hint
  let info = '', col = COL.white;
  if (hg.msgT > 0 && hg.msg) { info = hg.msg; col = COL.red; }
  else if (hg.held) { info = PARTS[hg.held.id].name + ' — ' + SLOT_NAME[PARTS[hg.held.id].slot] + '. R rotates · click to place · right-click to stow'; col = COL.cyan; }
  else { const hid = hg.hoverPart >= 0 ? G.parts[hg.hoverPart].id : hg.hoverInv; if (hid) { const d = PARTS[hid]; info = d.name + ' [' + CAT_NAME[d.cat] + ' · ' + SLOT_NAME[d.slot] + ' · ' + d.hp + ' HP' + (d.w > 0 ? ' · ' + d.w + ' W' : '') + '] ' + d.desc; } else info = 'Click a block, then a socket. Any block fits any socket; thrusters need ◀, plows ▶, fins ▲, the cockpit goes in the ◆ bay.'; }
  uiPanel(c, 196, 424, 568, 44, { fill: '#2E2622' });
  txt(c, info, 206, 426, 548, 40, { size: 13, align: 'center', color: col, wrap: true });
}

function drawHangarInventory(c) {
  uiPanel(c, 10, 52, 180, 424);
  const tabs = ['ALL', 'HULL', 'MOUNT', 'CAB'];
  const tx = [16, 52, 94, 146], tw = [34, 40, 50, 38];
  for (let i = 0; i < 4; i++) if (uiButton(c, tabs[i], tx[i], 58, tw[i], 20, { size: 9, fill: hg.tab === i ? '#9C4E28' : '#4A4440', r: 4 })) { hg.tab = i; hg.scroll = 0; }
  const lst = hgInvList(), G = hgGrid(); hg.hoverInv = null;
  const counts = {}; for (const p of G.parts) counts[p.id] = (counts[p.id] || 0) + 1;
  for (let k = 0; k < 7; k++) {
    const id = lst[hg.scroll + k]; if (!id) break;
    const d = PARTS[id], y = 86 + k * 50, hov = inBox(16, y, 168, 44) && !state.ui.overlay;
    celBox(c, 16, y, 168, 44, 5, hov ? '#4A4440' : '#3B302A', { shadowFrac: 0.12, hiFrac: 0.03, ink: 1.5 });
    c.fillStyle = CAT_COL[d.cat]; c.fillRect(18, y + 4, 4, 36);
    drawPartIcon(c, id, 26, y + 4, 36);
    txt(c, d.name, 66, y + 3, 114, 20, { size: 12, weight: 800 });
    txt(c, CAT_NAME[d.cat] + (d.slot === 'rear' ? ' · ◀' : d.slot === 'front' ? ' · ▶' : d.slot === 'top' ? ' · ▲' : d.slot === 'cockpit' ? ' · ◆' : ''), 66, y + 22, 72, 16, { size: 9, color: '#9A9186', weight: 600 });
    const isCp = d.cat === 'core', lim = partLimit(id), used = (counts[id] || 0) + (hg.held && hg.held.id === id ? 1 : 0), spare = isCp || lim > 900 || used < lim;
    txt(c, isCp ? (G.parts[0].id === id ? 'FITTED' : SHAPES[d.shape].length + ' ◆') : lim > 900 ? '×' + (counts[id] || 0) + ' ∞' : (counts[id] || 0) + '/' + lim, 140, y + 22, 40, 16, { size: isCp ? 9 : 11, font: 'mono', align: 'right', color: isCp && G.parts[0].id === id ? COL.cyan : spare ? COL.amber : '#7A726A' });
    if (hov) { hg.hoverInv = id; if (clicked(16, y, 168, 44)) { if (spare) { hg.held = { id: id, rot: 0, from: null }; hg.pressCell = null; sfx('tick'); } else { hg.msg = 'No spare ' + d.name + '. Its blueprint in the Market gives unlimited copies.'; hg.msgT = 2.5; sfx('deny'); } } }
  }
  if (lst.length > 7) {
    if (uiButton(c, '▲', 134, 442, 24, 26, { size: 11, r: 4, disabled: hg.scroll <= 0 })) hg.scroll--;
    if (uiButton(c, '▼', 160, 442, 24, 26, { size: 11, r: 4, disabled: hg.scroll >= lst.length - 7 })) hg.scroll++;
    txt(c, (hg.scroll + 1) + '–' + Math.min(lst.length, hg.scroll + 7) + ' of ' + lst.length, 20, 442, 110, 26, { size: 10, color: '#9A9186' });
  }
}

function hgStatRow(c, y, label, val, col) {
  txt(c, label, 780, y, 76, 16, { size: 10, color: '#BDB3A4', weight: 600 });
  txt(c, val, 856, y, 86, 16, { size: 11, font: 'mono', align: 'right', color: col || COL.white });
}
function drawHangarStats(c, t) {
  const s = state.save, st = hg.st, C = CHASSIS[s.chassis], LY = chassisLayout(s.chassis, gridStep());
  uiPanel(c, 770, 52, 180, 424);
  celBox(c, 778, 60, 46, 46, 6, '#1F3B3A', { hiFrac: 0, shadowFrac: 0 });
  c.save(); rr(c, 780, 62, 42, 42, 4); c.clip(); drawPilot(c, 801, 86, 44, t); c.restore();
  txt(c, C.name, 830, 58, 114, 20, { size: 13, weight: 900, italic: true, color: COL.amber });
  txt(c, C.sub + ' · ' + LY.slots.length + ' sockets', 830, 78, 114, 13, { size: 9, color: COL.cyan, weight: 800 });
  if (uiButton(c, '◀', 830, 92, 26, 20, { size: 10, r: 4 })) hgSwapChassis(-1);
  if (uiButton(c, '▶', 860, 92, 26, 20, { size: 10, r: 4 })) hgSwapChassis(1);
  txt(c, PARTS[hgGrid().parts[0].id].name, 889, 88, 56, 28, { size: 9, weight: 800, color: COL.cyan, wrap: true });
  txt(c, C.blurb, 780, 118, 162, 52, { size: 10, color: '#DED3BF', wrap: true, weight: 600, valign: 'top' });
  let y = 174;
  hgStatRow(c, y, 'TOP SPEED', st.topSpeed.toFixed(1) + ' m/s'); y += 16;
  hgStatRow(c, y, 'TORQUE', st.torque.toFixed(1)); y += 16;
  hgStatRow(c, y, 'FUEL', st.fuelMax.toFixed(0), COL.amber); y += 16;
  hgStatRow(c, y, 'POWER', Math.round(st.draw) + ' / ' + Math.round(st.supply) + ' W', st.draw > st.supply ? COL.red : COL.green); y += 16;
  hgStatRow(c, y, 'VENTING', Math.round(st.vent * 100) + '%'); y += 16;
  hgStatRow(c, y, 'CAPACITOR', st.capMax.toFixed(0), COL.cyan); y += 16;
  hgStatRow(c, y, 'AIR THRUST', st.thrustUnits.toFixed(1)); y += 16;
  hgStatRow(c, y, 'GLIDE LIFT', '×' + (st.lift / CFG.BASE.lift).toFixed(1)); y += 16;
  hgStatRow(c, y, 'REPAIR', st.repair.toFixed(1) + ' HP/s', COL.green); y += 16;
  hgStatRow(c, y, 'CORE / DRIVE', Math.round(st.coreHp) + ' / ' + Math.round(st.driveHp)); y += 20;
  const an = st.an;
  txt(c, 'SYNERGIES ' + an.syn.length, 780, y, 162, 15, { size: 10, weight: 900, color: COL.cyan }); y += 15;
  for (let i = 0; i < Math.min(3, an.syn.length); i++) { txt(c, '+ ' + an.syn[i], 780, y, 162, 22, { size: 9, color: '#9FF4F7', wrap: true, weight: 600 }); y += 22; }
  if (an.syn.length > 3) { txt(c, '… and ' + (an.syn.length - 3) + ' more', 780, y, 162, 12, { size: 9, color: '#9FF4F7', weight: 600 }); y += 13; }
  if (!an.syn.length) { txt(c, 'Put coolers by reactors, tanks by engines, capacitors by thrusters.', 780, y, 162, 24, { size: 9, color: '#9A9186', wrap: true, weight: 600 }); y += 26; }
  for (let i = 0; i < Math.min(2, an.warn.length); i++) { if (y > 436) break; txt(c, '! ' + an.warn[i], 780, y, 162, 34, { size: 9, color: COL.amber, wrap: true, weight: 700 }); y += 34; }
}
function hgSwapChassis(dir) {
  const s = state.save; hgDropHeld(true);
  let i = CHASSIS_ORDER.indexOf(s.chassis);
  const N = CHASSIS_ORDER.length;
  for (let k = 0; k < N; k++) {
    i = (i + dir + N) % N; const id = CHASSIS_ORDER[i];
    if (DEV || s.chassisUnlocked[id]) { s.chassis = id; hg.dirty = true; sfx('clunk'); return; }
  }
  hg.msg = 'Locked chassis: ' + CHASSIS_ORDER.filter(function (id) { return !s.chassisUnlocked[id]; }).map(function (id) { return CHASSIS[id].name + ' (' + CHASSIS[id].unlock + ')'; }).join(' · '); hg.msgT = 3.5; sfx('deny');
}
function drawHangarBars(c) {
  // top bar
  c.fillStyle = 'rgba(30,26,36,0.88)'; c.fillRect(0, 0, CFG.W, 44); c.fillStyle = COL.amber; c.fillRect(0, 44, CFG.W, 2);
  txt(c, 'HANGAR · BAY 85', 14, 6, 220, 32, { size: 20, weight: 900, italic: true });
  if (typeof drawResources === 'function') drawResources(c, 250, 8);
  // bottom bar
  const y = 480, btn = [];
  if (MODES.market) btn.push(['MARKET', 'market']);
  if (typeof openUpgrades === 'function') btn.push(['UPGRADES', 'upg']);
  if (typeof openContracts === 'function') btn.push(['CONTRACTS', 'con']);
  if (typeof openFame === 'function') btn.push(['HALL OF FAME', 'fame']);
  if (typeof openPaint === 'function') btn.push(['PAINT', 'paint']);
  if (typeof openSettings === 'function') btn.push(['SETTINGS', 'set']);
  let x = 10; const bw = btn.length > 5 ? 112 : 122;
  for (const b of btn) {
    const badge = (b[1] === 'upg' && typeof upgAffordable === 'function' && upgAffordable()) || (b[1] === 'con' && typeof contractsBadge === 'function' && contractsBadge());
    if (uiButton(c, b[0], x, y, bw, 36, { size: 13, disabled: !!hg.held })) {
      if (b[1] === 'market') setMode('market'); else if (b[1] === 'upg') openUpgrades(); else if (b[1] === 'con') openContracts(); else if (b[1] === 'fame') openFame(); else if (b[1] === 'paint') openPaint(); else openSettings();
    }
    if (badge) celCircle(c, x + bw - 6, y + 6, 6, COL.amber, { ink: 1.5 });
    x += bw + 6;
  }
  if (uiButton(c, 'LAUNCH ▶  SPACE', 760, y - 2, 190, 42, { size: 17, fill: '#9C4E28', disabled: !!hg.held })) hangarLaunch();
  // drop point: every breached boss leaves a beacon to launch from
  const bs = state.save.beacons;
  if (bs && bs.length > 1) {
    bs.sort(function (a, b) { return a - b; });
    const cur = state.save.dropPoint || 0, i = Math.max(0, bs.indexOf(cur)), step = function (d) { state.save.dropPoint = bs[(i + d + bs.length) % bs.length]; sfx('tick'); };
    if (uiButton(c, '◀', 760, 523, 20, 15, { size: 9, disabled: !!hg.held })) step(-1);
    if (uiButton(c, '▶', 930, 523, 20, 15, { size: 9, disabled: !!hg.held })) step(1);
    txt(c, cur ? 'DROP: ACT ' + ['I', 'II', 'III', 'IV', 'V'][actAt(cur)] + ' BEACON · ' + cur + ' m' : 'DROP: HANGAR DECK · 0 m', 782, 523, 146, 15, { size: 10, align: 'center', weight: 800, color: COL.cyan });
  }
}
