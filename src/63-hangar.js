// 63-hangar: the hangar scene and the grid editor (drag, rotate with R, red invalid cells, live stats).
const hg = { held: null, tab: 0, scroll: 0, dirty: true, st: null, an: null, sparks: [], hoverPart: -1, hoverInv: null, msg: '', msgT: 0, bg: null, bgPx: 0, tHold: 0, flourish: 0, pressCell: null, pressT: 0 };
const HG = { gx: 236, gy: 64, gw: 478, gh: 352 };

function hgGrid() { return gridGet(state.save.chassis); }
function hgRefresh() { hg.st = computeStats(); hg.an = hg.st.an; hg.dirty = false; state.ui.titleBody = null; }
function hgClearCells(ch) { return Math.min(CHASSIS[ch].clear / CELL_M, 2.5); } // tall rigs crouch on the lift pad
function hgCell(G) { return 36; } // 24 art px = the native 8 px cell at x3
function hgOrigin(G, S) { const L = gridL(G); return [Math.round((HG.gx + (HG.gw - L.W * S) / 2) / 3) * 3, Math.round((393 - hgClearCells(G.ch) * S - L.H * S) / 3) * 3]; }
function hgSpark(x, y, n) { for (let i = 0; i < n; i++) hg.sparks.push({ x: x, y: y, vx: vr(-120, 120), vy: vr(-180, -20), t: vr(0.25, 0.6), c: vrand() < 0.5 ? COL.amber : COL.white }); if (hg.sparks.length > 120) hg.sparks.splice(0, hg.sparks.length - 120); }
function hgInvList() {
  const out = [];
  for (const id of PART_IDS) { if (!partOwned(id)) continue; const sl = PARTS[id].slot; if (hg.tab === 1 && sl !== 'int') continue; if (hg.tab === 2 && sl === 'int') continue; out.push(id); }
  return out;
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
    if (hit('KeyR') && hg.held) { hg.held.rot = (hg.held.rot + 1) & 3; sfx('tick'); }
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
  const G = hgGrid(), L = gridL(G), S = hgCell(G), o = hgOrigin(G, S), ox = o[0], oy = o[1], TW = L.W, TH = L.H, ch = G.ch, K3 = 3, AC = CS * K3;
  const fl = hg.flourish > 0 && motionOK() ? Math.sin(Math.PI * (1 - hg.flourish / 2.4)) : 0;
  const AX = A(ox), AY = A(oy), m = input.mouse;
  // the rig itself: native pixel sprites at x3 (locomotion behind, then frame, plating, parts)
  const key = JSON.stringify(G.parts) + '|' + gridStep() + '|' + (state.save.paint | 0) + '|' + (fl > 0 ? 'f' : '');
  if (hg.bodyKey !== key) { hg.bodyKey = key; hg.body = bakeBodyOf(G, fl > 0); }
  const gpx = Math.round(hgClearCells(ch) * CS);
  art(c, function (cc) {
    const cv = mechCompose(ch, L, hg.body, gpx, t * 0.5, 0, t, false, t * 9, null, null);
    cc.drawImage(cv, AX + TW * AC / 2 - MECH.OX * K3, AY + TH * AC - MECH.OY * K3, MECH.W * K3, MECH.H * K3);
    if (fl > 0) for (const p of G.parts) { // transformation flourish: edge-mounted parts fold outward and back
      if (PARTS[p.id].slot === 'int' || p.id === 'core') continue; const cx = p.x + 0.5 - TW / 2, cy = p.y + 0.5 - TH / 2, d = Math.hypot(cx, cy) || 1;
      drawPartPx(cc, p.id, AX + p.x * AC + Math.round(cx / d * fl * 7) * K3, AY + p.y * AC + Math.round(cy / d * fl * 7) * K3, p.rot, K3);
    }
  });
  // slot hints while holding a part
  const mcx = Math.floor((m.x - ox) / S), mcy = Math.floor((m.y - oy) / S), over = inGrid(G, mcx, mcy) && !state.ui.overlay;
  const hs = hg.held ? PARTS[hg.held.id].slot : null;
  const occ = hg.an.occ; hg.hoverPart = -1;
  if (over && !hg.held && occ[mcy] && occ[mcy][mcx] >= 0) hg.hoverPart = occ[mcy][mcx];
  let heldChk = null, hx = 0, hy = 0, near = false; const hb = hg.held ? partBox(hg.held.id, hg.held.rot) : null;
  if (hg.held) {
    hx = Math.round((m.x - ox) / S - hb[0] / 2); hy = Math.round((m.y - oy) / S - hb[1] / 2);
    near = m.x > ox - S * 2 && m.x < ox + (TW + 2) * S && m.y > oy - S * 2 && m.y < oy + (TH + 2) * S;
    if (near) heldChk = gridCheck(G, hg.held.id, hx, hy, hg.held.rot);
  }
  art(c, function (cc) {
    if (hs) { cc.globalAlpha = 0.35; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const k = L.t[y][x]; if (!k || k === 'C' || occ[y][x] >= 0) continue; const ok = hs === 'front' ? x === TW - 1 : hs === 'rear' ? x === 0 : hs === 'top' ? y === 0 : true; if (ok) pr(cc, AX + x * AC + 3, AY + y * AC + 3, AC - 5, AC - 5, K.cy); } cc.globalAlpha = 1; }
    if (hg.hoverPart >= 0) { const p = G.parts[hg.hoverPart]; for (const k of partCells(p.id, p.rot)) { const X = AX + (p.x + k[0]) * AC, Y = AY + (p.y + k[1]) * AC; pr(cc, X, Y, AC + 1, 1, K.wh); pr(cc, X, Y + AC, AC + 1, 1, K.wh); pr(cc, X, Y, 1, AC + 1, K.wh); pr(cc, X + AC, Y, 1, AC + 1, K.wh); } }
    if (hg.held) {
      if (near) {
        cc.globalAlpha = 0.5; for (const k of heldChk.cells) pr(cc, AX + k[0] * AC + 1, AY + k[1] * AC + 1, AC - 1, AC - 1, (k[2] || !heldChk.ok) ? K.red : K.ok); cc.globalAlpha = 0.9;
        drawPartPx(cc, hg.held.id, AX + hx * AC, AY + hy * AC, hg.held.rot, K3); cc.globalAlpha = 1;
      } else { cc.globalAlpha = 0.9; drawPartPx(cc, hg.held.id, Math.round(A(m.x) - hb[0] * AC / 2), Math.round(A(m.y) - hb[1] * AC / 2), hg.held.rot, K3); cc.globalAlpha = 1; }
    }
  });
  txt(c, 'REAR', ox - 44, oy + L.core[1] * S + S / 2 - 8, 40, 16, { size: 9, align: 'right', color: 'rgba(255,246,228,0.7)', weight: 800 });
  txt(c, 'FRONT ▶', ox + TW * S + 4, oy + L.core[1] * S + S / 2 - 8, 56, 16, { size: 9, color: 'rgba(255,246,228,0.7)', weight: 800 });
  const lockedHover = !hg.held && !over && L.locked[mcy] && L.locked[mcy][mcx] && !state.ui.overlay;
  // placing / picking
  if (hg.held) {
    if (near) {
      if (!heldChk.ok) { hg.msg = heldChk.reason; hg.msgT = 0.2; }
      const wantPlace = (m.pressed && !m.used) || (m.released && hg.pressCell && (hg.pressCell[0] !== hx || hg.pressCell[1] !== hy) && state.t - hg.pressT > 0.18);
      if (wantPlace && !state.ui.overlay) {
        m.used = true;
        if (heldChk.ok) { G.parts.push({ id: hg.held.id, x: hx, y: hy, rot: hg.held.rot }); hg.held = null; hg.dirty = true; sfx('place'); sfx('weld'); hgSpark(ox + (hx + hb[0] / 2) * S, oy + (hy + hb[1] / 2) * S, 16); }
        else sfx('deny');
      }
    } else if (m.pressed && !m.used && inBox(HG.gx, HG.gy, HG.gw, HG.gh)) { m.used = true; hg.held = null; sfx('tick'); }
    if (m.released) hg.pressCell = null;
  } else if (over && m.pressed && !m.used && hg.hoverPart > 0) {
    m.used = true; const p = gridRemove(G, hg.hoverPart);
    hg.held = { id: p.id, rot: p.rot, from: { x: p.x, y: p.y, rot: p.rot } }; hg.dirty = true; hg.hoverPart = -1;
    const b = partBox(p.id, p.rot); hg.pressCell = [Math.round((m.x - ox) / S - b[0] / 2), Math.round((m.y - oy) / S - b[1] / 2)]; hg.pressT = state.t; sfx('tick');
  } else if (over && m.pressed && !m.used && hg.hoverPart === 0) { hg.msg = 'The Command Core is bolted in place'; hg.msgT = 1.5; sfx('deny'); }
  // info line: invalid reason, hovered part, or the default hint
  let info = '', col = COL.white;
  if (hg.msgT > 0 && hg.msg) { info = hg.msg; col = COL.red; }
  else if (hg.held) { info = PARTS[hg.held.id].name + ' — ' + SLOT_NAME[PARTS[hg.held.id].slot] + '. R rotates · click to place · right-click to stow'; col = COL.cyan; }
  else { const hid = hg.hoverPart >= 0 ? G.parts[hg.hoverPart].id : hg.hoverInv; if (hid) { const d = PARTS[hid]; info = d.name + ' [' + CAT_NAME[d.cat] + ' · ' + SLOT_NAME[d.slot] + ' · ' + d.hp + ' HP' + (d.w > 0 ? ' · ' + d.w + ' W' : '') + '] ' + d.desc; } else info = 'Any part fits any free cell. Thrusters: REAR edge. Plows: FRONT edge. Fins: TOP edge. Space launches.'; }
  uiPanel(c, HG.gx, 424, HG.gw, 44, { fill: '#2E2622' });
  txt(c, info, HG.gx + 10, 426, HG.gw - 20, 40, { size: 13, align: 'center', color: col, wrap: true });
}

