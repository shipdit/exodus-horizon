// 51-market: the Salvage Market. Blueprints, Mk upgrades, one-run boosts, paint chips. All prices shown up front.
const BOOSTS = {
  fuelcan: { name: '+20 Fuel Can', desc: 'Start the next run with 20 extra fuel.', cost: { crude: 5 } },
  overdrive: { name: 'Overdrive Starter', desc: '5 s Ignition Overdrive on the next launch, whatever the pull.', cost: { telemetry: 10 } },
  magnet: { name: 'Scrap Magnet', desc: 'Next run: double pickup radius and +25% scrap.', cost: { scrap: 8 } },
  patch: { name: 'Armor Patch', desc: 'Next run starts with a 60-point ablative shield.', cost: { scrap: 12 } },
};
function partPrice(id) {
  const d = PARTS[id], n = SHAPES[d.shape].length, u = d.unlock;
  if (u === 'volt') return { volt: 3 + n * 2, scrap: 25 };
  if (u === 'market2') return { scrap: 80 + n * 15, slag: 2 + n };
  if (u === 'market3') return { scrap: 140 + n * 20, slag: 5 + n * 2, volt: 4 };
  if (u === 'market' && d.cat === 'tank') return { scrap: 60 + n * 22, crude: 24 + n * 14 }; // unlimited fuel tanks are the strongest early buy
  if (u === 'market') return d.cat === 'engine' ? { scrap: 40 + n * 14, crude: 16 + n * 10 } : { scrap: 30 + n * 14, telemetry: d.cat === 'turret' ? 15 : 0 };
  if (u === 'start') return { scrap: 34 + n * 14, telemetry: 10 }; // the blueprint turns a starting-kit part into unlimited copies
  return { scrap: 30 + n * 12, telemetry: 12 }; // milestone / boss parts (Mk pricing only)
}
function mkPrice(id, toMk) { const p = partPrice(id), o = {}, m = toMk === 2 ? 1.3 : 2.8; for (const k in p) if (p[k]) o[k] = Math.ceil(p[k] * m); if (toMk === 3) o.telemetry = (o.telemetry || 0) + 30; return o; }
function partInMarket(id) {
  const u = PARTS[id].unlock, s = state.save, deep = s.deepAct | 0;
  return u === 'market' || u === 'start' || (u === 'volt' && (s.seen.volt || deep >= 1)) || (u === 'market2' && deep >= 1) || (u === 'market3' && deep >= 2);
}
function itemCost(it) { return it.type === 'bp' ? partPrice(it.id) : it.type === 'mk' ? mkPrice(it.id, it.mk) : it.type === 'boost' ? BOOSTS[it.id].cost : { telemetry: 25, scrap: 20 }; }
function itemName(it) { return it.type === 'bp' ? PARTS[it.id].name : it.type === 'mk' ? PARTS[it.id].name + ' Mk ' + (it.mk === 2 ? 'II' : 'III') : it.type === 'boost' ? BOOSTS[it.id].name : PAINTS[it.id].name + ' Paint'; }
function itemDesc(it) { return it.type === 'bp' ? PARTS[it.id].desc + ' Permanent blueprint: unlimited copies.' + (PARTS[it.id].cat === 'tank' ? ' Each extra copy holds 22% less.' : '') : it.type === 'mk' ? '+20% to its main stat on every copy.' : it.type === 'boost' ? BOOSTS[it.id].desc : 'A new paint scheme for the whole rig.'; }
function itemTag(it) { return it.type === 'bp' ? 'BLUEPRINT' : it.type === 'mk' ? 'MK UPGRADE' : it.type === 'boost' ? 'ONE-RUN BOOST' : 'PAINT CHIP'; }

