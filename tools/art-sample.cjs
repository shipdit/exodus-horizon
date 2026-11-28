#!/usr/bin/env node
// Renders the art-direction mockup (tools/art-sample.js) to qa/art-sample.png. Not part of the game build.
// Optional: pass a path as the first argument to also write a 4x close-up of the rig.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
(async () => {
  const ROOT = path.resolve(__dirname, '..');
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => { console.error('ERROR', String(e.stack || e)); process.exitCode = 1; });
  await p.setContent('<body></body>');
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'art-sample.js'), 'utf8') });
  const out = await p.evaluate(() => artSample());
  fs.writeFileSync(path.join(ROOT, 'qa', 'art-sample.png'), Buffer.from(out.scene.split(',')[1], 'base64'));
  if (process.argv[2]) fs.writeFileSync(process.argv[2], Buffer.from(out.zoom.split(',')[1], 'base64'));
  console.log('wrote qa/art-sample.png (1280x720)');
  await b.close();
})();
