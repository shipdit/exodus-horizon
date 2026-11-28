// 53-content: paint shop + three finishes, 20 feats, elite tricks, and the easter eggs
// (Konami paint, FLOW x10 pilot cut-in, the 1,985 m billboard, the giant that waves once).
const FINISHES = [
  { name: 'Scrap-Rigged', desc: 'Rivets, rust patches, mismatched plates.', cost: null },
  { name: 'Mil-Spec', desc: 'Clean panel lines and stencils.', cost: { telemetry: 150, scrap: 120 } },
  { name: 'Prototype', desc: 'Glow seams and a chrome rim light.', cost: { telemetry: 300, volt: 10 } },
];
const SUNSET = 11; // index of the secret paint in PAINTS

// ---- finishes: one drawing per hull, the finish is a pixel pass over the baked body ----
function finishPass(cv, fin, P) {
  if (!fin && !P.secret) return;
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, img = c.getImageData(0, 0, w, h), d = img.data;
  const M = hexRgb(P.main), HI = hexRgb(P.hi), SH = hexRgb(P.sh), GL = hexRgb(P.glow || '#39E6F0'), R = [hexRgb(K.r0), hexRgb(K.r1), hexRgb(K.r2)];
  const is = function (i, q) { return d[i] === q[0] && d[i + 1] === q[1] && d[i + 2] === q[2] && d[i + 3] > 200; }, set = function (i, q) { d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; };
  const CH = [255, 246, 228], MG = [255, 79, 163], CY = [57, 230, 240];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] < 200) continue;
    if (fin && (is(i, R[0]) || is(i, R[1]) || is(i, R[2]))) { // factory finishes carry no rust: repaint specks that sit on hull plate
      const l = i - 4, rr2 = i + 4; if ((x > 0 && (is(l, M) || is(l, SH))) || (x < w - 1 && (is(rr2, M) || is(rr2, SH)))) set(i, M);
    }
    if (fin === 1 && is(i, M)) { if (x % 24 === 5 || y % 18 === 9) set(i, SH); }                       // panel lines
    if (fin === 2) { if (is(i, HI)) set(i, CH); else if (is(i, M) && y % 14 === 6 && (x & 1)) set(i, GL); }  // rim light + dotted glow seams
  }
  if (fin === 1) { // stencils: a unit block and tick marks on the first plate big enough to take them
    let done = 0;
    for (let y = 2; y < h - 8 && done < 2; y += 3) for (let x = 2; x < w - 16 && done < 2; x += 5) {
      let ok = true; for (let yy = 0; yy < 7 && ok; yy++) for (let xx = 0; xx < 15; xx++) if (!is(((y + yy) * w + x + xx) * 4, M)) { ok = false; break; }
      if (!ok) continue;
      for (let yy = 1; yy < 6; yy++) for (let xx = 1; xx < 14; xx++) { const on = xx < 4 || (xx > 5 && xx < 8 && yy !== 3) || (xx > 9 && (yy === 1 || yy === 3 || yy === 5 || (xx === 13 && yy < 3) || (xx === 10 && yy > 3))); if (on) set(((y + yy) * w + x + xx) * 4, [222, 211, 191]); }
      done++; x += 60;
    }
  }
  if (P.secret) { // SUNSET '85: magenta-to-cyan bands with scanlines over chrome
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (d[i + 3] < 200) continue;
      if (is(i, M) || is(i, SH)) { const t = x / w + ((x + y) & 1 ? 0.04 : -0.04), k = clamp(Math.floor(t * 5) / 4, 0, 1), q = [lerp(MG[0], CY[0], k), lerp(MG[1], CY[1], k), lerp(MG[2], CY[2], k)]; if (y % 3 === 2) { q[0] *= 0.62; q[1] *= 0.62; q[2] *= 0.72; } set(i, q); }
      else if (is(i, HI)) set(i, CH);
    }
  }
  c.putImageData(img, 0, 0);
}

