#!/usr/bin/env node
// T-002: font coverage, metric/raster checks, and a 2x diagnostic sheet. No game callers.
// node tools/font-sheet.cjs [--strict-fit]; strict-fit exits 1 on existing layout conflicts.
// Boxes below are current logical-pixel text boxes, converted by PIX.s = 2/3.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const fontSource = fs.readFileSync(path.join(ROOT, 'src/07-font.js'), 'utf8');
const font = vm.runInNewContext(fontSource + '; ({PX_FONT, pxMeasure, pxFontLayout, pxText})');

// Conservative lexical string scan, including non-UI strings and template substitutions.
// No source execution. Skip comments; decode JS escapes in single/double/template literals.
// Regex contents may be over-collected; this is a coverage superset, not a UI extractor.
function literals(source) {
  const out = [];
  for (let i = 0; i < source.length;) {
    if (source.startsWith('//', i)) { i = source.indexOf('\n', i); if (i < 0) break; continue; }
    if (source.startsWith('/*', i)) { const end = source.indexOf('*/', i + 2); i = end < 0 ? source.length : end + 2; continue; }
    const quote = source[i++];
    if (!['\'', '"', '`'].includes(quote)) continue;
    let value = '';
    while (i < source.length) {
      let ch = source[i++];
      if (ch === quote) break;
      if (ch === '\\') {
        ch = source[i++];
        if (ch === '\n') continue;
        if (ch === '\r') { if (source[i] === '\n') i++; continue; }
        const codes = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' };
        if (Object.hasOwn(codes, ch)) ch = codes[ch];
        else if (ch === 'x' && /^[\da-f]{2}/i.test(source.slice(i))) { ch = String.fromCharCode(parseInt(source.slice(i, i + 2), 16)); i += 2; }
        else if (ch === 'u') {
          const match = /^(?:\{([\da-f]+)\}|([\da-f]{4}))/i.exec(source.slice(i));
          if (match) { ch = String.fromCodePoint(parseInt(match[1] || match[2], 16)); i += match[0].length; }
        }
      }
      value += ch;
    }
    out.push(value);
  }
  return out;
}
function source(name) { return fs.readFileSync(path.join(ROOT, 'src', name), 'utf8'); }
const entries = fs.readdirSync(path.join(ROOT, 'src')).filter(f => f.endsWith('.js') && f !== '07-font.js')
  .flatMap(file => literals(source(file)).map(value => ({ file, value })));
const used = new Set(entries.flatMap(e => Array.from(e.value)).filter(ch => ch.codePointAt(0) >= 32));
// Safety net for regex/template nesting: cover non-ASCII source characters and
// escaped Unicode even if conservative lexical boundaries over-collect code.
for (const file of fs.readdirSync(path.join(ROOT, 'src')).filter(f => f.endsWith('.js') && f !== '07-font.js')) {
  const code = source(file);
  for (const ch of code) if (ch.codePointAt(0) > 127) used.add(ch);
  for (const match of code.matchAll(/\\u(?:\{([\da-f]+)\}|([\da-f]{4}))/gi)) used.add(String.fromCodePoint(parseInt(match[1] || match[2], 16)));
}
// Required symbols remain covered even if today's game does not happen to use them.
for (const ch of '. , : ; ! ? \' " ( ) [ ] / + - – — % × · … ∞ ° ▶ ◀ ▲ ◆ ✔ > •') used.add(ch);
const missing = [...used].filter(ch => !Object.hasOwn(font.PX_FONT.glyphs, ch)).sort();
console.log('Missing glyphs:', JSON.stringify(missing));
assert.equal(missing.length, 0, 'Uncovered source-string characters');
for (const [ch, bits] of Object.entries(font.PX_FONT.glyphs)) assert.match(bits, /^[01]{35}$/, ch);
for (let c = 32; c <= 126; c++) assert.ok(font.PX_FONT.glyphs[String.fromCharCode(c)]);
assert.notEqual(font.PX_FONT.glyphs.a, font.PX_FONT.glyphs.A);
assert.equal(font.pxMeasure('0842 m', 1), 35);
assert.equal(font.pxMeasure('0842 m', 2), 70);
assert.equal(font.pxMeasure('A\nWW', 2), 22);
assert.equal(font.pxMeasure('', 1), 0);
assert.throws(() => font.pxMeasure('abc', 1.5));
assert.throws(() => font.pxMeasure('☃', 1));
const drawCalls = [], context = { fillStyle: 'original', fillRect: (...r) => drawCalls.push(r) };
let layout = font.pxText(context, 'a\ng', 0.4, 0.6, '#fff', 2, { shadow: true });
assert.equal(layout.height, 33); assert.equal(layout.width, 11);
assert.equal(context.fillStyle, 'original');
assert.ok(drawCalls.length && drawCalls.every(r => r.every(Number.isInteger)));
const before = drawCalls.length;
assert.ok(font.pxText(context, 'Too long', 0, 0, '#fff', 2, { maxWidth: 5 }).overflow);
assert.equal(drawCalls.length, before, 'Overflow must never draw a clipped string');
const wrapped = font.pxFontLayout('One impossiblylongword stays whole.', 1, { wrap: true, maxWidth: 35 });
assert.ok(wrapped.lines.every(line => font.pxMeasure(line, 1) <= 35));
assert.equal(wrapped.lines.join('').replace(/ /g, ''), 'Oneimpossiblylongwordstayswhole.');

