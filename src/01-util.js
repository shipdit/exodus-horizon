// 01-util: RNG, math, state root, fitText, cel-shading draw helpers.
const TAU = Math.PI * 2, DEG = Math.PI / 180;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function approach(v, target, rate) { return v < target ? Math.min(target, v + rate) : Math.max(target, v - rate); }
function damp(v, target, k, dt) { return target + (v - target) * Math.exp(-k * dt); }
function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function fmt(n) { n = Math.floor(n); return n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : String(n); }

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(a, b) { // deterministic 0..1 from two ints
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let vrand = mulberry32(12345);        // visual-only randomness (particles etc.), never affects the sim
function vr(a, b) { return a + (b - a) * vrand(); }

// ---- root state ----
const state = {
  mode: 'boot', t: 0, frame: 0,
  seed: URL_SEED != null ? URL_SEED : ((Date.now() ^ 0x5EED) >>> 0) % 100000,
  run: null, save: null, headless: false, paused: false,
  toasts: [],
  ui: {},
  debug: {
    overlay: false, textOverflow: 0, overflowLog: [], nan: 0,
    frameMs: 0, frameMsAvg: 0, frames: 0, p95: 0,
    poolPeak: { particles: 0, casings: 0, projectiles: 0 },
    hitstopWindowMax: 0, errors: 0,
  },
};

// ---- colour helpers ----
const _shadeCache = new Map();
function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbHex(r, g, b) { return '#' + ((1 << 24) | (clamp(r | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(b | 0, 0, 255)).toString(16).slice(1); }
function shade(hex, f) { // f<0 darkens toward ink-purple, f>0 lightens toward warm white
  const k = hex + f; let c = _shadeCache.get(k); if (c) return c;
  const [r, g, b] = hexRgb(hex);
  if (f < 0) { const t = -f; c = rgbHex(lerp(r, 30, t), lerp(g, 22, t), lerp(b, 44, t)); }
  else c = rgbHex(lerp(r, 255, f), lerp(g, 248, f), lerp(b, 226, f));
  _shadeCache.set(k, c); return c;
}
function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }
function rgba(hex, a) { const [r, g, b] = hexRgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }

// ---- path + cel helpers ----
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
}
function polyPath(ctx, pts) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
}
function ink(ctx, w) { ctx.lineWidth = w || 2; ctx.strokeStyle = COL.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
// Rounded box: flat fill + one hard shadow tone (bottom) + one highlight (top strip) + ink outline.
function celBox(ctx, x, y, w, h, r, fill, o) {
  o = o || {};
  const sh = o.shadow || shade(fill, -0.28), hi = o.hi || shade(fill, 0.35);
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.clip();
  const sf = o.shadowFrac == null ? 0.38 : o.shadowFrac;
  ctx.fillStyle = sh; ctx.fillRect(x, y + h * (1 - sf), w, h * sf + 1);
  if (o.hiFrac !== 0) { ctx.fillStyle = hi; ctx.fillRect(x + 2, y + 2, w - 4, Math.max(1.5, h * (o.hiFrac || 0.1))); }
  ctx.restore();
  if (o.ink !== 0) { rr(ctx, x, y, w, h, r); ink(ctx, o.ink || 2); }
}
function celCircle(ctx, x, y, rad, fill, o) {
  o = o || {};
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fillStyle = fill; ctx.fill(); ctx.clip();
  ctx.fillStyle = o.shadow || shade(fill, -0.28); ctx.beginPath(); ctx.arc(x + rad * 0.25, y + rad * 0.35, rad, 0, TAU);
  ctx.rect(x - rad * 2, y - rad * 2, rad * 4, rad * 4); ctx.fill('evenodd');
  ctx.fillStyle = o.hi || shade(fill, 0.4); ctx.beginPath(); ctx.arc(x - rad * 0.35, y - rad * 0.4, rad * 0.22, 0, TAU); ctx.fill();
  ctx.restore();
  if (o.ink !== 0) { ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ink(ctx, o.ink || 2); }
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

// ---- fitText: shrink to 9 px, then wrap, then truncate with an ellipsis (counted as overflow) ----
const _ftCache = new Map();
const _ftBox = { x: 0, y: 0, w: 0, h: 0 };
function _font(o, size) { return (o.italic ? 'italic ' : '') + (o.weight || 700) + ' ' + size + 'px ' + (o.font === 'mono' ? FONT_MONO : FONT_UI); }
function _wrap(ctx, text, w) {
  const out = []; const paras = text.split('\n');
  for (const para of paras) {
    const words = para.split(' '); let line = '';
    for (const wd of words) {
      const t = line ? line + ' ' + wd : wd;
      if (ctx.measureText(t).width <= w || !line) line = t; else { out.push(line); line = wd; }
    }
    out.push(line);
  }
  return out;
}
function _layoutText(ctx, text, w, h, o) {
  const size0 = o.size || 14, lh = o.lh || 1.18;
  const multi = text.indexOf('\n') >= 0;
  if (!o.wrap && !multi) {
    for (let s = size0; s >= 9; s--) {
      ctx.font = _font(o, s);
      if (ctx.measureText(text).width <= w) return { size: s, lines: [text], lh: s * lh };
    }
  }
  for (let s = size0; s >= 9; s--) {
    if (s * lh * 2 > h + 0.5 && !multi && !o.wrap) break; // no room for two lines at this size
    ctx.font = _font(o, s);
    const lines = _wrap(ctx, text, w);
    let ok = lines.length * s * lh <= h + 0.5;
    if (ok) for (const l of lines) if (ctx.measureText(l).width > w) { ok = false; break; }
    if (ok) return { size: s, lines: lines, lh: s * lh };
  }
  // Nothing fits: truncate at 9 px and count the overflow.
  const s = 9; ctx.font = _font(o, s);
  const maxLines = Math.max(1, Math.floor((h + 0.5) / (s * lh)));
  let lines = _wrap(ctx, text, w).slice(0, maxLines);
  let last = lines[lines.length - 1];
  while (last.length > 1 && ctx.measureText(last + '…').width > w) last = last.slice(0, -1);
  lines[lines.length - 1] = last + '…';
  state.debug.textOverflow++;
  if (state.debug.overflowLog.length < 12) state.debug.overflowLog.push(text.slice(0, 60) + ' @' + Math.round(w) + 'x' + Math.round(h));
  return { size: s, lines: lines, lh: s * lh };
}
function fitText(ctx, text, box, o) {
  o = o || {};
  text = String(text);
  const key = (o.italic ? 'i' : '') + (o.weight || 700) + (o.font === 'mono' ? 'm' : 'u') + (o.size || 14) + (o.wrap ? 'w' : '') + '|' + (box.w | 0) + 'x' + (box.h | 0) + '|' + text;
  let L = _ftCache.get(key);
  if (!L) {
    if (_ftCache.size > 3000) _ftCache.clear();
    L = _layoutText(ctx, text, box.w, box.h, o); _ftCache.set(key, L);
  }
  const align = o.align || 'left';
  const x = align === 'left' ? box.x : align === 'right' ? box.x + box.w : box.x + box.w / 2;
  const th = L.lines.length * L.lh;
  const va = o.valign || 'middle';
  let y = (va === 'top' ? box.y : va === 'bottom' ? box.y + box.h - th : box.y + (box.h - th) / 2) + L.lh / 2;
  if (typeof PIX !== 'undefined' && ctx === PIX.c) { // pixel pipeline: art is low-res, text is queued and drawn crisp on top
    PIX.q.push({ lines: L.lines, lh: L.lh, x: x, y: y, font: _font(o, L.size), align: align, color: o.color || COL.white, stroke: o.stroke || null, strokeW: o.strokeW || 3, alpha: (o.alpha == null ? 1 : o.alpha) * ctx.globalAlpha, m: ctx.getTransform() });
    return L;
  }
  ctx.font = _font(o, L.size);
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  for (let i = 0; i < L.lines.length; i++) {
    if (o.stroke) { ctx.lineWidth = o.strokeW || 3; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(L.lines[i], x, y); }
    ctx.fillStyle = o.color || COL.white; ctx.fillText(L.lines[i], x, y);
    y += L.lh;
  }
  if (o.alpha != null) ctx.globalAlpha = 1;
  return L;
}
// Shorthand: txt(ctx,'HI',x,y,w,h,{size,color,align,...})
function txt(ctx, text, x, y, w, h, o) { _ftBox.x = x; _ftBox.y = y; _ftBox.w = w; _ftBox.h = h; return fitText(ctx, text, _ftBox, o); }

function toast(msg, secs) { state.toasts.push({ msg: msg, t: secs || 3.5, t0: secs || 3.5 }); if (state.toasts.length > 4) state.toasts.shift(); }