// ---- paint shop ----
function openPaint() { state.ui.overlay = { kind: 'paint', body: null, key: '', mist: 0, msg: '' }; sfx('tick'); }
function drawPaintShop(c, o, dt) {
  const s = state.save, X = 96, Y = 40, W = 768, H = 460, ch = s.chassis;
  uiPanel(c, X, Y, W, H);
  txt(c, 'PAINT SHOP', X + 18, Y + 10, 300, 34, { size: 24, italic: true, weight: 900, color: COL.amber });
  if (uiButton(c, 'CLOSE  Esc', X + W - 118, Y + 12, 100, 28, { size: 12, fill: '#5E5852' })) { state.ui.overlay = null; hg.dirty = true; return; }
  drawResources(c, X + 200, Y + 14);
  // preview
  const key = ch + '|' + s.paint + '|' + s.finish;
  if (o.key !== key) { o.body = bakeBody(computeStats()); if (o.key) o.mist = 0.7; o.key = key; }
  celBox(c, X + 18, Y + 56, 330, 232, 0, '#241D1A', { hi: '#3B302A', shadow: '#14110F' });
  c.fillStyle = '#3B302A'; c.fillRect(X + 20, Y + 240, 326, 46); c.fillStyle = '#14110F'; c.fillRect(X + 20, Y + 240, 326, 1.5);
  const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  drawMechPreview(c, ch, X + 183, Y + 240 - (RIGS[ch].ground - RIGS[ch].oy) / PIX.s, 1 / PIX.s, o.body, state.t);
  c.imageSmoothingEnabled = sm;
  if (o.mist > 0) { o.mist -= dt; const P = curPaint(); for (let i = 0; i < 26; i++) { const u = hash2(i, 7), v = hash2(i, 11), f = 1 - o.mist / 0.7; if (((i + state.frame) & 1) && f > 0.5) continue; c.fillStyle = i % 3 ? P.main : P.hi; c.fillRect(_snap(X + 60 + u * 250 + f * 20 * (u - 0.5)), _snap(Y + 110 + v * 120 - f * 24), 4.5, 4.5); } }
  txt(c, curPaint().name + '  ·  ' + FINISHES[s.finish | 0].name, X + 18, Y + 292, 330, 18, { size: 12, weight: 800, align: 'center', color: COL.cyan });
  // finishes
  txt(c, 'FINISH', X + 18, Y + 318, 100, 16, { size: 12, weight: 800, color: '#DED3BF' });
  for (let i = 0; i < FINISHES.length; i++) {
    const F = FINISHES[i], own = !!s.finishesOwned[i], y = Y + 338 + i * 36, on = (s.finish | 0) === i;
    if (uiButton(c, F.name, X + 18, y, 118, 30, { size: 11, fill: on ? '#2E5A56' : own ? '#4A4440' : '#3B302A' })) {
      if (own) { s.finish = i; sfx('place'); writeSave(); hg.dirty = true; }
      else if (pay(F.cost)) { s.finishesOwned[i] = true; s.finish = i; sfx('buy'); writeSave(); hg.dirty = true; o.msg = F.name + ' finish bought.'; }
      else { sfx('deny'); o.msg = 'Not enough for ' + F.name + '.'; }
    }
    if (own) txt(c, F.desc, X + 144, y, 204, 30, { size: 10, color: '#9A9186', wrap: true }); else drawCost(c, F.cost, X + 144, y + 5);
  }
  // paints
  txt(c, 'PAINT  ·  chips turn up in the Salvage Market', X + 372, Y + 56, 380, 16, { size: 12, weight: 800, color: '#DED3BF' });
  for (let i = 0; i < PAINTS.length; i++) {
    const P = PAINTS[i], own = !!s.paintsOwned[i] || DEV, x = X + 372 + (i % 4) * 94, y = Y + 80 + Math.floor(i / 4) * 104, on = s.paint === i, hid = P.secret && !own;
    celBox(c, x, y, 88, 96, 0, on ? '#2E5A56' : '#332A26', { hi: on ? '#6FB0A0' : '#4A4440', shadow: '#14110F' });
    if (hid) { celBox(c, x + 8, y + 8, 72, 52, 0, '#241D1A', { ink: 0 }); txt(c, '?', x + 8, y + 8, 72, 52, { size: 26, weight: 900, align: 'center', color: '#5E5852' }); }
    else { c.globalAlpha = own ? 1 : 0.35; celBox(c, x + 8, y + 8, 72, 52, 0, P.main, { hi: P.hi, shadow: P.sh }); c.fillStyle = P.sh; c.fillRect(x + 9.5, y + 45.5, 69, 6); c.fillStyle = P.accent; c.fillRect(x + 9.5, y + 36.5, 69, 4.5); c.fillStyle = P.hi; c.fillRect(x + 15.5, y + 15.5, 18, 4.5); c.globalAlpha = 1; }
    txt(c, hid ? '? ? ?' : P.name, x + 3, y + 62, 82, 16, { size: 10, weight: 800, align: 'center', color: own ? COL.white : '#9A9186' });
    txt(c, on ? 'ON' : own ? 'OWNED' : hid ? 'SECRET' : 'MARKET', x + 3, y + 78, 82, 12, { size: 9, weight: 800, align: 'center', color: on ? COL.cyan : own ? COL.green : '#7A726A' });
    if (clicked(x, y, 88, 96)) { if (own) { if (s.paint !== i) { s.paint = i; s.paintsOwned[i] = true; sprClear(); writeSave(); hg.dirty = true; sfx('hiss'); } } else { sfx('deny'); o.msg = hid ? 'Nobody remembers where that one came from.' : 'Buy the ' + P.name + ' chip in the Salvage Market.'; } }
  }
  if (o.msg) txt(c, o.msg, X + 372, Y + H - 34, 380, 18, { size: 11, weight: 700, color: COL.cyan });
}
function drawOverlayMore(c, o, dt) { if (o.kind === 'paint') drawPaintShop(c, o, dt); }