const bunker = entries.find(e => e.file === '20-parts.js' && e.value.startsWith('Armoured tub.')).value;
const synergy = '+ Rust-Bucket Engine' + entries.find(e => e.file === '21-grid.js' && e.value.startsWith(': +25% Nitro duration')).value;
const how = entries.find(e => e.file === '61-cockpit.js' && e.value.startsWith('Throttle. A quick')).value;
// Guard source anchors so layout evidence cannot silently use stale invented dimensions.
assert.match(source('61-cockpit.js'), /10, 4, 120, 34/);
assert.match(source('63-hangar.js'), /760, y - 2, 190, 42/);
assert.match(source('63-hangar.js'), /206, 426, 548, 40/);
assert.match(source('63-hangar.js'), /780, y, 162, 22/);
assert.match(source('61-cockpit.js'), /174, col\[2\]\.length > 5 \? 40 : 50/);
const cases = [
  { name: 'HUD / 61-cockpit:62', text: '0842 m', logical: [120, 34] },
  { name: 'Button / 63-hangar:284', text: 'LAUNCH ▶ SPACE', logical: [190, 42] },
  { name: 'Bunker Cab description / 63-hangar:190', text: bunker, logical: [548, 40] },
  { name: 'Hangar synergy / 63-hangar:247', text: synergy, logical: [162, 22] },
  { name: 'How-to first row / 61-cockpit:261', text: how, logical: [174, 40], key: 'W' }
].map(item => ({ ...item, w: Math.floor(item.logical[0] * 2 / 3), h: Math.floor(item.logical[1] * 2 / 3) }));
const report = cases.flatMap(item => [1, 2].map(scale => {
  const flow = font.pxFontLayout(item.text, scale, { wrap: true, maxWidth: item.w });
  return { name: item.name, scale, logical: item.logical, native: [item.w, item.h], needed: [flow.width, flow.height], fits: !flow.overflow && flow.height <= item.h };
}));
for (const item of report) console.log(JSON.stringify(item));
const fitFailures = report.filter(item => !item.fits).length;
console.log(`Font coverage/metrics: PASS; ${Object.keys(font.PX_FONT.glyphs).length} glyphs, ${used.size} source/required characters; ${fitFailures} existing-box conflicts (reported, not clipped).`);

