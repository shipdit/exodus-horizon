// 06-pixel: the retro pixel pipeline. All art is drawn into a low-res buffer (480x270), snapped to a curated
// gritty palette with ordered dithering, and upscaled with hard pixels. Text is queued and drawn crisp on top.
const PIX = { s: 0.5, W: 480, H: 270, cv: null, c: null, on: true, q: [], lutDone: false, lut: null, pr: null, pg: null, pb: null };
// soot, iron, rust, brass, sand, smog sky, verdigris, blue steel + a few signal colours (telemetry cyan, amber, warning red)
const PIX_PAL = ('14110F 241D1A 2E2622 3B302A 4A4440 5E5852 7A726A 9A9186 BDB3A4 DED3BF ' +
  '5A2E1E 7A3B22 9C4E28 B8652E D08040 6E5320 8F6E28 B58D32 D9B24A F0D878 ' +
  '6B5236 8A6A42 A8834E C49B5C D9B878 EBD39A ' +
  '2B2238 453352 6B4560 94566A C06A5A DE8C5A F0B470 F7D8A0 ' +
  '2C3524 3E4A2E 5E6B3A 869048 B4C060 1F3B3A 2E5A56 458079 6FB0A0 ' +
  '1E2838 26344A 3A5070 5A7A9C 8FB0C8 ' +
  '39E6F0 9FF4F7 FFB13B D8402C F0503C FF4FA3 FFF6E4 7BE36B FFFFFF').split(' ');
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function pixInit() {
  PIX.cv = makeCanvas(PIX.W, PIX.H);
  PIX.c = PIX.cv.getContext('2d', { willReadFrequently: true });
  const n = PIX_PAL.length; PIX.pr = new Uint8Array(n); PIX.pg = new Uint8Array(n); PIX.pb = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const v = parseInt(PIX_PAL[i], 16); PIX.pr[i] = v >> 16; PIX.pg[i] = (v >> 8) & 255; PIX.pb[i] = v & 255; }
  PIX.p32 = new Uint32Array(n); for (let i = 0; i < n; i++) PIX.p32[i] = (255 << 24) | (PIX.pb[i] << 16) | (PIX.pg[i] << 8) | PIX.pr[i];
  // 32x32x32 nearest-colour lookup (perceptual-ish weights)
  const lut = PIX.lut = new Uint8Array(32768);
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    const R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4; let best = 0, bd = 1e9;
    for (let i = 0; i < n; i++) { const dr = R - PIX.pr[i], dg = G - PIX.pg[i], db = B - PIX.pb[i], d = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (d < bd) { bd = d; best = i; } }
    lut[(r << 10) | (g << 5) | b] = best;
  }
}
function pixBegin() {
  const c = PIX.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, PIX.W, PIX.H); c.setTransform(PIX.s, 0, 0, PIX.s, 0, 0);
  PIX.lutDone = false; PIX.q.length = 0;
}
function pixPalette() { // snap the buffer to the palette with a 4x4 Bayer dither (32-bit reads/writes; little-endian ABGR)
  const img = PIX.c.getImageData(0, 0, PIX.W, PIX.H), d = new Uint32Array(img.data.buffer), lut = PIX.lut, p32 = PIX.p32, W = PIX.W, H = PIX.H;
  const dith = !(state.save && state.save.settings.lowGfx);
  let i = 0;
  for (let y = 0; y < H; y++) {
    const by = (y & 3) << 2;
    for (let x = 0; x < W; x++, i++) {
      const v = d[i], t = dith ? BAYER4[by | (x & 3)] - 8 : 0;
      let r = (v & 255) + t, g = ((v >> 8) & 255) + t, b = ((v >> 16) & 255) + t;
      if (r < 0) r = 0; else if (r > 255) r = 255; if (g < 0) g = 0; else if (g > 255) g = 255; if (b < 0) b = 0; else if (b > 255) b = 255;
      d[i] = p32[lut[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]];
    }
  }
  PIX.c.putImageData(img, 0, 0);
}
// Blit the layer drawn so far with hard pixels, then draw its queued text crisp. The first flush of a frame gets the palette pass.
function pixFlush() {
  if (!PIX.lutDone) { pixPalette(); PIX.lutDone = true; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(PIX.cv, 0, 0, canvas.width, canvas.height);
  const k = view.px / PIX.s;
  for (let i = 0; i < PIX.q.length; i++) {
    const q = PIX.q[i], m = q.m;
    ctx.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
    ctx.font = q.font; ctx.textAlign = q.align; ctx.textBaseline = 'middle'; ctx.globalAlpha = q.alpha;
    let y = q.y;
    for (let j = 0; j < q.lines.length; j++) {
      if (q.stroke) { ctx.lineWidth = q.strokeW; ctx.strokeStyle = q.stroke; ctx.lineJoin = 'round'; ctx.strokeText(q.lines[j], q.x, y); }
      ctx.fillStyle = q.color; ctx.fillText(q.lines[j], q.x, y); y += q.lh;
    }
  }
  ctx.globalAlpha = 1; PIX.q.length = 0;
  const c = PIX.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, PIX.W, PIX.H); c.setTransform(PIX.s, 0, 0, PIX.s, 0, 0);
}