// ---- feats ----
const FEATS = [
  { id: 'f01', name: 'Scrap Appetite', desc: 'Wreck 10 machines in one run.', ok: function (r) { return r.stat.kills >= 10; } },
  { id: 'f02', name: 'Long Haul', desc: 'Reach 1,000 m.', ok: function (r) { return r.stat.maxX >= 1000; } },
  { id: 'f03', name: 'Horizon Chaser', desc: 'Reach 5,000 m.', ok: function (r) { return r.stat.maxX >= 5000; } },
  { id: 'f04', name: 'Past the Edge', desc: 'Enter the Endless Rift (10,000 m).', ok: function (r) { return r.stat.maxX >= 10000; } },
  { id: 'f05', name: 'Featherweight', desc: 'Glide 150 m in one jump.', ok: function (r) { return r.stat.bestGlide >= 150; } },
  { id: 'f06', name: 'In the Groove', desc: 'Build FLOW to ×10.', ok: function (r) { return r.stat.bestChain >= 10; } },
  { id: 'f07', name: 'Crater Maker', desc: 'Land 5 Meteor Slams in one run.', ok: function (r) { return r.stat.slams >= 5; } },
  { id: 'f08', name: 'Double Tap', desc: 'Crush 2 machines with one Meteor Slam.', ok: function (r) { return r.stat.slamKillsBest >= 2; } },
  { id: 'f09', name: 'Wildcatter', desc: 'Siphon 60 crude in one run.', ok: function (r) { return r.stat.siphoned >= 60; } },
  { id: 'f10', name: 'Pressure Cooker', desc: 'Fire Steam Blowoff 3 times in one run.', ok: function (r) { return r.stat.blowoffs >= 3; } },
  { id: 'f11', name: 'Cold Hands', desc: 'Run 1,500 m without overheating.', ok: function (r) { return r.stat.dist >= 1500 && r.stat.overheats === 0; } },
  { id: 'f12', name: 'Clean Getaway', desc: 'Run 1,000 m without taking damage.', ok: function (r) { return r.stat.dist >= 1000 && r.stat.dmgTaken === 0; } },
  { id: 'f13', name: 'Bulwark Breaker', desc: 'Breach The Iron Bulwark.', ok: function () { return featBoss('bulwark'); } },
  { id: 'f14', name: 'Cinder Quencher', desc: 'Breach the Cinder Colossus.', ok: function () { return featBoss('colossus'); } },
  { id: 'f15', name: 'Rift Runner', desc: 'Breach the Rift Dreadnought.', ok: function () { return featBoss('dreadnought'); } },
  { id: 'f16', name: 'Gatecrasher', desc: 'Breach The Citadel Wall.', ok: function () { return featBoss('citadel'); } },
  { id: 'f17', name: 'Full Garage', desc: 'Unlock all six chassis.', ok: function () { for (const id of CHASSIS_ORDER) if (!state.save.chassisUnlocked[id]) return false; return true; } },
  { id: 'f18', name: 'Gearhead', desc: 'Take any upgrade line to level 10.', ok: function () { for (const u of UPG) if (upgLevel(u.id) >= 10) return true; return false; } },
  { id: 'f19', name: 'Lean Burn', desc: 'Reach 1,800 m on Eco mix only.', ok: function (r) { return r.stat.ecoOnly && r.stat.dist >= 1800; } },
  { id: 'f20', name: 'Sunset Rider', desc: "Find the paint nobody sells.", ok: function () { return !!state.save.paintsOwned[SUNSET]; } },
];
function featBoss(id) { const b = state.save.boss[id]; return !!(b && b.dead); }
function featGrant(F, unlocks) {
  const s = state.save; if (s.feats[F.id]) return false;
  s.feats[F.id] = Date.now(); s.res.telemetry += CFG.FEAT_TELE;
  if (unlocks) unlocks.push('FEAT: ' + F.name + '  (+' + CFG.FEAT_TELE + ' TELEMETRY)'); else { toast('FEAT: ' + F.name); sfx('unlock'); }
  return true;
}
function featsSettle(r, unlocks) { for (const F of FEATS) if (!state.save.feats[F.id] && F.ok(r)) featGrant(F, unlocks); }
function drawFeats(c, x, y, w) { // Hall of Fame strip: 2 rows of 10 badges, hover for the name and date
  const s = state.save; let n = 0, hov = null;
  for (let i = 0; i < FEATS.length; i++) {
    const F = FEATS[i], got = s.feats[F.id], bx = x + (i % 10) * 30, by = y + 18 + Math.floor(i / 10) * 22;
    if (got) n++;
    celBox(c, bx, by, 26, 18, 0, got ? '#B58D32' : '#332A26', { hi: got ? '#F0D878' : '#4A4440', shadow: '#14110F' });
    if (got) { c.fillStyle = '#14110F'; c.fillRect(bx + 10.5, by + 4.5, 4.5, 9); c.fillRect(bx + 7.5, by + 7.5, 10.5, 3); }
    if (inBox(bx, by, 26, 18)) hov = F;
  }
  txt(c, 'FEATS  ' + n + ' / ' + FEATS.length, x, y, 120, 16, { size: 13, weight: 800, color: '#DED3BF' });
  if (hov) { const t = s.feats[hov.id], dt = t ? new Date(t) : null; txt(c, hov.name + (dt ? '  ·  ' + dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0') : '  ·  ' + hov.desc), x + 124, y, w - 124, 16, { size: 10, weight: 700, color: t ? COL.amber : '#9A9186', align: 'right' }); }
}

// ---- elite tricks (one extra behaviour each; latcher, mortar and spire carry theirs in their own step) ----
function eliteStep(r, e, dt) {
  const m = r.mech, dx = e.x - m.x; e.et = (e.et || 0) - dt;
  if (e.t === 'raider') { if (e.et <= 0 && Math.abs(dx) < 16 && Math.abs(dx) > 4) { e.et = 3.2; const T = 0.9, tx = m.x + m.vx * T * 0.8; const q = projSpawn(4, e.x, e.y + 0.8, (tx - e.x) / T, 0.5 * 14 * T, 5 * e.dm, T + 0.4, true); q.g = 14; q.aoe = 1.3; } }
  else if (e.t === 'tanker') { if (e.et <= 0 && dx > -4 && dx < 40) { e.et = 5; entSpawn(r, 'mine', e.x + 2.5, terrainH(e.x + 2.5) + 0.2); } }
  else if (e.t === 'drone') e.y += Math.cos(r.time * 3 + e.seed * 9) * 2.4 * dt;
  else if (e.t === 'zeppelin') { if (e.et <= 0 && Math.abs(dx) < 9) { e.et = 3; const q = projSpawn(4, e.x, e.y - 1.5, m.vx * 0.6, 0, 9 * e.dm, 4, true); q.g = 14; q.aoe = 2; } }
  else if (e.t === 'mine') { if (e.st === 0 && Math.abs(dx) < 14 && Math.abs(dx) > 0.5) { e.x -= Math.sign(dx) * 1.2 * dt; const g = groundY(e.x); if (g != null) e.y = g + 0.2; } }
}
function onKill(r, e, cause) { if (e.elite && e.t === 'barricade' && cause === 'ram') damageMech(r, 6, 'front'); } // spiked: ramming it bites back

// ---- easter eggs ----
const egg = { cut: 0, giant: 0, still: 0 };
function contentFrame(c, dt) {
  const s = state.save;
  if (input.konamiDone) { input.konamiDone = false; if (!s.paintsOwned[SUNSET]) { s.paintsOwned[SUNSET] = true; s.paint = SUNSET; sprClear(); if (typeof hg !== 'undefined') hg.dirty = true; toast("SUNSET '85 PAINT UNLOCKED", 4); sfx('unlock'); sfx('stinger'); featGrant(FEATS[19]); writeSave(); } }
  const r = state.run; if (state.mode !== 'run' || !r) { egg.cut = 0; return; }
  // FLOW x10: pilot cut-in (once per run)
  if (r.stat.chain >= 10 && !r.cutDone) { r.cutDone = true; egg.cut = 1.7; sfx('stinger'); }
  if (egg.cut > 0 && !state.paused) egg.cut -= dt;
  // a giant in the ruins waves, once ever, if the rig stands still near it for 10 s
  const m = r.mech; s.eggs = s.eggs || {};
  if (!s.eggs.giant && !r.over && !state.paused) { if (m.grounded && Math.abs(m.s) < 0.4 && m.x > 200) egg.still += dt; else egg.still = 0; if (egg.still >= 10) { s.eggs.giant = true; egg.giant = 9; egg.still = 0; writeSave(); } }
  if (egg.giant > 0 && !state.paused) egg.giant -= dt;
}
function drawCutIn(c) { // diagonal band, speed lines, the pilot
  if (egg.cut <= 0) return;
  const u = 1 - egg.cut / 1.7, sl = motionOK() ? clamp(u * 6, 0, 1) : 1, out = motionOK() ? clamp((1 - u) * 6, 0, 1) : 1, a = Math.min(sl, out);
  art(c, function (cc) {
    const y0 = 96, hh = Math.round(92 * a);
    for (let y = 0; y < hh; y++) { const sx = (hh - y) >> 1; pr(cc, sx - 40, y0 + y, PIX.W + 80, 1, y < 2 || y > hh - 3 ? K.cy : K.v0); }
    for (let i = 0; i < 26; i++) { const ly = y0 + 4 + ((i * 37) % Math.max(1, hh - 8)), lx = (PIX.W - ((state.t * 900 * (0.5 + hash2(i, 3)) + i * 91) % (PIX.W + 120))); pr(cc, lx, ly, 30 + hash2(i, 5) * 50, 1, i % 3 ? K.v3 : K.mg); }
  });
  if (a > 0.6) {
    drawPilot(c, 250, 196, 120, state.t);
    txt(c, 'FLOW ×10', 380, 168, 420, 44, { size: 40, italic: true, weight: 900, color: COL.cyan, stroke: COL.ink, strokeW: 8 });
    txt(c, 'IN THE GROOVE', 384, 212, 420, 22, { size: 16, italic: true, weight: 900, color: COL.magenta, stroke: COL.ink, strokeW: 5 });
  }
}
function billboardSpr() {
  return finSpr('billboard85', 76, 70, function (x) { pr(x, 12, 30, 4, 40, K.i2); pr(x, 60, 30, 4, 40, K.i2); pr(x, 2, 4, 72, 34, K.s1); pline(x, 14, 44, 62, 62, K.i2, 2); }, function (x) {
    pr(x, 4, 6, 68, 30, K.v1); pr(x, 4, 22, 68, 14, K.v2);                                   // faded dusk
    for (let y = 0; y < 14; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 196 - (13 - y) * (13 - y)))); if (y % 4 !== 3) pr(x, 26 - hw, 22 + y - 13 + 13, hw * 2, 1, y < 6 ? K.v6 : K.v5); } // striped sun
    pr(x, 4, 30, 68, 1, K.v0); pr(x, 4, 33, 68, 3, K.v0);
    const dg = { '8': ['###', '#.#', '###', '#.#', '###'], '5': ['###', '#..', '###', '..#', '###'] }, put = function (ch, ox) { for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (dg[ch][j][i] === '#') pr(x, ox + i * 2, 10 + j * 2, 2, 2, K.bone); };
    pd(x, 50, 9, K.bone); pd(x, 50, 10, K.bone); put('8', 53); put('5', 62);
    for (let i = 0; i < 9; i++) pr(x, 6 + hash2(i, 3) * 60, 7 + hash2(i, 5) * 26, 3 + hash2(i, 7) * 5, 1, K.s1);   // peeling strips
    prust(x, 2, 4, 72, 34, 85, 0.03); pr(x, 20, 36, 10, 6, K.s1); pr(x, 46, 36, 6, 4, K.s1);
  });
}
function contentDrawBack(c, r) {
  const sx = SX(1985);
  if (sx > -120 && sx < CFG.W + 120) { state.debug.billboard = true; art(c, function (cc) { const cv = billboardSpr(); drawSpr(cc, cv, AXw(1985), AYw(terrainH(1985)) + 1, { scale: AZ() / AM, ay: cv.height }); }); }
  if (egg.giant > 0) art(c, function (cc) { // a huge arm lifts above the far ruins, holds, sinks
    const u = 1 - egg.giant / 9, up = motionOK() ? smooth(clamp(u * 3, 0, 1)) * smooth(clamp((1 - u) * 3, 0, 1)) : (u > 0.2 && u < 0.8 ? 1 : 0), x = Math.round(PIX.W * 0.72), base = Math.round(PIX.H * 0.62), hgt = Math.round(70 * up);
    if (hgt < 2) return;
    pr(cc, x - 1, base - hgt - 1, 16, hgt + 1, K.soot); pr(cc, x, base - hgt, 14, hgt, K.v1); pr(cc, x, base - hgt, 3, hgt, K.v2);
    pr(cc, x - 5, base - hgt - 15, 24, 15, K.soot); pr(cc, x - 4, base - hgt - 14, 22, 13, K.v1); pr(cc, x - 4, base - hgt - 14, 22, 2, K.v2);
    for (let i = 0; i < 4; i++) { pr(cc, x - 4 + i * 6, base - hgt - 25, 5, 11, K.soot); pr(cc, x - 3 + i * 6, base - hgt - 24, 3, 10, K.v1); }
    pr(cc, x + 19, base - hgt - 10, 7, 5, K.soot); pr(cc, x + 19, base - hgt - 9, 6, 3, K.v1);
  });
}