function drawHangarInventory(c) {
  uiPanel(c, 10, 52, 216, 424);
  txt(c, 'PARTS BAY', 20, 56, 110, 24, { size: 15, weight: 900, italic: true, color: COL.amber });
  const tabs = ['ALL', 'INT', 'EXT'];
  for (let i = 0; i < 3; i++) if (uiButton(c, tabs[i], 118 + i * 35, 58, 33, 20, { size: 10, fill: hg.tab === i ? '#9C4E28' : '#4A4440', r: 4 })) { hg.tab = i; hg.scroll = 0; }
  const lst = hgInvList(), G = hgGrid(); hg.hoverInv = null;
  const counts = {}; for (const p of G.parts) counts[p.id] = (counts[p.id] || 0) + 1;
  for (let k = 0; k < 7; k++) {
    const id = lst[hg.scroll + k]; if (!id) break;
    const d = PARTS[id], y = 86 + k * 50, hov = inBox(16, y, 204, 44) && !state.ui.overlay;
    celBox(c, 16, y, 204, 44, 5, hov ? '#4A4440' : '#3B302A', { shadowFrac: 0.12, hiFrac: 0.03, ink: 1.5 });
    c.fillStyle = CAT_COL[d.cat]; c.fillRect(18, y + 4, 4, 36);
    drawPartIcon(c, id, 26, y + 4, 36);
    txt(c, d.name, 68, y + 3, 120, 20, { size: 12, weight: 800 });
    txt(c, CAT_NAME[d.cat] + ' · ' + SLOT_NAME[d.slot], 68, y + 22, 120, 16, { size: 9, color: '#9A9186', weight: 600 });
    const mk = partMk(id); if (mk > 1) txt(c, 'Mk ' + (mk === 2 ? 'II' : 'III'), 186, y + 3, 30, 16, { size: 9, align: 'right', color: COL.cyan });
    const lim = partLimit(id), used = (counts[id] || 0) + (hg.held && hg.held.id === id ? 1 : 0), spare = lim > 900 || used < lim;
    txt(c, lim > 900 ? '×' + (counts[id] || 0) + ' ∞' : (counts[id] || 0) + '/' + lim, 180, y + 22, 36, 16, { size: 11, font: 'mono', align: 'right', color: spare ? COL.amber : '#7A726A' });
    if (hov) { hg.hoverInv = id; if (clicked(16, y, 204, 44)) { if (spare) { hg.held = { id: id, rot: 0, from: null }; hg.pressCell = null; sfx('tick'); } else { hg.msg = 'No spare ' + d.name + '. Its blueprint in the Market gives unlimited copies.'; hg.msgT = 2.5; sfx('deny'); } } }
  }
  if (lst.length > 7) {
    if (uiButton(c, '▲', 170, 442, 24, 26, { size: 11, r: 4, disabled: hg.scroll <= 0 })) hg.scroll--;
    if (uiButton(c, '▼', 196, 442, 24, 26, { size: 11, r: 4, disabled: hg.scroll >= lst.length - 7 })) hg.scroll++;
    txt(c, (hg.scroll + 1) + '–' + Math.min(lst.length, hg.scroll + 7) + ' of ' + lst.length + '  (scroll)', 20, 442, 146, 26, { size: 10, color: '#9A9186' });
  }
}

