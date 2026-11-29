// 07-font: unconnected 5x7 bitmap font. No DOM, canvas text, external font or game callers.
// Metrics are in native art pixels: width 5, advance 6, line advance 9.
// pxMeasure(text, scale=1) -> maximum line ink-box width (no trailing gap/shadow).
// pxText(ctx,text,x,y,colour,scale=1,opts={}) -> layout; nothing drawn on overflow.
// opts: wrap, maxWidth, maxHeight, align (left/center/right), shadow (ink or true).
// A shadow is offset ONE native pixel, independent of scale; layout includes it.
// Missing glyphs and non-integer scales throw; coordinates round to native pixels.
// T-002 intentionally leaves fitText/pixFlush/HUD unchanged.
const PX_FONT = Object.freeze({ width: 5, height: 7, advance: 6, lineHeight: 9,
  glyphs: Object.freeze({
    " ": "00000000000000000000000000000000000",
    "!": "00100001000010000100001000000000100",
    "\"": "01010010100101000000000000000000000",
    "#": "01010010101111101010111110101001010",
    "$": "00100011111010001110001011111000100",
    "%": "11001110100010001000101100011000000",
    "&": "01100100101010001000101011001001101",
    "'": "00100001000100000000000000000000000",
    "(": "00010001000100001000010000010000010",
    ")": "01000001000001000010000100010001000",
    "*": "00000101010111011111011101010100000",
    "+": "00000001000010011111001000010000000",
    ",": "00000000000000000000001100010001000",
    "-": "00000000000000011111000000000000000",
    ".": "00000000000000000000000000011000110",
    "/": "00001000100001000100010000100010000",
    "0": "01110100011001110101110011000101110",
    "1": "00100011000010000100001000010001110",
    "2": "01110100010000100010001000100011111",
    "3": "11110000010000101110000010000111110",
    "4": "00010001100101010010111110001000010",
    "5": "11111100001111000001000011000101110",
    "6": "00110010001000011110100011000101110",
    "7": "11111000010001000100010000100001000",
    "8": "01110100011000101110100011000101110",
    "9": "01110100011000101111000010001001100",
    ":": "00000001100011000000001100011000000",
    ";": "00000001100011000000001100010001000",
    "<": "00010001000100010000010000010000010",
    "=": "00000000001111100000111110000000000",
    ">": "01000001000001000001000100010001000",
    "?": "01110100010000100010001000000000100",
    "@": "01110100011011110101101111000001110",
    "A": "01110100011000111111100011000110001",
    "B": "11110100011000111110100011000111110",
    "C": "01110100011000010000100001000101110",
    "D": "11110100011000110001100011000111110",
    "E": "11111100001000011110100001000011111",
    "F": "11111100001000011110100001000010000",
    "G": "01110100011000010111100011000101111",
    "H": "10001100011000111111100011000110001",
    "I": "01110001000010000100001000010001110",
    "J": "00111000100001000010000101001001100",
    "K": "10001100101010011000101001001010001",
    "L": "10000100001000010000100001000011111",
    "M": "10001110111010110101100011000110001",
    "N": "10001110011010110011100011000110001",
    "O": "01110100011000110001100011000101110",
    "P": "11110100011000111110100001000010000",
    "Q": "01110100011000110001101011001001101",
    "R": "11110100011000111110101001001010001",
    "S": "01111100001000001110000010000111110",
    "T": "11111001000010000100001000010000100",
    "U": "10001100011000110001100011000101110",
    "V": "10001100011000110001100010101000100",
    "W": "10001100011000110101101011101110001",
    "X": "10001100010101000100010101000110001",
    "Y": "10001100010101000100001000010000100",
    "Z": "11111000010001000100010001000011111",
    "[": "01110010000100001000010000100001110",
    "\\": "10000010000100000100000100001000001",
    "]": "01110000100001000010000100001001110",
    "^": "00100010101000100000000000000000000",
    "_": "00000000000000000000000000000011111",
    "`": "01000001000001000000000000000000000",
    "a": "00000000000111000001011111000101111",
    "b": "10000100001011011001100011000111110",
    "c": "00000000000111110000100001000001111",
    "d": "00001000010110110011100011000101111",
    "e": "00000000000111010001111111000001110",
    "f": "00110010010100011100010000100001000",
    "g": "00000011111000110001011110000101110",
    "h": "10000100001011011001100011000110001",
    "i": "00100000000110000100001000010001110",
    "j": "00010000000011000010000101001001100",
    "k": "10000100001001010100110001010010010",
    "l": "01100001000010000100001000010001110",
    "m": "00000000001101010101101011010110101",
    "n": "00000000001011011001100011000110001",
    "o": "00000000000111010001100011000101110",
    "p": "00000111101000110001111101000010000",
    "q": "00000011111000110001011110000100001",
    "r": "00000000001011011001100001000010000",
    "s": "00000000000111110000011100000111110",
    "t": "01000010001110001000010000100100110",
    "u": "00000000001000110001100011001101101",
    "v": "00000000001000110001100010101000100",
    "w": "00000000001000110001101011010101010",
    "x": "00000000001000101010001000101010001",
    "y": "00000100011000110001011110000101110",
    "z": "00000000001111100010001000100011111",
    "{": "00011001000010001000001000010000011",
    "|": "00100001000010000100001000010000100",
    "}": "11000001000010000010001000010011000",
    "~": "00000000000100110110000000000000000",
    "°": "01100100101001001100000000000000000",
    "·": "00000000000000000100000000000000000",
    "×": "00000100010101000100010101000100000",
    "–": "00000000000000001110000000000000000",
    "—": "00000000000000011111000000000000000",
    "•": "00000000000111001110011100000000000",
    "…": "00000000000000000000000000000010101",
    "→": "00000001000001011111000100010000000",
    "−": "00000000000000011111000000000000000",
    "∞": "00000000000101010101101010101000000",
    "▲": "00000001000111011111111110000000000",
    "▶": "01000011000111001111011100110001000",
    "▸": "00000010000110001110011000100000000",
    "▼": "00000111111111101110001000000000000",
    "◀": "00010001100111011110011100011000010",
    "◆": "00100011101111111111111110111000100",
    "✔": "00000000010001010100110000100000000",
  })
});
function pxFontScale(scale) {
  if (scale == null) return 1;
  if (!Number.isInteger(scale) || scale < 1) throw new RangeError('Pixel font scale must be a positive integer');
  return scale;
}
function pxMeasure(text, scale) {
  const k = pxFontScale(scale), lines = String(text).split('\n');
  let width = 0;
  for (const line of lines) {
    let n = 0;
    for (const ch of line) {
      if (!Object.prototype.hasOwnProperty.call(PX_FONT.glyphs, ch)) throw new RangeError('Missing pixel glyph: ' + ch);
      n++;
    }
    width = Math.max(width, n ? (n * PX_FONT.advance - 1) * k : 0);
  }
  return width;
}
function pxFontLayout(text, scale, opts) {
  const k = pxFontScale(scale), o = opts || {}, pad = o.shadow ? 1 : 0;
  const maxW = o.maxWidth == null ? Infinity : o.maxWidth;
  const maxH = o.maxHeight == null ? Infinity : o.maxHeight;
  if (!(maxW >= 0) || !(maxH >= 0)) throw new RangeError('Pixel font box dimensions must be non-negative');
  const source = String(text), lines = [];
  pxMeasure(source, k); // Validate before wrapping: never silently discard an unsupported glyph.
  for (const para of source.split('\n')) {
    if (!o.wrap || pxMeasure(para, k) + pad <= maxW) { lines.push(para); continue; }
    // Prefer word boundaries, split overlong words by code point. Never truncate text.
    let line = '';
    for (const ch of para) {
      if (line && pxMeasure(line + ch, k) + pad > maxW) {
        const gap = line.lastIndexOf(' ');
        if (ch === ' ') { lines.push(line); line = ''; continue; }
        if (gap > 0) { lines.push(line.slice(0, gap)); line = line.slice(gap + 1); }
        else { lines.push(line); line = ''; }
      }
      line += ch;
    }
    lines.push(line);
  }
  const width = Math.max(0, ...lines.map(line => pxMeasure(line, k))) + (source ? pad : 0);
  const height = source ? (lines.length - 1) * PX_FONT.lineHeight * k + PX_FONT.height * k + pad : 0;
  return { lines, width, height, scale: k, overflow: width > maxW || height > maxH };
}
function pxText(ctx, text, x, y, colour, scale, opts) {
  const o = opts || {}, layout = pxFontLayout(text, scale, o), k = layout.scale;
  if (layout.overflow) return layout; // Explicit failure, no clipped or partial string.
  const xx = Math.round(x), yy = Math.round(y), saved = ctx.fillStyle;
  function pass(dx, dy, ink) {
    ctx.fillStyle = ink;
    for (let row = 0; row < layout.lines.length; row++) {
      const line = layout.lines[row], w = pxMeasure(line, k), box = o.maxWidth == null ? layout.width : o.maxWidth;
      const shift = o.align === 'right' ? box - w - (o.shadow ? 1 : 0) : o.align === 'center' ? Math.floor((box - w - (o.shadow ? 1 : 0)) / 2) : 0;
      let cx = xx + shift;
      for (const ch of line) {
        const bits = PX_FONT.glyphs[ch];
        for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) {
          if (bits[j * 5 + i] === '1') ctx.fillRect(Math.round(cx + i * k + dx), yy + row * 9 * k + j * k + dy, k, k);
        }
        cx += 6 * k;
      }
    }
  }
  try {
    if (o.shadow) pass(1, 1, typeof o.shadow === 'string' ? o.shadow : '#0e0b14');
    pass(0, 0, colour);
  } finally { ctx.fillStyle = saved; }
  return layout;
}
