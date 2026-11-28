# EXODUS: HORIZON — working rules

Original sidescrolling mech-crawler / burst-glide distance game. One self-contained HTML file.
The full brief is `docs/SPEC.md`. Current status is `HANDOFF.md`. Read `src/INDEX.md` before opening source files.

For current owner art feedback and coordination with Codex/other agents, read [docs/AI_COLLABORATION.md](docs/AI_COLLABORATION.md) and [AGENTS.md](AGENTS.md) before editing. The newer owner direction in `HANDOFF.md` supersedes the original art brief where they conflict; record work claims and replies in the shared handoff.

## Loop (every change)
1. `python3 tools/build.py` (concatenates `src/build.json` modules into `dist/index.html`, syntax-checks, regenerates `src/INDEX.md`).
2. `node tools/smoke.cjs` — must pass (zero console errors, all gates so far, text overflow 0, no NaN, pool caps, hit-stop budget). `node tools/smoke.cjs p3` runs only gates whose name contains `p3`.
3. Look at the 1× screenshots in `qa/`.
4. Update `HANDOFF.md`, `docs/DECISIONS.md`, `CHANGELOG.md`.

## Never
- No runtime network calls, external images, fonts, libraries or CDNs. Everything is procedural and inline.
- No speechSynthesis / text-to-speech. Sound is synthesized only.
- Never commit `dist/`, `node_modules/`, videos or archives.
- No names, characters, art, music or levels copied from existing games.
- No force-push, history rewrite, or deleting branches/tags.
- All enemies are autonomous machines. Family friendly.

## Build
- `src/build.json` lists modules in order. `tools/build.py` wraps them in one `(function(){'use strict'; … })();` inside `src/template.html` with inline CSS and writes `dist/index.html`.
- The build stamps version, short commit hash and UTC build time (`BUILD` in `00-config.js`).
- All modules share one closure scope: top-level `const`/`function` names are global to the game. Prefix names by system to avoid collisions.
- Every tunable number lives in `00-config.js` (`CFG`), grouped by system.

## Simulation
- Fixed 1/120 s steps with an accumulator (max 5 per frame, then drop the backlog) and an interpolated render. Pause on `visibilitychange` and on Esc or P.
- Hit-stop counts simulation ticks. UI, audio and particle fades keep running through it.
- 1 m = 24 px at zoom 1. Draw everything camera-relative (x − camX); never translate the canvas by world-x.
- World y is up (metres). Screen y is down.
- Modes: `title`, `hangar`, `market`, `launch`, `run`, `summary`, `pause` (pause is an overlay flag on `run`).
- The sim must run headless (`state.headless`): no audio, no DOM in `simTick`. Sim randomness uses `run.rng` (seeded); visual randomness uses `vrand` and must never feed back into the sim.

## Performance
- Pools: 600 particles, 120 casings, 400 projectiles. When full, recycle the oldest.
- No `ctx.filter` and no `shadowBlur` inside draw loops. Bake parallax layers and static part art to offscreen canvases. Cap devicePixelRatio at 2.
- If p95 frame time stays above 20 ms for 5 s, toast a LOW GFX suggestion.

## Save
- `localStorage` key `exodusHorizon.v1` with `schemaVersion` and migrations (`04-save.js`). Every access is try/catch; the game must run if storage is blocked.
- Save on hangar exit, run end and settings changes, never per frame. Settings has Reset Save (confirm) and Export/Import as text.

## Text
- Draw every on-screen string through `fitText(ctx, text, box, opts)` (or the `txt()` shorthand): shrink to 9 px minimum, then wrap, then truncate with "…". Truncation increments `state.debug.textOverflow`; tests require 0.

## Dev and test hooks
- Seeded RNG (mulberry32); `?seed=N` reproduces a run. `?dev=1` unlocks everything; F1 toggles the debug overlay.
- `window.__EH = { state, step(n), input(obj), seed(n), dev: { gotoAct(n), grant(res, n), unlockAll() }, sim: { runHeadless(policy, seconds) } }` plus helpers added per phase (see `80-dev.js`).

## QA tools
- `tools/smoke.cjs`: Playwright headless Chromium, deviceScaleFactor 1, `dist/index.html?dev=1&seed=7`; writes `qa/title.png`, `qa/hangar.png`, `qa/market.png`, `qa/run.png`.
- `tools/balance.cjs`: headless simulated runs with a scripted policy and greedy buying; writes `qa/balance.md`.
- Playwright and Chromium are preinstalled: `require('playwright')`; never reinstall.

## Art
- Owner direction (binding): rugged RETRO PIXEL ART, gritty, rusted, war-torn, steam-punky. No vector/cel look, no post-process filters, no rounded fairings, no plain-rectangle or girder-cage chassis.
- Everything in the run draws to the 640×360 buffer (`PIX`, `06-pixel.js`) with the integer painter (`pr`, `pd`, `pbox`, `pline`, `pdisc`, `ppoly`, `prust`) and is upscaled with hard pixels. Text is queued by `fitText` and drawn crisp on top.
- Sprites: flat shapes → `pxFinish` (1 px soot outline, lit top edge, shaded underside) via `finSpr`/`spr`. Palette is `K`. 16 art px = 1 m (`AM`).
- Rigs are hand-drawn base hulls with block sockets (`25-rigs.js`); parts sit inside their 12 px block with a cowl. Nothing floats; locomotion never hides a part.
- Every rig has a 3×2 cockpit bay (socket kind `c`). Part 0 of a grid is always the cockpit, a placeable block (six types, each a different shape and job); it is swapped or moved, never removed.
- **Nothing floats, ever:** every rig, boss, machine and prop is one connected piece of pixels. After any art change run `node tools/smoke.cjs "nothing floats"` (it scans every rig pose, loadout, finish and sprite for detached pixel groups).
- New visual directions: show the owner one small sample and get a yes before converting everything.
- System font stacks only (`FONT_UI`, `FONT_MONO`).

## Git
- Commit per phase: `git commit -m "Phase N: <summary>"`, `git tag phase-N`, `git push origin main --tags`.
- Release: tag `v*` triggers `.github/workflows/release.yml` (build, GitHub Release, Pages). Never deploy from `phase-*` tags.