// Stock is seeded by the run count (and the reroll count), leans toward the current chassis, and always has something affordable.
function marketStock(reroll) {
  const s = state.save, M = s.market, n = marketSlots(), rng = mulberry32((s.runCount * 2654435761 + (M.rerolls | 0) * 97 + 12345) >>> 0);
  const keep = (M.lock >= 0 && M.stock[M.lock] && !M.stock[M.lock].sold) ? M.stock[M.lock] : null;
  const bps = [], mks = [], pts = [];
  const ch = s.chassis, lean = { skiff: { fin: 2, thruster: 2, cap: 1.5 }, crawler: { plow: 3, armor: 2, engine: 1.5, turret: 1.5 }, strider: { turret: 2, shield: 2 }, buggy: { engine: 1.5, tank: 1.5, thruster: 1.3 }, glider: { fin: 4, thruster: 2 }, gyro: { cap: 3, turret: 1.5 } }[ch] || {};
  for (const id of PART_IDS) {
    const d = PARTS[id], own = !!s.blueprints[id];
    if (!own && partInMarket(id)) bps.push([id, (lean[d.cat] || 1) * (d.unlock === 'market' ? 1.4 : 1)]);
    if (own && partMk(id) < 3) mks.push([id, (lean[d.cat] || 1) * (gridGet().parts.some(function (p) { return p.id === id; }) ? 2 : 0.6)]);
  }
  for (let i = 1; i < PAINTS.length; i++) if (!s.paintsOwned[i] && !PAINTS[i].secret) pts.push([i, 1]);
  function take(list) { let tot = 0; for (const e of list) tot += e[1]; if (tot <= 0) return null; let p = rng() * tot; for (let i = 0; i < list.length; i++) { p -= list[i][1]; if (p <= 0) return list.splice(i, 1)[0][0]; } return list.pop()[0]; }
  const boostIds = Object.keys(BOOSTS).filter(function (b) { return !s.boosts[b]; });
  const out = [];
  const plan = ['bp', 'bp', 'boost', 'mk', 'bp', 'mk'];
  for (let i = 0; i < n; i++) {
    if (keep && i === M.lock) { out.push(keep); continue; }
    let kind = plan[i], it = null;
    if (kind === 'mk' && rng() < 0.25 && pts.length) kind = 'paint';
    for (let tries = 0; tries < 4 && !it; tries++) {
      if (kind === 'bp') { const id = take(bps); if (id) it = { type: 'bp', id: id }; else kind = 'mk'; }
      else if (kind === 'mk') { const id = take(mks); if (id) it = { type: 'mk', id: id, mk: partMk(id) + 1 }; else kind = 'boost'; }
      else if (kind === 'paint') { const id = take(pts); if (id != null) it = { type: 'paint', id: id }; else kind = 'boost'; }
      else { if (boostIds.length) { const b = boostIds.splice(Math.floor(rng() * boostIds.length), 1)[0]; it = { type: 'boost', id: b }; } else kind = pts.length ? 'paint' : 'mk'; }
    }
    if (it) out.push(it);
  }
  // guarantee one affordable item when anything in the catalog is affordable
  if (!out.some(function (it) { return canAfford(itemCost(it)); })) {
    const cheap = Object.keys(BOOSTS).filter(function (b) { return !s.boosts[b] && canAfford(BOOSTS[b].cost) && !out.some(function (o) { return o.type === 'boost' && o.id === b; }); })[0];
    if (cheap) { let idx = out.length - 1; if (idx === M.lock) idx--; if (idx >= 0) out[idx] = { type: 'boost', id: cheap }; else out.push({ type: 'boost', id: cheap }); }
  }
  M.stock = out; if (!keep) M.lock = -1;
  return out;
}
function marketOnHangar() {
  const s = state.save, M = s.market;
  if (M.forRun !== s.runCount || !M.stock.length) { M.rerolls = 0; marketStock(); M.forRun = s.runCount; }
}
function rerollCost() { return { telemetry: Math.ceil((10 + 5 * (state.save.market.rerolls | 0)) * (1 - U('reroll'))) }; }
function marketReroll() { const c = rerollCost(); if (!pay(c)) return false; state.save.market.rerolls = (state.save.market.rerolls | 0) + 1; marketStock(true); writeSave(); return true; }
function marketBuy(i) {
  const s = state.save, it = s.market.stock[i]; if (!it || it.sold) return false;
  if (!pay(itemCost(it))) return false;
  if (it.type === 'bp') s.blueprints[it.id] = 1;
  else if (it.type === 'mk') s.blueprints[it.id] = it.mk;
  else if (it.type === 'boost') s.boosts[it.id] = true;
  else { s.paintsOwned[it.id] = true; s.paint = it.id; sprClear(); }
  it.sold = true; if (s.market.lock === i) s.market.lock = -1; hg.dirty = true; writeSave(); return true;
}
// One-run boosts take effect at run start (and are cleared at settlement).
function applyBoosts(r) {
  const b = state.save.boosts || {}, m = r.mech;
  if (b.fuelcan) { r.stats.fuelMax += 20; m.fuel += 20; }
  if (b.overdrive) m.overdrive = Math.max(m.overdrive, CFG.LAUNCH.perfect.overdrive);
  if (b.magnet) { r.magnetBoost = 2; r.scrapBoost = 1.25; }
  if (b.patch) r.shield += 60;
}