(async () => {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (fs.existsSync(chromium.executablePath()) ? chromium.executablePath() : '/usr/bin/chromium');
  const browser = await chromium.launch({ executablePath });
  try {
    const page = await browser.newPage();
    await page.setContent('<body></body>');
    await page.addScriptTag({ content: fontSource });
    const result = await page.evaluate(({ cases, report }) => {
      const W = 800, H = 1200, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
      const c = canvas.getContext('2d'); c.fillStyle = '#15121b'; c.fillRect(0, 0, W, H);
      const label = (s, x, y, col = '#9a8fa6') => pxText(c, s, x, y, col, 1);
      label('T-002 FONT PROOF / NATIVE PIXELS SHOWN AT 2x / NOT WIRED IN', 12, 12, '#f6ecd4');
      label('Actual game boxes below; a red box means full text cannot fit.', 12, 26);
      label('Complete uncut copy is shown BELOW each box, not clipped inside it.', 12, 38);
      const glyphs = Object.keys(PX_FONT.glyphs).sort();
      label('Full glyph set (space is a blank cell)', 12, 56);
      glyphs.forEach((ch, i) => {
        const x = 12 + i % 40 * 19, y = 70 + Math.floor(i / 40) * 17;
        c.fillStyle = '#292330'; c.fillRect(x - 1, y - 1, 16, 11); pxText(c, ch, x, y, '#f6ecd4', 1);
      });
      let y = 150;
      const inkBounds = [];
      for (let n = 0; n < cases.length; n++) {
        const item = cases[n];
        label(item.name + ' / logical ' + item.logical.join('x') + ' -> native ' + item.w + 'x' + item.h, 12, y, '#e0b63c');
        y += 16; let maxUsed = 0;
        for (let scale = 1; scale <= 2; scale++) {
          const x = 12 + (scale - 1) * 390, entry = report[n * 2 + scale - 1];
          label(scale + 'x / ' + (entry.fits ? 'FITS' : 'DOES NOT FIT') + ' / needs ' + entry.needed[1] + 'h', x, y, entry.fits ? '#62d4d4' : '#e89a44');
          const top = y + 13;
          c.fillStyle = entry.fits ? '#44532c' : '#8e3c1e'; c.fillRect(x - 1, top - 1, item.w + 2, item.h + 2);
          c.fillStyle = '#231f2c'; c.fillRect(x, top, item.w, item.h);
          const proof = pxText(c, item.text, x, top, '#f6ecd4', scale, { wrap: true, maxWidth: item.w, maxHeight: item.h });
          if (proof.overflow === entry.fits) throw new Error('Fit report/render mismatch');
          // Always show the complete text beneath, at exactly the same width and scale.
          const fy = top + item.h + 15;
          label('Full text reference (same width):', x, fy);
          const full = pxText(c, item.text, x, fy + 13, '#f6ecd4', scale, { wrap: true, maxWidth: item.w });
          if (full.overflow) throw new Error('Reference overflow');
          if (x + full.width > W || fy + 13 + full.height > H) throw new Error('Sheet clipping');
          inkBounds.push({ x, y: fy + 13, width: full.width, height: full.height });
          maxUsed = Math.max(maxUsed, 13 + item.h + 15 + 13 + full.height + 14);
        }
        y += maxUsed;
      }
      // Inspect a standalone transparent glyph raster for integer pixels, shadow extent and bounds.
      const check = document.createElement('canvas'); check.width = 40; check.height = 40;
      const cc = check.getContext('2d'); cc.fillText = cc.strokeText = () => { throw new Error('Canvas text forbidden'); };
      const m = pxText(cc, 'g', 3, 3, '#f6ecd4', 2, { shadow: true });
      const d = cc.getImageData(0, 0, 40, 40).data;
      for (let yy = 0; yy < 40; yy++) for (let xx = 0; xx < 40; xx++) {
        const a = d[(yy * 40 + xx) * 4 + 3];
        if (a !== 0 && a !== 255) throw new Error('Antialiased text pixel');
        if (a && (xx < 3 || xx >= 3 + m.width || yy < 3 || yy >= 3 + m.height)) throw new Error('Incorrect measured bounds');
      }
      const out = document.createElement('canvas'); out.width = W * 2; out.height = (y + 18) * 2;
      const oc = out.getContext('2d'); oc.imageSmoothingEnabled = false;
      oc.drawImage(canvas, 0, 0, W, y + 18, 0, 0, out.width, out.height);
      return { png: out.toDataURL('image/png'), width: out.width, height: out.height, checks: inkBounds.length };
    }, { cases, report });
    fs.writeFileSync(path.join(ROOT, 'qa/font-sheet.png'), Buffer.from(result.png.split(',')[1], 'base64'));
    console.log(`Wrote qa/font-sheet.png ${result.width}x${result.height}; ${result.checks} unclipped reference blocks; browser raster checks PASS.`);
  } finally { await browser.close(); }
  if (process.argv.includes('--strict-fit') && fitFailures) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