function hgStatRow(c, y, label, val, col) {
  txt(c, label, 744, y, 100, 17, { size: 11, color: '#BDB3A4', weight: 600 });
  txt(c, val, 842, y, 98, 17, { size: 12, font: 'mono', align: 'right', color: col || COL.white });
}
function drawHangarStats(c, t) {
  const s = state.save, st = hg.st, C = CHASSIS[s.chassis];
  uiPanel(c, 734, 52, 216, 424);
  // cockpit cam with the pilot
  celBox(c, 742, 60, 58, 58, 6, '#1F3B3A', { hiFrac: 0, shadowFrac: 0 });
  c.save(); rr(c, 744, 62, 54, 54, 5); c.clip(); drawPilot(c, 771, 92, 54, t); c.restore();
  txt(c, 'PILOT', 742, 118, 58, 12, { size: 9, align: 'center', color: COL.cyan, weight: 700 });
  // chassis selector
  const idx = CHASSIS_ORDER.indexOf(s.chassis);
  txt(c, C.name, 806, 58, 138, 22, { size: 14, weight: 900, italic: true, color: COL.amber });
  const LY = chassisLayout(s.chassis, gridStep());
  txt(c, C.sub, 806, 79, 138, 13, { size: 10, color: COL.cyan, weight: 800 });
  txt(c, LY.W + ' × ' + LY.H + ' frame', 870, 98, 74, 22, { size: 9, color: '#BDB3A4', weight: 600, align: 'right' });
  if (uiButton(c, '◀', 806, 98, 26, 22, { size: 11, r: 4 })) hgSwapChassis(-1);
  if (uiButton(c, '▶', 836, 98, 26, 22, { size: 11, r: 4 })) hgSwapChassis(1);

  txt(c, C.blurb, 744, 132, 198, 50, { size: 10, color: '#DED3BF', wrap: true, weight: 600, valign: 'top' });
  let y = 184;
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
  txt(c, 'SYNERGIES ' + an.syn.length, 744, y, 198, 15, { size: 10, weight: 900, color: COL.cyan }); y += 15;
  for (let i = 0; i < Math.min(3, an.syn.length); i++) { txt(c, '+ ' + an.syn[i], 744, y, 198, 22, { size: 9, color: '#BFF9FF', wrap: true, weight: 600 }); y += 22; }
  if (an.syn.length > 3) { txt(c, '… and ' + (an.syn.length - 3) + ' more', 744, y, 198, 12, { size: 9, color: '#BFF9FF', weight: 600 }); y += 13; }
  if (!an.syn.length) { txt(c, 'Put coolers by reactors, tanks by engines, capacitors by thrusters.', 744, y, 198, 24, { size: 9, color: '#9A9186', wrap: true, weight: 600 }); y += 26; }
  for (let i = 0; i < Math.min(2, an.warn.length); i++) { if (y > 440) break; txt(c, '! ' + an.warn[i], 744, y, 198, 24, { size: 9, color: COL.amber, wrap: true, weight: 700 }); y += 24; }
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
}