// ---- vendor bot: boxy body, face plate, two eyes, work apron ----
const vend = { mood: 'idle', t: 0, say: 'Fresh salvage. All prices up front.', peek: 0 };
function vendSay(mood, text) { vend.mood = mood; vend.t = 0; if (text) vend.say = text; }
function drawVendor(c, x, y, t) {
  vend.t += 1 / 60; if (vend.mood !== 'idle' && vend.t > 1.4) vend.mood = 'idle';
  const mo = motionOK(), hop = vend.mood === 'happy' && mo ? -Math.abs(Math.sin(vend.t * 9)) * 14 * Math.max(0, 1 - vend.t) : 0;
  const bob = mo ? Math.sin(t * 2) * 2 : 0, lean = vend.peek * 8;
  c.save(); c.translate(x + lean, y + hop + bob);
  // treads
  celBox(c, -46, 64, 92, 22, 10, '#241D1A'); for (let i = 0; i < 4; i++) celCircle(c, -32 + i * 21, 75, 6, COL.steel, { ink: 1.2 });
  // body + apron
  celBox(c, -42, -20, 84, 88, 8, '#C9A24B');
  celBox(c, -33, 6, 66, 60, 0, '#6B4A3A'); celBox(c, -18, 30, 36, 18, 0, '#8A6248');
  c.fillStyle = COL.ink; c.fillRect(-27, -18, 3, 24); c.fillRect(24, -18, 3, 24); // apron straps
  // arms
  const wave = vend.mood === 'happy' ? Math.sin(vend.t * 14) * 0.5 : vend.mood === 'sad' ? 0.9 : 0.2 + (mo ? Math.sin(t * 1.5) * 0.08 : 0);
  for (let s2 = -1; s2 <= 1; s2 += 2) { c.save(); c.translate(s2 * 44, 0); c.rotate(s2 * (vend.mood === 'happy' ? -1.6 - wave : wave)); celBox(c, -7, 0, 14, 44, 6, COL.steel); celCircle(c, 0, 48, 8, '#5E5852'); c.restore(); }
  // head: face plate + two eyes that follow the cursor
  celBox(c, -36, -78, 72, 54, 8, '#D9B45A');
  celBox(c, -28, -70, 56, 34, 5, '#1F3B3A', { hiFrac: 0, shadowFrac: 0, ink: 1.5 });
  const ex = clamp((input.mouse.x - x) / 60, -1, 1) * 4, ey = clamp((input.mouse.y - (y - 50)) / 60, -1, 1) * 3;
  c.fillStyle = COL.cyan;
  for (let s2 = -1; s2 <= 1; s2 += 2) {
    const px = s2 * 13 + ex, py = -54 + ey;
    if (vend.mood === 'happy') { c.fillRect(_snap(px - 6), _snap(py), 3, 3); c.fillRect(_snap(px - 3), _snap(py - 3), 6, 3); c.fillRect(_snap(px + 3), _snap(py), 3, 3); }
    else if (vend.mood === 'sad') c.fillRect(px - 6, py, 12, 3);
    else if (((t * 0.6) % 4) < 0.1) c.fillRect(px - 6, py, 12, 2);
    else { c.fillRect(_snap(px - 4.5), _snap(py - 6), 9, 12); c.fillRect(_snap(px - 6), _snap(py - 4.5), 12, 9); c.fillStyle = '#E8FFFB'; c.fillRect(_snap(px - 3), _snap(py - 4.5), 3, 3); c.fillStyle = COL.cyan; }
  }
  c.fillStyle = COL.ink; c.fillRect(-1.5, -92, 3, 14); celCircle(c, 0, -95, 4.5, vend.mood === 'happy' ? COL.green : COL.amber, { ink: 1.5 });
  c.restore();
}

MODES.market = {
  enter: function () { marketOnHangar(); vendSay('idle', 'Fresh salvage. All prices up front.'); state.run = null; },
  exit: function () { writeSave(); },
  update: function (dt) { if (state.ui.overlay) return; if (hit('Escape') || hit('KeyH')) setMode('hangar'); },
  draw: function (c) {
    const s = state.save, M = s.market, t = state.t;
    // stall backdrop
    c.fillStyle = '#2E2622'; c.fillRect(0, 0, CFG.W, CFG.H);
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#9C4E28' : '#DED3BF'; c.fillRect(i * 80, 46, 80, 34); }
    c.fillStyle = COL.ink; c.fillRect(0, 80, CFG.W, 3);
    for (let i = 0; i < 12; i++) { pxScallop(c, i * 80 + 40, 82, 40, K.soot); pxScallop(c, i * 80 + 40, 82, 37, i % 2 ? '#7A3B22' : '#BDB3A4'); }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(20,16,14,' + (0.10 + hash2(i, 9) * 0.16) + ')'; c.fillRect(_snap(hash2(i, 3) * CFG.W), _snap(48 + hash2(i, 5) * 60), 3 + ((hash2(i, 7) * 4) | 0) * 1.5, 1.5); } // grime streaks
    c.fillStyle = '#4A4440'; c.fillRect(0, 440, CFG.W, 100); c.fillStyle = '#5E5852'; c.fillRect(0, 440, CFG.W, 6);
    c.fillStyle = 'rgba(30,26,36,0.88)'; c.fillRect(0, 0, CFG.W, 44); c.fillStyle = COL.amber; c.fillRect(0, 44, CFG.W, 2);
    txt(c, 'SALVAGE MARKET', 14, 6, 240, 32, { size: 20, weight: 900, italic: true });
    drawResources(c, 250, 8);
    // vendor + speech
    drawVendor(c, 110, 330, t);
    uiPanel(c, 18, 132, 190, 62, { fill: '#DED3BF', hi: '#FFFFFF', shadow: '#BDB3A4' });
    c.fillStyle = '#DED3BF'; polyPath(c, [90, 192, 112, 192, 100, 212]); c.fill(); ink(c, 2); c.fillRect(92, 188, 18, 5);
    txt(c, vend.say, 26, 136, 174, 54, { size: 12, color: COL.ink, wrap: true, align: 'center', weight: 700 });
    // stock cards
    const n = M.stock.length, cols = n > 4 ? 3 : 2, cw = n > 4 ? 226 : 340, chh = 158, x0 = 232, y0 = 96; let hovering = -1;
    for (let i = 0; i < n; i++) {
      const it = M.stock[i], x = x0 + (i % cols) * (cw + 10), y = y0 + Math.floor(i / cols) * (chh + 10), cost = itemCost(it), ok = !it.sold && canAfford(cost);
      const hov = inBox(x, y, cw, chh); if (hov) hovering = i;
      celBox(c, x, y, cw, chh, 8, it.sold ? '#2E2622' : hov ? '#4A4440' : '#3B302A', { shadowFrac: 0.08, hiFrac: 0.02 });
      txt(c, itemTag(it), x + 62, y + 8, cw - 130, 14, { size: 9, weight: 900, color: it.type === 'bp' ? COL.cyan : it.type === 'mk' ? COL.green : it.type === 'boost' ? COL.amber : COL.magenta });
      txt(c, itemName(it), x + 62, y + 22, cw - 72, 22, { size: 15, weight: 900 });
      // icon
      celBox(c, x + 10, y + 10, 46, 46, 6, '#14110F', { hiFrac: 0, shadowFrac: 0, ink: 1.5 });
      if (it.type === 'bp' || it.type === 'mk') drawPartIcon(c, it.id, x + 12, y + 12, 42);
      else if (it.type === 'paint') { const P = PAINTS[it.id]; celBox(c, x + 16, y + 16, 34, 34, 5, P.main, { shadow: P.sh, hi: P.hi }); c.fillStyle = P.accent; c.fillRect(x + 18, y + 36, 30, 5); }
      else { celCircle(c, x + 33, y + 33, 15, it.id === 'fuelcan' ? COL.amber : it.id === 'overdrive' ? COL.red : it.id === 'magnet' ? COL.steelHi : COL.green); txt(c, it.id === 'fuelcan' ? '+20' : it.id === 'overdrive' ? 'OD' : it.id === 'magnet' ? 'MAG' : 'ARM', x + 14, y + 22, 38, 22, { size: 11, weight: 900, align: 'center', color: COL.ink }); }
      txt(c, itemDesc(it), x + 12, y + 62, cw - 24, 44, { size: 11, color: '#DED3BF', wrap: true, weight: 600, valign: 'top' });
      if (it.sold) txt(c, 'SOLD', x + 12, y + chh - 40, cw - 24, 30, { size: 20, weight: 900, italic: true, align: 'center', color: COL.green });
      else {
        drawCost(c, cost, x + 12, y + chh - 32);
        if (uiButton(c, 'BUY', x + cw - 70, y + chh - 40, 60, 30, { size: 13, fill: '#9C4E28', disabled: !ok })) { if (marketBuy(i)) { sfx('buy'); vendSay('happy', it.type === 'bp' ? 'Good eye! Build as many as the grid holds.' : it.type === 'boost' ? 'Loaded for your next launch.' : 'Pleasure doing business.'); } }
        else if (!ok && clicked(x + cw - 70, y + chh - 40, 60, 30)) vendSay('sad', 'Not enough salvage for that one yet.');
        const locked = M.lock === i;
        if (uiButton(c, locked ? 'KEPT' : 'KEEP', x + cw - 62, y + 8, 52, 20, { size: 10, r: 4, fill: locked ? COL.amber : '#4A4440', color: locked ? COL.ink : COL.white })) { M.lock = locked ? -1 : i; vendSay('idle', locked ? 'Back on the open shelf.' : 'I will hold that through the next restock.'); }
      }
    }
    vend.peek = damp(vend.peek, hovering >= 0 ? 1 : 0, 6, 1 / 60);
    if (!n) txt(c, 'Shelves are bare. Come back after your next run.', 240, 200, 680, 40, { size: 16, align: 'center', color: '#BDB3A4' });
    // bottom bar
    const rc = rerollCost();
    if (uiButton(c, 'REROLL STOCK', 232, 484, 150, 40, { size: 13, disabled: !canAfford(rc) })) { if (marketReroll()) { sfx('clunk'); vendSay('idle', 'New crate, coming up.'); } }
    drawCost(c, rc, 390, 495);
    txt(c, 'Stock refreshes after every run. KEEP holds one slot.', 456, 484, 330, 40, { size: 11, color: '#BDB3A4', wrap: true });
    if (uiButton(c, 'H  HANGAR', 800, 484, 150, 40, { size: 14, fill: '#5E5852' })) setMode('hangar');
    drawVersionStamp(c);
  },
};
